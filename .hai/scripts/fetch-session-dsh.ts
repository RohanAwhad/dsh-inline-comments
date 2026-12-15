/**
 * fetch-session-dsh.ts — transcript fetcher for DSH sessions.
 *
 * The stock `fetch-session.ts` reads opencode's SQLite database. This checkout
 * is a DSH Host plugin project, so the checkpoint's evidence lives in DSH's
 * append-only session log instead: one zstd-compressed JSONL file per session
 * under `$DSH_HOME/sessions/<escaped-cwd>/<session-id>/session.v4.jsonl.zstd`.
 *
 * Emits the same shape the stock fetcher emits, so downstream analysis and the
 * evidence workflow do not care which harness produced the transcript:
 *   { session: { id, title, directory, created_ms, updated_ms },
 *     messages: [{ id, seq, role, created_ms, text, source? }] }
 */

import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";

import { writeJsonFile } from "./state-file";

interface SessionRow {
  id: string;
  title: string | null;
  directory: string | null;
  project_id: string | null;
  created_ms: number | null;
  updated_ms: number | null;
}

interface FetchedMessage {
  id: string;
  seq: number;
  role: "user" | "assistant";
  created_ms: number | null;
  text: string;
  source?: string;
}

interface SessionTranscript {
  session: SessionRow;
  messages: FetchedMessage[];
}

interface LogEvent {
  type?: string;
  seq?: number;
  time?: number;
  data?: any;
}

function dshHome(): string {
  return process.env.DSH_HOME ?? join(homedir(), ".dsh");
}

/** Every session directory under the DSH home, one level below the escaped cwd. */
function sessionDirs(): string[] {
  const root = join(dshHome(), "sessions");
  if (!existsSync(root)) {
    return [];
  }
  const dirs: string[] = [];
  for (const project of readdirSync(root)) {
    const projectPath = join(root, project);
    if (!statSync(projectPath).isDirectory()) {
      continue;
    }
    for (const session of readdirSync(projectPath)) {
      const sessionPath = join(projectPath, session);
      if (statSync(sessionPath).isDirectory()) {
        dirs.push(sessionPath);
      }
    }
  }
  return dirs;
}

function logFileOf(sessionDir: string): string | undefined {
  const standard = join(sessionDir, "session.v4.jsonl.zstd");
  if (existsSync(standard)) {
    return standard;
  }
  const compressed = readdirSync(sessionDir).filter((name) => name.endsWith(".jsonl.zstd"));
  return compressed.length === 0 ? undefined : join(sessionDir, compressed[0]!);
}

/** Decompress one session log into parsed events; the first line is the header. */
function readLog(file: string): LogEvent[] {
  const text = execFileSync("zstd", ["-dc", file], { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
  const events: LogEvent[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") {
      continue;
    }
    events.push(JSON.parse(line) as LogEvent);
  }
  return events;
}

function textOf(message: any): string {
  const blocks = message?.content;
  if (!Array.isArray(blocks)) {
    return "";
  }
  return blocks
    .filter((block: any) => block?.type === "text" && typeof block.text === "string")
    .map((block: any) => block.text as string)
    .join("\n\n");
}

function transcriptForSession(sessionDir: string): SessionTranscript {
  const file = logFileOf(sessionDir);
  if (file === undefined) {
    throw new Error(`no session log under ${sessionDir}`);
  }
  const events = readLog(file);
  const header: any = events[0]?.type === "session" ? events[0] : undefined;
  if (header === undefined) {
    throw new Error(`unexpected first event in ${file}: ${String(events[0]?.type)}`);
  }

  const messages: FetchedMessage[] = [];
  let lastTime = Number(header.createdAt ?? 0);
  for (const event of events) {
    if (typeof event.time === "number") {
      lastTime = Math.max(lastTime, event.time);
    }
    if (event.type !== "user/message" && event.type !== "assistant/message") {
      continue;
    }
    const message = event.data?.message ?? event.data;
    if (message === undefined || typeof message.id !== "string") {
      continue;
    }
    if (event.type === "user/message" && message.source?.kind !== "user") {
      continue;
    }
    const text = textOf(message);
    if (text === "") {
      continue;
    }
    messages.push({
      id: message.id,
      seq: messages.length + 1,
      role: event.type === "user/message" ? "user" : "assistant",
      created_ms: typeof event.time === "number" ? event.time : null,
      text,
      ...(event.type === "user/message" && typeof message.source?.kind === "string"
        ? { source: message.source.kind }
        : {}),
    });
  }

  return {
    session: {
      id: String(header.id ?? basename(sessionDir)),
      title: null,
      directory: typeof header.cwd === "string" ? header.cwd : null,
      project_id: null,
      created_ms: typeof header.createdAt === "number" ? header.createdAt : null,
      updated_ms: lastTime,
    },
    messages,
  };
}

function findSessionDir(sessionId: string): string | undefined {
  const wanted = sessionId.startsWith("session-") ? sessionId : `session-${sessionId}`;
  const dirs = sessionDirs();
  const byId = dirs.find((dir) => basename(dir) === wanted || basename(dir) === sessionId);
  if (byId !== undefined) {
    return byId;
  }
  // The directory name is not authoritative; the header id is. Scan as a fallback.
  return dirs.find((dir) => {
    const file = logFileOf(dir);
    if (file === undefined) {
      return false;
    }
    const header: any = readLog(file)[0];
    return header?.id === wanted;
  });
}

function findLatestSessionDir(projectDir: string): string | undefined {
  const candidates = sessionDirs()
    .map((dir) => ({ dir, file: logFileOf(dir) }))
    .filter((entry): entry is { dir: string; file: string } => entry.file !== undefined)
    .flatMap((entry) => {
      const header: any = readLog(entry.file)[0];
      return header?.cwd === projectDir
        ? [{ ...entry, created: Number(header.createdAt ?? 0) }]
        : [];
    })
    .sort((a, b) => b.created - a.created);
  return candidates[0]?.dir;
}

function usage(): void {
  console.error("usage: fetch-session-dsh.ts <session-id> | --project <dir> [--out <path>]");
}

function runCli(): void {
  const argv = process.argv.slice(2);
  let sessionId: string | undefined;
  let projectDir: string | undefined;
  let outPath: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--project") {
      projectDir = argv[i + 1];
      i += 1;
    } else if (arg === "--out") {
      outPath = argv[i + 1];
      i += 1;
    } else if (arg !== undefined && !arg.startsWith("-")) {
      sessionId = arg;
    }
  }

  if (sessionId === undefined && projectDir === undefined) {
    usage();
    process.exitCode = 1;
    return;
  }

  const sessionDir =
    sessionId !== undefined ? findSessionDir(sessionId) : findLatestSessionDir(projectDir ?? "");

  if (sessionDir === undefined) {
    console.error(
      `no DSH session found for ${sessionId !== undefined ? `id ${sessionId}` : `project ${projectDir}`}`,
    );
    process.exitCode = 1;
    return;
  }

  const transcript = transcriptForSession(sessionDir);
  if (outPath !== undefined) {
    writeJsonFile(outPath, transcript);
  } else {
    console.log(JSON.stringify(transcript, null, 2));
  }
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  runCli();
}
