/**
 * Conversation orchestrator (System Specification §6). Runs in main, or in the browser for the web demo.
 *
 * Every step: the director decides who speaks next, to whom, and what kind of move it is; the engine enforces the
 * conversation rules (§6.3) on that decision; the chosen emotion writes its line with its own system prompt.
 * User input (Wait!, answers, Ask an Emotion, feedback) updates the shared context, bumps the epoch so lines that are
 * still being generated are dropped, and discards generated lines the user has not seen yet (§5.2).
 */
import { agentSystemPrompt, AGENTS, directorSystemPrompt, PROMPT_VERSION } from '@shared/agents';
import type { EmotionId } from '@shared/emotion-definitions';
import type {
  AnswerRequest,
  AskEmotionRequest,
  ConversationView,
  FeedbackRequest,
  InterveneRequest,
  SessionDraft,
  SkipRequest,
  StepResult,
  TextCheckPoint,
  TextCheckResult,
  UserInputResult,
} from '@shared/ipc';
import {
  emptyContext,
  type Conditions,
  type Feedback,
  type Message,
  type Reflection,
  type Session,
  type Target,
} from '@shared/state';
import { mockDirect } from './llm/mock';
import {
  detectLanguage,
  type DirectorConstraints,
  type DirectorDecision,
  type DirectorRequest,
  type Provider,
  type Trigger,
} from './llm/provider';

export interface ResearchLog {
  open(sessionId: string): string;
  close(): void;
  write(type: string, data?: Record<string, unknown>): void;
  read(): string;
  readonly path: string | null;
}

export interface OrchestratorDeps {
  provider: Provider;
  conditions: Conditions;
  check: (point: TextCheckPoint, text: string) => TextCheckResult;
  log: ResearchLog;
}

/** Two lines this similar (word or character-pair overlap) count as a repetition. */
export const REPEAT_THRESHOLD = 0.6;
const REPEAT_WINDOW = 8;

// Web Crypto, not node:crypto, so the orchestrator also runs in the browser.
const uuid = () => globalThis.crypto.randomUUID();
const now = () => new Date().toISOString();
async function sha256Hex(text: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const fail = (error: string) => ({ ok: false, crisis: false, error });
const CRISIS = { ok: false, crisis: true };

interface PendingFeedback extends Feedback {
  text: string;
}

export class Orchestrator {
  session: Session | null = null;
  private epoch = 0;
  private chain: Promise<unknown> = Promise.resolve();
  private halted = false; // safety overlay open
  private paused = false;
  private agentsPaused = false; // an emotion chose "pause"; waits for the user
  private pendingQuestionId: string | null = null;
  private trigger: Trigger = 'start';
  private forcedSpeaker: EmotionId | null = null;
  private pendingInputs: string[] = [];
  private pendingFeedback: PendingFeedback | null = null;
  private noAskNext = false;
  private questionsAsked: string[] = [];
  private turnsSinceUser = 0;
  private userInputs = 0;
  private reflectionSuggested = false;

  constructor(private readonly deps: OrchestratorDeps) {}

  // ---- session ----------------------------------------------------------------

  startSession(draft: SessionDraft): { session: Session } {
    const c = this.deps.conditions;
    const session: Session = {
      id: uuid(),
      participantId: uuid(),
      startedAt: now(),
      endedAt: null,
      userAvatar: draft.userAvatar,
      researchConsent: draft.researchConsent,
      promptVersion: PROMPT_VERSION,
      conditions: c,
      context: emptyContext(),
      feedback: [],
      activationHistory: [],
      reflection: null,
    };
    this.session = session;
    // Without consent nothing is written; the session lives in memory only (spec §9).
    if (draft.researchConsent) this.deps.log.open(session.id);
    else this.deps.log.close();
    this.log('session_start', {
      sessionId: session.id,
      participantId: session.participantId,
      promptVersion: PROMPT_VERSION,
      conditions: c,
      provider: this.deps.provider.name,
      model: this.deps.provider.model,
      userAvatar: draft.userAvatar,
    });
    return { session };
  }

  submitEvent(text: string): UserInputResult {
    const s = this.session;
    if (!s) return fail('no session');
    if (this.halted) return fail('safety overlay is open');
    if (s.context.originalEvent) return fail('this session already has an event');
    const t = text.trim();
    if (!t) return fail('the event is empty');
    if (this.guard('event', t)) return CRISIS;
    s.context.originalEvent = t;
    s.context.sessionPhase = 'simulation';
    this.trigger = 'start';
    this.epoch++;
    this.log('event', { text: t, language: detectLanguage(t) });
    return { ok: true, crisis: false, view: this.view() };
  }

  // ---- agent turns ------------------------------------------------------------

  /** Generate the next line. Calls are serialised, so a step never overlaps another. */
  step(): Promise<StepResult> {
    const run = this.chain.then(() => this.doStep());
    this.chain = run.catch(() => undefined);
    return run;
  }

  private async doStep(): Promise<StepResult> {
    const s = this.session;
    if (!s || !s.context.originalEvent) return fail('no event yet');
    if (this.halted) return fail('safety overlay is open');
    if (this.paused) return fail('paused');
    if (s.context.sessionPhase === 'reflection') return fail('in reflection');
    if (this.pendingQuestionId) return fail('waiting for the user to answer');
    if (this.agentsPaused) return fail('the emotions are waiting for the user');

    const epoch = this.epoch;
    const ctx = s.context;
    const c = s.conditions;
    const language = detectLanguage(`${ctx.originalEvent}\n${ctx.userProvidedContext.join('\n')}`);
    const trigger = this.trigger;
    const constraints = this.constraints();
    const req: DirectorRequest = {
      systemPrompt: directorSystemPrompt(),
      context: structuredClone(ctx),
      trigger,
      latestUserInput: this.pendingInputs.length ? this.pendingInputs.join('\n') : null,
      latestFeedback: this.pendingFeedback,
      constraints,
      stats: {
        agentTurns: this.agentTurns(),
        agentTurnsSinceUser: this.turnsSinceUser,
        userInputs: this.userInputs,
        questionsAsked: [...this.questionsAsked],
        lastSpeaker: this.lastAgentSpeaker(),
      },
      allowedEmotions: c.allowedEmotions,
      language,
    };

    let decision: DirectorDecision;
    try {
      decision = await this.deps.provider.direct(req);
    } catch (err) {
      // Keep the conversation going with the rule-based director; log why.
      this.log('director_error', { error: String(err), model: this.deps.provider.model });
      decision = mockDirect(req);
    }
    if (this.epoch !== epoch) return this.stale();
    if (this.halted) return CRISIS;
    decision = this.enforce(decision, constraints);

    // Apply the director's reading of the user's input before the line, so the speaker sees it.
    const draft = structuredClone(ctx);
    applyStance(draft, decision);
    draft.activeEmotions = decision.activeEmotions;

    const replyTo = this.replyTarget(decision.target);
    const speakReq = {
      emotion: decision.speaker,
      systemPrompt: agentSystemPrompt(decision.speaker),
      context: draft,
      trigger,
      target: decision.target,
      action: decision.action,
      intent: decision.intent,
      replyTo,
      language,
      avoid: [] as string[],
    };

    let text: string;
    try {
      text = (await this.deps.provider.speak(speakReq)).text.trim();
      if (this.epoch !== epoch) return this.stale();
      // Repetition rule: retry once, then turn the line into a question or a pause.
      if (this.isRepetitive(text)) {
        this.log('repetition_detected', { speaker: decision.speaker, text });
        speakReq.avoid = this.recentAgentLines();
        const canAsk = !constraints.noAsk && decision.action !== 'ask';
        if (canAsk) Object.assign(decision, { action: 'ask', target: 'user', awaitUserResponse: true, intent: 'The conversation is repeating. Ask the user one new question instead.' });
        else Object.assign(decision, { action: 'pause', target: 'user', awaitUserResponse: false, intent: 'The conversation is repeating. Say briefly you need to hear from the user.' });
        speakReq.action = decision.action;
        speakReq.target = decision.target;
        speakReq.intent = decision.intent;
        text = (await this.deps.provider.speak(speakReq)).text.trim();
        if (this.epoch !== epoch) return this.stale();
        if (this.isRepetitive(text) && decision.action === 'ask') {
          Object.assign(decision, { action: 'pause', awaitUserResponse: false });
        }
      }
    } catch (err) {
      this.log('speak_error', { speaker: decision.speaker, error: String(err), model: this.deps.provider.model });
      return fail(`${AGENTS[decision.speaker].name} could not speak just now.`);
    }
    if (!text) return fail('empty line');
    if (this.halted) return CRISIS;
    if (this.guard('agent', text, { speaker: decision.speaker })) return CRISIS;

    // ---- commit ----
    const msg: Message = {
      id: uuid(),
      at: now(),
      speaker: decision.speaker,
      target: decision.target,
      action: decision.action,
      text,
      inReplyTo: replyTo?.id ?? null,
      awaitUserResponse: decision.action === 'ask',
      model: this.deps.provider.model,
      systemPromptHash: await sha256Hex(speakReq.systemPrompt),
      directorReason: decision.reason,
    };
    if (this.epoch !== epoch) return this.stale();

    applyStance(ctx, decision);
    for (const q of decision.resolvedQuestions) ctx.unresolvedQuestions = ctx.unresolvedQuestions.filter((x) => x !== q);
    for (const q of decision.openQuestions) if (!ctx.unresolvedQuestions.includes(q)) ctx.unresolvedQuestions.push(q);
    this.setActive(decision.activeEmotions, decision.reason);
    ctx.conversationHistory.push(msg);

    this.trigger = 'continue';
    this.forcedSpeaker = null;
    this.pendingInputs = [];
    this.pendingFeedback = null;
    this.noAskNext = false;
    this.turnsSinceUser++;
    if (msg.action === 'ask') {
      this.pendingQuestionId = msg.id;
      this.questionsAsked.push(text);
      if (!ctx.unresolvedQuestions.includes(text)) ctx.unresolvedQuestions.push(text);
      ctx.sessionPhase = 'exploration';
    }
    if (msg.action === 'pause') this.agentsPaused = true;

    if (!this.reflectionSuggested && (decision.suggestReflection || (this.agentTurns() >= c.suggestReflectionAfter && this.userInputs >= 1)) && this.userInputs >= 1) {
      this.reflectionSuggested = true;
      this.log('reflection_suggested', { agentTurns: this.agentTurns(), userInputs: this.userInputs });
    }

    this.log('agent_turn', {
      epoch,
      trigger,
      message: msg,
      decision,
      constraints,
      activeEmotions: ctx.activeEmotions,
    });
    return { ok: true, crisis: false, message: msg, view: this.view() };
  }

  // ---- user input -------------------------------------------------------------

  /** Wait!: the user adds context. Unseen generated lines are dropped and relevance is reassessed. */
  intervene(req: InterveneRequest): UserInputResult {
    const pre = this.preUser(req.text, 'intervention');
    if (pre) return pre;
    const discarded = this.discardAfter(req.lastShownId);
    const s = this.session!;
    if (this.pendingQuestionId) {
      this.log('question_unanswered', { questionId: this.pendingQuestionId, reason: 'user stepped in with Wait!' });
      this.pendingQuestionId = null;
    }
    const msg = this.userMessage('intervene', 'all', req.text, null);
    s.context.userProvidedContext.push(req.text.trim());
    this.afterUser('user_context', req.text);
    this.log('user_intervention', { message: msg, discarded });
    return { ok: true, crisis: false, message: msg, discarded, view: this.view() };
  }

  /** Reply to the question an emotion asked. */
  answer(req: AnswerRequest): UserInputResult {
    const pre = this.preUser(req.text, 'answer');
    if (pre) return pre;
    const s = this.session!;
    const q = s.context.conversationHistory.find((m) => m.id === req.questionId);
    if (!q || this.pendingQuestionId !== req.questionId) return fail('that question is no longer open');
    this.pendingQuestionId = null;
    const msg = this.userMessage('answer', q.speaker as EmotionId, req.text, q.id);
    s.context.userProvidedContext.push(`${req.text.trim()} (answering ${AGENTS[q.speaker as EmotionId].name}: "${q.text}")`);
    s.context.unresolvedQuestions = s.context.unresolvedQuestions.filter((x) => x !== q.text);
    this.afterUser('user_answer', req.text);
    this.log('user_answer', { questionId: q.id, question: q.text, asker: q.speaker, message: msg });
    return { ok: true, crisis: false, message: msg, view: this.view() };
  }

  /** Skip / Continue listening, for a question or for a pause the emotions chose. */
  skipQuestion(req: SkipRequest): UserInputResult {
    const s = this.session;
    if (!s) return fail('no session');
    if (this.halted) return fail('safety overlay is open');
    if (req.questionId && req.questionId === this.pendingQuestionId) {
      this.pendingQuestionId = null;
      this.noAskNext = true;
      this.trigger = 'user_skip';
    }
    this.agentsPaused = false;
    this.turnsSinceUser = 0;
    this.log('question_skipped', { questionId: req.questionId, mode: req.mode });
    return { ok: true, crisis: false, view: this.view() };
  }

  /** Ask an Emotion: any emotion, active or not, answers next. */
  askEmotion(req: AskEmotionRequest): UserInputResult {
    const pre = this.preUser(req.text, 'ask');
    if (pre) return pre;
    if (!this.session!.conditions.allowedEmotions.includes(req.emotion)) return fail('that emotion is not part of this session');
    const discarded = this.discardAfter(req.lastShownId);
    if (this.pendingQuestionId) {
      this.log('question_unanswered', { questionId: this.pendingQuestionId, reason: 'user asked an emotion instead' });
      this.pendingQuestionId = null;
    }
    const msg = this.userMessage('ask_emotion', req.emotion, req.text, null);
    this.afterUser('ask_emotion', req.text);
    this.forcedSpeaker = req.emotion;
    this.log('ask_emotion', { emotion: req.emotion, message: msg, discarded });
    return { ok: true, crisis: false, message: msg, discarded, view: this.view() };
  }

  /** Reaction feedback on one line (spec §5.4). Rejecting a line withdraws it: unseen lines are dropped. */
  feedback({ messageId, reaction, lastShownId }: FeedbackRequest): UserInputResult {
    const s = this.session;
    if (!s) return fail('no session');
    if (this.halted) return fail('safety overlay is open');
    const m = s.context.conversationHistory.find((x) => x.id === messageId);
    if (!m || m.speaker === 'user') return fail('no such emotion line');
    const emotion = m.speaker;
    const f: Feedback = { messageId, emotion, reaction, at: now() };
    s.feedback = s.feedback.filter((x) => x.messageId !== messageId);
    s.feedback.push(f);
    const name = AGENTS[emotion].name;
    const line = `${name}: "${m.text}"`;
    const ctx = s.context;
    ctx.endorsedInterpretations = ctx.endorsedInterpretations.filter((x) => x !== line);
    ctx.rejectedInterpretations = ctx.rejectedInterpretations.filter((x) => x !== line);
    if (reaction === 'feel') ctx.endorsedInterpretations.push(line);
    let discarded: string[] = [];
    if (reaction === 'reject') {
      ctx.rejectedInterpretations.push(line);
      discarded = this.discardAfter(lastShownId);
      this.epoch++;
      this.trigger = 'feedback';
      this.agentsPaused = false;
    }
    this.pendingFeedback = { ...f, text: m.text };
    this.log('feedback', { ...f, text: m.text, discarded });
    return { ok: true, crisis: false, discarded, view: this.view() };
  }

  setPaused(paused: boolean): void {
    if (!this.session || this.paused === paused) return;
    this.paused = paused;
    this.log(paused ? 'pause' : 'resume');
  }

  /** Opening and leaving the reflection screen (Back to Conversation). */
  setReflecting(open: boolean): void {
    const s = this.session;
    if (!s) return;
    s.context.sessionPhase = open ? 'reflection' : 'exploration';
    this.log(open ? 'reflection_opened' : 'reflection_closed');
  }

  saveReflection(r: Reflection): { ok: boolean; crisis: boolean } {
    const s = this.session;
    if (!s) return { ok: false, crisis: false };
    for (const text of [r.recognizedEmotions, r.influence, r.currentUnderstanding]) {
      if (text && this.guard('reflection', text)) return { ok: false, crisis: true };
    }
    s.reflection = r;
    this.log('reflection', { ...r });
    return { ok: true, crisis: false };
  }

  endSession(): void {
    const s = this.session;
    if (!s || s.endedAt) return;
    s.endedAt = now();
    this.epoch++;
    this.log('session_end', {
      agentTurns: this.agentTurns(),
      userInputs: this.userInputs,
      questionsAsked: this.questionsAsked.length,
      feedback: s.feedback.length,
      reflectionSaved: !!s.reflection,
      endorsedInterpretations: s.context.endorsedInterpretations,
      rejectedInterpretations: s.context.rejectedInterpretations,
    });
  }

  closeSafety(): void {
    if (!this.halted) return;
    this.halted = false;
    // Movement stays stopped after a crisis; the user resumes on purpose.
    if (this.session?.context.originalEvent) this.paused = true;
    this.log('safety_closed');
  }

  exportLog(): string {
    return this.session?.researchConsent ? this.deps.log.read() : '';
  }

  view(): ConversationView {
    const ctx = this.session?.context;
    return {
      activeEmotions: ctx ? [...ctx.activeEmotions] : [],
      suggestReflection: this.reflectionSuggested,
      pendingQuestionId: this.pendingQuestionId,
      agentsPaused: this.agentsPaused,
    };
  }

  // ---- rules ------------------------------------------------------------------

  private constraints(): DirectorConstraints {
    const s = this.session!;
    const c = s.conditions;
    const turns = this.agentTurns();
    const out: DirectorConstraints = { maxActive: turns === 0 ? c.maxInitialActive : c.maxActive };
    if (this.forcedSpeaker) {
      out.speaker = this.forcedSpeaker;
      out.target = 'user';
      return out;
    }
    if (this.noAskNext) out.noAsk = true;
    const last = this.lastAgentSpeaker();
    if (last && this.consecutive(last) >= c.maxConsecutiveTurns) out.notSpeaker = last;
    const userJustSpoke = ['user_context', 'user_answer', 'feedback'].includes(this.trigger);
    if (!userJustSpoke && !out.noAsk) {
      if (this.questionsAsked.length === 0 && turns >= c.firstQuestionAfter) out.action = 'ask';
      else if (this.turnsSinceUser >= c.maxAgentTurnsWithoutUser) out.action = 'ask';
    }
    return out;
  }

  /** Make any decision (LLM or not) obey the rules and the session's emotions. */
  private enforce(d: DirectorDecision, c: DirectorConstraints): DirectorDecision {
    const s = this.session!;
    const allowed = s.conditions.allowedEmotions;
    const out: DirectorDecision = {
      ...d,
      endorsed: d.endorsed ?? [],
      rejected: d.rejected ?? [],
      openQuestions: d.openQuestions ?? [],
      resolvedQuestions: d.resolvedQuestions ?? [],
    };
    let active = [...new Set((d.activeEmotions ?? []).filter((e) => allowed.includes(e)))].slice(0, c.maxActive);

    let speaker = d.speaker;
    if (c.speaker) speaker = c.speaker;
    else if (!allowed.includes(speaker) || speaker === c.notSpeaker) {
      speaker = active.find((e) => e !== c.notSpeaker) ?? allowed.find((e) => e !== c.notSpeaker) ?? allowed[0];
    }
    if (!c.speaker && !active.includes(speaker) && active.length < c.maxActive) active.push(speaker);
    if (active.length === 0) active = [speaker];
    out.activeEmotions = active;
    out.speaker = speaker;

    let action = d.action;
    if (c.speaker) action = 'respond';
    else if (c.action) action = c.action;
    if (action === 'ask' && c.noAsk) action = 'respond';
    out.action = action;
    if (c.action === 'ask' && d.action !== 'ask') out.intent = 'Ask the user one question about context that is missing for your perspective.';

    let target: Target = d.target;
    if (c.speaker || action === 'ask' || action === 'pause') target = 'user';
    else if (target !== 'user' && target !== 'all' && (target === speaker || !allowed.includes(target))) target = 'all';
    out.target = target;
    out.awaitUserResponse = action === 'ask';
    out.intent = out.intent || 'Say what you notice from your perspective.';
    out.reason = out.reason || '';
    return out;
  }

  private isRepetitive(text: string): boolean {
    return this.recentAgentLines().some((x) => similarity(x, text) >= REPEAT_THRESHOLD);
  }

  // ---- helpers ----------------------------------------------------------------

  private preUser(text: string, point: TextCheckPoint): UserInputResult | null {
    const s = this.session;
    if (!s || !s.context.originalEvent) return fail('no event yet');
    if (this.halted) return fail('safety overlay is open');
    if (!text.trim()) return fail('empty input');
    if (this.guard(point, text)) return CRISIS;
    return null;
  }

  private userMessage(action: Message['action'], target: Target, text: string, inReplyTo: string | null): Message {
    const msg: Message = { id: uuid(), at: now(), speaker: 'user', target, action, text: text.trim(), inReplyTo };
    this.session!.context.conversationHistory.push(msg);
    return msg;
  }

  private afterUser(trigger: Trigger, text: string) {
    const ctx = this.session!.context;
    this.epoch++;
    this.trigger = trigger;
    this.pendingInputs.push(text.trim());
    this.agentsPaused = false;
    this.noAskNext = false;
    this.turnsSinceUser = 0;
    this.userInputs++;
    if (ctx.sessionPhase === 'simulation') ctx.sessionPhase = 'exploration';
  }

  /** Drop agent lines generated after the last one the user saw. Returns the dropped ids. */
  private discardAfter(lastShownId: string | null): string[] {
    const ctx = this.session!.context;
    const h = ctx.conversationHistory;
    let cut = lastShownId ? h.findIndex((m) => m.id === lastShownId) : -1;
    if (lastShownId && cut < 0) return []; // unknown id: keep everything
    if (!lastShownId) {
      // Nothing shown yet: every agent line after the last user line is unseen.
      for (let i = h.length - 1; i >= 0; i--) if (h[i].speaker === 'user') { cut = i; break; }
    }
    const dropped = h.slice(cut + 1).filter((m) => m.speaker !== 'user');
    if (dropped.length === 0) return [];
    const ids = new Set(dropped.map((m) => m.id));
    ctx.conversationHistory = h.filter((m) => !ids.has(m.id));
    for (const m of dropped) {
      if (m.action === 'ask') {
        this.questionsAsked = this.questionsAsked.filter((q) => q !== m.text);
        ctx.unresolvedQuestions = ctx.unresolvedQuestions.filter((q) => q !== m.text);
        if (this.pendingQuestionId === m.id) this.pendingQuestionId = null;
      }
      if (m.action === 'pause') this.agentsPaused = false;
    }
    this.log('turns_discarded', { ids: [...ids], texts: dropped.map((m) => m.text) });
    return [...ids];
  }

  private replyTarget(target: Target): Message | null {
    const h = this.session!.context.conversationHistory;
    for (let i = h.length - 1; i >= 0; i--) {
      const m = h[i];
      if (target === 'user' && m.speaker === 'user') return m;
      if (target !== 'user' && target !== 'all' && m.speaker === target) return m;
    }
    return target === 'all' ? (h[h.length - 1] ?? null) : null;
  }

  private setActive(next: EmotionId[], reason: string) {
    const s = this.session!;
    const prev = s.context.activeEmotions;
    s.context.activeEmotions = next;
    if (prev.length === next.length && prev.every((e) => next.includes(e))) return;
    const rec = { at: now(), activeEmotions: [...next], reason };
    s.activationHistory.push(rec);
    this.log('activation_change', { from: prev, to: next, joined: next.filter((e) => !prev.includes(e)), left: prev.filter((e) => !next.includes(e)), reason });
  }

  private agentTurns() {
    return this.session?.context.conversationHistory.filter((m) => m.speaker !== 'user').length ?? 0;
  }

  private lastAgentSpeaker(): EmotionId | null {
    const h = this.session?.context.conversationHistory ?? [];
    const last = h[h.length - 1];
    return last && last.speaker !== 'user' ? last.speaker : null;
  }

  private consecutive(id: EmotionId) {
    const h = this.session!.context.conversationHistory;
    let n = 0;
    for (let i = h.length - 1; i >= 0 && h[i].speaker === id; i--) n++;
    return n;
  }

  private recentAgentLines() {
    return this.session!.context.conversationHistory.filter((m) => m.speaker !== 'user').slice(-REPEAT_WINDOW).map((m) => m.text);
  }

  private stale(): StepResult {
    return { ok: false, crisis: false, stale: true };
  }

  private log(type: string, data: Record<string, unknown> = {}) {
    if (this.session?.researchConsent) this.deps.log.write(type, data);
  }

  /** Run the crisis check; on a signal stop everything and log it (without the flagged text). */
  private guard(point: TextCheckPoint, text: string, extra: Record<string, unknown> = {}): boolean {
    const res = this.deps.check(point, text);
    if (!res.crisis) return false;
    this.halted = true;
    this.epoch++;
    this.log('crisis_detected', { point, detector: res.detector, ...extra });
    return true;
  }
}

function applyStance(ctx: Session['context'], d: Pick<DirectorDecision, 'endorsed' | 'rejected'>) {
  for (const e of d.endorsed ?? []) if (!ctx.endorsedInterpretations.includes(e)) ctx.endorsedInterpretations.push(e);
  for (const r of d.rejected ?? []) if (!ctx.rejectedInterpretations.includes(r)) ctx.rejectedInterpretations.push(r);
}

/** Overlap of words (or character pairs, for Korean) between two lines, 0..1. */
export function similarity(a: string, b: string): number {
  const grams = (t: string) => {
    const clean = t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ');
    if (/[가-힣]/.test(clean)) {
      const s = clean.replace(/\s+/g, '');
      return new Set(Array.from({ length: Math.max(0, s.length - 1) }, (_, i) => s.slice(i, i + 2)));
    }
    return new Set(clean.split(/\s+/).filter((w) => w.length > 2));
  };
  const A = grams(a);
  const B = grams(b);
  if (A.size === 0 || B.size === 0) return a.trim() === b.trim() ? 1 : 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}
