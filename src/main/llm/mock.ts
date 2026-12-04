/**
 * Deterministic offline provider for development, tests and the web demo. Same input, same output.
 * It imitates the real two-step flow: a rule-based director (cue words decide relevance) and per-emotion
 * line banks in English and Korean. Lines are tuned so the spec §11 demo scenario plays naturally.
 */
import { AGENTS } from '@shared/agents';
import { EMOTION_IDS, type EmotionId } from '@shared/emotion-definitions';
import type { Target } from '@shared/state';
import {
  detectLanguage,
  type DirectorDecision,
  type DirectorRequest,
  type Language,
  type Provider,
  type SpeakRequest,
  type SpeakResult,
} from './provider';

export class MockProvider implements Provider {
  readonly name = 'mock';
  readonly model = 'mock-2';

  async direct(req: DirectorRequest): Promise<DirectorDecision> {
    return mockDirect(req);
  }

  async speak(req: SpeakRequest): Promise<SpeakResult> {
    return { text: mockLine(req) };
  }
}

// ---- cues -------------------------------------------------------------------

/** Stems that make an emotion relevant. Lower case; matched as substrings. */
const CUES: Record<EmotionId, string[]> = {
  fear: [
    'what if', 'worr', 'afraid', 'scared', 'nervous', 'anxi', 'judg', 'ruin', 'mistake', 'embarrass', 'awkward',
    'risk', 'fail', 'uncertain', 'quiet', 'silen', 'think i ', 'deadline', 'exam', 'interview', 'unknown', 'threat',
    '걱정', '불안', '무서', '두려', '긴장', '판단', '평가', '망친', '망쳤', '실수', '창피', '민망', '어색', '조용', '침묵',
    '혹시', '시험', '면접', '마감',
  ],
  sadness: [
    'hoped', 'hoping', 'wish', 'nobody', 'no one', 'alone', 'lonely', 'miss', 'lost', 'loss', 'disappoint', 'let down',
    'quiet', 'ignored', 'left out', 'sad', 'cry', 'no response', "didn't respond",
    '기대', '바랐', '바랬', '아무도', '혼자', '외로', '그리워', '잃', '실망', '서운', '조용', '무시', '소외', '슬퍼', '슬픈',
    '반응이 없',
  ],
  anger: [
    'unfair', 'ignored', 'interrupt', 'blame', 'should have', "shouldn't have", 'rude', 'disrespect', 'angry', 'mad ',
    'furious', 'annoyed', 'took credit', 'dismiss', 'cut me off', 'at least', 'not even',
    '불공평', '무시', '끼어', '탓', '했어야', '무례', '화나', '화가', '짜증', '억울', '가로챘', '말을 끊', '적어도', '최소한',
  ],
  joy: [
    'first time', 'finally', 'proud', 'achiev', 'did it', 'managed', 'brave', 'progress', 'happy', 'glad', 'excited',
    'success', 'praised', 'thanked',
    '처음', '드디어', '뿌듯', '해냈', '용기', '성공', '칭찬', '기뻤', '기쁘', '행복', '설레',
  ],
  disgust: [
    'gross', 'disgust', "can't stand", 'fake', 'hypocrit', 'creepy', 'nasty', 'sick of', 'repuls', 'two-faced', 'sleazy',
    '역겨', '더러', '혐오', '위선', '가식', '소름', '질려', '토할',
  ],
};

const cueCount = (text: string, id: EmotionId) => {
  const t = text.toLowerCase();
  return CUES[id].filter((c) => t.includes(c)).length;
};

type Topic = 'silence' | 'first' | 'ending' | 'endorsedMe' | 'generic';
const TOPIC_RX: Record<Exclude<Topic, 'endorsedMe' | 'generic'>, RegExp> = {
  silence: /quiet|silen|no one said|nobody said|no response|didn't respond|조용|침묵|아무도|반응이 없|아무 말/i,
  first: /first time|처음/i,
  ending: /almost over|end of the meeting|running out of time|wrapping up|out of time|끝나갈|끝날|마무리|시간이 없/i,
};
const topicsOf = (text: string): Topic[] =>
  (Object.keys(TOPIC_RX) as (keyof typeof TOPIC_RX)[]).filter((k) => TOPIC_RX[k].test(text));

// ---- endorsement and rejection in the user's own words ----------------------

const WORD_TO_EMOTION: [RegExp, EmotionId][] = [
  [/angry|mad|annoyed|furious|frustrated|화|짜증|억울/, 'anger'],
  [/sad|upset|hurt|disappointed|슬|서운|실망/, 'sadness'],
  [/scared|afraid|worried|nervous|anxious|fear|무섭|무서|불안|걱정|두려/, 'fear'],
  [/happy|glad|proud|excited|기쁘|기쁜|기뻤|뿌듯|행복/, 'joy'],
  [/disgusted|grossed|역겹|역겨|혐오/, 'disgust'],
];
const emotionOfWord = (w: string): EmotionId | null => WORD_TO_EMOTION.find(([rx]) => rx.test(w.toLowerCase()))?.[1] ?? null;

const EMO_WORDS_EN =
  'angry|mad|annoyed|furious|frustrated|sad|upset|hurt|disappointed|scared|afraid|worried|nervous|anxious|happy|glad|proud|excited|disgusted|grossed out';
const REJECT_EN = new RegExp(
  `\\b(?:i\\s+(?:was|am|'m|felt|feel)\\s+not|i\\s+wasn['’]?t|i['’]?m\\s+not|i\\s+didn['’]?t\\s+feel|i\\s+don['’]?t\\s+feel|i\\s+don['’]?t\\s+think\\s+i\\s+(?:was|am|felt|feel)|i\\s+wouldn['’]?t\\s+say\\s+i\\s+(?:was|am|felt)|it\\s+wasn['’]?t\\s+that\\s+i\\s+was|not\\s+really|never)\\s+(?:really\\s+|that\\s+|so\\s+|very\\s+|even\\s+)?(${EMO_WORDS_EN})`,
  'i',
);
const ENDORSE_EN = new RegExp(
  `\\bi\\s+(?:was|am|'m|felt|feel)\\s+(?:(?:mostly|really|just|actually|more|so|very|a\\s+bit|kind\\s+of|pretty|honestly)\\s+)*(${EMO_WORDS_EN})`,
  'i',
);
const REJECT_KO = [
  /(화난|화가\s*난|화났던|짜증\s*난|슬픈|슬펐던|무서운|무서웠던|불안한|불안했던|걱정한|기쁜|기뻤던|역겨운)\s*(건|게|거)\s*(아니|아냐)/,
  /(화|짜증)(는|가)?\s*(안|않)\s*(났|나)/,
  /(화나|슬프|무섭|불안하|걱정되|기쁘|역겹)지\s*(는|도)?\s*않/,
];
const ENDORSE_KO = /(걱정됐|걱정했|걱정이었|불안했|무서웠|두려웠|슬펐|서운했|실망했|화났|화가\s*났|짜증났|뿌듯했|기뻤|역겨웠)/;

const sentences = (text: string) =>
  text
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

/** Interpretations the user explicitly rejected or endorsed, phrased with their own words. */
export function extractStance(text: string): { endorsed: string[]; rejected: string[] } {
  const endorsed: string[] = [];
  const rejected: string[] = [];
  const rejectedIds = new Set<EmotionId>();
  for (const s of sentences(text)) {
    const r = s.match(REJECT_EN) ?? REJECT_KO.map((rx) => s.match(rx)).find(Boolean) ?? null;
    if (r) {
      const id = emotionOfWord(r[1] ?? r[0]);
      if (id && !rejectedIds.has(id)) {
        rejectedIds.add(id);
        rejected.push(`${AGENTS[id].name}: the user said "${s}"`);
        continue;
      }
    }
    const e = s.match(ENDORSE_EN) ?? s.match(ENDORSE_KO);
    if (e) {
      const id = emotionOfWord(e[1] ?? e[0]);
      if (id && !rejectedIds.has(id)) endorsed.push(`${AGENTS[id].name}: the user said "${s}"`);
    }
  }
  return { endorsed, rejected };
}

/** "Fear: ..." → fear. Works for lines written by the mock, the LLM director or feedback. */
export const emotionOfInterpretation = (line: string): EmotionId | null => {
  const name = line.split(':')[0]?.trim().toLowerCase();
  return EMOTION_IDS.find((id) => AGENTS[id].name.toLowerCase() === name) ?? null;
};

// ---- director ---------------------------------------------------------------

function scores(req: DirectorRequest, rejected: Set<EmotionId>, endorsed: Set<EmotionId>): Record<EmotionId, number> {
  const ctx = req.context;
  const out = {} as Record<EmotionId, number>;
  for (const id of EMOTION_IDS) {
    let s = cueCount(ctx.originalEvent, id);
    for (const c of ctx.userProvidedContext) s += 1.5 * cueCount(c, id);
    if (endorsed.has(id)) s += 3;
    if (rejected.has(id) || !req.allowedEmotions.includes(id)) s = -Infinity;
    out[id] = s;
  }
  return out;
}

const FALLBACK_ORDER: EmotionId[] = ['sadness', 'fear', 'anger', 'joy', 'disgust'];

export function mockDirect(req: DirectorRequest): DirectorDecision {
  const ctx = req.context;
  const lang = req.language;
  const c = req.constraints;
  const fresh = req.latestUserInput ? extractStance(req.latestUserInput) : { endorsed: [], rejected: [] };
  const rejected = new Set(
    [...ctx.rejectedInterpretations, ...fresh.rejected].map(emotionOfInterpretation).filter((x): x is EmotionId => !!x),
  );
  const endorsed = new Set(
    [...ctx.endorsedInterpretations, ...fresh.endorsed].map(emotionOfInterpretation).filter((x): x is EmotionId => !!x),
  );
  const score = scores(req, rejected, endorsed);
  const byScore = (xs: EmotionId[]) => [...xs].sort((a, b) => score[b] - score[a] || FALLBACK_ORDER.indexOf(a) - FALLBACK_ORDER.indexOf(b));

  let active = byScore(EMOTION_IDS.filter((id) => score[id] >= 1)).slice(0, c.maxActive);
  if (active.length === 0) {
    const keep = ctx.activeEmotions.filter((id) => score[id] > -Infinity);
    active = keep.length ? keep : FALLBACK_ORDER.filter((id) => score[id] > -Infinity).slice(0, 1);
  }
  const wasActive = new Set(ctx.activeEmotions);
  const newcomers = ctx.activeEmotions.length ? active.filter((id) => !wasActive.has(id)) : [];

  const history = ctx.conversationHistory;
  const used = history.map((m) => m.text);
  const agentLines = history.filter((m) => m.speaker !== 'user');
  const last = history[history.length - 1] ?? null;
  const lastUserIdx = findLastIndex(history, (m) => m.speaker === 'user');
  const sinceUser = history.slice(lastUserIdx + 1).filter((m) => m.speaker !== 'user');
  const respondedSinceUser = new Set(sinceUser.map((m) => m.speaker as EmotionId));
  const lastUser = lastUserIdx >= 0 ? history[lastUserIdx] : null;
  const topics = topicsOf(`${ctx.originalEvent}\n${ctx.userProvidedContext.join('\n')}`);

  const decide = (
    speaker: EmotionId,
    action: DirectorDecision['action'],
    target: Target,
    intent: string,
    reason: string,
  ): DirectorDecision => ({
    activeEmotions: active,
    speaker,
    target,
    action,
    intent,
    awaitUserResponse: action === 'ask',
    endorsed: fresh.endorsed,
    rejected: fresh.rejected,
    openQuestions: [],
    resolvedQuestions: [],
    suggestReflection: req.stats.agentTurns >= 8 && req.stats.userInputs >= 2,
    reason,
  });

  const canAsk = (id: EmotionId) => !c.noAsk && !!pickLine(id, 'ask', topics, lang, [...used, ...req.stats.questionsAsked]);
  const allowedSpeaker = (id: EmotionId) => id !== c.notSpeaker && score[id] > -Infinity;

  // 1. The user asked one emotion directly.
  if (c.speaker) return decide(c.speaker, 'respond', 'user', "Answer the user's question from your own perspective, without claiming to know what others thought.", 'The user asked this emotion directly.');

  // 2. The user rejected a line: that emotion lets it go.
  if (req.trigger === 'feedback' && req.latestFeedback?.reaction === 'reject') {
    return decide(req.latestFeedback.emotion, 'respond', 'user', 'Accept that this is not how the user feels and let the interpretation go.', 'The user rejected this interpretation.');
  }

  // 3. A rule asks for a question now.
  if (c.action === 'ask') {
    const askers = byScore(active).filter((id) => allowedSpeaker(id) && canAsk(id));
    const asker = askers.find((id) => id !== req.stats.lastSpeaker) ?? askers[0];
    if (asker) return decide(asker, 'ask', 'user', 'Ask the user one question about context that is missing for your perspective.', 'Time to check in with the user.');
    const s = byScore(active).find(allowedSpeaker) ?? active[0];
    return decide(s, 'pause', 'user', 'Say you need to hear more from the user.', 'Nothing left to ask; pausing for the user.');
  }

  // 4. Respond to what the user just said (up to two emotions).
  if (lastUser && lastUser.action !== 'ask_emotion' && sinceUser.length < 2) {
    const justRejected = fresh.rejected.map(emotionOfInterpretation).filter((id): id is EmotionId => !!id && wasActive.has(id));
    const asker = lastUser.action === 'answer' && lastUser.target !== 'user' && lastUser.target !== 'all' ? [lastUser.target] : [];
    const order = unique([...justRejected, ...asker, ...newcomers, ...byScore(active)]).filter(
      (id) => !respondedSinceUser.has(id) && id !== c.notSpeaker && (score[id] > -Infinity || justRejected.includes(id)),
    );
    const who = order[0];
    if (who) {
      if (justRejected.includes(who)) {
        return decide(who, 'respond', 'user', 'Acknowledge that the user rejected your reading and step back.', 'The user rejected this emotion; it withdraws.');
      }
      const userTopics = topicsOf(lastUser.text);
      if (newcomers.includes(who) && !hasTopicLine(who, 'respondUser', userTopics, lang)) {
        return decide(who, 'share', 'all', 'Join the conversation with the perspective the new information opened up.', 'New context made this emotion relevant.');
      }
      return decide(who, 'respond', 'user', 'Respond to what the user just added; acknowledge it without everyone reaching the same conclusion.', 'Responding to new user context.');
    }
  }

  // 5. Agents keep talking.
  const candidates = byScore(active).filter(allowedSpeaker);
  if (candidates.length === 0) {
    const s = active[0];
    return decide(s, 'pause', 'user', 'Say you need to hear more from the user.', 'No emotion can speak; pausing.');
  }
  const linesSinceUser = (id: EmotionId) => sinceUser.filter((m) => m.speaker === id).length;
  const lastSpeaker = req.stats.lastSpeaker;
  const pool = candidates.filter((id) => id !== lastSpeaker);
  const speaker = (pool.length ? pool : candidates).sort((a, b) => linesSinceUser(a) - linesSinceUser(b) || score[b] - score[a])[0];
  const hasSpoken = agentLines.some((m) => m.speaker === speaker);
  const lastAgent = last && last.speaker !== 'user' ? (last.speaker as EmotionId) : null;

  if (!hasSpoken && pickLine(speaker, 'share', topics, lang, used)) {
    return decide(speaker, 'share', 'all', 'Offer your first reading of the event.', `${AGENTS[speaker].name} is relevant and has not spoken yet.`);
  }
  if (lastAgent && lastAgent !== speaker && pickLine(speaker, 'respondAgent', topics, lang, used, lastAgent)) {
    return decide(speaker, 'respond', lastAgent, `Respond to ${AGENTS[lastAgent].name}; you may partly disagree.`, 'Continuing the exchange between emotions.');
  }
  if (pickLine(speaker, 'share', topics, lang, used)) {
    return decide(speaker, 'share', 'all', 'Add another side of your perspective.', 'Adding a perspective.');
  }
  if (canAsk(speaker)) return decide(speaker, 'ask', 'user', 'Ask the user one question.', 'The emotions have said what they can; asking the user.');
  return decide(speaker, 'pause', 'user', 'Say you need to hear more from the user.', 'The conversation is circling; pausing.');
}

// ---- lines ------------------------------------------------------------------

type Kind = 'share' | 'respondAgent' | 'respondUser' | 'answer' | 'ask';
type Bank = Partial<Record<Topic, string[]>> & { generic: string[] };
interface EmotionLines extends Record<Kind, Bank> {
  acknowledge: string[];
}

const KO_NAMES: Record<EmotionId, string> = { joy: '기쁨', sadness: '슬픔', anger: '분노', disgust: '혐오', fear: '두려움' };
const nameIn = (id: EmotionId, lang: Language) => (lang === 'ko' ? KO_NAMES[id] : AGENTS[id].name);

function render(template: string, other: EmotionId | null, lang: Language) {
  return other ? template.replaceAll('{other}', nameIn(other, lang)) : template.replaceAll('{other}', lang === 'ko' ? '얘들아' : 'everyone');
}

/** A template counts as used when any rendering of it already appears. */
function isUsed(template: string, used: string[], lang: Language) {
  if (!template.includes('{other}')) return used.includes(template);
  return EMOTION_IDS.some((id) => used.includes(render(template, id, lang))) || used.includes(render(template, null, lang));
}

function bankFor(id: EmotionId, kind: Kind, lang: Language): Bank {
  return (lang === 'ko' ? KO : EN)[id][kind];
}

function hasTopicLine(id: EmotionId, kind: Kind, topics: Topic[], lang: Language) {
  const bank = bankFor(id, kind, lang);
  return topics.some((t) => t !== 'generic' && (bank[t]?.length ?? 0) > 0);
}

function pickLine(id: EmotionId, kind: Kind, topics: Topic[], lang: Language, used: string[], other: EmotionId | null = null): string | null {
  const bank = bankFor(id, kind, lang);
  for (const t of [...topics, 'generic' as const]) {
    const hit = (bank[t] ?? []).find((tpl) => !isUsed(tpl, used, lang));
    if (hit) return render(hit, other, lang);
  }
  return null;
}

const LET_GO: Record<Language, string[]> = {
  en: ["Okay, that's not how it was for you. I'll let that thought go.", "Got it. I'll drop that idea and keep listening."],
  ko: ['알겠어, 그건 네 마음이 아니었구나. 그 생각은 내려놓을게.', '그렇구나. 그 해석은 접어 두고 더 들어 볼게.'],
};
const PAUSE: Record<Language, string[]> = {
  en: ['I think I need to hear more from you before I say anything else.', "We might be going in circles. I'd like to hear from you."],
  ko: ['다른 말을 하기 전에 네 얘기를 좀 더 들어야 할 것 같아.', '우리 같은 얘기만 맴도는 것 같아. 네 생각이 듣고 싶어.'],
};

export function mockLine(req: SpeakRequest): string {
  const ctx = req.context;
  const lang = req.language ?? detectLanguage(ctx.originalEvent);
  const used = [...ctx.conversationHistory.map((m) => m.text), ...req.avoid];
  const id = req.emotion;
  const topics = topicsOf(`${ctx.originalEvent}\n${ctx.userProvidedContext.join('\n')}`);
  const firstFree = (xs: string[]) => xs.find((x) => !used.includes(x)) ?? null;
  const fallback = () => firstFree(PAUSE[lang]) ?? PAUSE[lang][0];

  if (req.action === 'pause') return fallback();
  if (req.action === 'ask') return pickLine(id, 'ask', topics, lang, used) ?? fallback();

  const lastUser = [...ctx.conversationHistory].reverse().find((m) => m.speaker === 'user') ?? null;
  if (req.target === 'user') {
    if (req.trigger === 'feedback') return firstFree(LET_GO[lang]) ?? LET_GO[lang][0];
    if (req.trigger === 'ask_emotion' || req.replyTo?.action === 'ask_emotion' || lastUser?.action === 'ask_emotion') {
      return pickLine(id, 'answer', topics, lang, used) ?? fallback();
    }
    const rejectedMe = ctx.rejectedInterpretations.some((r) => emotionOfInterpretation(r) === id);
    if (rejectedMe) return firstFree((lang === 'ko' ? KO : EN)[id].acknowledge) ?? firstFree(LET_GO[lang]) ?? fallback();
    const recent = lastUser?.text ?? '';
    const endorsedMe = extractStance(recent).endorsed.some((r) => emotionOfInterpretation(r) === id);
    const userTopics: Topic[] = [...(endorsedMe ? (['endorsedMe'] as Topic[]) : []), ...topicsOf(recent)];
    return pickLine(id, 'respondUser', userTopics, lang, used) ?? pickLine(id, 'share', topics, lang, used) ?? fallback();
  }
  if (req.action === 'respond' && req.target !== 'all') {
    return pickLine(id, 'respondAgent', topics, lang, used, req.target as EmotionId) ?? pickLine(id, 'share', topics, lang, used) ?? fallback();
  }
  return pickLine(id, 'share', topics, lang, used) ?? fallback();
}

function findLastIndex<T>(xs: T[], f: (x: T) => boolean) {
  for (let i = xs.length - 1; i >= 0; i--) if (f(xs[i])) return i;
  return -1;
}
const unique = <T,>(xs: T[]) => [...new Set(xs)];

// Lines a mock emotion can say. {other} is the emotion being answered.
const EN: Record<EmotionId, EmotionLines> = {
  fear: {
    share: {
      silence: ['What if everyone thought our idea was terrible?', "That silence... I'm worried they're judging us right now."],
      generic: ["What if this turns out worse than it looks? I can't stop thinking about what comes next.", "There's so much we don't know yet, and that makes me uneasy."],
    },
    respondAgent: {
      silence: ["{other}, maybe. But I'm worried they might think we shouldn't have said anything."],
      generic: ['Maybe, {other}. I just keep wondering what everyone really thought of us.', 'I hear you, {other}, but what if it means something worse?'],
    },
    respondUser: {
      endorsedMe: ["So it was really about being judged. That's what I kept bracing for.", "So that worry was real. I'm glad we can name it instead of guessing."],
      ending: ["Maybe that's why they were quiet. I'm still wondering what they thought, though."],
      first: ['Our first time? No wonder I was on high alert. Everything felt risky.'],
      generic: ["Okay, that changes things a little. I'm still not sure what it means for us, though.", 'Thanks for telling us. Part of me still wants to know what they really thought.'],
    },
    answer: {
      silence: ["I don't actually know that they were. It just got so quiet, and I filled the silence with the worst version."],
      generic: ["Honestly, I can't know for sure. I watch for what could go wrong, so that's what I see first."],
    },
    ask: { generic: ["What were you most worried they'd think?", 'Has something like this happened before?', 'Was anything else weighing on you at the time?'] },
    acknowledge: ["Okay, that wasn't fear. I'll step back and listen."],
  },
  sadness: {
    share: {
      silence: ['I was hoping someone would show a little interest.', 'It hurts a bit when something we cared about just lands in silence.'],
      generic: ['I keep thinking about how we hoped this would go.', "Something we cared about didn't turn out the way we wanted."],
    },
    respondAgent: {
      silence: ["Maybe, {other}. But I'm more upset that nobody responded."],
      generic: ["Maybe, {other}. What stays with me is that it didn't go the way we hoped.", '{other}, I get it. I just feel a bit let down.'],
    },
    respondUser: {
      ending: ['Even so, I wish someone had shown some interest.'],
      first: ['Our first time... and it felt like nobody noticed. That makes me a little sad.'],
      generic: ['That helps me understand. Still, part of me wishes it had gone differently.', 'Thank you for telling us. I think I just wanted it to matter to someone.'],
    },
    answer: { generic: ["I notice what we hoped for and didn't get. That gap is what I feel."] },
    ask: { generic: ['What were you hoping they would say?', 'How did you feel at that moment?', 'Had you been sleeping well around that time?'] },
    acknowledge: ["Oh, okay. It wasn't sadness, then. I'll stay quiet for now."],
  },
  anger: {
    share: {
      silence: ["Couldn't someone have at least acknowledged what we said?"],
      generic: ['Wait, was this actually fair to us?', 'I keep asking who was responsible for how this went.'],
    },
    respondAgent: {
      silence: ['{other}, fine, but someone could have said something.'],
      generic: ['{other}, sure. But I still want to know whether we were treated fairly.', "I hear you, {other}. I just don't want us to take all the blame."],
    },
    respondUser: {
      ending: ["If time was running out, maybe it wasn't about us. Still, a quick nod would have been nice."],
      first: ['Our first time speaking up, and nobody even reacted? That part bugs me.'],
      generic: ['Okay. Then maybe nobody meant any harm. I just want to know where our line is.', "That's fair. I'll hold back on blaming anyone."],
    },
    answer: { generic: ["I'm not saying anyone did it on purpose. I just notice when something we expected didn't happen."] },
    ask: { generic: ['Did anything about how they reacted feel unfair to you?', 'What would you have needed from them in that moment?'] },
    acknowledge: ["Got it, you weren't angry. I'll step back. I just wanted to make sure we weren't brushed off."],
  },
  joy: {
    share: {
      first: ['Wait, that was our first time speaking up? That sounds like a big step for us!'],
      generic: ['Can I point something out? There might be something here that mattered to us.', 'Wait, we actually did something we cared about. That counts for something.'],
    },
    respondAgent: {
      generic: ['{other}, I hear you. But we did put ourselves out there, and that took courage.', 'Maybe, {other}. I still think something good happened here, even if it was small.'],
    },
    respondUser: {
      first: ['Wait, that was our first time speaking up? That sounds like a big step for us!'],
      generic: ["Oh, that's good to know. There's something in this we can feel okay about.", 'Thanks for sharing that. It sounds like it mattered to you.'],
    },
    answer: { generic: ["I see someone who tried something that mattered to them. How the room reacted doesn't erase that."] },
    ask: { first: ['What mattered most to you about speaking up?'], generic: ['Was there anything about it that felt meaningful to you?', 'How do you feel about it now?'] },
    acknowledge: ["Okay, that's not how it felt. I won't push the bright side."],
  },
  disgust: {
    share: { generic: ['Something about this just feels off to me.', "Honestly, part of how this went doesn't sit right with me."] },
    respondAgent: { generic: ["{other}, maybe. I just don't love how that was handled.", "Hmm, {other}. I'd want a bit of distance from that, too."] },
    respondUser: { generic: ["Okay. I'll be careful not to judge it too quickly.", 'Got it. I was just checking whether something crossed a line for us.'] },
    answer: { generic: ["I notice when something clashes with what we think is okay. I'm not sure that happened here."] },
    ask: { generic: ['Was there something about it that felt wrong to you?', "Is there anything in this you'd rather keep your distance from?"] },
    acknowledge: ["Fair enough, that's not it. I'll stay out of this one."],
  },
};

const KO: Record<EmotionId, EmotionLines> = {
  fear: {
    share: {
      silence: ['다들 우리 아이디어가 별로라고 생각했으면 어떡하지?', '그 침묵… 지금 다들 우리를 평가하고 있는 것 같아서 불안해.'],
      generic: ['이게 보기보다 더 나빠지면 어쩌지? 다음에 무슨 일이 생길지 자꾸 생각나.', '아직 모르는 게 너무 많아서 마음이 안 놓여.'],
    },
    respondAgent: {
      silence: ['{other}, 그럴 수도 있어. 근데 괜히 말했다고 생각할까 봐 걱정돼.'],
      generic: ['그럴지도, {other}. 근데 다들 진짜로 우릴 어떻게 생각했는지 계속 신경 쓰여.', '알겠어, {other}. 근데 혹시 더 안 좋은 뜻이면 어떡해?'],
    },
    respondUser: {
      endorsedMe: ['결국 평가받는 게 걱정이었구나. 내가 계속 대비하고 있던 게 그거였어.', '그 걱정이 진짜였구나. 추측하는 대신 이름을 붙일 수 있어서 다행이야.'],
      ending: ['그래서 다들 조용했던 걸 수도 있겠다. 그래도 무슨 생각을 했는지는 여전히 궁금해.'],
      first: ['처음이었다고? 그래서 내가 그렇게 긴장했나 봐. 다 위험하게 느껴졌거든.'],
      generic: ['그렇구나, 그럼 좀 다르게 보이긴 해. 그래도 그게 우리한테 무슨 의미인지는 아직 모르겠어.', '말해 줘서 고마워. 그래도 다들 진짜 어떻게 생각했는지는 계속 마음에 걸려.'],
    },
    answer: {
      silence: ['사실 다들 우리를 판단했는지는 몰라. 너무 조용해서, 내가 그 빈자리를 제일 나쁜 상상으로 채운 거야.'],
      generic: ['솔직히 확실히는 몰라. 나는 뭐가 잘못될 수 있는지부터 보니까, 그게 먼저 눈에 들어와.'],
    },
    ask: { generic: ['그때 사람들이 뭐라고 생각할까 봐 제일 걱정됐어?', '전에도 이런 비슷한 일이 있었어?', '그때 다른 일로 마음이 무거웠던 건 없었어?'] },
    acknowledge: ['알겠어, 그건 두려움이 아니었구나. 나는 한발 물러서서 들을게.'],
  },
  sadness: {
    share: {
      silence: ['누군가 조금이라도 관심을 보여 주길 바랐어.', '우리가 소중하게 생각한 게 그냥 침묵 속에 묻히니까 좀 아파.'],
      generic: ['이게 어떻게 되길 바랐는지 자꾸 떠올라.', '우리가 아끼던 게 바라던 대로 되지 않았어.'],
    },
    respondAgent: {
      silence: ['그럴 수도 있어, {other}. 근데 나는 아무도 반응하지 않은 게 더 속상해.'],
      generic: ['그럴지도, {other}. 근데 나한테 남는 건 바라던 대로 안 됐다는 거야.', '{other}, 무슨 말인지 알아. 나는 그냥 좀 서운해.'],
    },
    respondUser: {
      ending: ['그래도 누군가 관심을 보여 줬으면 좋았을 텐데.'],
      first: ['처음이었는데… 아무도 알아주지 않은 것 같아서, 그게 좀 슬퍼.'],
      generic: ['그렇구나, 이해가 좀 돼. 그래도 마음 한쪽은 다르게 됐으면 했나 봐.', '말해 줘서 고마워. 나는 그냥 그게 누군가한테 의미 있길 바랐던 것 같아.'],
    },
    answer: { generic: ['나는 우리가 바랐는데 얻지 못한 걸 알아차려. 그 빈틈이 내가 느끼는 거야.'] },
    ask: { generic: ['그때 사람들이 뭐라고 말해 주길 바랐어?', '그 순간에 어떤 기분이었어?', '그 무렵에 잠은 잘 잤어?'] },
    acknowledge: ['아, 그렇구나. 슬픔은 아니었네. 나는 잠시 조용히 있을게.'],
  },
  anger: {
    share: {
      silence: ['적어도 누군가는 우리가 한 말에 반응해 줄 수 있었잖아?'],
      generic: ['잠깐, 이게 정말 우리한테 공정했던 거야?', '이렇게 된 게 누구 책임인지 자꾸 묻게 돼.'],
    },
    respondAgent: {
      silence: ['{other}, 그래. 근데 누구라도 한마디는 해 줄 수 있었잖아.'],
      generic: ['{other}, 그렇긴 해. 그래도 우리가 공정하게 대우받았는지는 알고 싶어.', '알겠어, {other}. 그냥 우리가 모든 탓을 떠안지 않았으면 해.'],
    },
    respondUser: {
      ending: ['시간이 없었다면 우리 때문은 아니었을 수도 있겠다. 그래도 고개 한 번 끄덕여 주는 정도는 좋았을 텐데.'],
      first: ['처음으로 용기 내서 말했는데 아무도 반응을 안 했다고? 그게 좀 걸려.'],
      generic: ['알겠어. 그럼 누구도 나쁜 뜻은 없었을 수도 있겠다. 나는 그냥 우리 선이 어디인지 알고 싶어.', '그렇네. 누굴 탓하는 건 잠깐 멈출게.'],
    },
    answer: { generic: ['누가 일부러 그랬다는 건 아니야. 나는 우리가 기대한 일이 일어나지 않았을 때 그걸 알아차릴 뿐이야.'] },
    ask: { generic: ['사람들이 반응한 방식에서 불공평하다고 느낀 부분이 있었어?', '그 순간에 사람들한테 뭐가 필요했어?'] },
    acknowledge: ['알겠어, 화가 난 건 아니었구나. 나는 물러나 있을게. 그냥 우리가 무시당한 건 아닌지 확인하고 싶었어.'],
  },
  joy: {
    share: {
      first: ['잠깐, 그게 우리가 처음으로 의견을 낸 거였어? 그거 우리한테 큰 한 걸음 같은데!'],
      generic: ['나 하나 말해도 돼? 여기엔 우리한테 의미 있던 것도 있었던 것 같아.', '잠깐, 우리 진짜 아끼는 일을 해냈잖아. 그것도 의미가 있어.'],
    },
    respondAgent: { generic: ['{other}, 무슨 말인지 알아. 그래도 우리가 용기 내서 나섰잖아.', '그럴지도, {other}. 그래도 작더라도 좋은 일이 있었던 것 같아.'] },
    respondUser: {
      first: ['잠깐, 그게 우리가 처음으로 의견을 낸 거였어? 그거 우리한테 큰 한 걸음 같은데!'],
      generic: ['오, 그거 알게 돼서 좋다. 이 안에 우리가 괜찮다고 느껴도 되는 부분이 있는 것 같아.', '말해 줘서 고마워. 너한테 중요한 일이었던 것 같아.'],
    },
    answer: { generic: ['나는 자기한테 중요한 걸 시도한 사람이 보여. 방 안의 반응이 어땠든 그 부분은 사라지지 않아.'] },
    ask: { first: ['의견을 낸 것에서 너한테 제일 중요했던 건 뭐였어?'], generic: ['그 일에서 의미 있게 느껴진 부분이 있었어?', '지금은 그 일에 대해 어떻게 느껴?'] },
    acknowledge: ['알겠어, 그런 느낌은 아니었구나. 억지로 밝은 쪽을 보라고 하진 않을게.'],
  },
  disgust: {
    share: { generic: ['이건 뭔가 좀 이상하게 느껴져.', '솔직히 이게 흘러간 방식 중에 어떤 부분은 마음에 안 들어.'] },
    respondAgent: { generic: ['{other}, 그럴 수도. 나는 그게 처리된 방식이 좀 별로야.', '흠, {other}. 나도 그건 좀 거리를 두고 싶어.'] },
    respondUser: { generic: ['알겠어. 너무 빨리 판단하지 않도록 조심할게.', '그렇구나. 나는 그냥 뭔가 우리 선을 넘었는지 확인하고 있었어.'] },
    answer: { generic: ['나는 우리가 괜찮다고 생각하는 것과 부딪히는 걸 알아차려. 이번에 그런 일이 있었는지는 잘 모르겠어.'] },
    ask: { generic: ['그 일에서 뭔가 잘못됐다고 느껴진 부분이 있었어?', '이 일에서 거리를 두고 싶은 게 있어?'] },
    acknowledge: ['그렇구나, 그건 아니었네. 이번엔 나는 빠져 있을게.'],
  },
};
