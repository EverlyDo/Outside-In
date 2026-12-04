/**
 * Screens and the conversation loop.
 * The loop shows one line at a time, for as long as it takes to read, and generates the next line meanwhile
 * (one line ahead). Any user input bumps a token so a line still being generated is ignored, and the orchestrator
 * discards generated lines that were never shown (spec §5.2).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AGENTS } from '@shared/agents';
import { EMOTION_IDS, type EmotionId } from '@shared/emotion-definitions';
import type { Message, Reaction, Reflection } from '@shared/state';
import { USER_AVATARS } from './avatars';
import { agentStates, BETWEEN_LINES_MS, canAdvance, canGenerate, lastAgentId, readingMs, useUiStore } from './state/store';
import { CoverScreen } from './components/CoverScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { EventScreen } from './components/EventScreen';
import { InnerSpaceCanvas, type CanvasBubble } from './components/InnerSpaceCanvas';
import { GuideCard } from './components/GuideCard';
import { ComposerCard, ConversationHistory, EmotionRoster, QuestionCard, ReactionMenu } from './components/Conversation';
import { ReflectionScreen } from './components/ReflectionScreen';
import { EndScreen } from './components/EndScreen';
import { SafetyOverlay } from './components/SafetyOverlay';
import { ResearcherPanel } from './components/ResearcherPanel';

/** Step results that only mean "not now" (a race with a pause or a question); never shown as errors. */
const QUIET_ERRORS = ['paused', 'waiting for the user to answer', 'the emotions are waiting for the user', 'in reflection', 'no event yet'];

export function App() {
  const [s, dispatch] = useUiStore();
  const api = window.outsideIn;
  const token = useRef(0);
  const inFlight = useRef(false);
  const retryAt = useRef(0);
  const [fetching, setFetching] = useState(false);
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [eventOpen, setEventOpen] = useState(false);
  const [showReasons, setShowReasons] = useState(false);
  const [menu, setMenu] = useState<{ message: Message; rect: DOMRect } | null>(null);
  const [reflection, setReflection] = useState<Reflection | null>(null);

  useEffect(() => {
    api.getAppInfo().then((info) => dispatch({ type: 'INFO', info }));
  }, [api, dispatch]);

  const notice = useCallback((text: string | null) => dispatch({ type: 'NOTICE', notice: text }), [dispatch]);

  const crisis = useCallback(() => {
    token.current++;
    dispatch({ type: 'DROP_QUEUE' });
    dispatch({ type: 'COMPOSER', composer: null });
    dispatch({ type: 'SAFETY', open: true });
  }, [dispatch]);

  async function guarded<T>(call: () => Promise<T>): Promise<T | null> {
    try {
      return await call();
    } catch (err) {
      console.error('[outside-in]', err);
      notice('Something went wrong while contacting the app. Please try again.');
      return null;
    }
  }

  const advance = canAdvance(s);
  const generate = canGenerate(s);

  // Generate the next line whenever the conversation may move on and nothing is waiting to be shown.
  useEffect(() => {
    if (!generate || inFlight.current || s.queue.length > 0) return;
    const wait = retryAt.current - Date.now();
    if (wait > 0) {
      const t = setTimeout(() => setTick((x) => x + 1), wait);
      return () => clearTimeout(t);
    }
    const mine = token.current;
    inFlight.current = true;
    setFetching(true);
    api
      .step()
      .then((r) => {
        if (mine !== token.current) return;
        if (r.crisis) return crisis();
        if (r.stale) return;
        if (!r.ok || !r.message || !r.view) {
          if (r.error && QUIET_ERRORS.includes(r.error)) return;
          retryAt.current = Date.now() + 4000;
          notice(`${r.error ?? 'The emotions went quiet for a moment.'} Trying again…`);
          return;
        }
        notice(null);
        dispatch({ type: 'ENQUEUE', item: { message: r.message, view: r.view } });
      })
      .catch((err) => {
        console.error('[outside-in]', err);
        retryAt.current = Date.now() + 4000;
        notice('The emotions could not be reached. Trying again…');
      })
      .finally(() => {
        inFlight.current = false;
        setFetching(false);
      });
  }, [generate, s.queue.length, fetching, tick, api, crisis, notice, dispatch]);

  // Put the next generated line on stage once the current one has been read.
  // A short breath after the previous line (none before the very first one).
  useEffect(() => {
    if (!advance || s.displaying || s.queue.length === 0) return;
    const t = setTimeout(() => dispatch({ type: 'SHOW' }), s.current ? BETWEEN_LINES_MS : 400);
    return () => clearTimeout(t);
  }, [advance, s.displaying, s.queue.length, s.current, dispatch]);

  // Reading time. Pausing, Wait! or Ask freezes it; it restarts when the conversation resumes.
  useEffect(() => {
    if (!s.displaying || !s.current || s.paused || s.composer || s.safety) return;
    const t = setTimeout(() => dispatch({ type: 'DISPLAY_DONE' }), readingMs(s.current.text));
    return () => clearTimeout(t);
  }, [s.displaying, s.current, s.paused, s.composer, s.safety, dispatch]);

  // ---- user actions ------------------------------------------------------------

  async function startSession(userAvatar: string, researchConsent: boolean) {
    const r = await guarded(() => api.startSession({ userAvatar, researchConsent }));
    if (!r) return;
    token.current++;
    setReflection(null);
    dispatch({ type: 'SESSION', session: r.session });
  }

  async function submitEvent(text: string) {
    setBusy(true);
    const r = await guarded(() => api.submitEvent(text));
    setBusy(false);
    if (!r) return;
    if (r.crisis) return crisis();
    if (!r.ok || !r.view) return notice(r.error ?? 'Could not start the conversation.');
    dispatch({ type: 'EVENT', text: text.trim(), view: r.view });
  }

  async function sendWait(text: string) {
    token.current++;
    const r = await guarded(() => api.intervene({ text, lastShownId: lastAgentId(s) }));
    if (!r) return;
    if (r.crisis) return crisis();
    if (!r.ok || !r.message || !r.view) return notice(r.error ?? 'Could not add that.');
    dispatch({ type: 'USER_LINE', message: r.message, view: r.view });
  }

  async function sendAsk(emotion: EmotionId, text: string) {
    token.current++;
    const r = await guarded(() => api.askEmotion({ emotion, text, lastShownId: lastAgentId(s) }));
    if (!r) return;
    if (r.crisis) return crisis();
    if (!r.ok || !r.message || !r.view) return notice(r.error ?? 'Could not ask that.');
    dispatch({ type: 'USER_LINE', message: r.message, view: r.view });
  }

  async function reply(text: string) {
    const questionId = s.view.pendingQuestionId;
    if (!questionId) return;
    const r = await guarded(() => api.answer({ questionId, text }));
    if (!r) return;
    if (r.crisis) return crisis();
    if (!r.ok || !r.message || !r.view) return notice(r.error ?? 'Could not send that.');
    dispatch({ type: 'USER_LINE', message: r.message, view: r.view });
  }

  async function skip(mode: 'skip' | 'continue') {
    const r = await guarded(() => api.skipQuestion({ questionId: s.view.pendingQuestionId, mode }));
    if (r?.view) dispatch({ type: 'VIEW', view: r.view });
  }

  async function react(message: Message, reaction: Reaction) {
    setMenu(null);
    if (reaction === 'reject') token.current++;
    const r = await guarded(() => api.feedback({ messageId: message.id, reaction, lastShownId: lastAgentId(s) }));
    if (!r || !r.ok) return;
    dispatch({ type: 'FEEDBACK', messageId: message.id, reaction });
    if (reaction === 'reject') dispatch({ type: 'DROP_QUEUE' });
    if (r.view) dispatch({ type: 'VIEW', view: r.view });
  }

  async function togglePause() {
    const paused = !s.paused;
    dispatch({ type: 'PAUSE', paused });
    await guarded(() => api.setPaused(paused));
  }

  async function openReflection() {
    await guarded(() => api.setReflecting(true));
    dispatch({ type: 'GO', screen: 'reflection' });
  }

  async function saveReflection(r: Reflection): Promise<boolean> {
    const res = await guarded(() => api.saveReflection(r));
    if (!res) return false;
    if (res.crisis) {
      crisis();
      return false;
    }
    if (res.ok) setReflection(r);
    return res.ok;
  }

  async function endSession(r: Reflection) {
    const hasText = r.recognizedEmotions.trim() || r.influence.trim() || r.currentUnderstanding.trim();
    if (hasText && JSON.stringify(r) !== JSON.stringify(reflection) && !(await saveReflection(r))) return;
    token.current++;
    await guarded(() => api.endSession());
    dispatch({ type: 'GO', screen: 'ended' });
  }

  async function downloadLog() {
    const text = await guarded(() => api.exportLog());
    if (!text) return notice('There is no saved log for this session.');
    const url = URL.createObjectURL(new Blob([text], { type: 'application/x-ndjson' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `outside-in-session-${s.session?.id ?? 'log'}.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---- derived view ------------------------------------------------------------

  const emotions = (s.session?.conditions.allowedEmotions ?? EMOTION_IDS) as EmotionId[];
  const states = agentStates(s);
  const bubbles: Partial<Record<EmotionId, CanvasBubble>> = {};
  if (s.current) bubbles[s.current.speaker as EmotionId] = { message: s.current, dim: false };
  // The user's line stays up until an emotion answers; then the answer's "→ you" carries the thread.
  const lastShown = s.shown[s.shown.length - 1];
  const userBubble = lastShown?.speaker === 'user' ? lastShown : null;
  const question = s.view.pendingQuestionId ? s.shown.find((m) => m.id === s.view.pendingQuestionId) ?? null : null;
  const thinking = advance && fetching && s.queue.length === 0 && !s.displaying;
  const userAvatarUrl = USER_AVATARS[s.session?.userAvatar ?? ''] ?? Object.values(USER_AVATARS)[0];

  return (
    <>
      {s.screen === 'cover' && <CoverScreen onEnter={() => dispatch({ type: 'GO', screen: 'welcome' })} />}
      {s.screen === 'welcome' && <WelcomeScreen onStart={startSession} onBack={() => dispatch({ type: 'GO', screen: 'cover' })} />}
      {s.screen === 'event' && <EventScreen onSubmit={submitEvent} busy={busy} />}

      {s.screen === 'conversation' && (
        <div className={`stage${historyOpen ? '' : ' history-closed'}`} data-component="ConversationScreen">
          <header className="topbar">
            <span className="brand">Outside In</span>
            <button className={`event-pill${eventOpen ? ' expanded' : ''}`} onClick={() => setEventOpen(!eventOpen)} title="Your experience">
              <span className="eyebrow" style={{ fontSize: 14 }}>Your experience</span>
              <span className="text">{s.event}</span>
            </button>
            {!historyOpen && (
              <button className="btn btn-small" onClick={() => setHistoryOpen(true)}>‹ Conversation</button>
            )}
            <ResearcherPanel inline info={s.info} session={s.session} showReasons={showReasons} onToggleReasons={setShowReasons} onExportLog={downloadLog} />
          </header>

          <section className="world" aria-label="Inner world">
            <InnerSpaceCanvas
              emotions={emotions}
              states={states}
              bubbles={bubbles}
              userBubble={userBubble}
              userAvatarUrl={userAvatarUrl}
              thinking={thinking}
              frozen={s.paused || s.safety}
              feedback={s.feedback}
              onEmotionClick={(id) => dispatch({ type: 'COMPOSER', composer: { kind: 'ask', emotion: id } })}
              onBubbleClick={(message, rect) => setMenu({ message, rect })}
            />
            {s.notice && <div className="notice" role="alert">{s.notice}</div>}
            {s.view.suggestReflection && !s.reflectionToastDismissed && !s.composer && !question && (
              <div className="toast" role="status">
                <span>You&rsquo;ve explored this from a few sides. Reflect whenever you&rsquo;re ready, or keep listening.</span>
                <button className="btn btn-primary btn-small" onClick={openReflection}>Reflect</button>
                <button className="btn btn-ghost btn-small" onClick={() => dispatch({ type: 'DISMISS_REFLECTION_TOAST' })}>Keep listening</button>
              </div>
            )}
            {menu && (
              <ReactionMenu
                value={s.feedback[menu.message.id]}
                style={{ position: 'fixed', left: Math.min(menu.rect.left, window.innerWidth - 230), top: menu.rect.bottom + 6 }}
                onClose={() => setMenu(null)}
                onPick={(r) => react(menu.message, r)}
              />
            )}
          </section>

          <section className="dock" aria-label="Controls">
            {(!s.started || s.guide) && !s.composer ? (
              <GuideCard intro={!s.started} onDone={() => dispatch(s.started ? { type: 'GUIDE', open: false } : { type: 'START_LISTENING' })} />
            ) : s.composer ? (
              <ComposerCard
                key={s.composer.kind}
                kind={s.composer.kind}
                emotion={s.composer.kind === 'ask' ? s.composer.emotion : null}
                emotions={emotions}
                onPick={(id) => dispatch({ type: 'COMPOSER', composer: { kind: 'ask', emotion: id } })}
                onCancel={() => dispatch({ type: 'COMPOSER', composer: null })}
                onSend={(text) => (s.composer?.kind === 'ask' && s.composer.emotion ? sendAsk(s.composer.emotion, text) : sendWait(text))}
              />
            ) : question ? (
              <QuestionCard key={question.id} question={question} onReply={reply} onSkip={skip} />
            ) : s.view.agentsPaused ? (
              <div className="world-card" role="status">
                <p className="question">The emotions have said what they can for now. They&rsquo;re waiting for you.</p>
                <div className="row">
                  <button className="btn btn-small" onClick={() => skip('continue')}>Continue listening</button>
                  <button className="btn btn-primary btn-small" onClick={() => dispatch({ type: 'COMPOSER', composer: { kind: 'wait' } })}>Add something</button>
                </div>
              </div>
            ) : null}
            {s.started && !s.guide && !s.composer && !question && !s.view.agentsPaused && <EmotionRoster emotions={emotions} states={states} onAsk={(id) => dispatch({ type: 'COMPOSER', composer: { kind: 'ask', emotion: id } })} />}
            <div className="controls">
              <button className="btn btn-wait" data-action="wait" disabled={s.composer?.kind === 'wait'} onClick={() => dispatch({ type: 'COMPOSER', composer: { kind: 'wait' } })}>
                Wait!
              </button>
              <button className="btn" data-action="ask" onClick={() => dispatch({ type: 'COMPOSER', composer: { kind: 'ask', emotion: null } })}>Ask an Emotion</button>
              <button className="btn" data-action="pause" onClick={togglePause}>{s.paused ? '▶ Resume' : '❚❚ Pause'}</button>
              <span className="spacer" style={{ flex: 1 }} />
              <button className="btn btn-ghost" data-action="guide" aria-label="How this works" onClick={() => dispatch({ type: 'GUIDE', open: !s.guide })} disabled={!s.started}>? Guide</button>
              <button className={`btn${s.view.suggestReflection ? ' btn-primary btn-glow' : ''}`} data-action="reflect" onClick={openReflection} disabled={!s.started}>Reflect</button>
            </div>
          </section>

          {historyOpen && (
            <ConversationHistory messages={s.shown} feedback={s.feedback} showReasons={showReasons} onReact={react} onClose={() => setHistoryOpen(false)} />
          )}
        </div>
      )}

      {s.screen === 'reflection' && (
        <ReflectionScreen
          event={s.event}
          messages={s.shown}
          initial={reflection}
          onBack={async () => {
            await guarded(() => api.setReflecting(false));
            dispatch({ type: 'GO', screen: 'conversation' });
          }}
          onSave={saveReflection}
          onEnd={endSession}
        />
      )}

      {s.screen === 'ended' && (
        <EndScreen event={s.event} reflection={reflection} canDownload={!!s.session?.researchConsent} onDownload={downloadLog} onRestart={() => dispatch({ type: 'RESET' })} />
      )}

      {s.screen !== 'cover' && s.screen !== 'conversation' && (
        <ResearcherPanel info={s.info} session={s.session} showReasons={showReasons} onToggleReasons={setShowReasons} onExportLog={downloadLog} />
      )}

      {/* Safety has priority over every screen and state. */}
      <SafetyOverlay
        isVisible={s.safety}
        onDismiss={async () => {
          await guarded(() => api.closeSafety());
          dispatch({ type: 'SAFETY', open: false });
          // Before the conversation starts there is nothing to resume.
          if (s.screen !== 'conversation') dispatch({ type: 'PAUSE', paused: false });
        }}
      />
    </>
  );
}
