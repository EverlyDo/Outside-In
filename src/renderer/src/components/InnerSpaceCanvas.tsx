import { useEffect, useRef } from 'react';
import { Application, Assets, Sprite, Graphics } from 'pixi.js';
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
      
      // Draw background neural/orbital rings
      const rings = new Graphics();
      rings.position.set(pixi.screen.width / 2, pixi.screen.height / 2);
      
      for (let i = 1; i <= 3; i++) {
        rings.circle(0, 0, i * 120);
      }
      rings.stroke({ color: 0xffffff, alpha: 0.05, width: 2 });
      
      // Add a soft pulsing glow center
      const coreGlow = new Graphics();
      coreGlow.circle(0, 0, 80);
      coreGlow.fill({ color: 0xffffff, alpha: 0.02 });
      coreGlow.position.set(pixi.screen.width / 2, pixi.screen.height / 2);

      pixi.stage.addChild(rings);
      pixi.stage.addChild(coreGlow);

      const sprites: Record<string, Sprite> = {};
      const phases: Record<string, number> = {};
      const basePositions: Record<string, {x: number, y: number}> = {};
      
      textures.forEach((t, i) => {
        const e = emotions[i];
        const s = new Sprite(t);
        s.anchor.set(0.5);
        s.scale.set(0.5); // size adjustment if needed, assets are 128x128
        
        // Starting positions in a circle instead of a flat line for a mental arena
        const angle = (i / textures.length) * Math.PI * 2;
        const radius = 200;
        const bx = (pixi.screen.width / 2) + Math.cos(angle) * radius;
        const by = (pixi.screen.height / 2) + Math.sin(angle) * radius;
        s.position.set(bx, by);
        
        s.eventMode = 'static';
        s.cursor = 'pointer';
        s.on('pointerdown', () => onEmotionClick(e.id));
        
        pixi.stage.addChild(s);
        sprites[e.id] = s;
        phases[e.id] = Math.random() * Math.PI * 2;
        basePositions[e.id] = { x: bx, y: by };
        
        const bubble = bubbleRefs.current[e.id];
        if (bubble) {
          bubble.style.transform = `translate(-50%, -100%)`;
          bubble.style.left = `${s.x}px`;
          bubble.style.top = `${s.y - 40}px`;
        }
      });

      let time = 0;

      pixi.ticker.add((ticker) => {
        if (disposed || stoppedRef.current) return;
        
        time += ticker.deltaTime * 0.01;
        rings.rotation = time * 0.2;
        coreGlow.scale.set(1 + Math.sin(time * 2) * 0.1);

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
