/**
 * Title screen. Original pixel art: a head seen from the front with a window into the inner world,
 * the five emotions standing at the console, and eyes looking up at them. Built from code, no film imagery.
 */
import { useMemo } from 'react';
import { EMOTION_IDS } from '@shared/emotion-definitions';
import { AVATARS, EMOTION_HEX } from '../avatars';
import bg from '../../../../assets/inner-space-bg.svg';

const COLS = 48;
const ROWS = 46;
const CELL = 10;

const C = {
  hair: '#4f3320',
  hairLight: '#6e4a2e',
  hairDark: '#3a2416',
  skin: '#f3c9a8',
  skinShade: '#e3ab8a',
  frame: '#25163f',
  ledge: '#ece3d8',
  ledgeShade: '#c8bcae',
  white: '#ffffff',
  iris: '#3f7fd9',
  irisDark: '#2c5cc2',
  pupil: '#1a1a1a',
  lid: '#d99c7c',
};

const inEllipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) =>
  ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;

/** The window into the head: a dome with a flat bottom where the console ledge sits. */
const inWindow = (x: number, y: number) => y <= 24 && inEllipse(x, y, 24, 16.5, 16.5, 14.5);

function headCells(): { x: number; y: number; c: string }[] {
  const cells: { x: number; y: number; c: string }[] = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const head = inEllipse(x, y, 24, 23, 22.5, 24);
      if (!head) continue;
      if (inWindow(x, y)) continue; // transparent: the inner world shows through
      const nearWindow = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => inWindow(x + dx, y + dy)));
      const dxc = Math.abs(x + 0.5 - 24);
      let c: string;
      if (y >= 25 && y <= 26 && dxc < 16) c = y === 25 ? C.ledge : C.ledgeShade; // console ledge
      else if (nearWindow && y < 25) c = C.frame;
      else if (y >= 27 && dxc < 15.5 - Math.max(0, y - 40) * 0.9) c = dxc > 13 ? C.skinShade : C.skin; // face
      else c = (x + y) % 7 === 0 ? C.hairLight : y > 36 ? C.hairDark : C.hair; // hair
      cells.push({ x, y, c });
    }
  }
  // Eyes looking up at the emotions.
  for (const ex of [15.5, 32.5]) {
    for (let y = 28; y <= 37; y++) {
      for (let x = Math.floor(ex - 5); x <= Math.ceil(ex + 5); x++) {
        if (!inEllipse(x, y, ex, 33, 4.8, 4.3)) continue;
        let c = C.white;
        if (inEllipse(x, y, ex, 31.2, 3.1, 2.8)) c = (x + y) % 3 === 0 ? C.irisDark : C.iris;
        if (inEllipse(x, y, ex, 30.6, 1.6, 1.4)) c = C.pupil;
        if (x === Math.floor(ex) + 1 && y === 29) c = C.white;
        cells.push({ x, y, c });
      }
      // lower lid line
    }
    for (let x = Math.floor(ex - 3); x <= Math.ceil(ex + 3); x++) cells.push({ x, y: 38, c: C.lid });
  }
  // Nose hint.
  cells.push({ x: 23, y: 40, c: C.skinShade }, { x: 24, y: 41, c: C.skinShade }, { x: 25, y: 40, c: C.skinShade });
  return cells;
}

function windowCells(): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (inWindow(x, y)) out.push({ x, y });
  return out;
}

export function PixelHead() {
  const head = useMemo(headCells, []);
  const win = useMemo(windowCells, []);
  const winTop = 2 * CELL;
  const winLeft = 7.5 * CELL;
  const winW = 33 * CELL;
  const winH = 23 * CELL;
  const spriteSize = 58;
  return (
    <svg className="pixel-head" viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`} role="img" aria-label="Five emotions standing at a console inside a head, looking out">
      <defs>
        <clipPath id="oi-window">
          {win.map(({ x, y }) => (
            <rect key={`${x}-${y}`} x={x * CELL} y={y * CELL} width={CELL + 0.5} height={CELL + 0.5} />
          ))}
        </clipPath>
      </defs>
      <g clipPath="url(#oi-window)">
        <image href={bg} x={winLeft - 40} y={winTop - 10} width={winW + 80} height={winH + 40} preserveAspectRatio="xMidYMax slice" style={{ imageRendering: 'pixelated' }} />
        {EMOTION_IDS.map((id, i) => {
          const order = ['anger', 'disgust', 'joy', 'fear', 'sadness'] as const;
          const pos = order.indexOf(id as (typeof order)[number]);
          const x = 240 - (spriteSize * 5 + 8 * 4) / 2 + pos * (spriteSize + 8);
          const y = 250 - spriteSize - (pos === 2 ? 10 : 0);
          return (
            <g key={id} className="cover-emotion" style={{ animationDelay: `${i * 0.37}s` }}>
              <ellipse cx={x + spriteSize / 2} cy={250} rx={22} ry={5} fill={`#${EMOTION_HEX[id].toString(16).padStart(6, '0')}`} opacity={0.6} />
              <image href={AVATARS[id]} x={x} y={y} width={spriteSize} height={spriteSize} style={{ imageRendering: 'pixelated' }} />
            </g>
          );
        })}
      </g>
      {head.map(({ x, y, c }, i) => (
        <rect key={i} x={x * CELL} y={y * CELL} width={CELL + 0.5} height={CELL + 0.5} fill={c} />
      ))}
    </svg>
  );
}

const ORBS = Array.from({ length: 18 }, (_, i) => ({
  color: ['#ffca04', '#2c5cc2', '#824cae', '#4b8f33', '#e22417'][i % 5],
  left: (i * 53) % 100,
  delay: (i * 1.3) % 9,
  duration: 9 + (i % 5) * 2,
  size: 6 + (i % 3) * 4,
}));

export function DreamBackdrop() {
  return (
    <div className="dream-backdrop" aria-hidden="true">
      {ORBS.map((o, i) => (
        <span
          key={i}
          className="orb"
          style={{ left: `${o.left}%`, width: o.size, height: o.size, background: o.color, boxShadow: `0 0 ${o.size * 2}px ${o.color}`, animationDelay: `${o.delay}s`, animationDuration: `${o.duration}s` }}
        />
      ))}
    </div>
  );
}

export function CoverScreen({ onEnter }: { onEnter: () => void }) {
  return (
    <main data-component="CoverScreen" className="cover">
      <DreamBackdrop />
      <header className="cover-corners">
        <span>Outside In</span>
        <span>Self-distanced emotional reflection</span>
      </header>
      <div className="cover-inner">
        <h1 className="cover-title">
          Outside In<span className="semi">;</span>
          <small>A Multi-Agent System for Self-Distanced Emotional Reflection</small>
        </h1>
        <div className="cover-art">
          <PixelHead />
        </div>
        <p className="cover-tagline">Step inside, and listen to how your emotions see the same moment.</p>
        <button className="btn btn-light cover-cta" onClick={onEnter} autoFocus>
          Enter my inner world →
        </button>
      </div>
      <p className="cover-foot">A reflection aid, not a diagnosis or treatment.</p>
    </main>
  );
}
