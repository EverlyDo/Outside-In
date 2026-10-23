import { ClaudeProvider } from './claude';
import { MockProvider } from './mock';
import type { Provider } from './provider';

/**
 * OUTSIDE_IN_PROVIDER = claude | mock | local. Default: claude when ANTHROPIC_API_KEY is set, else mock.
 * 'local' is the seam for a local model (open decision); until it exists it falls back to mock.
 */
export function selectProvider(env: NodeJS.ProcessEnv = process.env): { provider: Provider; note: string | null } {
  const key = env.ANTHROPIC_API_KEY;
  const wanted = env.OUTSIDE_IN_PROVIDER ?? (key ? 'claude' : 'mock');
  if (wanted === 'claude' && key) return { provider: new ClaudeProvider(key), note: null };
  if (wanted === 'claude') return { provider: new MockProvider(), note: 'claude requested but ANTHROPIC_API_KEY is not set; using mock' };
  if (wanted === 'local') return { provider: new MockProvider(), note: 'local provider not built yet; using mock' };
  return { provider: new MockProvider(), note: null };
}

export type { Provider } from './provider';
