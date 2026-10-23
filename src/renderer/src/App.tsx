import { StoreProvider, useStore } from './state/store';
import { OnboardingFlow } from './components/OnboardingFlow';
import { InnerSpaceCanvas } from './components/InnerSpaceCanvas';
import { EventComposer } from './components/EventComposer';
import { DialogueLog } from './components/DialogueLog';
import { InterventionBar } from './components/InterventionBar';
import { ReflectionPanel } from './components/ReflectionPanel';
import { SafetyOverlay } from './components/SafetyOverlay';
import { ResearcherPanel } from './components/ResearcherPanel';

/** Main screen layout from the doc: canvas center, composer + intervention bar bottom, dialogue log right. */
function MainScreen() {
  const { state } = useStore();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gridTemplateRows: '1fr auto', height: '100vh' }}>
      <InnerSpaceCanvas />
      <div style={{ gridRow: '1 / span 2', gridColumn: 2, overflow: 'auto' }}>
        {state.researcherOpen ? <ResearcherPanel /> : <DialogueLog />}
      </div>
      <div>
        <EventComposer />
        <InterventionBar />
      </div>
      {state.machine.state === 'reflection' && <ReflectionPanel />}
    </div>
  );
}

function Routes() {
  const { state } = useStore();
  return (
    <>
      {state.screen === 'onboarding' ? <OnboardingFlow /> : <MainScreen />}
      {/* Safety has priority over every screen and state. */}
      {state.machine.state === 'safety' && <SafetyOverlay />}
    </>
  );
}

export function App() {
  return (
    <StoreProvider>
      <Routes />
    </StoreProvider>
  );
}
