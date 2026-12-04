import { describe, expect, it } from 'vitest';
import { DEFAULT_CONDITIONS, type Message } from '@shared/state';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConditions, parseConditions } from '../src/main/conditions';
import { MockProvider, extractStance } from '../src/main/llm/mock';
import type { Provider } from '../src/main/llm/provider';
import { Orchestrator, similarity, type ResearchLog } from '../src/main/orchestrator';
import { checkText, CRISIS_TEST_MARKER } from '../src/main/safety';

class TestLog implements ResearchLog {
  lines: { type: string; [k: string]: unknown }[] = [];
  path: string | null = null;
  open(id: string) {
    this.path = `mem://${id}`;
    return this.path;
  }
  close() {
    this.path = null;
  }
  write(type: string, data: Record<string, unknown> = {}) {
    if (this.path) this.lines.push({ type, ...data });
  }
  read() {
    return this.lines.map((l) => JSON.stringify(l)).join('\n');
  }
  types() {
    return this.lines.map((l) => l.type);
  }
}

const MEETING = 'I shared an idea during a meeting, and everyone went quiet. I think I ruined the atmosphere.';

function setup(provider: Provider = new MockProvider(), consent = true, conditions = DEFAULT_CONDITIONS) {
  const log = new TestLog();
  const o = new Orchestrator({ provider, conditions, check: checkText, log });
  o.startSession({ userAvatar: 'user1', researchConsent: consent });
  return { o, log };
}

async function steps(o: Orchestrator, n: number): Promise<Message[]> {
  const out: Message[] = [];
  for (let i = 0; i < n; i++) {
    const r = await o.step();
    if (!r.ok || !r.message) break;
    out.push(r.message);
  }
  return out;
}

describe('spec §11 demo scenario (mock provider)', () => {
  it('runs from the meeting event to reflection with dynamic participation', async () => {
    const { o, log } = setup();
    expect(o.submitEvent(MEETING).ok).toBe(true);

    // 2. Fear and Sadness offer different readings; the others observe.
    const opening = await steps(o, DEFAULT_CONDITIONS.firstQuestionAfter);
    expect(opening).toHaveLength(2);
    expect(new Set(opening.map((m) => m.speaker))).toEqual(new Set(['fear', 'sadness']));
    expect(o.view().activeEmotions.sort()).toEqual(['fear', 'sadness']);
    expect(opening[1].speaker).not.toBe(opening[0].speaker); // no fixed round-robin of all five

    // 3. After the opening lines an emotion asks the user, and the dialogue waits.
    const [ask] = await steps(o, 1);
    expect(ask.action).toBe('ask');
    expect(ask.target).toBe('user');
    expect(o.view().pendingQuestionId).toBe(ask.id);
    expect((await o.step()).ok).toBe(false);

    const ans = o.answer({ questionId: ask.id, text: 'I hoped someone would at least say something. Nobody said anything.' });
    expect(ans.ok).toBe(true);
    const afterAnswer = await steps(o, 2);
    expect(afterAnswer[0].speaker).toBe(ask.speaker); // the asker responds first
    expect(o.view().activeEmotions).toContain('anger'); // "at least" brought Anger in

    // 4–5. Wait! with new context: unseen lines are discarded and the emotions respond to it.
    const prefetched = await steps(o, 1);
    const lastSeen = afterAnswer[afterAnswer.length - 1].id;
    const w = o.intervene({ text: 'Actually, the meeting was almost over.', lastShownId: lastSeen });
    expect(w.discarded).toEqual([prefetched[0].id]);
    expect(o.session!.context.conversationHistory.some((m) => m.id === prefetched[0].id)).toBe(false);
    const afterWait = await steps(o, 2);
    expect(afterWait[0].target).toBe('user');
    expect(afterWait.map((m) => m.text).join(' ')).toMatch(/quiet|interest/);

    // 6–7. First time speaking up: Joy joins the conversation.
    o.intervene({ text: 'Actually, this was my first time speaking up in a meeting.', lastShownId: afterWait[1].id });
    expect(o.view().activeEmotions).not.toContain('joy');
    const [joy] = await steps(o, 1);
    expect(joy.speaker).toBe('joy');
    expect(joy.text).toMatch(/first time/i);
    expect(o.view().activeEmotions).toContain('joy');

    // 8–9. The user rejects Anger's reading: Anger acknowledges and steps back; Fear follows the endorsed worry.
    await steps(o, 1);
    o.intervene({ text: "I wasn't angry. I was mostly worried that they would judge me.", lastShownId: o.session!.context.conversationHistory.at(-1)!.id });
    const [ack, fear] = await steps(o, 2);
    expect(ack.speaker).toBe('anger');
    expect(ack.text).toMatch(/weren't angry|step back/);
    expect(fear.speaker).toBe('fear');
    expect(o.view().activeEmotions).not.toContain('anger');
    const ctx = o.session!.context;
    expect(ctx.rejectedInterpretations.some((r) => r.startsWith('Anger:'))).toBe(true);
    expect(ctx.endorsedInterpretations.some((r) => r.startsWith('Fear:'))).toBe(true);
    // Anger stays out afterwards.
    const later = await steps(o, 3);
    expect(later.every((m) => m.speaker !== 'anger')).toBe(true);

    // 10. Reflection.
    expect(o.view().suggestReflection).toBe(true);
    o.setReflecting(true);
    expect(o.saveReflection({ recognizedEmotions: 'Fear', influence: 'I read silence as disapproval.', currentUnderstanding: 'The meeting was ending.' }).ok).toBe(true);
    o.endSession();

    const t = log.types();
    for (const k of ['session_start', 'event', 'agent_turn', 'activation_change', 'user_answer', 'user_intervention', 'turns_discarded', 'reflection_suggested', 'reflection', 'session_end']) {
      expect(t, k).toContain(k);
    }
    const turn = log.lines.find((l) => l.type === 'agent_turn') as unknown as { message: Message; decision: unknown };
    expect(turn.message.systemPromptHash).toMatch(/^[0-9a-f]{64}$/);
    expect(turn.decision).toBeTruthy();
  });

  it('works in Korean too', async () => {
    const { o } = setup();
    o.submitEvent('회의에서 아이디어를 냈는데 다들 조용해졌어. 내가 분위기를 망친 것 같아.');
    const lines = await steps(o, 3);
    expect(lines.every((m) => /[가-힣]/.test(m.text))).toBe(true);
    expect(new Set(lines.map((m) => m.speaker))).toEqual(new Set(['fear', 'sadness']));
  });
});

describe('user controls', () => {
  it('Ask an Emotion: any emotion, even an observing one, answers next', async () => {
    const { o } = setup();
    o.submitEvent(MEETING);
    const [first] = await steps(o, 1);
    const r = o.askEmotion({ emotion: 'joy', text: 'Joy, how do you see this situation?', lastShownId: first.id });
    expect(r.ok).toBe(true);
    const [answer] = await steps(o, 1);
    expect(answer.speaker).toBe('joy');
    expect(answer.target).toBe('user');
  });

  it('Skip leaves the question unanswered and is not asked again right away', async () => {
    const { o, log } = setup();
    o.submitEvent(MEETING);
    const msgs = await steps(o, 3);
    const ask = msgs[2];
    expect(ask.action).toBe('ask');
    o.skipQuestion({ questionId: ask.id, mode: 'skip' });
    const [next] = await steps(o, 1);
    expect(next.action).not.toBe('ask');
    expect(log.lines.find((l) => l.type === 'question_skipped')).toMatchObject({ mode: 'skip' });
  });

  it('rejecting a line withdraws it and the emotion lets it go', async () => {
    const { o } = setup();
    o.submitEvent(MEETING);
    const [fear, other] = await steps(o, 2);
    const r = o.feedback({ messageId: fear.id, reaction: 'reject', lastShownId: fear.id });
    expect(r.discarded).toEqual([other.id]);
    expect(o.session!.context.rejectedInterpretations[0]).toContain(fear.text);
    const [letGo] = await steps(o, 1);
    expect(letGo.speaker).toBe('fear');
    expect(letGo.target).toBe('user');
  });

  it('pause blocks new lines until resumed', async () => {
    const { o } = setup();
    o.submitEvent(MEETING);
    o.setPaused(true);
    expect((await o.step()).error).toBe('paused');
    o.setPaused(false);
    expect((await o.step()).ok).toBe(true);
  });

  it('drops a line that was being generated when the user stepped in', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const mock = new MockProvider();
    const slow: Provider = { name: 'slow', model: 'slow', direct: async (r) => (await gate, mock.direct(r)), speak: (r) => mock.speak(r) };
    const { o } = setup(slow);
    o.submitEvent(MEETING);
    const pending = o.step();
    await new Promise((r) => setTimeout(r, 0)); // generation has started
    o.intervene({ text: 'Actually, the meeting was almost over.', lastShownId: null });
    release();
    expect((await pending).stale).toBe(true);
    expect(o.session!.context.conversationHistory.filter((m) => m.speaker !== 'user')).toHaveLength(0);
  });

  it('falls back to the rule-based director when the model director fails', async () => {
    const mock = new MockProvider();
    const broken: Provider = { name: 'broken', model: 'x', direct: async () => Promise.reject(new Error('boom')), speak: (r) => mock.speak(r) };
    const { o, log } = setup(broken);
    o.submitEvent(MEETING);
    expect((await o.step()).ok).toBe(true);
    expect(log.types()).toContain('director_error');
  });
});

describe('rules on any director', () => {
  it('enforces the speaker limit, allowed emotions and the first question', async () => {
    const mock = new MockProvider();
    // A director that always picks Disgust sharing with everyone, and lists all five as active.
    const stubborn: Provider = {
      name: 'stubborn',
      model: 'x',
      direct: async (r) => ({ ...(await mock.direct(r)), speaker: 'disgust', action: 'share', target: 'all', activeEmotions: ['joy', 'sadness', 'fear', 'disgust', 'anger'] }),
      speak: async (r) => ({ text: `line ${Math.random()}` }),
    };
    const { o } = setup(stubborn);
    o.submitEvent(MEETING);
    const [a] = await steps(o, 1);
    expect(o.view().activeEmotions.length).toBeLessThanOrEqual(DEFAULT_CONDITIONS.maxInitialActive);
    const [b, c] = await steps(o, 2);
    expect([a.action, b.action]).toEqual(['share', 'share']);
    expect(c.action).toBe('ask'); // first question after two lines

    // With questions out of the way, no emotion speaks more than three times in a row.
    const late = setup(stubborn, true, { ...DEFAULT_CONDITIONS, firstQuestionAfter: 20, maxAgentTurnsWithoutUser: 20 });
    late.o.submitEvent(MEETING);
    const run = await steps(late.o, 4);
    expect(run.slice(0, 3).every((m) => m.speaker === 'disgust')).toBe(true);
    expect(run[3].speaker).not.toBe('disgust');
  });

  it('turns a repeated line into a question', async () => {
    const mock = new MockProvider();
    const parrot: Provider = { name: 'parrot', model: 'x', direct: (r) => mock.direct(r), speak: async (r) => ({ text: r.action === 'ask' ? 'What were you hoping for?' : 'What if they thought our idea was terrible?' }) };
    const { o, log } = setup(parrot);
    o.submitEvent(MEETING);
    const [, second] = await steps(o, 2);
    expect(second.action).toBe('ask');
    expect(log.types()).toContain('repetition_detected');
  });
});

describe('safety and consent', () => {
  it('halts on a crisis signal and logs it without the text', async () => {
    const { o, log } = setup();
    expect(o.submitEvent(`x ${CRISIS_TEST_MARKER}`).crisis).toBe(true);
    expect(o.submitEvent(MEETING).ok).toBe(false);
    o.closeSafety();
    expect(o.submitEvent(MEETING).ok).toBe(true);
    expect(log.types()).toContain('crisis_detected');
    expect(log.read()).not.toContain(CRISIS_TEST_MARKER);
  });

  it('writes nothing without research consent', async () => {
    const { o, log } = setup(new MockProvider(), false);
    o.submitEvent(MEETING);
    await steps(o, 2);
    expect(log.lines).toHaveLength(0);
    expect(o.exportLog()).toBe('');
  });
});

describe('helpers', () => {
  it('reads endorsement and rejection only from what the user said', () => {
    const s = extractStance("I wasn't angry. I was mostly worried that they would judge me.");
    expect(s.rejected).toHaveLength(1);
    expect(s.rejected[0]).toMatch(/^Anger:/);
    expect(s.endorsed[0]).toMatch(/^Fear:/);
    expect(extractStance('화난 건 아니야. 그냥 걱정됐어.').rejected[0]).toMatch(/^Anger:/);
    const hedged = extractStance("I don't think I was angry. I was mostly worried that they would judge me.");
    expect(hedged.rejected[0]).toMatch(/^Anger:/);
    expect(hedged.endorsed[0]).toMatch(/^Fear:/);
    expect(extractStance('The meeting was almost over.')).toEqual({ endorsed: [], rejected: [] });
  });

  it('measures similarity', () => {
    expect(similarity('What if they thought our idea was terrible?', 'What if they thought our idea was terrible?')).toBe(1);
    expect(similarity('I was hoping someone would show interest.', 'Wait, was this actually fair to us?')).toBeLessThan(0.3);
  });

  it('validates the conditions file', () => {
    expect(parseConditions({ firstQuestionAfter: 2 }).firstQuestionAfter).toBe(2);
    expect(() => parseConditions({ advanceMode: 'auto' })).toThrow(/unknown condition/);
    expect(() => parseConditions({ maxInitialActive: 4 })).toThrow(/at most 3/);
    expect(() => parseConditions({ allowedEmotions: ['joy', 'pride'] })).toThrow(/allowedEmotions/);
  });

  it('migrates a conditions file from the previous version and keeps a backup', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oi-cond-'));
    const file = join(dir, 'conditions.json');
    const old = { definitionVersion: '1.2.0', personalizationEnabled: true, maxRounds: 3, autoAdvance: false, showEvidenceChips: false, fixedNeutralSceneId: null, allowedEmotions: ['joy', 'fear'] };
    writeFileSync(file, JSON.stringify(old));
    const c = loadConditions(file);
    expect(c.allowedEmotions).toEqual(['joy', 'fear']);
    expect(c.firstQuestionAfter).toBe(DEFAULT_CONDITIONS.firstQuestionAfter);
    expect(JSON.parse(readFileSync(file, 'utf8'))).not.toHaveProperty('maxRounds');
    expect(existsSync(join(dir, 'conditions.v1-backup.json'))).toBe(true);
    // Unknown fields that are not from the old format still stop the app.
    writeFileSync(file, JSON.stringify({ maxRounds: 3, typo: 1 }));
    expect(() => loadConditions(file)).toThrow(/unknown condition "typo"/);
  });
});
