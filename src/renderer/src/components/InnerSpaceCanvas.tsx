import { useEffect, useRef } from 'react';
import { Application, Assets, Sprite } from 'pixi.js';
import 'pixi.js/unsafe-eval'; // lets Pixi run under the strict CSP (no eval)
import type { EmotionId } from '@shared/emotion-definitions';
import type { MovementProfile } from '@shared/movement-profiles';
import type { AppState, Utterance } from '@shared/state';

export interface CanvasEmotion {
  id: EmotionId;
  name: string;
  color: string; // CSS token from design-system.css
  avatarUrl: string; // Designer's SVG
  movementProfile: MovementProfile;
}

export interface InnerSpaceCanvasProps {
  emotions: CanvasEmotion[];
  appState: AppState;
  currentEvent: string | null;
  activeUtterances: Utterance[];
  onEmotionClick: (emotionId: EmotionId) => void;
}

/** Stub. Pixi.js stage for avatars, movement (from each movementProfile) and bubble animation.
 *  For now it only places the avatars in a row; movement comes with the reaction engine. */
export function InnerSpaceCanvas({ emotions, appState }: InnerSpaceCanvasProps) {
  const host = useRef<HTMLDivElement>(null);
  const stopped = appState === 'paused' || appState === 'safety';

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
      textures.forEach((t, i) => {
        const s = new Sprite(t);
        s.anchor.set(0.5);
        s.position.set(((i + 1) * pixi.screen.width) / (textures.length + 1), pixi.screen.height / 2);
        pixi.stage.addChild(s);
      });
    });
    return () => {
      disposed = true;
      if (ready) pixi.destroy(true);
    };
  }, [emotions.map((e) => e.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={host}
      data-component="InnerSpaceCanvas"
      data-stopped={stopped}
      data-emotions={emotions.length}
      className="inner-space-canvas"
      style={{ height: '100%' }}
    />
  );
}
