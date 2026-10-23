import { useEffect, useRef } from 'react';
import { Application, Assets, Sprite } from 'pixi.js';
import 'pixi.js/unsafe-eval';
import type { EmotionId } from '@shared/emotion-definitions';
import type { MovementProfile } from '@shared/movement-profiles';
import type { AppState, Utterance } from '@shared/state';

export interface CanvasEmotion {
  id: EmotionId;
  name: string;
  color: string;
  avatarUrl: string;
  movementProfile: MovementProfile;
}

export interface InnerSpaceCanvasProps {
  emotions: CanvasEmotion[];
  appState: AppState;
  currentEvent: string | null;
  activeUtterances: Utterance[];
  onEmotionClick: (emotionId: EmotionId) => void;
}

export function InnerSpaceCanvas({ emotions, appState, currentEvent, activeUtterances, onEmotionClick }: InnerSpaceCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const bubbleRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const stopped = appState === 'paused' || appState === 'safety';
  const stoppedRef = useRef(stopped);
  const currentEventRef = useRef(currentEvent);

  useEffect(() => {
    stoppedRef.current = stopped;
  }, [stopped]);

  useEffect(() => {
    currentEventRef.current = currentEvent;
  }, [currentEvent]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const pixi = new Application();
    let ready = false;
    let disposed = false;
    
    pixi.init({ resizeTo: el, backgroundAlpha: 0 }).then(async () => {
      if (disposed) return pixi.destroy(true);
      ready = true;
      el.appendChild(pixi.canvas);
      
      const textures = await Promise.all(emotions.map((e) => Assets.load(e.avatarUrl)));
      if (disposed) return;
      
      const sprites: Record<string, Sprite> = {};
      const phases: Record<string, number> = {};
      const basePositions: Record<string, {x: number, y: number}> = {};
      
      textures.forEach((t, i) => {
        const e = emotions[i];
        const s = new Sprite(t);
        s.anchor.set(0.5);
        s.scale.set(0.5); // size adjustment if needed, assets are 128x128
        
        const bx = ((i + 1) * pixi.screen.width) / (textures.length + 1);
        const by = pixi.screen.height / 2;
        s.position.set(bx, by);
        
        s.eventMode = 'static';
        s.cursor = 'pointer';
        s.on('pointerdown', () => onEmotionClick(e.id));
        
        pixi.stage.addChild(s);
        sprites[e.id] = s;
        phases[e.id] = Math.random() * Math.PI * 2;
        basePositions[e.id] = { x: bx, y: by };
        
        // Initial position of DOM bubbles
        const bubble = bubbleRefs.current[e.id];
        if (bubble) {
          bubble.style.transform = `translate(-50%, -100%)`;
          bubble.style.left = `${s.x}px`;
          bubble.style.top = `${s.y - 40}px`;
        }
      });

      pixi.ticker.add((ticker) => {
        if (disposed || stoppedRef.current) return;
        const hasEvent = !!currentEventRef.current;
        
        emotions.forEach(e => {
          const s = sprites[e.id];
          if (!s) return;
          
          phases[e.id] += (e.movementProfile.speed * 0.02 * ticker.deltaTime);
          
          // Wander around base position or center if event exists
          const cx = hasEvent ? pixi.screen.width / 2 : basePositions[e.id].x;
          const cy = hasEvent ? pixi.screen.height / 2 : basePositions[e.id].y;
          const r = hasEvent ? e.movementProfile.range * 15 : e.movementProfile.range * 5;
          
          const targetX = cx + Math.cos(phases[e.id]) * r;
          const targetY = cy + Math.sin(phases[e.id] * 0.8) * r;
          
          // ease
          s.x += (targetX - s.x) * 0.02 * ticker.deltaTime;
          s.y += (targetY - s.y) * 0.02 * ticker.deltaTime;
          
          // update DOM bubble
          const bubble = bubbleRefs.current[e.id];
          if (bubble) {
            bubble.style.left = `${s.x}px`;
            bubble.style.top = `${s.y - 40}px`;
          }
        });
      });
    });
    
    return () => {
      disposed = true;
      if (ready) pixi.destroy(true);
    };
  }, [emotions.map((e) => e.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      data-component="InnerSpaceCanvas"
      data-stopped={stopped}
      data-emotions={emotions.length}
      className="inner-space-canvas"
      style={{ position: 'relative', width: '100%', height: '100%' }}
    >
      <div ref={host} style={{ width: '100%', height: '100%' }} />
      
      {currentEvent && (
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          background: 'white', padding: '15px', borderRadius: '8px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)', fontSize: '14px', fontStyle: 'italic', zIndex: 10
        }}>
          {currentEvent}
        </div>
      )}
      
      {emotions.map(e => {
        const activeUtterance = activeUtterances.find(u => u.speakerId === e.id);
        return (
          <div 
            key={e.id}
            ref={(el) => (bubbleRefs.current[e.id] = el)}
            className="speech-bubble"
            data-emotion={e.id}
            style={{
              position: 'absolute',
              opacity: activeUtterance ? 1 : 0,
              pointerEvents: 'none',
              transition: 'opacity 0.2s ease-in-out',
              zIndex: activeUtterance ? 20 : 1
            }}
          >
            {activeUtterance?.text || ''}
          </div>
        );
      })}
    </div>
  );
}
