import { useState } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { Reflection } from '@shared/state';

type Step = 'viewpoint' | 'third_person' | 'keep_line';

export interface ReflectionPanelProps {
  viewpointSummary: Partial<Record<EmotionId, string>>;
  onComplete: (reflectionData: Reflection) => void;
}

/** Stub. Viewpoint summary, third person sentence, line to keep, in that order. */
export function ReflectionPanel({ onComplete }: ReflectionPanelProps) {
  const [step] = useState<Step>('viewpoint');
  return (
    <section data-component="ReflectionPanel" data-step={step}>
      <p>ReflectionPanel (stub)</p>
      <button onClick={() => onComplete({ thirdPersonSentence: '', keptLine: '' })}>Done</button>
    </section>
  );
}
