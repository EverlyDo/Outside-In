/**
 * LLM provider seam. Lives in main: keys and models never reach the renderer.
 * Every line takes two calls (spec §6.2):
 *   direct() — the director picks speaker, target, action, relevance and context updates;
 *   speak()  — the chosen emotion writes its line with its own system prompt (spec §7).
 */
import { AGENTS } from '@shared/agents';
import type { EmotionId } from '@shared/emotion-definitions';
import type { AgentAction, Feedback, Message, SharedContext, Target } from '@shared/state';

export type Language = 'ko' | 'en';

/** Why the director is being asked for the next move. */
export type Trigger =
  | 'start' // first line after the event
  | 'continue' // agents keep talking
  | 'user_context' // the user pressed Wait! and added something
  | 'user_answer' // the user answered an emotion's question
  | 'user_skip' // the user skipped a question or chose Continue listening
  | 'ask_emotion' // the user asked one emotion directly
  | 'feedback'; // the user rejected or endorsed a line

export interface DirectorConstraints {
  /** Set when the user asked a specific emotion: it must answer. */
  speaker?: EmotionId;
  target?: Target;
  /** Set by conversation rules, e.g. 'ask' for the first question to the user. */
  action?: AgentAction;
  /** This emotion may not speak next (it hit the consecutive limit). */
  notSpeaker?: EmotionId;
  /** Do not ask the user now (a question was just skipped). */
  noAsk?: boolean;
  maxActive: number;
}

export interface ConversationStats {
  agentTurns: number;
  agentTurnsSinceUser: number;
  userInputs: number;
  /** Every question an emotion already asked the user, answered or not. */
  questionsAsked: string[];
  lastSpeaker: EmotionId | null;
}

export interface DirectorRequest {
  systemPrompt: string;
  context: SharedContext;
  trigger: Trigger;
  latestUserInput: string | null;
  latestFeedback: (Feedback & { text: string }) | null;
  constraints: DirectorConstraints;
  stats: ConversationStats;
  allowedEmotions: EmotionId[];
  language: Language;
}

export interface DirectorDecision {
  activeEmotions: EmotionId[];
  speaker: EmotionId;
  target: Target;
  action: AgentAction;
  intent: string;
  awaitUserResponse: boolean;
  endorsed: string[];
  rejected: string[];
  openQuestions: string[];
  resolvedQuestions: string[];
  suggestReflection: boolean;
  reason: string;
}

export interface SpeakRequest {
  emotion: EmotionId;
  /** agentSystemPrompt(emotion), used as is. */
  systemPrompt: string;
  context: SharedContext;
  trigger: Trigger;
  target: Target;
  action: AgentAction;
  intent: string;
  /** The line being answered, if any. */
  replyTo: Message | null;
  language: Language;
  /** Lines that must not be repeated (set on a retry after a repetitive line). */
  avoid: string[];
}

export interface SpeakResult {
  text: string;
}

export interface Provider {
  readonly name: string;
  readonly model: string;
  direct(req: DirectorRequest): Promise<DirectorDecision>;
  speak(req: SpeakRequest): Promise<SpeakResult>;
}

export const detectLanguage = (text: string): Language => (/[ㄱ-ㆎ가-힣]/.test(text) ? 'ko' : 'en');

export const speakerName = (id: Message['speaker']) => (id === 'user' ? 'User' : AGENTS[id].name);
const targetName = (t: Target) => (t === 'all' ? 'everyone' : t === 'user' ? 'the user' : AGENTS[t].name);

const bullets = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join('\n') : '- (none)');

/** The shared context as text. One wording for both calls, so the director and the agents see the same thing. */
export function renderContext(ctx: SharedContext, historyLimit = 24): string {
  const history = ctx.conversationHistory.slice(-historyLimit).map((m) => {
    const kind = m.action === 'ask' ? ' (question to the user)' : m.action === 'ask_emotion' ? ' (question)' : '';
    return `[${m.id.slice(0, 8)}] ${speakerName(m.speaker)} → ${targetName(m.target)}${kind}: "${m.text}"`;
  });
  return [
    `ORIGINAL EVENT (written by the user):\n"""${ctx.originalEvent}"""`,
    `WHAT THE USER HAS ADDED SINCE:\n${bullets(ctx.userProvidedContext)}`,
    `INTERPRETATIONS THE USER ACCEPTED:\n${bullets(ctx.endorsedInterpretations)}`,
    `INTERPRETATIONS THE USER REJECTED (never repeat or argue for these):\n${bullets(ctx.rejectedInterpretations)}`,
    `UNRESOLVED QUESTIONS:\n${bullets(ctx.unresolvedQuestions)}`,
    `CURRENTLY ACTIVE EMOTIONS: ${ctx.activeEmotions.map((e) => AGENTS[e].name).join(', ') || '(none yet)'}`,
    `CONVERSATION SO FAR (oldest first):\n${history.length ? history.join('\n') : '(nothing yet)'}`,
  ].join('\n\n');
}

/** The director's user message. */
export function directorUserText(req: DirectorRequest): string {
  const c = req.constraints;
  const rules: string[] = [`activeEmotions may hold at most ${c.maxActive} emotions.`];
  rules.push(`Only these emotions may take part: ${req.allowedEmotions.join(', ')}.`);
  if (c.speaker) rules.push(`speaker MUST be "${c.speaker}" (the user asked it directly) and target MUST be "user".`);
  if (c.action === 'ask') rules.push('action MUST be "ask": it is time for an emotion to ask the user one question.');
  else if (c.action) rules.push(`action MUST be "${c.action}".`);
  if (c.notSpeaker) rules.push(`speaker must NOT be "${c.notSpeaker}" (it has spoken too many times in a row).`);
  if (c.noAsk) rules.push('Do not choose "ask" now; the user just declined a question.');
  const s = req.stats;
  const parts = [
    renderContext(req.context),
    `TRIGGER: ${req.trigger}`,
    req.latestUserInput ? `LATEST USER INPUT: "${req.latestUserInput}"` : 'LATEST USER INPUT: (none)',
  ];
  if (req.latestFeedback) {
    parts.push(
      `LATEST FEEDBACK: on ${AGENTS[req.latestFeedback.emotion].name}'s line "${req.latestFeedback.text}" the user chose "${req.latestFeedback.reaction}".`,
    );
  }
  parts.push(
    `STATS: ${s.agentTurns} emotion lines so far, ${s.agentTurnsSinceUser} since the user last spoke, ${s.userInputs} user inputs. Last speaker: ${s.lastSpeaker ?? 'none'}.`,
    `QUESTIONS ALREADY ASKED (do not repeat):\n${bullets(s.questionsAsked)}`,
    `CONSTRAINTS:\n${rules.map((r) => `- ${r}`).join('\n')}`,
    'Return only the JSON object.',
  );
  return parts.join('\n\n');
}

/** The speaking emotion's user message. */
export function speakUserText(req: SpeakRequest): string {
  const me = AGENTS[req.emotion].name;
  const move =
    req.action === 'ask'
      ? 'Ask the user ONE short question, addressing them as "you".'
      : req.action === 'pause'
        ? 'Say briefly that you need to hear more from the user before going further.'
        : req.target === 'user'
          ? 'Respond to what the user just said, speaking to them.'
          : req.target === 'all'
            ? 'Share your perspective with the other emotions.'
            : `Respond to ${AGENTS[req.target as keyof typeof AGENTS].name}, the way you would answer someone standing next to you.`;
  const lines = [
    renderContext(req.context),
    req.replyTo ? `YOU ARE ANSWERING: ${speakerName(req.replyTo.speaker)}: "${req.replyTo.text}"` : '',
    `YOUR TURN. You are ${me}. ${move}`,
    `Guidance for this line: ${req.intent}`,
    req.avoid.length ? `Do not repeat these lines or their point:\n${bullets(req.avoid)}` : '',
    `Write one to three short sentences (at most about 40 words), as speech in a conversation, not a report. Write in ${req.language === 'ko' ? 'Korean (casual, warm 반말: you are one of the user\'s own inner voices)' : "the user's language (English)"}.`,
    'Return only the JSON object.',
  ];
  return lines.filter(Boolean).join('\n\n');
}
