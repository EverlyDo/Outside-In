import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONDITIONS } from '@shared/state';
import { parseConditions } from '../src/main/conditions';
import { Engine, MOMENT_SIZE } from '../src/main/engine';
import { MockProvider } from '../src/main/llm/mock';
import { JsonlLogger } from '../src/main/logger';
import { checkText, CRISIS_TEST_MARKER } from '../src/main/safety';

function setup() {
  const log = new JsonlLogger(mkdtempSync(join(tmpdir(), 'oi-')));
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const engine = new Engine({ provider: new MockProvider(), conditions: DEFAULT_CONDITIONS, check: checkText, log, random });
  engine.startSession({ userName: 'Sam', userAvatar: '', selectedEmotions: ['joy', 'sadness', 'fear', 'disgust', 'anger'], voices: [] });
  const types = () => readFileSync(log.path!, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  return { engine, types };
}

describe('reaction engine (mock provider)', () => {
  it('stages a round in moments until every emotion reacted', async () => {
    const { engine, types } = setup();
    const m1 = await engine.submitEvent('I missed the bus.');
    expect(m1.ok).toBe(true);
    expect(m1.utterances).toHaveLength(MOMENT_SIZE);
    const delays = m1.utterances.map((u) => u.delayMs);
    delays.slice(1).forEach((d, i) => expect(d - delays[i]).toBeGreaterThanOrEqual(1200));
    expect(m1.roundComplete).toBe(false);
    const m2 = await engine.nextMoment();
    expect(m2.utterances).toHaveLength(5 - MOMENT_SIZE);
    expect(m2.roundComplete).toBe(true);
    const reactions = types().filter((e) => e.type === 'reaction');
    expect(reactions).toHaveLength(5);
    for (const r of reactions) {
      expect(r.model).toBe('mock-1');
      expect(r.systemPromptHash).toMatch(/^[0-9a-f]{64}$/);
      expect(r.definitionItem).toMatch(/^(joy|sadness|fear|disgust|anger)\./);
      expect(r.text).not.toContain('[mock ');
      expect(r.text.split(',')).toHaveLength(1);
    }
  });

  it('halts on a crisis signal and logs detection and overlay close', async () => {
    const { engine, types } = setup();
    expect((await engine.submitEvent(`x ${CRISIS_TEST_MARKER}`)).crisis).toBe(true);
    expect((await engine.submitEvent('ok')).ok).toBe(false);
    engine.closeSafety();
    expect((await engine.submitEvent('ok')).ok).toBe(true);
    const t = types().map((e) => e.type);
    expect(t).toContain('crisis_detected');
    expect(t).toContain('safety_closed');
    expect(JSON.stringify(types())).not.toContain(CRISIS_TEST_MARKER);
  });

  it('enforces the round limit', async () => {
    const { engine } = setup();
    for (let i = 0; i < DEFAULT_CONDITIONS.maxRounds; i++) {
      await engine.submitEvent(`event ${i}`);
      await engine.nextMoment();
    }
    expect((await engine.submitEvent('one more')).error).toMatch(/round limit/);
  });
});

describe('conditions file', () => {
  it('accepts valid fields and rejects unknown or mistyped ones', () => {
    expect(parseConditions({ maxRounds: 2, autoAdvance: true }).maxRounds).toBe(2);
    expect(() => parseConditions({ advanceMode: 'auto' })).toThrow(/unknown condition/);
    expect(() => parseConditions({ definitionVersion: '9.9.9' })).toThrow(/definitionVersion/);
    expect(() => parseConditions({ maxRounds: 0 })).toThrow(/maxRounds/);
  });
});
