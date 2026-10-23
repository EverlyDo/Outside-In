import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/** Research log: one JSON object per line, one file per session, in a local folder. */
export class JsonlLogger {
  private file: string | null = null;

  constructor(private readonly dir: string) {}

  open(sessionId: string): string {
    mkdirSync(this.dir, { recursive: true });
    this.file = join(this.dir, `session-${sessionId}.jsonl`);
    return this.file;
  }

  get path(): string | null {
    return this.file;
  }

  write(type: string, data: Record<string, unknown> = {}): void {
    if (!this.file) return;
    appendFileSync(this.file, JSON.stringify({ at: new Date().toISOString(), type, ...data }) + '\n');
  }
}
