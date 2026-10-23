import { useState } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { AppState } from '@shared/state';

export interface InterventionBarProps {
  appState: AppState;
  onSpeakToAll: (text: string) => void;
  onAskEmotion: (emotionId: EmotionId, text: string) => void;
  onTogglePause: () => void;
  activeTarget: EmotionId | null; // set when an avatar was clicked
}

/** Stub. Ask one, speak to all, and pause in one row. */
export function InterventionBar({ appState, onTogglePause }: InterventionBarProps) {
  const [inputText] = useState('');
  return (
    <section data-component="InterventionBar" data-input={inputText.length}>
      <span>InterventionBar (stub) · state: {appState}</span>
      {(appState === 'reacting' || appState === 'paused') && (
        <button onClick={onTogglePause}>{appState === 'paused' ? 'Resume' : 'Pause'}</button>
      )}
    </section>
  );
}
