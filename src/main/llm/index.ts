import { OpenAIProvider } from './openai';
import { MockProvider } from './mock';
import type { Provider } from './provider';

/**
 * OUTSIDE_IN_PROVIDER = openai | mock | local. Default: OpenAI when OPENAI_API_KEY is set, else mock.
 * 'local' is not implemented yet and continues to use the deterministic mock.
 */
export function selectProvider(env: NodeJS.ProcessEnv = process.env): { provider: Provider; note: string | null } {
  const key = env.OPENAI_API_KEY;
  const wanted = env.OUTSIDE_IN_PROVIDER ?? (key ? 'openai' : 'mock');
  if (wanted === 'openai' && key) return { provider: new OpenAIProvider(key), note: null };
  if (wanted === 'openai') return { provider: new MockProvider(), note: 'openai requested but OPENAI_API_KEY is not set; using mock' };
  if (wanted === 'local') return { provider: new MockProvider(), note: 'local provider not built yet; using mock' };
  if (wanted !== 'mock') return { provider: new MockProvider(), note: `unknown provider "${wanted}"; using mock` };
  return { provider: new MockProvider(), note: null };
}

export type { Provider } from './provider';
