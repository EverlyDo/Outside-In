import { describe, expect, it } from 'vitest';
import { selectProvider } from '../src/main/llm';

describe('LLM provider selection', () => {
  it('uses the offline mock by default without an API key', () => {
    const selected = selectProvider({});

    expect(selected.provider.name).toBe('mock');
    expect(selected.note).toBeNull();
  });

  it('selects OpenAI when its API key is present', () => {
    const selected = selectProvider({ OPENAI_API_KEY: 'test-key' });

    expect(selected.provider.name).toBe('openai');
    expect(selected.provider.model).toBe(process.env.OUTSIDE_IN_MODEL || 'gpt-4o-mini');
    expect(selected.note).toBeNull();
  });

  it('falls back to the mock with a warning when OpenAI is explicitly requested without a key', () => {
    const selected = selectProvider({ OUTSIDE_IN_PROVIDER: 'openai' });

    expect(selected.provider.name).toBe('mock');
    expect(selected.note).toContain('OPENAI_API_KEY is not set');
  });
});
