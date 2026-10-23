import { useState } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { Session } from '@shared/state';
import { createSession } from '../state/store';

type Step = 'character' | 'emotions' | 'bubble_personalization' | 'preview';

/** Stub. Character creation, emotion selection (min 2), bubble editing and preview. */
export function OnboardingFlow({ onComplete }: { onComplete: (session: Session) => void }) {
  const [step] = useState<Step>('character');
  const [userName] = useState('');
  const [userAvatar] = useState('');
  const [selectedEmotions] = useState<EmotionId[]>(['joy', 'sadness', 'fear', 'disgust', 'anger']);
  return (
    <section data-component="OnboardingFlow" data-step={step}>
      <h1>Outside In</h1>
      <p>OnboardingFlow (stub)</p>
      <button onClick={() => onComplete(createSession({ userName, userAvatar, selectedEmotions }))}>Continue</button>
    </section>
  );
}
