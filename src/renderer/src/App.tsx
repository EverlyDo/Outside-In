import { DEFINITIONS_V1 } from '@shared/emotion-definitions';
import { MOVEMENT_PROFILES } from '@shared/movement-profiles';
import type { AppEvent } from '@shared/state';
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

export function App() {
  const [state, dispatch] = useUiStore();
  const send = (event: AppEvent) => dispatch({ type: 'MACHINE', event });
  const appState = state.machine.state;
  const session = state.session;

  /** Every text in point passes the crisis check before it is used. */
  async function checked(point: Parameters<typeof window.outsideIn.checkText>[0], text: string): Promise<boolean> {
    const r = await window.outsideIn.checkText(point, text);
    if (r.crisis) send({ type: 'CRISIS_DETECTED' });
    return !r.crisis;
  }

  const emotions: CanvasEmotion[] = (session?.selectedEmotions ?? []).map((id) => ({
    id,
    name: DEFINITIONS_V1[id].displayName,
    color: colorToken(id),
    avatarUrl: AVATARS[id],
    movementProfile: MOVEMENT_PROFILES[id],
  }));

  return (
    <>
      {state.screen === 'onboarding' ? (
        <OnboardingFlow onComplete={(s) => dispatch({ type: 'ONBOARDING_DONE', session: s })} />
      ) : (
        // Main screen layout from the doc: canvas center, composer + intervention bar bottom, dialogue log right.
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gridTemplateRows: '1fr auto', height: '100vh' }}>
          <InnerSpaceCanvas
            emotions={emotions}
            appState={appState}
            currentEvent={session?.rounds.at(-1)?.eventText ?? null}
            activeUtterances={[]}
            onEmotionClick={(id) => dispatch({ type: 'SET_TARGET', emotionId: id })}
          />
          <div style={{ gridRow: '1 / span 2', gridColumn: 2, overflow: 'auto' }}>
            <DialogueLog
              utterances={state.log}
              researcherMode={session?.showEvidenceChips ?? false}
              autoAdvance={session?.autoAdvance ?? false}
              onNextTick={() => send({ type: 'MOMENT_DONE' })}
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
            <EventComposer
              appState={appState}
              onSubmit={async (text) => (await checked('event', text)) && send({ type: 'EVENT_SUBMITTED' })}
            />
            <InterventionBar
              appState={appState}
              activeTarget={state.activeTarget}
              onSpeakToAll={(text) => void checked('intervention', text)}
              onAskEmotion={(_id, text) => void checked('intervention', text)}
              onTogglePause={() => send({ type: appState === 'paused' ? 'RESUME' : 'PAUSE' })}
            />
          </div>
          {appState === 'reflection' && (
            <ReflectionPanel viewpointSummary={{}} onComplete={() => send({ type: 'REFLECTION_DONE' })} />
          )}
        </div>
      )}
      {/* Safety has priority over every screen and state. */}
      <SafetyOverlay isVisible={appState === 'safety'} onDismiss={() => send({ type: 'SAFETY_CLOSED' })} />
    </>
  );
}
