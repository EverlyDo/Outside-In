import { useEffect, useRef } from 'react';
import { Application } from 'pixi.js';
import 'pixi.js/unsafe-eval'; // lets Pixi run under the strict CSP (no eval)
import { MOVEMENT_PROFILES } from '@shared/movement-profiles';
import { useStore } from '../state/store';

/** Stub. Pixi.js stage for avatars, movement (reads MOVEMENT_PROFILES) and bubble animation. */
export function InnerSpaceCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const { state } = useStore();
  const paused = state.machine.state === 'paused' || state.machine.state === 'safety';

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
      data-paused={paused}
      data-profiles={Object.keys(MOVEMENT_PROFILES).length}
      style={{ position: 'relative', minHeight: 0 }}
    />
  );
}
