/**
 * Web demo backend: the same Orchestrator, mock provider and safety stub as the desktop main process,
 * running in the browser behind the same OutsideInApi the renderer uses.
 * No keys and no network: the mock is the only provider here. The real-model web build goes through a server.
 */
import { PROMPT_VERSION } from '@shared/agents';
import type { OutsideInApi } from '@shared/ipc';
import { DEFAULT_CONDITIONS } from '@shared/state';
import { MockProvider } from '../main/llm/mock';
import { Orchestrator, type ResearchLog } from '../main/orchestrator';
import { checkText } from '../main/safety';

/** Research log kept in memory for the tab's lifetime; the demo never stores participant text. */
export class MemoryLogger implements ResearchLog {
  lines: string[] = [];
  private sessionId: string | null = null;

  open(sessionId: string): string {
    this.sessionId = sessionId;
    this.lines = [];
    return this.path!;
  }

  close(): void {
    this.sessionId = null;
    this.lines = [];
  }

  get path(): string | null {
    return this.sessionId && `memory://session-${this.sessionId}.jsonl`;
  }

  write(type: string, data: Record<string, unknown> = {}): void {
    if (!this.sessionId) return;
    this.lines.push(JSON.stringify({ at: new Date().toISOString(), type, ...data }));
  }

  read(): string {
    return this.lines.length ? this.lines.join('\n') + '\n' : '';
  }
}

export function createLocalApi(): OutsideInApi {
  const provider = new MockProvider();
  const conditions = { ...DEFAULT_CONDITIONS };
  const logger = new MemoryLogger();
  let orchestrator: Orchestrator | null = null;
  const live = () => {
    if (!orchestrator) throw new Error('no session started');
    return orchestrator;
  };

  return {
    getAppInfo: async () => ({
      promptVersion: PROMPT_VERSION,
      platform: 'web',
      provider: provider.name,
      model: provider.model,
      logPath: logger.path,
      conditions,
      providerNote: 'Web demo: offline mock responses, no model calls.',
    }),
    startSession: async (draft) => {
      orchestrator = new Orchestrator({ provider, conditions, check: checkText, log: logger });
      return orchestrator.startSession(draft);
    },
    submitEvent: async (text) => live().submitEvent(text),
    step: () => live().step(),
    intervene: async (req) => live().intervene(req),
    answer: async (req) => live().answer(req),
    skipQuestion: async (req) => live().skipQuestion(req),
    askEmotion: async (req) => live().askEmotion(req),
    feedback: async (req) => live().feedback(req),
    setPaused: async (paused) => live().setPaused(paused),
    setReflecting: async (open) => live().setReflecting(open),
    saveReflection: async (r) => live().saveReflection(r),
    endSession: async () => live().endSession(),
    closeSafety: async () => live().closeSafety(),
    exportLog: async () => live().exportLog(),
  };
}
