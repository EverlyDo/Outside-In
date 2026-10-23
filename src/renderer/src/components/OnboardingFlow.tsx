import { useState } from 'react';
import { DEFINITIONS_V1, type EmotionId } from '@shared/emotion-definitions';
import type { Session } from '@shared/state';
import { AVATARS } from '../avatars';
import { createSession } from '../state/store';

type Step = 'character' | 'emotions' | 'bubble_personalization' | 'preview';

/** Stub. Character creation, emotion selection (min 2), bubble editing and preview. */
export function OnboardingFlow({ onComplete }: { onComplete: (sessionConfig: Session) => void }) {
  const [step] = useState<Step>('character');
  const [userName] = useState('');
  const [userAvatar] = useState('');
  const [selectedEmotions] = useState<EmotionId[]>(['joy', 'sadness', 'fear', 'disgust', 'anger']);
  const [bubbleTexts] = useState<Partial<Record<EmotionId, string>>>({});
  const [neutralSceneId] = useState('');
  return (
    <section data-component="OnboardingFlow" data-step={step} data-scene={neutralSceneId} className="onboarding-screen">
      <div>
        <h1>Outside In</h1>
        <p>OnboardingFlow (stub)</p>
        <div className="emotion-card-row">
          {selectedEmotions.map((id) => (
            <div key={id} className="emotion-card">
              <img className="avatar-outline" data-emotion={id} src={AVATARS[id]} alt="" width={96} height={96} />
              <strong>{DEFINITIONS_V1[id].displayName}</strong>
              {bubbleTexts[id] && <span className="speech-bubble" data-emotion={id}>{bubbleTexts[id]}</span>}
            </div>
          ))}
        </div>
        <button onClick={() => onComplete(createSession({ userName, userAvatar, selectedEmotions }))}>Continue</button>
      </div>
    </section>
  );
}
