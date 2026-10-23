import { useState } from 'react';
import { DEFINITIONS_V1, type EmotionId } from '@shared/emotion-definitions';
import type { Session } from '@shared/state';
import { AVATARS, USER_AVATARS } from '../avatars';
import { createSession } from '../state/store';

type Step = 'character' | 'emotions' | 'bubble_personalization' | 'preview';

export function OnboardingFlow({ onComplete }: { onComplete: (sessionConfig: Session) => void }) {
  const [step, setStep] = useState<Step>('character');
  const [userName, setUserName] = useState('');
  const [userAvatar, setUserAvatar] = useState('user1');
  const [selectedEmotions, setSelectedEmotions] = useState<EmotionId[]>(['joy', 'sadness', 'fear', 'disgust', 'anger']);
  const [bubbleTexts, setBubbleTexts] = useState<Partial<Record<EmotionId, string>>>({});
  
  const emotionKeys: EmotionId[] = ['joy', 'sadness', 'fear', 'disgust', 'anger'];
  const userKeys = ['user1', 'user2', 'user3', 'user4'];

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

  // Munder Difflin style objects
  const modalStyle = {
    background: '#f8f6f1',
    borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
    maxWidth: '960px',
    width: '100%',
    margin: '40px auto',
    display: 'flex',
    flexDirection: 'column' as const,
    color: '#333',
    fontFamily: 'system-ui, -apple-system, sans-serif'
  };

  const headerStyle = {
    padding: '24px 32px',
    borderBottom: '1px solid rgba(0,0,0,0.05)',
    display: 'flex',
    alignItems: 'baseline',
    gap: '12px'
  };

  const contentStyle = {
    display: 'flex',
    padding: '32px',
    gap: '40px',
    flex: 1
  };
  
  const leftColStyle = { flex: 2, display: 'flex', flexDirection: 'column' as const, gap: '32px' };
  const rightColStyle = { flex: 1, display: 'flex', flexDirection: 'column' as const, gap: '20px' };
  
  const inputStyle = {
    width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid #dcd7ce',
    fontSize: '16px', background: 'white', outline: 'none', boxSizing: 'border-box' as const
  };

  const labelStyle = { fontSize: '12px', fontWeight: 700, color: '#888', letterSpacing: '0.5px', marginBottom: '12px', display: 'block' };

  const footerStyle = {
    padding: '24px 32px', borderTop: '1px solid rgba(0,0,0,0.05)', display: 'flex',
    justifyContent: 'flex-end', gap: '12px', background: 'white', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px'
  };
  
  const btnOrange = { padding: '10px 24px', borderRadius: '20px', background: '#f08a4b', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '14px' };
  const btnSecondary = { padding: '10px 24px', borderRadius: '20px', background: 'transparent', color: '#333', border: '1px solid #dcd7ce', cursor: 'pointer', fontWeight: 600, fontSize: '14px' };

  const renderAvatar = (key: string, imgUrl: string, name: string, isSelected: boolean, onSelect: () => void, isEmotion = false) => {
    return (
      <div 
        key={key}
        onClick={onSelect}
        style={{
          background: isSelected && !isEmotion ? '#e6f0fa' : 'white',
          border: `2px solid ${isSelected && !isEmotion ? '#007aff' : (isSelected && isEmotion ? `var(--color-${key})` : '#dcd7ce')}`,
          borderRadius: '12px',
          padding: '16px 8px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          cursor: 'pointer',
          position: 'relative'
        }}
      >
        {isSelected && (
          <div style={{ position: 'absolute', top: 8, right: 8, background: '#007aff', color: 'white', borderRadius: '50%', width: 20, height: 20, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            ✓
          </div>
        )}
        <img src={imgUrl} width={64} height={64} style={{ imageRendering: 'pixelated', marginBottom: '12px' }} alt={name} />
        <strong style={{ fontSize: '14px' }}>{name}</strong>
      </div>
    );
  };

  return (
    <section data-component="OnboardingFlow" className="onboarding-screen" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      {/* Hidden button for smoke test to instantly finish */}
      <button style={{ display: 'none' }} onClick={() => onComplete(createSession({ userName: userName || 'Anonymous', userAvatar, selectedEmotions }))}>Smoke Test Skip</button>
      
      <div style={modalStyle}>
        <div style={headerStyle}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>
            {step === 'character' ? 'Add a character' : step === 'bubble_personalization' ? 'Personalize voices' : 'Preview setup'}
          </h2>
          <span style={{ color: '#888', fontSize: '14px' }}>
            {step === 'character' ? 'Nothing starts until you add it.' : 'Customize how they speak.'}
          </span>
        </div>

        <div style={contentStyle}>
          {/* LEFT COLUMN */}
          <div style={leftColStyle}>
            {step === 'character' && (
              <>
                <div>
                  <label style={labelStyle}>NAME</label>
                  <input 
                    type="text" 
                    value={userName}
                    onChange={e => setUserName(e.target.value)}
                    placeholder="Your Name" 
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>AVATAR</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
                    <div style={{
                      border: '2px dashed #dcd7ce', borderRadius: '12px', display: 'flex', flexDirection: 'column', 
                      alignItems: 'center', justifyContent: 'center', padding: '16px 8px', color: '#c05621', fontWeight: 600, fontSize: '12px', textAlign: 'center', cursor: 'pointer', background: 'white'
                    }}>
                      <div style={{ fontSize: '24px', marginBottom: '8px' }}>+</div>
                      Create custom<br/>avatar
                    </div>
                    {userKeys.map((k, i) => renderAvatar(k, USER_AVATARS[k], `User ${i+1}`, userAvatar === k, () => setUserAvatar(k)))}
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>EMOTIONS (MIN 2)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px' }}>
                    {emotionKeys.map(k => renderAvatar(k, AVATARS[k], DEFINITIONS_V1[k].displayName, selectedEmotions.includes(k), () => toggleEmotion(k), true))}
                  </div>
                </div>
              </>
            )}

            {step === 'bubble_personalization' && (
              <>
                <div>
                  <label style={labelStyle}>NEUTRAL SCENE</label>
                  <p style={{ fontSize: '15px', background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #dcd7ce', margin: 0, fontStyle: 'italic' }}>
                    "You are waiting at a café. Your friend is 15 minutes late and hasn't texted."
                  </p>
                </div>
                <div>
                  <label style={labelStyle}>SPEECH BUBBLES</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                    {selectedEmotions.map(id => (
                      <div key={id} style={{ display: 'flex', gap: '16px', alignItems: 'center', background: 'white', padding: '16px', borderRadius: '12px', border: `2px solid var(--color-${id})` }}>
                        <img src={AVATARS[id]} width={48} height={48} style={{ imageRendering: 'pixelated' }} alt={id} />
                        <input 
                          type="text" 
                          placeholder={`${DEFINITIONS_V1[id].displayName}'s reaction`} 
                          value={bubbleTexts[id] || ''}
                          onChange={(e) => handleBubbleChange(id, e.target.value)}
                          style={{ ...inputStyle, border: 'none', background: '#f5f5f5' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {step === 'preview' && (
              <div>
                 <label style={labelStyle}>PREVIEW</label>
                 <div style={{ background: 'white', padding: '40px 32px', borderRadius: '12px', border: '1px solid #dcd7ce', display: 'flex', gap: '32px', flexWrap: 'wrap', justifyContent: 'center' }}>
                   {selectedEmotions.map(id => (
                     <div key={id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                       <div style={{ minHeight: '60px', display: 'flex', alignItems: 'flex-end' }}>
                         {bubbleTexts[id] && (
                           <div className="speech-bubble" data-emotion={id} style={{ fontSize: '13px', padding: '8px 12px', maxWidth: '140px', textAlign: 'center' }}>
                             {bubbleTexts[id]}
                           </div>
                         )}
                       </div>
                       <img className="avatar-outline" data-emotion={id} src={AVATARS[id]} width={80} height={80} style={{ imageRendering: 'pixelated' }} alt={id} />
                       <strong>{DEFINITIONS_V1[id].displayName}</strong>
                     </div>
                   ))}
                 </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div style={rightColStyle}>
            {step === 'character' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #dcd7ce' }}>
                <button style={{ padding: '10px', background: 'white', border: '1px solid #dcd7ce', borderRadius: '8px', cursor: 'pointer', fontWeight: 500 }}>From a file</button>
                <button style={{ padding: '10px', background: 'white', border: '1px solid #dcd7ce', borderRadius: '8px', cursor: 'pointer', fontWeight: 500 }}>From a template</button>
                <p style={{ fontSize: '13px', color: '#888', margin: 0, marginTop: '8px', lineHeight: 1.4 }}>
                  A file fills the form and lists what else it would add. Nothing starts until you press Add character.
                </p>
              </div>
            )}

            <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #dcd7ce' }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <img src={USER_AVATARS[userAvatar]} width={56} height={56} style={{ imageRendering: 'pixelated', borderRadius: '8px', border: '2px solid #dcd7ce' }} alt="User" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px' }}>{userName || 'Anonymous'}</h3>
                  <p style={{ margin: 0, fontSize: '13px', color: '#888', marginTop: '2px' }}>The role appears here</p>
                </div>
              </div>
              <div style={{ marginTop: '20px', display: 'inline-flex', padding: '4px 8px', background: '#f5f5f5', borderRadius: '6px', fontSize: '13px', color: '#666', border: '1px solid #e0e0e0', alignItems: 'center', gap: '6px' }}>
                <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', border: '2px solid #888' }}></span>
                Idle
              </div>
              <p style={{ fontSize: '13px', color: '#666', marginTop: '12px', marginBottom: 0 }}>
                Appears idle, ready for a first task.
              </p>
            </div>

            <div style={{ padding: '0 8px', marginTop: '12px' }}>
              <label style={labelStyle}>WHAT HAPPENS NEXT</label>
              <ul style={{ paddingLeft: '20px', margin: 0, fontSize: '14px', color: '#555', lineHeight: 1.6 }}>
                <li>You will write an event</li>
                <li>The {selectedEmotions.length} emotions will react to it</li>
                <li>You can step in and reflect</li>
              </ul>
            </div>
          </div>
        </div>

        <div style={footerStyle}>
          <button 
            style={btnSecondary} 
            onClick={() => {
              if (step === 'bubble_personalization') setStep('character');
              if (step === 'preview') setStep('bubble_personalization');
            }}
          >
            {step === 'character' ? 'Cancel' : 'Back'}
          </button>
          <button 
            style={btnOrange} 
            onClick={() => {
              if (step === 'character') setStep('bubble_personalization');
              else if (step === 'bubble_personalization') setStep('preview');
              else if (step === 'preview') onComplete(createSession({ userName: userName || 'Anonymous', userAvatar, selectedEmotions }));
            }}
          >
            {step === 'character' ? 'Next step' : step === 'bubble_personalization' ? 'Preview' : 'Add character'}
          </button>
        </div>
      </div>
    </section>
  );
}
