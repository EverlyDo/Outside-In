const fs = require('fs');
const path = require('path');

const outDir = '/Users/everly/Documents/[Practice]Proj/InsideOut/outside-in/assets';

const createSVG = (skin, hair, shirt, shapePixels) => {
    const size = 16;
    let rects = '';
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const char = shapePixels[y] && shapePixels[y][x];
            let fill = '';
            if (char === '1') fill = skin;
            else if (char === '2') fill = hair;
            else if (char === '3') fill = shirt;
            else if (char === '4') fill = '#1a1a1a'; // Dark (eyes/mouth/outline)
            else if (char === '5') fill = '#ffffff'; // White (eyes/details)
            
            if (fill) {
                rects += `<rect x="${x * 8}" y="${y * 8}" width="8" height="8" fill="${fill}" />\n`;
            }
        }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">\n${rects}</svg>`;
};

const templates = {
    user1: { // Short hair
        skin: '#fcdcb4', hair: '#4a3018', shirt: '#2b5c8f',
        pixels: [
            "0000000000000000",
            "0000022222000000",
            "0000222222200000",
            "0002222222220000",
            "0002111111120000",
            "0011111111111000",
            "0011451114511000",
            "0011111111111000",
            "0011114441111000",
            "0001111111110000",
            "0000111111100000",
            "0000011111000000",
            "0003333333330000",
            "0033333333333000",
            "0333333333333300",
            "0333333333333300"
        ]
    },
    user2: { // Long hair
        skin: '#8d5524', hair: '#1a1a1a', shirt: '#8f2b3e',
        pixels: [
            "0000022222000000",
            "0000222222200000",
            "0002222222220000",
            "0002111111120000",
            "0021111111112000",
            "0021451114512000",
            "0021111111112000",
            "0021114441112000",
            "0022111111122000",
            "0022211111222000",
            "0222201110222200",
            "0222003330022200",
            "0220333333302200",
            "0003333333330000",
            "0033333333333000",
            "0333333333333300"
        ]
    },
    user3: { // Glasses
        skin: '#e0ac69', hair: '#e3a024', shirt: '#3e8f2b',
        pixels: [
            "0000000000000000",
            "0000022222000000",
            "0000222222200000",
            "0000111111100000",
            "0001111111110000",
            "0014441114441000",
            "0014541114541000",
            "0014441114441000",
            "0001111111110000",
            "0001114441110000",
            "0000111111100000",
            "0000011111000000",
            "0003333333330000",
            "0033333333333000",
            "0333333333333300",
            "0333333333333300"
        ]
    },
    user4: { // Hat
        skin: '#ffdbac', hair: '#1a1a1a', shirt: '#555555',
        pixels: [
            "0000333333300000",
            "0003333333330000",
            "0033333333333000",
            "0333333333333300",
            "0001111111110000",
            "0011111111111000",
            "0011451114511000",
            "0011111111111000",
            "0011114441111000",
            "0001111111110000",
            "0000111111100000",
            "0000011111000000",
            "0003333333330000",
            "0033333333333000",
            "0333333333333300",
            "0333333333333300"
        ]
    }
};

Object.keys(templates).forEach(name => {
    const t = templates[name];
    const svgStr = createSVG(t.skin, t.hair, t.shirt, t.pixels);
    fs.writeFileSync(path.join(outDir, `${name}.svg`), svgStr);
});
console.log('User SVGs generated successfully.');
