import { useEffect, useRef } from 'react';
import { Application } from 'pixi.js';
import 'pixi.js/unsafe-eval'; // lets Pixi run under the strict CSP (no eval)
import type { EmotionId } from '@shared/emotion-definitions';
import type { MovementProfile } from '@shared/movement-profiles';
import type { AppState, Utterance } from '@shared/state';

export interface CanvasEmotion {
  id: EmotionId;
  name: string;
  color: string; // token from Designer
  movementProfile: MovementProfile;
}

export interface InnerSpaceCanvasProps {
  emotions: CanvasEmotion[];
  appState: AppState;
  currentEvent: string | null;
  activeUtterances: Utterance[];
  onEmotionClick: (emotionId: EmotionId) => void;
}

/** Stub. Pixi.js stage for avatars, movement (from each movementProfile) and bubble animation. */
export function InnerSpaceCanvas({ emotions, appState }: InnerSpaceCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const stopped = appState === 'paused' || appState === 'safety';

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const pixi = new Application();
    let ready = false;
    let disposed = false;
    pixi.init({ resizeTo: el, backgroundAlpha: 0 }).then(() => {
      if (disposed) return pixi.destroy(true);
      ready = true;
      el.appendChild(pixi.canvas);
    });
    return () => {
      disposed = true;
      if (ready) pixi.destroy(true);
    };
  }, []);

  return (
    <div
      ref={host}
      data-component="InnerSpaceCanvas"
      data-stopped={stopped}
      data-emotions={emotions.length}
      style={{ position: 'relative', minHeight: 0 }}
    />
  );
}
