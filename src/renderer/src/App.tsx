import { useEffect } from 'react';
import { DEFINITIONS_V1, type EmotionId } from '@shared/emotion-definitions';
import type { MomentResult } from '@shared/ipc';
import { MOVEMENT_PROFILES } from '@shared/movement-profiles';
import type { AppEvent, Utterance } from '@shared/state';
import { useUiStore } from './state/store';
import { AVATARS, colorToken } from './avatars';
import { OnboardingFlow } from './components/OnboardingFlow';
import { InnerSpaceCanvas, type CanvasEmotion } from './components/InnerSpaceCanvas';
import { EventComposer } from './components/EventComposer';
import { DialogueLog } from './components/DialogueLog';
import { InterventionBar } from './components/InterventionBar';
import { ReflectionPanel } from './components/ReflectionPanel';
import { SafetyOverlay } from './components/SafetyOverlay';
import { ResearcherPanel } from './components/ResearcherPanel';

/** Pause before an automatic Next, when the researcher turned auto advance on. */
const AUTO_ADVANCE_MS = 2500;

export function App() {
  const [state, dispatch] = useUiStore();
  const api = window.outsideIn;
  const send = (event: AppEvent) => dispatch({ type: 'MACHINE', event });
  const appState = state.machine.state;
  const session = state.session;

  /** Apply what main returned for a moment. Returns true when the moment was accepted. */
  function apply(r: MomentResult): boolean {
    if (r.crisis) {
      dispatch({ type: 'CLEAR_PENDING' });
      send({ type: 'CRISIS_DETECTED' });
      return false;
    }
    if (!r.ok) {
      console.warn(`[outside-in] ${r.error}`);
      return false;
    }
    dispatch({ type: 'MOMENT', utterances: r.utterances, roundComplete: r.roundComplete });
    return true;
  }

  async function submitEvent(text: string) {
    const r = await api.submitEvent(text);
    if (r.ok) {
      dispatch({ type: 'NEW_EVENT', text });
      send({ type: 'EVENT_SUBMITTED' });
    }
    apply(r);
  }

  /** Next: wait for the current bubbles, end the round once everyone reacted, else stage the next moment. */
  async function next() {
    if (appState !== 'reacting' || state.pending.length > 0) return;
    if (state.roundComplete) return send({ type: 'ROUND_COMPLETE' });
    if (apply(await api.nextMoment())) send({ type: 'MOMENT_DONE' });
  }

  // Raise the next bubble at its own time. Pausing or a safety stop clears the timer.
  useEffect(() => {
    const first = state.pending[0];
    if (appState !== 'reacting' || !first) return;
    const t = setTimeout(() => dispatch({ type: 'REVEAL' }), Math.max(0, first.delayMs - state.momentClock));
    return () => clearTimeout(t);
  }, [appState, state.pending, state.momentClock, dispatch]);

  // Optional automatic advance (researcher condition); manual Next is the default.
  useEffect(() => {
    if (!session?.autoAdvance || appState !== 'reacting' || state.pending.length > 0) return;
    const t = setTimeout(next, AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
  });

  async function togglePause() {
    const kind = appState === 'paused' ? 'resume' : 'pause';
    const r = await api.intervene({ kind });
    if (r.ok) send({ type: kind === 'pause' ? 'PAUSE' : 'RESUME' });
  }

  const emotions: CanvasEmotion[] = (session?.selectedEmotions ?? []).map((id) => ({
    id,
    name: DEFINITIONS_V1[id].displayName,
    color: colorToken(id),
    avatarUrl: AVATARS[id],
    movementProfile: MOVEMENT_PROFILES[id],
  }));

  // Latest bubble per emotion in this round, and each emotion's first reading for the reflection.
  const latest = new Map<string, Utterance>();
  const firstReading: Partial<Record<EmotionId, string>> = {};
  for (const u of state.roundLines) {
    latest.set(u.speakerId, u);
    if (u.speakerId !== 'user') firstReading[u.speakerId] ??= u.text;
  }

  return (
    <>
      {state.screen === 'onboarding' ? (
        <OnboardingFlow
          onComplete={async (draft) => {
            const { session: s, crisis } = await api.startSession({
              userName: draft.userName,
              userAvatar: draft.userAvatar,
              selectedEmotions: draft.selectedEmotions,
              voices: draft.voices,
            });
            dispatch({ type: 'ONBOARDING_DONE', session: s });
            if (crisis) send({ type: 'CRISIS_DETECTED' });
          }}
        />
      ) : (
        // Main screen layout from the doc: canvas center, composer + intervention bar bottom, dialogue log right.
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gridTemplateRows: '1fr auto', height: '100vh' }}>
          <InnerSpaceCanvas
            emotions={emotions}
            appState={appState}
            currentEvent={state.currentEvent}
            activeUtterances={[...latest.values()]}
            onEmotionClick={(id) => dispatch({ type: 'SET_TARGET', emotionId: id })}
          />
          <div style={{ gridRow: '1 / span 2', gridColumn: 2, overflow: 'auto' }}>
            <DialogueLog
              utterances={state.log}
              researcherMode={session?.showEvidenceChips ?? false}
              autoAdvance={session?.autoAdvance ?? false}
              onNextTick={next}
            />
            {session && (
              <ResearcherPanel
                session={session}
                onUpdateCondition={(key, value) => dispatch({ type: 'SET_CONDITION', key, value })}
                onExportLog={() => {}}
              />
            )}
          </div>
          <div>
            <EventComposer appState={appState} onSubmit={submitEvent} />
            <InterventionBar
              appState={appState}
              activeTarget={state.activeTarget}
              onSpeakToAll={async (text) => apply(await api.intervene({ kind: 'speak_all', text }))}
              onAskEmotion={async (id, text) => apply(await api.intervene({ kind: 'ask_one', targetEmotionId: id, text }))}
              onTogglePause={togglePause}
            />
          </div>
          {appState === 'reflection' && (
            <ReflectionPanel
              viewpointSummary={firstReading}
              onComplete={async (reflection) => {
                const { crisis } = await api.submitReflection(reflection);
                send({ type: crisis ? 'CRISIS_DETECTED' : 'REFLECTION_DONE' });
              }}
            />
          )}
        </div>
      )}
      {/* Safety has priority over every screen and state. */}
      <SafetyOverlay
        isVisible={appState === 'safety'}
        onDismiss={async () => {
          await api.closeSafety();
          send({ type: 'SAFETY_CLOSED' });
        }}
      />
    </>
  );
}
