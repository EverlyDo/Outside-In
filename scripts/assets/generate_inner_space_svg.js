const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '../../assets');

// Creates a sophisticated pixel-art style Headquarters (Isometric/Top-Down hybrid)
const width = 800;
const height = 600;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`;

// Base Floor
svg += `<rect x="0" y="0" width="${width}" height="${height}" fill="#2a2a35" />`;

// Create a grid pattern for the floor tiles
for (let y = 180; y <= height; y += 40) {
    svg += `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#202028" stroke-width="4" />`;
}
for (let x = 0; x <= width; x += 40) {
    svg += `<line x1="${x}" y1="180" x2="${x}" y2="${height}" stroke="#202028" stroke-width="4" />`;
}

// Back Wall
svg += `<rect x="0" y="0" width="${width}" height="180" fill="#3a3a4a" />`;
svg += `<rect x="0" y="170" width="${width}" height="10" fill="#1c1c24" />`; // Baseboard

// Main Central Screen (where memories/events are displayed)
svg += `<rect x="250" y="30" width="300" height="120" fill="#0d0d14" stroke="#1c1c24" stroke-width="8" rx="4" />`;
// Screen scanlines
for (let y = 35; y < 145; y += 4) {
    svg += `<line x1="254" y1="${y}" x2="546" y2="${y}" stroke="#ffffff" stroke-width="1" opacity="0.05" />`;
}

// Control Consoles (desks where emotions "work")
const drawConsole = (cx, cy) => {
    // Desk base
    svg += `<rect x="${cx}" y="${cy}" width="80" height="40" fill="#6d6d7d" stroke="#1c1c24" stroke-width="4" rx="2" />`;
    // Desk top
    svg += `<rect x="${cx}" y="${cy}" width="80" height="20" fill="#8d8d9d" />`;
    // Monitor stand
    svg += `<rect x="${cx + 35}" y="${cy - 10}" width="10" height="15" fill="#4a4a5a" />`;
    // Monitor
    svg += `<rect x="${cx + 25}" y="${cy - 30}" width="30" height="25" fill="#2a2a35" stroke="#1c1c24" stroke-width="3" rx="2" />`;
    // Monitor Screen
    svg += `<rect x="${cx + 28}" y="${cy - 27}" width="24" height="19" fill="#71b3e8" opacity="0.8" />`;
    // Keyboard
    svg += `<rect x="${cx + 20}" y="${cy + 8}" width="40" height="8" fill="#e0e0e0" />`;
}

// Draw a few control consoles around the room
drawConsole(150, 300);
drawConsole(570, 300);
drawConsole(360, 480);

// Server Racks / Memory Banks on the sides
const drawRack = (rx, ry) => {
    svg += `<rect x="${rx}" y="${ry}" width="60" height="120" fill="#4a4a5a" stroke="#1c1c24" stroke-width="4" />`;
    for(let i=0; i<5; i++) {
        svg += `<rect x="${rx + 10}" y="${ry + 10 + i*20}" width="40" height="10" fill="#2a2a35" />`;
        // Blinking lights
        svg += `<circle cx="${rx + 15}" cy="${ry + 15 + i*20}" r="2" fill="${Math.random() > 0.5 ? '#71b3e8' : '#e22417'}" />`;
        svg += `<circle cx="${rx + 25}" cy="${ry + 15 + i*20}" r="2" fill="${Math.random() > 0.5 ? '#ffca04' : '#4b8f33'}" />`;
    }
}

drawRack(40, 60);
drawRack(700, 60);

// Door / Elevator for thoughts
svg += `<rect x="120" y="60" width="80" height="110" fill="#5a5a6a" stroke="#1c1c24" stroke-width="4" />`;
svg += `<line x1="160" y1="60" x2="160" y2="170" stroke="#1c1c24" stroke-width="2" />`; // door split

svg += `</svg>`;

fs.writeFileSync(path.join(outDir, 'inner-space-bg.svg'), svg);
console.log('Upgraded pixel headquarters SVG generated.');
