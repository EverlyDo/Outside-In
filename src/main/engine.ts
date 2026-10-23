/**
 * Reaction engine (main process). Holds the live session, builds every prompt with
 * buildSystemPrompt, stages moments, runs the crisis check at every text point and logs to JSONL.
 */
import { createHash, randomUUID } from 'node:crypto';
import { buildSystemPrompt, DEFINITIONS_V1, type EmotionId } from '@shared/emotion-definitions';
import type { InterventionRequest, MomentResult, SessionDraft, StagedUtterance, TextCheckPoint, TextCheckResult } from '@shared/ipc';
import type { Conditions, Reflection, Round, Session, Utterance } from '@shared/state';
import { definitionItems } from './definition-items';
import type { Provider } from './llm';

/** How many emotions raise a bubble in one moment; the rest wait for Next. */
export const MOMENT_SIZE = 3;
/** Minimum gap between two bubbles in a moment, plus random jitter on top. */
export const BUBBLE_GAP_MS = 1200;
export const BUBBLE_JITTER_MS = 800;
/** Chance that a later line responds to an earlier emotion's line instead of only the event. */
export const REPLY_CHANCE = 0.5;

export interface EngineDeps {
  provider: Provider;
  conditions: Conditions;
  check: (point: TextCheckPoint, text: string) => TextCheckResult;
  log: { open(sessionId: string): string; write(type: string, data?: Record<string, unknown>): void };
  random?: () => number;
}

const fail = (error: string): MomentResult => ({ ok: false, crisis: false, utterances: [], roundComplete: false, error });
const CRISIS: MomentResult = { ok: false, crisis: true, utterances: [], roundComplete: false };

export class Engine {
  session: Session | null = null;
  private round: Round | null = null;
  private spoken = new Set<EmotionId>();
  private halted = false; // safety overlay open
  private paused = false;
  private readonly random: () => number;

  constructor(private readonly deps: EngineDeps) {
    this.random = deps.random ?? Math.random;
  }

  startSession(draft: SessionDraft): { session: Session; crisis: boolean } {
    const c = this.deps.conditions;
    const session: Session = {
      ...c,
      id: randomUUID(),
      participantId: randomUUID(),
      startedAt: new Date().toISOString(),
      userName: draft.userName,
      userAvatar: draft.userAvatar,
      selectedEmotions: draft.selectedEmotions.filter((e) => c.allowedEmotions.includes(e)),
      voices: draft.voices,
      rounds: [],
    };
    this.session = session;
    const logPath = this.deps.log.open(session.id);
    // participantId is logged; the chosen display name is not.
    this.deps.log.write('session_start', {
      sessionId: session.id,
      participantId: session.participantId,
      conditions: c,
      selectedEmotions: session.selectedEmotions,
      provider: this.deps.provider.name,
      model: this.deps.provider.model,
      logPath,
    });
    if (c.fixedNeutralSceneId) this.deps.log.write('scene_choice', { sceneId: c.fixedNeutralSceneId, fixedByResearcher: true });
    for (const v of draft.voices) {
      if (this.guard('bubble', v.bubbleText)) return { session, crisis: true };
      this.deps.log.write('bubble_text', { emotionId: v.emotionId, scenarioId: v.scenarioId, text: v.bubbleText });
    }
    return { session, crisis: false };
  }

  async submitEvent(text: string): Promise<MomentResult> {
    const s = this.session;
    if (!s) return fail('no session');
    if (this.halted) return fail('safety overlay is open');
    if (this.round && !this.isRoundComplete()) return fail('the current round has not finished');
    if (s.rounds.length >= s.maxRounds) return fail(`round limit (${s.maxRounds}) reached`);
    if (this.guard('event', text)) return CRISIS;

    this.round = { id: randomUUID(), index: s.rounds.length, eventText: text, utterances: [], interventions: [], reflection: null };
    s.rounds.push(this.round);
    this.spoken.clear();
    this.paused = false;
    this.deps.log.write('event_text', { roundId: this.round.id, roundIndex: this.round.index, text });
    return this.nextMoment();
  }

  /** Next moment: up to MOMENT_SIZE emotions that have not reacted yet; later ones may answer an earlier line. */
  async nextMoment(): Promise<MomentResult> {
    const r = this.round;
    if (!this.session || !r) return fail('no active round');
    if (this.halted) return fail('safety overlay is open');
    if (this.paused) return fail('paused');
    const waiting = shuffle(this.session.selectedEmotions.filter((e) => !this.spoken.has(e)), this.random);
    if (waiting.length === 0) return { ok: true, crisis: false, utterances: [], roundComplete: true };
    const earlier = r.utterances.filter((u) => u.speakerId !== 'user');
    const speakers = waiting.slice(0, MOMENT_SIZE).map((emotionId) => {
      const others = earlier.filter((u) => u.speakerId !== emotionId);
      const replyTo = others.length && this.random() < REPLY_CHANCE ? others[Math.floor(this.random() * others.length)] : undefined;
      return { emotionId, replyTo };
    });
    return this.moment(speakers);
  }

  async intervene(req: InterventionRequest): Promise<MomentResult> {
    const r = this.round;
    if (!this.session || !r) return fail('no active round');
    if (this.halted) return fail('safety overlay is open');
    const base = { id: randomUUID(), at: new Date().toISOString() };
    if (req.kind === 'pause' || req.kind === 'resume') {
      this.paused = req.kind === 'pause';
      r.interventions.push({ ...base, kind: req.kind });
      this.deps.log.write(req.kind, { roundId: r.id });
      return { ok: true, crisis: false, utterances: [], roundComplete: this.isRoundComplete() };
    }
    if (this.paused) return fail('paused');
    if (this.guard('intervention', req.text)) return CRISIS;
    const target = req.kind === 'ask_one' ? req.targetEmotionId : undefined;
    r.interventions.push({ ...base, kind: req.kind, targetEmotionId: target, text: req.text });
    this.deps.log.write('intervention', { roundId: r.id, kind: req.kind, targetEmotionId: target ?? null, text: req.text });
    const userLine: Utterance = {
      ...base,
      speakerId: 'user',
      text: req.text,
      inReplyTo: null,
      model: null,
      systemPromptHash: null,
    };
    r.utterances.push(userLine);
    const who = target ? [target] : shuffle(this.session.selectedEmotions, this.random);
    const result = await this.moment(who.map((emotionId) => ({ emotionId, userLine })));
    if (result.crisis) return result;
    return { ...result, utterances: [{ utterance: userLine, delayMs: 0 }, ...result.utterances] };
  }

  submitReflection(reflection: Reflection): { crisis: boolean } {
    const r = this.round;
    for (const text of [reflection.thirdPersonSentence, reflection.keptLine]) if (text && this.guard('reflection', text)) return { crisis: true };
    if (r) r.reflection = reflection;
    this.deps.log.write('reflection', { roundId: r?.id ?? null, ...reflection });
    this.deps.log.write('round_end', { roundId: r?.id ?? null });
    return { crisis: false };
  }

  closeSafety(): void {
    if (!this.halted) return;
    this.halted = false;
    // Movement stays stopped after a crisis; the user resumes on purpose.
    if (this.round) this.paused = true;
    this.deps.log.write('safety_closed', { roundId: this.round?.id ?? null });
  }

  /** Generate one moment. Reactions run in parallel; each is checked before it is kept. */
  private async moment(speakers: { emotionId: EmotionId; replyTo?: Utterance; userLine?: Utterance }[]): Promise<MomentResult> {
    const s = this.session!;
    const r = this.round!;
    const results = await Promise.all(
      speakers.map(async ({ emotionId, replyTo, userLine }) => {
        const def = DEFINITIONS_V1[emotionId];
        const voice = s.personalizationEnabled ? s.voices.find((v) => v.emotionId === emotionId) : undefined;
        const systemPrompt = buildSystemPrompt(def, voice);
        try {
          const out = await this.deps.provider.react({
            emotionId,
            systemPrompt,
            eventText: r.eventText,
            replyTo: replyTo && { speaker: replyTo.speakerId === 'user' ? 'user' : DEFINITIONS_V1[replyTo.speakerId].displayName, text: replyTo.text },
            userLine: userLine?.text,
            allowedItems: definitionItems(def),
          });
          const u: Utterance = {
            id: randomUUID(),
            at: new Date().toISOString(),
            speakerId: emotionId,
            text: out.text,
            definitionItem: out.definitionItem ?? undefined,
            definitionVersion: s.definitionVersion,
            inReplyTo: replyTo?.id ?? userLine?.id ?? null,
            model: this.deps.provider.model,
            systemPromptHash: createHash('sha256').update(systemPrompt).digest('hex'),
          };
          return u;
        } catch (err) {
          this.deps.log.write('reaction_error', { roundId: r.id, emotionId, model: this.deps.provider.model, error: String(err) });
          return null;
        }
      }),
    );
    // Safety may have been triggered elsewhere while the calls were running.
    if (this.halted) return CRISIS;
    const lines = results.filter((u): u is Utterance => u !== null);
    for (const u of lines) if (this.guard('reaction', u.text, { emotionId: u.speakerId })) return CRISIS;

    const delays = stagger(lines.length, this.random);
    const staged: StagedUtterance[] = lines.map((u, i) => ({ utterance: u, delayMs: delays[i] }));
    for (const u of lines) {
      r.utterances.push(u);
      this.spoken.add(u.speakerId as EmotionId);
      this.deps.log.write('reaction', { roundId: r.id, ...u });
    }
    if (lines.length === 0 && speakers.length > 0) return fail('no emotion could react (see reaction_error in the log)');
    return { ok: true, crisis: false, utterances: staged, roundComplete: this.isRoundComplete() };
  }

  private isRoundComplete(): boolean {
    return !!this.session && this.session.selectedEmotions.every((e) => this.spoken.has(e));
  }

  /** Run the crisis check; on a signal stop everything and log it. Returns true when flagged. */
  private guard(point: TextCheckPoint, text: string, extra: Record<string, unknown> = {}): boolean {
    const res = this.deps.check(point, text);
    if (!res.crisis) return false;
    this.halted = true;
    // The flagged text itself is not written to the log.
    this.deps.log.write('crisis_detected', { point, detector: res.detector, roundId: this.round?.id ?? null, ...extra });
    return true;
  }
}

function shuffle<T>(xs: T[], random: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Rising times for n bubbles: no fixed order, at least BUBBLE_GAP_MS apart. */
export function stagger(n: number, random: () => number): number[] {
  let t = 0;
  return Array.from({ length: n }, (_, i) => (t += (i === 0 ? 300 : BUBBLE_GAP_MS) + Math.floor(random() * BUBBLE_JITTER_MS)));
}
