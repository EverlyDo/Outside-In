import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { StoreProvider, INITIAL_UI } from '../src/renderer/src/state/store';
import { OnboardingFlow } from '../src/renderer/src/components/OnboardingFlow';
import { InnerSpaceCanvas } from '../src/renderer/src/components/InnerSpaceCanvas';
import { EventComposer } from '../src/renderer/src/components/EventComposer';
import { DialogueLog } from '../src/renderer/src/components/DialogueLog';
import { InterventionBar } from '../src/renderer/src/components/InterventionBar';
import { ReflectionPanel } from '../src/renderer/src/components/ReflectionPanel';
import { SafetyOverlay } from '../src/renderer/src/components/SafetyOverlay';
import { ResearcherPanel } from '../src/renderer/src/components/ResearcherPanel';

const stubs = { OnboardingFlow, InnerSpaceCanvas, EventComposer, DialogueLog, InterventionBar, ReflectionPanel, SafetyOverlay, ResearcherPanel };

describe('component stubs', () => {
  for (const [name, C] of Object.entries(stubs)) {
    it(`${name} renders`, () => {
      const html = renderToString(h(StoreProvider, { initial: INITIAL_UI, children: h(C) }));
      expect(html).toContain(`data-component="${name}"`);
    });
  }
});
