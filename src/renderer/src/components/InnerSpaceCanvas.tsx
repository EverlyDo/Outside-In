/**
 * The shared inner world (spec §4.2). Emotions move between places that show their state:
 *   observing  → the edges of the room, dimmed
 *   listening  → around the centre, leaning toward the speaker
 *   speaking   → the centre, with a bubble
 *   asking     → in front of the centre, turned toward the user
 *   responding → next to the user
 * Position shows relevance to the conversation, never emotional intensity.
 */
import { useEffect, useRef } from 'react';
import { Application, Assets, Graphics, Sprite } from 'pixi.js';
import 'pixi.js/unsafe-eval';
import { AGENTS } from '@shared/agents';
import { EMOTION_IDS, type EmotionId } from '@shared/emotion-definitions';
import { MOVEMENT_PROFILES } from '@shared/movement-profiles';
import type { AgentState, Message, Reaction } from '@shared/state';
import { AVATARS, EMOTION_HEX } from '../avatars';

export interface CanvasBubble {
  message: Message;
  dim: boolean;
}

export interface InnerSpaceCanvasProps {
  emotions: EmotionId[];
  states: Record<EmotionId, AgentState>;
  /** Bubble per emotion currently on screen. */
  bubbles: Partial<Record<EmotionId, CanvasBubble>>;
  userBubble: Message | null;
  userAvatarUrl: string;
  thinking: boolean;
  frozen: boolean;
  feedback: Record<string, Reaction>;
  onEmotionClick: (id: EmotionId) => void;
  onBubbleClick: (message: Message, anchor: DOMRect) => void;
}

export const STATE_LABEL: Record<AgentState, string> = {
  observing: 'observing',
  listening: 'listening',
  speaking: 'speaking',
  asking: 'asking you',
  responding: 'responding to you',
};

/** Badge under the name plate: a circle (hollow while observing, filled otherwise), a heart when talking to the user. */
const STATE_BADGE: Record<AgentState, { icon: 'ring' | 'dot' | 'heart'; text: string }> = {
  observing: { icon: 'ring', text: 'Observing' },
  listening: { icon: 'dot', text: 'Listening' },
  speaking: { icon: 'dot', text: 'Speaking' },
  asking: { icon: 'dot', text: 'Asking you' },
  responding: { icon: 'heart', text: 'To you' },
};

type Point = { x: number; y: number };

/**
 * The room background (assets/inner-space-bg-dream.svg, 800×450) is drawn with background-size: cover, anchored
 * bottom centre. Positions are given in background pixels so emotions stand on its floor at any window size.
 */
const BG_W = 800;
const BG_H = 450;
/** Emotion height in background pixels. */
const SPRITE_BG_H = 34;

export function roomGeometry(W: number, H: number) {
  const s = Math.max(W / BG_W, H / BG_H);
  const left = (W - BG_W * s) / 2;
  const top = H - BG_H * s;
  const half = (SPRITE_BG_H * s) / 2;
  /** Background coordinates of where the feet go → sprite centre on screen. */
  const feet = (x: number, y: number): Point => ({ x: left + x * s, y: top + y * s - half });
  return { s, left, top, half, feet, spriteScale: Math.max(0.32, Math.min(0.95, (SPRITE_BG_H * s) / 128)) };
}

/**
 * The stage: an upper band of the room, in background pixels. Each emotion keeps its own lane (cover order) and
 * roams only around it, so nobody crosses the room. State shows as depth: observers stay at the back (dimmed),
 * listeners a little ahead, the speaker steps forward toward the centre. Only an emotion that asks the user or
 * answers them comes down to stand beside the user, so it visibly comes to you.
 */
export const STAGE = { left: 90, right: 710, centre: 400 };
const LANE_ORDER: EmotionId[] = ['anger', 'disgust', 'joy', 'fear', 'sadness'];
const ROW: Record<AgentState, number> = { observing: 276, listening: 288, speaking: 300, asking: 396, responding: 396 };
const PULL: Record<AgentState, number> = { observing: 0, listening: 0, speaking: 0.15, asking: 0, responding: 0 };
/** How far beside the user an emotion stands when it comes down to ask or answer. */
const BESIDE_USER = 95;
/** How far an emotion may wander around its spot, in background pixels (wide enough to feel alive). */
export const ROAM: Record<AgentState, { x: number; y: number }> = {
  observing: { x: 24, y: 3 },
  listening: { x: 18, y: 3 },
  speaking: { x: 6, y: 1 },
  asking: { x: 4, y: 1 },
  responding: { x: 4, y: 1 },
};

/** An emotion's home spot for its state, in background pixels. Lanes spread evenly over the emotions present. */
export function stageSpot(id: EmotionId, state: AgentState, ids: EmotionId[]): Point {
  const lanes = LANE_ORDER.filter((e) => ids.includes(e));
  const i = Math.max(0, lanes.indexOf(id));
  const x = lanes.length > 1 ? STAGE.left + (i / (lanes.length - 1)) * (STAGE.right - STAGE.left) : STAGE.centre;
  if (state === 'asking' || state === 'responding') {
    // Come down to the user's side nearest the lane (the centre lane goes to the right).
    const side = x < STAGE.centre ? -1 : 1;
    return { x: STAGE.centre + side * BESIDE_USER, y: ROW[state] };
  }
  return { x: x + (STAGE.centre - x) * PULL[state], y: ROW[state] };
}

/** Screen positions of every emotion's home spot (used for the first frame and in tests). */
export function layoutTargets(ids: EmotionId[], states: Record<EmotionId, AgentState>, W: number, H: number): Record<string, Point> {
  const geo = roomGeometry(W, H);
  const out: Record<string, Point> = {};
  for (const id of ids) {
    const p = stageSpot(id, states[id], ids);
    out[id] = clampToScreen(geo.feet(p.x, p.y), W, geo.half);
  }
  return out;
}

/** When the room is cropped at the sides, keep everyone on screen. */
function clampToScreen(p: Point, W: number, half: number): Point {
  const margin = half + 10;
  return { x: Math.max(margin, Math.min(W - margin, p.x)), y: p.y };
}

/** The user is drawn larger than the emotions. */
export const USER_SCALE = 1.25;
const userPoint = (W: number, H: number): Point => {
  const g = roomGeometry(W, H);
  const p = g.feet(400, 421);
  // feet() centres an emotion-sized sprite; lift the larger user so its feet stay on the same line.
  return { x: p.x, y: p.y - g.half * (USER_SCALE - 1) };
};

export function InnerSpaceCanvas(props: InnerSpaceCanvasProps) {
  const { emotions, states, bubbles, userBubble, userAvatarUrl, thinking, frozen, feedback, onEmotionClick, onBubbleClick } = props;
  const host = useRef<HTMLDivElement>(null);
  const overlays = useRef<Record<string, HTMLDivElement | null>>({});
  const live = useRef({ states, frozen, bubbles, onEmotionClick });
  live.current = { states, frozen, bubbles, onEmotionClick };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const pixi = new Application();
    let ready = false;
    let disposed = false;
    // Pixi's resizeTo only follows window resizes; the canvas also changes size when the dock grows.
    const observer = new ResizeObserver(() => ready && !disposed && pixi.resize());
    observer.observe(el);

    pixi.init({ resizeTo: el, backgroundAlpha: 0, antialias: false }).then(async () => {
      if (disposed) return pixi.destroy(true);
      ready = true;
      el.appendChild(pixi.canvas);
      pixi.stage.sortableChildren = true;

      const urls = [...emotions.map((id) => AVATARS[id]), userAvatarUrl];
      const textures = await Promise.all(urls.map((u) => Assets.load(u)));
      if (disposed) return;
      for (const t of textures) t.source.scaleMode = 'nearest';

      const actors = emotions.map((id, i) => {
        const shadow = new Graphics().ellipse(0, 0, 30, 9).fill({ color: EMOTION_HEX[id], alpha: 0.55 });
        const s = new Sprite(textures[i]);
        s.anchor.set(0.5);
        s.eventMode = 'static';
        s.cursor = 'pointer';
        s.on('pointertap', () => live.current.onEmotionClick(id));
        pixi.stage.addChild(shadow, s);
        const home = stageSpot(id, live.current.states[id], emotions);
        // Position (bx, by) and roaming offset (wx, wy) are in background pixels.
        return { id, s, shadow, phase: i * 1.7, bx: home.x, by: home.y, wx: 0, wy: 0, wait: Math.random() * 1500 };
      });
      const user = new Sprite(textures[textures.length - 1]);
      user.anchor.set(0.5);
      pixi.stage.addChild(user);

      let t = 0;
      pixi.ticker.add((ticker) => {
        if (disposed) return;
        const W = pixi.screen.width;
        const H = pixi.screen.height;
        const geo = roomGeometry(W, H);
        const scale = geo.spriteScale;
        const { states: st, frozen: fz, bubbles: bb } = live.current;
        const dt = ticker.deltaMS;
        if (!fz) t += dt / 1000;
        const speaker = emotions.find((id) => st[id] === 'speaking' || st[id] === 'asking' || st[id] === 'responding');
        const speakerActor = actors.find((a) => a.id === speaker);
        const up = userPoint(W, H);

        user.position.set(up.x, up.y + Math.sin(t * 1.4) * 1.5);
        user.scale.set(scale * USER_SCALE);
        user.zIndex = Math.floor(up.y);
        placeOverlay(overlays.current.user, user.x, user.y, 900, W, geo.half * USER_SCALE);

        for (const a of actors) {
          const state = st[a.id];
          const roam = ROAM[state];
          const profile = MOVEMENT_PROFILES[a.id];
          if (!fz) {
            // Keep the roaming offset inside this state's range, and pick a new nearby spot now and then.
            a.wx = Math.max(-roam.x, Math.min(roam.x, a.wx));
            a.wy = Math.max(-roam.y, Math.min(roam.y, a.wy));
            a.wait -= dt;
            if (a.wait <= 0) {
              a.wx = (Math.random() * 2 - 1) * roam.x;
              a.wy = (Math.random() * 2 - 1) * roam.y;
              a.wait = profile.dwellTime * (0.9 + Math.random() * 0.8) + 1200;
            }
            const home = stageSpot(a.id, state, emotions);
            const tx = Math.max(STAGE.left - 20, Math.min(STAGE.right + 20, home.x + a.wx));
            const ty = home.y + a.wy;
            const dx = tx - a.bx;
            const dy = ty - a.by;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.05) {
              // Unhurried: a slow amble when roaming, a calm walk when changing state.
              const speed = dist > 12 ? 55 : Math.max(8, profile.speed * 0.35);
              const step = Math.min(dist, (speed / 1000) * dt * Math.min(1, 0.3 + dist / 10));
              a.bx += (dx / dist) * step;
              a.by += (dy / dist) * step;
            }
          }
          const p = clampToScreen(geo.feet(a.bx, a.by), W, geo.half);
          const talking = state === 'speaking' || state === 'asking' || state === 'responding';
          const bob = talking ? Math.sin(t * 3 + a.phase) * 2 : Math.sin(t * 1.2 + a.phase) * 1;
          a.s.position.set(p.x, p.y + bob);
          // Every emotion is the same size; state shows through depth, opacity, shadow and the badge.
          a.s.scale.set(scale);
          a.s.alpha = state === 'observing' ? 0.6 : 1;
          // Listeners lean toward whoever is talking; the speaker leans toward the user when talking to them.
          let lean = 0;
          if (state === 'listening' && speakerActor) lean = Math.sign(speakerActor.s.x - a.s.x) * 0.08;
          if (state === 'asking' || state === 'responding') lean = Math.sign(up.x - a.s.x) * 0.06;
          a.s.rotation += (lean - a.s.rotation) * 0.15;
          a.shadow.position.set(p.x, p.y + geo.half);
          a.shadow.alpha = state === 'observing' ? 0.15 : talking ? 0.75 : 0.45;
          a.shadow.scale.set(scale * 1.6);
          a.s.zIndex = Math.floor(p.y) + (talking ? 2000 : 0);
          a.shadow.zIndex = a.s.zIndex - 1;
          // Overlays stay below the dock and cards (z < 1000); the one with a bubble on top.
          placeOverlay(overlays.current[a.id], a.s.x, a.s.y, Math.min(899, Math.floor(p.y / 4)) + (bb[a.id] ? 100 : 0), W, geo.half);
        }
        const centre = geo.feet(STAGE.centre, ROW.speaking);
        placeOverlay(overlays.current.thinking, centre.x, centre.y, 950, W, geo.half);
      });
    });

    return () => {
      disposed = true;
      observer.disconnect();
      if (ready) pixi.destroy(true, { children: true });
    };
  }, [emotions.join(), userAvatarUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  const bubbleFor = (m: Message, dim: boolean, emotion: EmotionId | 'user') => {
    const toAgent = m.speaker !== 'user' && m.target !== 'user' && m.target !== 'all';
    const react = feedback[m.id];
    return (
      <div
        className={`speech-bubble${dim ? ' dim' : ''}${m.action === 'ask' ? ' asking' : ''}`}
        data-bubble
        data-emotion={emotion}
        role={emotion === 'user' ? undefined : 'button'}
        tabIndex={emotion === 'user' ? undefined : 0}
        aria-label={emotion === 'user' ? undefined : `${AGENTS[emotion].name} said: ${m.text}. Click to react.`}
        style={{ position: 'absolute', bottom: 'calc(var(--half, 30px) + 12px)', left: '50%', transform: 'translateX(-50%)' }}
        onClick={(e) => emotion !== 'user' && onBubbleClick(m, (e.currentTarget as HTMLElement).getBoundingClientRect())}
        onKeyDown={(e) => {
          if (emotion !== 'user' && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onBubbleClick(m, (e.currentTarget as HTMLElement).getBoundingClientRect());
          }
        }}
      >
        {toAgent && <span className="to">→ {AGENTS[m.target as EmotionId].name}</span>}
        {m.text}
        {react && <span className="mark">✓</span>}
      </div>
    );
  };

  return (
    <div data-component="InnerSpaceCanvas" data-frozen={frozen} className="inner-space-canvas" style={{ position: 'relative' }}>
      <div ref={host} style={{ width: '100%', height: '100%' }} />
      {emotions.map((id) => (
        <div key={id} ref={(n) => (overlays.current[id] = n)} className="agent-overlay" data-state={states[id]} data-emotion={id}>
          <div className="agent-label">
            <span className="name">{AGENTS[id].name}</span>
            <span className="state">
              {STATE_BADGE[states[id]].icon === 'heart' ? <span className="lv heart">♥</span> : <span className={`lv ${STATE_BADGE[states[id]].icon}`} />}
              {STATE_BADGE[states[id]].text}
            </span>
          </div>
          {bubbles[id] && bubbleFor(bubbles[id]!.message, bubbles[id]!.dim, id)}
        </div>
      ))}
      <div ref={(n) => (overlays.current.user = n)} className="agent-overlay" data-emotion="user">
        <div className="agent-label">
          <span className="name">You</span>
        </div>
        {userBubble && bubbleFor(userBubble, false, 'user')}
      </div>
      <div ref={(n) => (overlays.current.thinking = n)} className="agent-overlay">
        {thinking && (
          <div className="thinking" style={{ position: 'absolute', bottom: 'calc(var(--half, 30px) + 12px)', left: '50%', transform: 'translateX(-50%)' }} aria-label="The emotions are thinking">
            · · ·
          </div>
        )}
      </div>
    </div>
  );
}

/** Move a DOM overlay onto its sprite and keep its bubble inside the canvas. */
function placeOverlay(el: HTMLDivElement | null | undefined, x: number, y: number, z: number, W: number, half: number) {
  if (!el) return;
  el.style.setProperty('--half', `${half}px`);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.zIndex = String(z);
  // Keep the name plate inside the canvas near the edges.
  const label = el.querySelector<HTMLElement>('.agent-label');
  if (label) {
    const lh = label.offsetWidth / 2 + 4;
    label.style.marginLeft = `${Math.max(lh, Math.min(W - lh, x)) - x}px`;
  }
  const bubble = el.querySelector<HTMLElement>('[data-bubble]');
  if (bubble) {
    const w = bubble.offsetWidth;
    const half = w / 2 + 8;
    const clamped = Math.max(half, Math.min(W - half, x));
    const offset = clamped - x;
    bubble.style.marginLeft = `${offset}px`;
    // The tail stays over the speaker even when the bubble is pushed in from an edge.
    bubble.style.setProperty('--tail', `${Math.max(16, Math.min(w - 16, w / 2 - offset))}px`);
  }
}
