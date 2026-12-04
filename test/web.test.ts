import { describe, expect, it } from 'vitest';
import { createLocalApi } from '../src/web/local-api';

describe('web demo api (in-browser orchestrator)', () => {
  it('runs a conversation through the same OutsideInApi the renderer uses', async () => {
    const api = createLocalApi();
    expect(await api.getAppInfo()).toMatchObject({ platform: 'web', provider: 'mock' });
    const { session } = await api.startSession({ userAvatar: 'user1', researchConsent: true });
    expect((await api.submitEvent('회의에서 의견을 냈는데 다들 조용했어.')).ok).toBe(true);
    const first = await api.step();
    expect(first.ok).toBe(true);
    expect(first.message?.text).toMatch(/[가-힣]/);
    const asked = await api.askEmotion({ emotion: 'joy', text: '기쁨, 너는 어떻게 생각해?', lastShownId: first.message!.id });
    expect(asked.ok).toBe(true);
    expect((await api.step()).message?.speaker).toBe('joy');
    expect((await api.getAppInfo()).logPath).toBe(`memory://session-${session.id}.jsonl`);
    expect(await api.exportLog()).toContain('"type":"ask_emotion"');
  });
});
