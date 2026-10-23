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

interface WaypointState {
  tx: number;
  ty: number;
  dwelling: boolean;
  timer: number;
  baseX: number;
  baseY: number;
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
      const waypoints: Record<string, WaypointState> = {};
      
      textures.forEach((t, i) => {
        const e = emotions[i];
        const s = new Sprite(t);
        s.anchor.set(0.5);
        s.scale.set(0.5); // size adjustment if needed, assets are 128x128
        
        // Starting positions in a circle instead of a flat line for a mental arena
        const angle = (i / textures.length) * Math.PI * 2;
        const startRadius = 200;
        const bx = (pixi.screen.width / 2) + Math.cos(angle) * startRadius;
        const by = (pixi.screen.height / 2) + Math.sin(angle) * startRadius;
        s.position.set(bx, by);
        
        s.eventMode = 'static';
        s.cursor = 'pointer';
        s.on('pointerdown', () => onEmotionClick(e.id));
        
        pixi.stage.addChild(s);
        sprites[e.id] = s;
        
        waypoints[e.id] = {
          tx: bx, ty: by, dwelling: true, timer: Math.random() * 1000,
          baseX: bx, baseY: by
        };
        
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
        const centerX = pixi.screen.width / 2;
        const centerY = pixi.screen.height / 2;
        
        emotions.forEach(e => {
          const s = sprites[e.id];
          const wp = waypoints[e.id];
          if (!s || !wp) return;
          
          if (wp.dwelling) {
            wp.timer -= ticker.deltaMS;
            if (wp.timer <= 0) {
              wp.dwelling = false;
              
              // Pick a new target
              const angle = Math.random() * Math.PI * 2;
              
              // If there's an event, cluster around center (discussing the situation), 
              // otherwise wander near base position.
              const originX = hasEvent ? centerX : wp.baseX;
              const originY = hasEvent ? centerY : wp.baseY;
              
              // Scale range relative to screen size. e.g., range 0.9 = roams widely
              const maxDist = e.movementProfile.range * (hasEvent ? 120 : 200); 
              const dist = Math.random() * maxDist;
              
              wp.tx = originX + Math.cos(angle) * dist;
              wp.ty = originY + Math.sin(angle) * dist * 0.8; // flatter oval
              
              // Keep on screen
              wp.tx = Math.max(50, Math.min(pixi.screen.width - 50, wp.tx));
              wp.ty = Math.max(50, Math.min(pixi.screen.height - 50, wp.ty));
            }
          } else {
            const dx = wp.tx - s.x;
            const dy = wp.ty - s.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < 5) {
              wp.dwelling = true;
              // Randomize dwell time slightly around the base profile
              wp.timer = e.movementProfile.dwellTime * (0.8 + Math.random() * 0.4);
            } else {
              // Move at profile speed
              const speed = (e.movementProfile.speed / 1000) * ticker.deltaMS;
              // Smooth easing approach for natural feel
              const approachDist = Math.min(speed, dist);
              s.x += (dx / dist) * approachDist;
              s.y += (dy / dist) * approachDist;
            }
          }
          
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
          background: 'rgba(255, 255, 255, 0.95)', padding: '20px 30px', borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.3), 0 0 20px rgba(255,255,255,0.2)', 
          fontSize: '16px', fontStyle: 'italic', zIndex: 10, color: '#1a1a2e',
          maxWidth: '80%', textAlign: 'center', fontWeight: 500, letterSpacing: '0.2px'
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
