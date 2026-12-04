import { createElement as h, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EMOTION_IDS, type EmotionId } from '@shared/emotion-definitions';
import type { AgentState, Message } from '@shared/state';
import { agentStates, canAdvance, INITIAL_UI, readingMs, reducer } from '../src/renderer/src/state/store';
import { CoverScreen } from '../src/renderer/src/components/CoverScreen';
import { WelcomeScreen } from '../src/renderer/src/components/WelcomeScreen';
import { EventScreen } from '../src/renderer/src/components/EventScreen';
import { InnerSpaceCanvas, layoutTargets, stageSpot } from '../src/renderer/src/components/InnerSpaceCanvas';
import { ComposerCard, ConversationHistory, EmotionRoster, QuestionCard } from '../src/renderer/src/components/Conversation';
import { ReflectionScreen } from '../src/renderer/src/components/ReflectionScreen';
import { EndScreen } from '../src/renderer/src/components/EndScreen';
import { SafetyOverlay } from '../src/renderer/src/components/SafetyOverlay';
import { ResearcherPanel } from '../src/renderer/src/components/ResearcherPanel';

const noop = () => {};
const states = Object.fromEntries(EMOTION_IDS.map((id) => [id, 'observing'])) as Record<EmotionId, AgentState>;
const ask: Message = { id: 'q1', at: '', speaker: 'sadness', target: 'user', action: 'ask', text: 'What were you hoping they would say?', inReplyTo: null, awaitUserResponse: true };

const screens: Record<string, ReactElement> = {
  CoverScreen: h(CoverScreen, { onEnter: noop }),
  WelcomeScreen: h(WelcomeScreen, { onStart: noop, onBack: noop }),
  EventScreen: h(EventScreen, { onSubmit: noop, busy: false }),
  InnerSpaceCanvas: h(InnerSpaceCanvas, { emotions: [...EMOTION_IDS], states, bubbles: { sadness: { message: ask, dim: false } }, userBubble: null, userAvatarUrl: '', thinking: false, frozen: false, feedback: {}, onEmotionClick: noop, onBubbleClick: noop }),
  EmotionRoster: h(EmotionRoster, { emotions: [...EMOTION_IDS], states, onAsk: noop }),
  QuestionCard: h(QuestionCard, { question: ask, onReply: noop, onSkip: noop }),
  ComposerCard: h(ComposerCard, { kind: 'wait', emotion: null, emotions: [...EMOTION_IDS], onPick: noop, onSend: noop, onCancel: noop }),
  ConversationHistory: h(ConversationHistory, { messages: [ask], feedback: {}, showReasons: false, onReact: noop }),
  ReflectionScreen: h(ReflectionScreen, { event: 'x', messages: [], initial: null, onBack: noop, onSave: async () => true, onEnd: noop }),
  EndScreen: h(EndScreen, { event: 'x', reflection: null, canDownload: false, onDownload: noop, onRestart: noop }),
  SafetyOverlay: h(SafetyOverlay, { isVisible: true, onDismiss: noop }),
  ResearcherPanel: h(ResearcherPanel, { info: null, session: null, showReasons: false, onToggleReasons: noop, onExportLog: noop }),
};

describe('screens render', () => {
  for (const [name, el] of Object.entries(screens)) {
    it(name, () => expect(renderToString(el)).toContain(`data-component="${name}"`));
  }
  it('the event screen uses the spec copy', () => {
    const html = renderToString(screens.EventScreen);
    expect(html).toContain('Enter your inner world');
    expect(html).toContain('Describe a recent experience');
  });
});

describe('renderer state', () => {
  const view = { activeEmotions: ['fear', 'sadness'] as EmotionId[], suggestReflection: false, pendingQuestionId: null, agentsPaused: false };
  const base = { ...INITIAL_UI, screen: 'conversation' as const, view };

  it('derives agent states from what is on stage (spec §4.2)', () => {
    const s = reducer(reducer(base, { type: 'ENQUEUE', item: { message: ask, view: { ...view, pendingQuestionId: 'q1' } } }), { type: 'SHOW' });
    const st = agentStates(s);
    expect(st.sadness).toBe('asking');
    expect(st.fear).toBe('listening');
    expect(st.joy).toBe('observing');
    expect(canAdvance(s)).toBe(false); // waits for the answer
    const asking = agentStates({ ...base, composer: { kind: 'ask', emotion: 'joy' } });
    expect(asking.joy).toBe('responding');
  });

  it('user input drops the prefetched line', () => {
    const queued = reducer(base, { type: 'ENQUEUE', item: { message: { ...ask, id: 'x', action: 'share', target: 'all' }, view } });
    const user: Message = { id: 'u', at: '', speaker: 'user', target: 'all', action: 'intervene', text: 'hi', inReplyTo: null };
    const after = reducer(queued, { type: 'USER_LINE', message: user, view });
    expect(after.queue).toHaveLength(0);
    expect(after.shown.map((m) => m.id)).toEqual(['u']);
  });

  it('keeps lines on screen long enough to read', () => {
    expect(readingMs('short')).toBeGreaterThanOrEqual(5000);
    expect(readingMs('x'.repeat(400))).toBeLessThanOrEqual(14000);
    expect(readingMs('가'.repeat(40))).toBeGreaterThan(readingMs('a'.repeat(40))); // Korean reads slower per character
  });

  it('keeps emotions in their own lanes on the stage; the speaker steps forward and toward the centre', () => {
    const ids = [...EMOTION_IDS];
    const idle = layoutTargets(ids, states, 1000, 600);
    const st = { ...states, fear: 'speaking', sadness: 'listening' } as Record<EmotionId, AgentState>;
    const p = layoutTargets(ids, st, 1000, 600);
    expect(p.fear.y).toBeGreaterThan(p.sadness.y); // front row
    expect(p.sadness.y).toBeGreaterThan(p.joy.y); // listeners ahead of observers
    expect(Math.abs(p.fear.x - 500)).toBeLessThan(Math.abs(idle.fear.x - 500)); // a step toward the centre
    const xs = ['anger', 'disgust', 'joy', 'fear', 'sadness'].map((id) => p[id].x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs); // lanes never cross
    // Asking or answering the user brings an emotion down beside the user.
    const toYou = stageSpot('sadness', 'responding', ids);
    expect(toYou.y).toBeGreaterThan(p.fear.y);
    expect(Math.abs(toYou.x - 400)).toBeLessThanOrEqual(100);
  });
});
