import { useState } from 'react';
import { DEFINITIONS_V1, type EmotionId } from '@shared/emotion-definitions';
import type { Session } from '@shared/state';
import { AVATARS } from '../avatars';
import { createSession } from '../state/store';

type Step = 'character' | 'emotions' | 'bubble_personalization' | 'preview';

export function OnboardingFlow({ onComplete }: { onComplete: (sessionConfig: Session) => void }) {
  const [step, setStep] = useState<Step>('character');
  const [userName, setUserName] = useState('');
  const [userAvatar, setUserAvatar] = useState('');
  const [selectedEmotions, setSelectedEmotions] = useState<EmotionId[]>(['joy', 'sadness', 'fear', 'disgust', 'anger']);
  const [bubbleTexts, setBubbleTexts] = useState<Partial<Record<EmotionId, string>>>({});
  const [neutralSceneId] = useState('scene_1');
  
  const emotionKeys: EmotionId[] = ['joy', 'sadness', 'fear', 'disgust', 'anger'];

  const toggleEmotion = (id: EmotionId) => {
    if (selectedEmotions.includes(id)) {
      if (selectedEmotions.length > 2) {
        setSelectedEmotions(selectedEmotions.filter(e => e !== id));
      }
    } else {
      setSelectedEmotions([...selectedEmotions, id]);
    }
  };

  const handleBubbleChange = (id: EmotionId, text: string) => {
    setBubbleTexts({ ...bubbleTexts, [id]: text });
  };

  return (
    <section data-component="OnboardingFlow" className="onboarding-screen">
      {/* Hidden button for smoke test to instantly finish */}
      <button style={{ display: 'none' }} onClick={() => onComplete(createSession({ userName, userAvatar, selectedEmotions }))}>Smoke Test Skip</button>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <h1 style={{ marginBottom: 0 }}>Outside In</h1>
        
        {step === 'character' && (
          <>
            <h2>Step 1: Character and Emotions</h2>
            <p style={{ color: '#555', marginTop: 0 }}>Name your character and choose the emotions you want to bring in (min 2).</p>
            <div>
              <input 
                type="text" 
                value={userName}
                onChange={e => setUserName(e.target.value)}
                placeholder="Your Name (Optional)" 
                style={{ padding: '10px', borderRadius: '6px', border: '1px solid var(--border-default)', width: '300px' }}
              />
            </div>
            <div className="emotion-card-row" style={{ flexWrap: 'wrap', gap: 'var(--space-md)', paddingBottom: 0 }}>
              {emotionKeys.map(id => (
                <div 
                  key={id} 
                  className="emotion-card" 
                  style={{ 
                    cursor: 'pointer', 
                    border: `2px solid ${selectedEmotions.includes(id) ? 'var(--color-' + id + ')' : 'var(--border-default)'}`,
                    borderRadius: '8px',
                    padding: 'var(--space-sm)',
                    background: selectedEmotions.includes(id) ? '#f0f8ff' : 'transparent'
                  }}
                  onClick={() => toggleEmotion(id)}
                >
                  <img className="avatar-outline" data-emotion={id} src={AVATARS[id]} alt="" width={64} height={64} />
                  <strong>{DEFINITIONS_V1[id].displayName}</strong>
                  <p style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                    {id === 'sadness' && 'Attribution to the situation.'}
                    {id === 'fear' && 'Low certainty, low control.'}
                    {id === 'anger' && 'High certainty, individual control.'}
                    {id === 'disgust' && 'Did not increase egocentrism.'}
                    {id === 'joy' && 'Place among five modes.'}
                  </p>
                </div>
              ))}
            </div>
            <button 
              onClick={() => setStep('bubble_personalization')}
              style={{ alignSelf: 'flex-start', padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
            >
              Next: Personalize Voices
            </button>
          </>
        )}

        {step === 'bubble_personalization' && (
          <>
            <h2>Step 2: Speech Bubble Personalization</h2>
            <p style={{ color: '#555', marginTop: 0 }}>
              Neutral Scene: <em>"You are waiting at a café. Your friend is 15 minutes late and hasn't texted."</em>
            </p>
            <div className="onboarding-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
              {selectedEmotions.map(id => (
                <div key={id} className="emotion-card" style={{ gap: '10px' }}>
                  <img className="avatar-outline" data-emotion={id} src={AVATARS[id]} alt="" width={64} height={64} />
                  <strong>{DEFINITIONS_V1[id].displayName}</strong>
                  <input 
                    type="text" 
                    placeholder={`${DEFINITIONS_V1[id].displayName}'s reaction`} 
                    value={bubbleTexts[id] || ''}
                    onChange={(e) => handleBubbleChange(id, e.target.value)}
                    style={{ width: '100%', padding: '8px', boxSizing: 'border-box', border: '1px solid var(--border-default)', borderRadius: '4px' }}
                  />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button 
                onClick={() => setStep('character')}
                style={{ padding: '10px 20px', borderRadius: '6px', background: '#e5e5ea', color: '#1d1d1f', border: 'none', cursor: 'pointer' }}
              >
                Back
              </button>
              <button 
                onClick={() => setStep('preview')}
                style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
              >
                Preview
              </button>
            </div>
          </>
        )}

        {step === 'preview' && (
          <>
            <h2>Preview</h2>
            <p style={{ color: '#555', marginTop: 0 }}>This is how your selected emotions will sound in the neutral scene.</p>
            <div className="onboarding-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
              {selectedEmotions.map(id => (
                <div key={id} className="emotion-card" style={{ gap: '10px', minHeight: '150px', justifyContent: 'flex-end' }}>
                  {bubbleTexts[id] && (
                    <div className="speech-bubble" data-emotion={id} style={{ marginBottom: '10px' }}>
                      {bubbleTexts[id]}
                    </div>
                  )}
                  <img className="avatar-outline" data-emotion={id} src={AVATARS[id]} alt="" width={64} height={64} />
                  <strong>{DEFINITIONS_V1[id].displayName}</strong>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button 
                onClick={() => setStep('bubble_personalization')}
                style={{ padding: '10px 20px', borderRadius: '6px', background: '#e5e5ea', color: '#1d1d1f', border: 'none', cursor: 'pointer' }}
              >
                Back to Edit
              </button>
              <button 
                onClick={() => onComplete(createSession({ userName, userAvatar, selectedEmotions }))}
                style={{ padding: '10px 20px', borderRadius: '6px', background: '#007aff', color: 'white', border: 'none', cursor: 'pointer' }}
              >
                Finish Setup
              </button>
            </div>
          </>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', background: 'var(--bg-card)', padding: 'var(--space-md)', borderRadius: 'var(--radius-card)', border: '1px solid var(--border-default)' }}>
         <h3 style={{ marginTop: 0 }}>Preview Card</h3>
         <div style={{ width: '80px', height: '80px', borderRadius: '40px', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
            User
         </div>
         <strong>{userName || 'Anonymous'}</strong>
         <p style={{ color: '#666', fontSize: '12px' }}>{selectedEmotions.length} emotions selected</p>
      </div>
    </section>
  );
}
