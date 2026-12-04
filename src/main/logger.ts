import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ResearchLog } from './orchestrator';

/** Research log: one JSON object per line, one file per session, in a local folder. */
export class JsonlLogger implements ResearchLog {
  private file: string | null = null;

  constructor(private readonly dir: string) {}

  open(sessionId: string): string {
    mkdirSync(this.dir, { recursive: true });
    this.file = join(this.dir, `session-${sessionId}.jsonl`);
    return this.file;
  }

  /** Stop writing (the next session did not consent). */
  close(): void {
    this.file = null;
  }

  get path(): string | null {
    return this.file;
  }

  write(type: string, data: Record<string, unknown> = {}): void {
    if (!this.file) return;
    appendFileSync(this.file, JSON.stringify({ at: new Date().toISOString(), type, ...data }) + '\n');
  }

  read(): string {
    return this.file && existsSync(this.file) ? readFileSync(this.file, 'utf8') : '';
  }
}
