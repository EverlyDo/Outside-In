import { useState } from 'react';
import type { EmotionId } from '@shared/emotion-definitions';
import type { AppState } from '@shared/state';

export interface InterventionBarProps {
  appState: AppState;
  onSpeakToAll: (text: string) => void;
  onAskEmotion: (emotionId: EmotionId, text: string) => void;
  onTogglePause: () => void;
  activeTarget: EmotionId | null;
}

export function InterventionBar({ appState, onTogglePause, onSpeakToAll, onAskEmotion, activeTarget }: InterventionBarProps) {
  const [inputText, setInputText] = useState('');

  if (appState !== 'reacting' && appState !== 'paused') return null;

  const handleSend = () => {
    if (!inputText.trim()) return;
    if (activeTarget) {
      onAskEmotion(activeTarget, inputText);
    } else {
      onSpeakToAll(inputText);
    }
    setInputText('');
  };

  return (
    <section data-component="InterventionBar" data-input={inputText.length} style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
      <input 
        type="text" 
        value={inputText}
        onChange={(e) => setInputText(e.target.value)}
        placeholder={activeTarget ? `Ask ${activeTarget}...` : "Speak to all emotions..."} 
        style={{ flex: 1, padding: '10px', border: '1px solid var(--border-default)', borderRadius: '6px' }}
        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
      />
      <button 
        onClick={handleSend}
        style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
      >
        Speak
      </button>
      <button 
        onClick={onTogglePause}
        style={{ padding: '10px 20px', borderRadius: '6px', background: '#e5e5ea', color: '#1d1d1f', border: 'none', cursor: 'pointer' }}
      >
        {appState === 'paused' ? 'Resume' : 'Pause'}
      </button>
    </section>
  );
}
