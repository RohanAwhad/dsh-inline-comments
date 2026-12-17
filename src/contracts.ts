import type { ComponentType } from 'react';
import type { DraftState, Occurrence, Span } from './comments.ts';

// Structural faces of the installed DSH public contracts; no Client package is imported at runtime.
export interface Reference { source: string; ref: string; label: string; clipboardText: string }
export interface SessionInput {
  state: { getSnapshot(): DraftState };
  insertReference(reference: Reference, span: Span): boolean;
  focus(): void;
}
export interface SessionScope { get(name: 'conversation'): { input: { for(scope: SessionScope): SessionInput } } | undefined }
export interface Translate { (key: string, args?: Record<string, string | number>): string }
export interface ChatNode {
  kind: string;
  data: { status: string; finalNode?: { seq: number; messageId?: string } };
}
export interface DockProps {
  sessionId: string;
  t: Translate;
  useInput: <T>(selector: (state: DraftState) => T) => T;
  inputActions: { insertText(text: string, span: Span): boolean };
  useChat: <T>(selector: (state: { nodes: { get(key: string): ChatNode | undefined } }) => T) => T;
}
export interface PluginContext {
  effect(callback: () => (() => void), label?: string): void;
  sessions: {
    scope(sessionId: string): SessionScope | undefined;
    readonly list?: { getSnapshot(): { readonly byId: Readonly<Record<string, { readonly cwd?: string } | undefined>> } };
  };
  slots: {
    inject(name: string, callback: () => (() => void)): void;
    register<P>(options: { name: string; id: string; order?: number; locale?: string }, component: ComponentType<P>): () => void;
  };
  locale: {
    register(namespace: string, dictionaries: Record<string, Record<string, string>>): () => void;
    bind(namespace: string): Translate;
  };
  inputTriggers: {
    registerSource(source: {
      name: string;
      trigger: '@';
      candidates(): Promise<never[]>;
      onPick(): undefined;
      codec: { clipboardText(ref: string): string; serialize(ref: string, signal: AbortSignal): Promise<string> };
      openReference(session: { sessionId: string }, reference: { ref: string }): boolean;
    }): () => void;
  };
}
export type CommentTarget = Pick<Occurrence, 'occurrenceId' | 'ref'>;
