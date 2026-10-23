const fs = require('fs');
const path = require('path');

const outDir = '/Users/everly/Documents/[Practice]Proj/InsideOut/outside-in/assets';

// Creates a stylized pixel-art/vector Headquarters control room
const width = 800;
const height = 600;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`;

// Back Wall (deep purple)
svg += `<rect x="0" y="0" width="${width}" height="360" fill="#2c1b4d" />`;

// Floor (darker ground)
svg += `<rect x="0" y="360" width="${width}" height="240" fill="#1b1030" />`;

// Floor grid (isometric-ish perspective lines for depth)
for (let x = 0; x <= width; x += 60) {
    svg += `<line x1="${x}" y1="360" x2="${(x - width/2) * 1.5 + width/2}" y2="600" stroke="#2c1b4d" stroke-width="3" />`;
}
for (let y = 360; y <= 600; y += 40) {
    svg += `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#2c1b4d" stroke-width="3" />`;
}

// View Screen (Center Wall)
svg += `<rect x="150" y="50" width="500" height="250" fill="#0f081c" stroke="#4a3073" stroke-width="8" rx="16" />`;
// Screen glow/reflection
svg += `<path d="M 160 60 L 640 60 L 640 100 L 160 200 Z" fill="#ffffff" opacity="0.03" />`;

// Control Console (Center Floor)
svg += `<path d="M 250 360 L 550 360 L 650 500 L 150 500 Z" fill="#3a2561" />`;
// Console top edge
svg += `<path d="M 250 360 L 550 360 L 540 380 L 260 380 Z" fill="#4a3073" />`;
// Console rim
svg += `<path d="M 150 500 L 650 500 L 650 510 L 150 510 Z" fill="#2c1b4d" />`;

// Console buttons (Emotion colors)
const colors = ['#ffca04', '#2c5cc2', '#824cae', '#4b8f33', '#e22417'];
for(let i=0; i<25; i++) {
    const bx = 200 + Math.random() * 400;
    const by = 400 + Math.random() * 80;
    const c = colors[Math.floor(Math.random() * colors.length)];
    svg += `<circle cx="${bx}" cy="${by}" r="6" fill="${c}" />`;
    svg += `<circle cx="${bx-2}" cy="${by-2}" r="2" fill="#ffffff" opacity="0.5" />`; // highlight
}

// Pillars/Columns on the sides framing the room
svg += `<rect x="40" y="0" width="80" height="600" fill="#20133b" />`;
svg += `<rect x="90" y="0" width="30" height="600" fill="#180e2d" />`; // shadow

svg += `<rect x="680" y="0" width="80" height="600" fill="#20133b" />`;
svg += `<rect x="680" y="0" width="30" height="600" fill="#180e2d" />`; // shadow

svg += `</svg>`;

fs.writeFileSync(path.join(outDir, 'inner-space-bg.svg'), svg);
console.log('Headquarters inner space SVG generated.');
