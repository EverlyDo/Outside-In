import { createElement as h, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MOVEMENT_PROFILES } from '@shared/movement-profiles';
import { createSession } from '../src/renderer/src/state/store';
import { OnboardingFlow } from '../src/renderer/src/components/OnboardingFlow';
import { InnerSpaceCanvas } from '../src/renderer/src/components/InnerSpaceCanvas';
import { EventComposer } from '../src/renderer/src/components/EventComposer';
import { DialogueLog } from '../src/renderer/src/components/DialogueLog';
import { InterventionBar } from '../src/renderer/src/components/InterventionBar';
import { ReflectionPanel } from '../src/renderer/src/components/ReflectionPanel';
import { SafetyOverlay } from '../src/renderer/src/components/SafetyOverlay';
import { ResearcherPanel } from '../src/renderer/src/components/ResearcherPanel';

const noop = () => {};
const stubs: Record<string, ReactElement> = {
  OnboardingFlow: h(OnboardingFlow, { onComplete: noop }),
  InnerSpaceCanvas: h(InnerSpaceCanvas, {
    emotions: [{ id: 'fear', name: 'Fear', color: 'var(--color-fear)', avatarUrl: '', movementProfile: MOVEMENT_PROFILES.fear }],
    appState: 'waiting',
    currentEvent: null,
    activeUtterances: [],
    onEmotionClick: noop,
  }),
  EventComposer: h(EventComposer, { appState: 'waiting', onSubmit: noop }),
  DialogueLog: h(DialogueLog, { utterances: [], researcherMode: false, autoAdvance: false, onNextTick: noop }),
  InterventionBar: h(InterventionBar, { appState: 'reacting', onSpeakToAll: noop, onAskEmotion: noop, onTogglePause: noop, activeTarget: null }),
  ReflectionPanel: h(ReflectionPanel, { viewpointSummary: {}, onComplete: noop }),
  SafetyOverlay: h(SafetyOverlay, { isVisible: true, onDismiss: noop }),
  ResearcherPanel: h(ResearcherPanel, { session: createSession({ userName: 'Sam', userAvatar: '', selectedEmotions: ['fear', 'joy'] }), onUpdateCondition: noop, onExportLog: noop }),
};

describe('component stubs', () => {
  for (const [name, el] of Object.entries(stubs)) {
    it(`${name} renders`, () => {
      expect(renderToString(el)).toContain(`data-component="${name}"`);
    });
  }
});
