"""Fingerprint this execution tree without adding or changing files."""

import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]


def git(*args: str) -> bytes:
    return subprocess.check_output(["git", *args], cwd=ROOT)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


assert Path(git("rev-parse", "--show-toplevel").decode().strip()) == ROOT
untracked = [p for p in git("ls-files", "--others", "--exclude-standard", "-z").split(b"\0") if p]
print(json.dumps({
    "worktree": str(ROOT),
    "branch": git("branch", "--show-current").decode().strip(),
    "head": git("rev-parse", "HEAD").decode().strip(),
    "state_sha256": digest((ROOT / ".hai/state.yaml").read_bytes()),
    "spec_sha256": digest((ROOT / "spec.md").read_bytes()),
    "staged_diff_sha256": digest(git("diff", "--cached", "--binary", "--no-ext-diff")),
    "unstaged_diff_sha256": digest(git("diff", "--binary", "--no-ext-diff")),
    "untracked": {p.decode(): {"mode": oct((ROOT / p.decode()).stat().st_mode & 0o7777), "sha256": digest((ROOT / p.decode()).read_bytes())} for p in sorted(untracked)},
}, indent=2))
