import type { DesiGame } from './desi-catalog';

export type Palette = [string, string, string];

const FONT: Record<string, string> = {
  A: '01110/10001/10001/11111/10001/10001/10001',
  B: '11110/10001/10001/11110/10001/10001/11110',
  C: '01110/10001/10000/10000/10000/10001/01110',
  D: '11110/10001/10001/10001/10001/10001/11110',
  E: '11111/10000/10000/11110/10000/10000/11111',
  F: '11111/10000/10000/11110/10000/10000/10000',
  G: '01110/10001/10000/10111/10001/10001/01111',
  H: '10001/10001/10001/11111/10001/10001/10001',
  I: '11111/00100/00100/00100/00100/00100/11111',
  J: '00111/00010/00010/00010/00010/10010/01100',
  K: '10001/10010/10100/11000/10100/10010/10001',
  L: '10000/10000/10000/10000/10000/10000/11111',
  M: '10001/11011/10101/10101/10001/10001/10001',
  N: '10001/11001/10101/10011/10001/10001/10001',
  O: '01110/10001/10001/10001/10001/10001/01110',
  P: '11110/10001/10001/11110/10000/10000/10000',
  Q: '01110/10001/10001/10001/10101/10010/01101',
  R: '11110/10001/10001/11110/10100/10010/10001',
  S: '01111/10000/10000/01110/00001/00001/11110',
  T: '11111/00100/00100/00100/00100/00100/00100',
  U: '10001/10001/10001/10001/10001/10001/01110',
  V: '10001/10001/10001/10001/10001/01010/00100',
  W: '10001/10001/10001/10101/10101/11011/10001',
  X: '10001/10001/01010/00100/01010/10001/10001',
  Y: '10001/10001/01010/00100/00100/00100/00100',
  Z: '11111/00001/00010/00100/01000/10000/11111',
  '0': '01110/10001/10011/10101/11001/10001/01110',
  '1': '00100/01100/00100/00100/00100/00100/01110',
  '2': '01110/10001/00001/00010/00100/01000/11111',
  '3': '11110/00001/00001/01110/00001/00001/11110',
  '4': '00010/00110/01010/10010/11111/00010/00010',
  '5': '11111/10000/11110/00001/00001/10001/01110',
  '6': '01110/10000/10000/11110/10001/10001/01110',
  '7': '11111/00001/00010/00100/01000/01000/01000',
  '8': '01110/10001/10001/01110/10001/10001/01110',
  '9': '01110/10001/10001/01111/00001/00001/01110',
  '-': '00000/00000/00000/11111/00000/00000/00000',
  '&': '01100/10010/10100/01000/10101/10010/01101',
  "'": '00100/00100/01000/00000/00000/00000/00000',
  '.': '00000/00000/00000/00000/00000/00110/00110',
  ',': '00000/00000/00000/00000/00110/00110/01100',
  '!': '00100/00100/00100/00100/00100/00000/00100',
  '?': '01110/10001/00001/00010/00100/00000/00100',
  ':': '00000/00110/00110/00000/00110/00110/00000',
};

function asciiTitle(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, '')
    .toUpperCase();
}

export function pixelText(
  value: string,
  x: number,
  y: number,
  scale: number,
  fill: string,
  maxWidth = 1200,
): { svg: string; width: number; height: number; scale: number } {
  const chars = asciiTitle(value).split('');
  let unit = scale;
  const natural = chars.length * unit * 6 - unit;
  if (natural > maxWidth)
    unit = Math.max(1.4, Math.floor((maxWidth / (chars.length * 6)) * 10) / 10);
  const rects: string[] = [];
  let cursor = x;
  for (const char of chars) {
    const glyph = FONT[char];
    if (glyph) {
      const rows = glyph.split('/');
      for (let row = 0; row < rows.length; row += 1) {
        const line = rows[row] ?? '';
        for (let col = 0; col < line.length; col += 1) {
          if (line[col] === '1') {
            rects.push(
              `<rect x="${(cursor + col * unit).toFixed(2)}" y="${(y + row * unit).toFixed(2)}" width="${unit.toFixed(2)}" height="${unit.toFixed(2)}" />`,
            );
          }
        }
      }
    }
    cursor += unit * 6;
  }
  return {
    svg: `<g fill="${fill}">${rects.join('')}</g>`,
    width: cursor - x - unit,
    height: unit * 7,
    scale: unit,
  };
}

function iconArt(icon: string, p: Palette, rand: () => number): string {
  const accent = p[1];
  const accent2 = p[2];
  const cream = '#fff6e2';
  const dark = '#0b1220';
  const coral = '#e45b4e';
  const parts: string[] = [];
  const dot = (x: number, y: number, r: number, fill: string, extra = '') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra} />`;
  const rect = (x: number, y: number, w: number, h: number, fill: string, rx = 8, extra = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra} />`;
  const line = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    stroke: string,
    w = 4,
    extra = '',
  ) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" ${extra} />`;

  if (icon === 'tiger') {
    const x0 = 390;
    const y0 = 140;
    const step = 112;
    for (let i = 0; i < 5; i += 1) {
      parts.push(
        line(x0, y0 + i * step, x0 + 4 * step, y0 + i * step, 'rgba(255,246,226,0.35)', 4),
      );
      parts.push(
        line(x0 + i * step, y0, x0 + i * step, y0 + 4 * step, 'rgba(255,246,226,0.35)', 4),
      );
    }
    for (let i = 0; i < 4; i += 1) {
      for (let j = 0; j < 4; j += 1) {
        parts.push(
          line(
            x0 + i * step,
            y0 + j * step,
            x0 + (i + 1) * step,
            y0 + (j + 1) * step,
            'rgba(255,246,226,0.18)',
            3,
          ),
        );
        parts.push(
          line(
            x0 + (i + 1) * step,
            y0 + j * step,
            x0 + i * step,
            y0 + (j + 1) * step,
            'rgba(255,246,226,0.18)',
            3,
          ),
        );
      }
    }
    for (const [cx = 0, cy = 0] of [
      [x0, y0],
      [x0 + 2 * step, y0],
      [x0 + 4 * step, y0],
      [x0, y0 + 4 * step],
    ]) {
      parts.push(dot(cx, cy, 40, coral));
      parts.push(
        `<text x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="38" font-weight="800" fill="${cream}">T</text>`,
      );
    }
    for (const [cx = 0, cy = 0] of [
      [x0 + step, y0 + 2 * step],
      [x0 + 3 * step, y0 + step],
      [x0 + 2 * step, y0 + 3 * step],
      [x0 + 3 * step, y0 + 3 * step],
      [x0 + step, y0 + 4 * step],
    ]) {
      parts.push(dot(cx, cy, 33, accent));
      parts.push(
        `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="32" font-weight="800" fill="${dark}">G</text>`,
      );
    }
  } else if (icon === 'mancala') {
    parts.push(
      rect(330, 190, 620, 290, '#1c1209', 44, 'stroke="rgba(255,246,226,0.35)" stroke-width="5"'),
    );
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 7; i += 1) {
        const cx = 385 + i * 84;
        const cy = 260 + row * 145;
        parts.push(
          dot(
            cx,
            cy,
            35,
            row === 0 ? 'rgba(255,246,226,0.12)' : 'rgba(255,200,87,0.16)',
            'stroke="rgba(255,246,226,0.28)" stroke-width="4"',
          ),
        );
        const count = 3 + Math.floor(rand() * 3);
        for (let s = 0; s < count; s += 1) {
          const a = (s / count) * Math.PI * 2 + rand();
          parts.push(
            dot(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13, 7, row === 0 ? accent2 : accent),
          );
        }
      }
    }
  } else if (icon === 'snakes') {
    const x0 = 380;
    const y0 = 130;
    const cell = 74;
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        parts.push(
          rect(
            x0 + c * cell,
            y0 + r * cell,
            cell - 5,
            cell - 5,
            (r + c) % 2 === 0 ? 'rgba(255,246,226,0.14)' : 'rgba(255,200,87,0.09)',
            8,
          ),
        );
      }
    }
    parts.push(
      `<path d="M430 520 C 520 400, 650 620, 760 440 S 900 250, 960 190" fill="none" stroke="${accent}" stroke-width="20" stroke-linecap="round" />`,
    );
    parts.push(`<circle cx="960" cy="190" r="24" fill="${accent}" />`);
    parts.push(line(560, 520, 720, 190, accent2, 12));
    parts.push(line(606, 520, 766, 190, accent2, 12));
    for (let i = 0; i < 5; i += 1) {
      const t = (i + 0.5) / 5;
      parts.push(
        line(
          583 - t * 0 + t * 160 + 60,
          520 - t * 330,
          629 + t * 160 + 14,
          520 - t * 330,
          accent2,
          8,
        ),
      );
    }
    parts.push(dot(430, 480, 28, cream));
    parts.push(dot(870, 300, 28, coral));
  } else if (icon === 'morris') {
    for (let ring = 0; ring < 3; ring += 1) {
      const pad = 90 + ring * 95;
      parts.push(
        rect(
          640 - 330 + pad,
          340 - 270 + pad * 0.82,
          660 - pad * 2,
          540 - pad * 1.64,
          'none',
          6,
          'stroke="rgba(255,246,226,0.45)" stroke-width="7"',
        ),
      );
    }
    for (const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] of [
      [475, 223, 805, 223],
      [475, 340, 640, 340],
      [805, 457, 640, 457],
      [475, 457, 640, 457],
      [640, 120, 640, 170],
      [640, 510, 640, 560],
      [310, 340, 360, 340],
      [920, 340, 970, 340],
    ]) {
      parts.push(line(x1, y1, x2, y2, 'rgba(255,246,226,0.45)', 7));
    }
    for (const [cx = 0, cy = 0, fill = accent, w = cream] of [
      [475, 223, accent, cream],
      [640, 223, accent2, dark],
      [805, 223, accent, cream],
      [640, 340, accent2, dark],
      [475, 457, accent2, dark],
      [640, 457, accent, cream],
      [805, 457, accent, cream],
      [520, 285, accent, cream],
      [705, 398, accent2, dark],
    ] as [number, number, string, string][]) {
      parts.push(dot(cx, cy, 27, fill, `stroke="${w}" stroke-width="5"`));
    }
  } else if (icon === 'race') {
    parts.push(
      rect(
        420,
        180,
        150,
        380,
        'rgba(255,246,226,0.14)',
        22,
        'stroke="rgba(255,246,226,0.3)" stroke-width="4"',
      ),
    );
    parts.push(
      rect(
        720,
        160,
        150,
        380,
        'rgba(255,246,226,0.14)',
        22,
        'stroke="rgba(255,246,226,0.3)" stroke-width="4"',
      ),
    );
    parts.push(
      rect(
        420,
        300,
        450,
        140,
        'rgba(255,246,226,0.14)',
        22,
        'stroke="rgba(255,246,226,0.3)" stroke-width="4"',
      ),
    );
    for (let i = 0; i < 4; i += 1) {
      parts.push(dot(465 + i * 45, 135, 20, i < 2 ? accent : accent2));
      parts.push(dot(950 - i * 45, 585, 20, i < 2 ? accent2 : accent));
    }
    parts.push(rect(760, 360, 120, 120, cream, 24));
    for (const [dx = 0, dy = 0] of [
      [30, 30],
      [90, 30],
      [60, 60],
      [30, 90],
      [90, 90],
    ])
      parts.push(dot(760 + dx, 360 + dy, 11, coral));
  } else if (icon === 'carrom') {
    parts.push(rect(380, 130, 520, 520, '#c99a5b', 28));
    parts.push(rect(410, 160, 460, 460, '#f2dfbd', 12, 'stroke="#b98a4d" stroke-width="4"'));
    for (const [cx = 0, cy = 0] of [
      [432, 182],
      [848, 182],
      [432, 598],
      [848, 598],
    ])
      parts.push(dot(cx, cy, 26, '#2a1a0d'));
    parts.push(
      `<circle cx="640" cy="390" r="125" fill="none" stroke="rgba(122,82,42,0.45)" stroke-width="5" />`,
    );
    const spots: [number, number, string][] = [
      [640, 390, coral],
      [640, 330, dark],
      [688, 360, cream],
      [688, 420, dark],
      [640, 450, cream],
      [592, 420, dark],
      [592, 360, cream],
      [640, 268, accent2],
      [748, 343, accent],
      [748, 437, cream],
      [640, 512, accent2],
      [532, 437, accent],
      [532, 343, cream],
    ];
    for (const [cx, cy, fill] of spots)
      parts.push(dot(cx, cy, 27, fill, 'stroke="rgba(60,35,10,0.55)" stroke-width="4"'));
    parts.push(dot(640, 580, 36, '#f7ead0', 'stroke="#8b1e2d" stroke-width="7"'));
  } else if (icon === 'marbles') {
    parts.push(
      `<circle cx="640" cy="350" r="210" fill="rgba(255,246,226,0.07)" stroke="${cream}" stroke-width="12" />`,
    );
    parts.push(
      `<circle cx="640" cy="350" r="105" fill="none" stroke="rgba(255,246,226,0.25)" stroke-width="5" />`,
    );
    const marbles: [number, number, string][] = [
      [640, 350, accent],
      [640, 280, accent2],
      [700, 318, cream],
      [700, 382, accent],
      [640, 420, accent2],
      [580, 382, cream],
      [580, 318, accent],
      [750, 290, coral],
      [780, 360, accent2],
      [750, 425, cream],
      [540, 360, accent2],
      [560, 290, coral],
    ];
    for (const [cx, cy, fill] of marbles) {
      parts.push(dot(cx + 4, cy + 6, 28, 'rgba(0,0,0,0.25)'));
      parts.push(dot(cx, cy, 28, fill, 'stroke="rgba(255,255,255,0.5)" stroke-width="4"'));
    }
    parts.push(dot(640, 590, 34, coral, `stroke="${cream}" stroke-width="6"`));
  } else if (icon === 'ring') {
    for (const [cx = 0, cy = 0] of [
      [480, 290],
      [640, 230],
      [800, 290],
      [560, 410],
      [720, 410],
    ]) {
      parts.push(rect(cx - 16, cy, 32, 90, '#8b5a1e', 10));
      parts.push(dot(cx, cy, 42, accent, `stroke="${cream}" stroke-width="6"`));
      parts.push(dot(cx, cy, 17, '#3a2414'));
    }
    for (const [cx = 0, cy = 0, color = accent] of [
      [480, 290, accent2],
      [720, 410, coral],
      [560, 410, cream],
    ] as [number, number, string][]) {
      parts.push(
        `<circle cx="${cx}" cy="${cy - 6}" r="58" fill="none" stroke="${color}" stroke-width="13" />`,
      );
    }
    parts.push(
      `<path d="M600 560 Q 640 450 690 300" fill="none" stroke="${cream}" stroke-width="5" stroke-dasharray="14 12" />`,
    );
  } else if (icon === 'coconut') {
    for (const [cx = 0, cy = 0] of [
      [640, 420],
      [560, 350],
      [720, 350],
      [480, 280],
      [640, 280],
      [800, 280],
      [560, 210],
      [720, 210],
    ]) {
      parts.push(dot(cx + 8, cy + 10, 62, 'rgba(0,0,0,0.25)'));
      parts.push(dot(cx, cy, 62, '#6b4226', `stroke="${accent}" stroke-width="5"`));
      parts.push(dot(cx - 16, cy - 16, 9, '#3c2414'));
      parts.push(dot(cx + 16, cy - 16, 9, '#3c2414'));
    }
    parts.push(dot(910, 500, 44, coral, `stroke="${cream}" stroke-width="6"`));
    parts.push(
      `<path d="M860 620 Q 880 550 900 505" fill="none" stroke="${cream}" stroke-width="5" stroke-dasharray="12 10" />`,
    );
  } else if (icon === 'kabaddi') {
    parts.push(
      rect(
        300,
        150,
        680,
        400,
        'rgba(255,246,226,0.08)',
        28,
        'stroke="rgba(255,246,226,0.35)" stroke-width="5"',
      ),
    );
    parts.push(line(300, 250, 980, 250, 'rgba(255,246,226,0.3)', 4, 'stroke-dasharray="14 12"'));
    parts.push(dot(640, 450, 46, accent2, `stroke="${cream}" stroke-width="6"`));
    parts.push(
      `<text x="640" y="463" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" font-weight="800" fill="${dark}">R</text>`,
    );
    for (const [cx = 0, cy = 0] of [
      [420, 320],
      [860, 300],
      [640, 230],
    ]) {
      parts.push(dot(cx, cy, 42, coral, `stroke="${cream}" stroke-width="5"`));
      parts.push(
        `<text x="${cx}" y="${cy + 13}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="36" font-weight="800" fill="${cream}">D</text>`,
      );
    }
    for (const [cx = 0, cy = 0] of [
      [470, 400],
      [760, 390],
      [700, 300],
      [540, 210],
    ])
      parts.push(dot(cx, cy, 15, accent));
  } else if (icon === 'chase') {
    for (const x of [420, 566, 712, 858])
      parts.push(line(x, 140, x, 560, 'rgba(255,246,226,0.2)', 5));
    parts.push(rect(340, 470, 600, 100, 'rgba(255,200,87,0.14)', 24));
    parts.push(dot(566, 250, 50, accent2, `stroke="${cream}" stroke-width="6"`));
    parts.push(dot(712, 470, 50, coral, `stroke="${cream}" stroke-width="6"`));
    parts.push(
      `<text x="566" y="263" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="32" font-weight="800" fill="${dark}">YOU</text>`,
    );
    parts.push(
      `<text x="712" y="483" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="28" font-weight="800" fill="${cream}">TAG</text>`,
    );
  } else if (icon === 'lagori') {
    for (const [cx = 0, cy = 0] of [
      [640, 470],
      [580, 420],
      [700, 420],
      [520, 370],
      [640, 370],
      [760, 370],
      [640, 320],
    ]) {
      parts.push(dot(cx, cy, 44, 'rgba(0,0,0,0.2)'));
      parts.push(dot(cx, cy, 42, accent, `stroke="${cream}" stroke-width="5"`));
    }
    parts.push(dot(840, 220, 50, coral, `stroke="${cream}" stroke-width="6"`));
    parts.push(
      `<path d="M840 280 Q 790 340 720 360" fill="none" stroke="${cream}" stroke-width="5" stroke-dasharray="14 12" />`,
    );
  } else if (icon === 'gilli') {
    parts.push(
      `<path d="M400 500 Q 560 150 880 210" fill="none" stroke="${accent}" stroke-width="8" stroke-dasharray="18 14" />`,
    );
    parts.push(line(360, 520, 610, 500, cream, 26));
    parts.push(line(520, 380, 560, 520, accent, 22));
    parts.push(dot(860, 250, 36, coral, `stroke="${cream}" stroke-width="5"`));
    parts.push(dot(910, 290, 24, coral, `stroke="${cream}" stroke-width="5"`));
  } else if (icon === 'hop') {
    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    let i = 0;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        if (r === 3 && c === 1) continue;
        const x = 430 + c * 145 + (r % 2 === 1 ? 0 : 0);
        const y = 110 + r * 118;
        parts.push(
          rect(
            x,
            y,
            128,
            102,
            i === 0 ? accent : 'rgba(255,246,226,0.13)',
            18,
            `stroke="${i === 0 ? cream : 'rgba(255,246,226,0.35)'}" stroke-width="5"`,
          ),
        );
        parts.push(
          `<text x="${x + 64}" y="${y + 66}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="46" font-weight="800" fill="${i === 0 ? dark : cream}">${nums[i]}</text>`,
        );
        i += 1;
      }
    }
  } else if (icon === 'top') {
    parts.push(
      dot(
        640,
        350,
        205,
        'rgba(255,246,226,0.08)',
        `stroke="${accent}" stroke-width="14" stroke-dasharray="30 22"`,
      ),
    );
    parts.push(
      `<path d="M640 140 L790 380 Q 640 560 490 380 Z" fill="${accent}" stroke="${cream}" stroke-width="8" />`,
    );
    parts.push(`<path d="M640 140 L640 500" stroke="${cream}" stroke-width="7" />`);
    parts.push(`<path d="M640 140 L560 340 L640 390 Z" fill="${accent2}" opacity="0.85" />`);
    parts.push(rect(616, 100, 48, 80, '#8b5a1e', 14));
    parts.push(dot(640, 350, 30, cream));
  } else if (icon === 'tug') {
    parts.push(line(320, 350, 960, 350, accent, 18));
    parts.push(rect(610, 280, 60, 140, accent2, 12));
    parts.push(dot(430, 350, 46, accent2, `stroke="${cream}" stroke-width="6"`));
    parts.push(dot(850, 350, 46, coral, `stroke="${cream}" stroke-width="6"`));
    for (const [cx = 0, cy = 0] of [
      [360, 440],
      [440, 470],
      [520, 440],
      [760, 440],
      [840, 470],
      [920, 440],
    ])
      parts.push(dot(cx, cy, 24, 'rgba(255,246,226,0.55)'));
  } else if (icon === 'kite') {
    parts.push(dot(920, 170, 70, accent, 'opacity="0.8"'));
    parts.push(
      `<path d="M640 110 L850 330 L640 550 L430 330 Z" fill="${coral}" stroke="${cream}" stroke-width="10" />`,
    );
    parts.push(line(640, 110, 640, 550, cream, 7));
    parts.push(line(430, 330, 850, 330, cream, 7));
    parts.push(
      `<path d="M640 550 Q 560 620 650 660 Q 590 710 660 760" fill="none" stroke="${accent2}" stroke-width="9" stroke-linecap="round" />`,
    );
    parts.push(`<path d="M560 610 L640 550 L720 600 L640 660 Z" fill="${accent}" opacity="0.9" />`);
  } else if (icon === 'chairs') {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const cx = 640 + Math.cos(a) * 210;
      const cy = 350 + Math.sin(a) * 150;
      parts.push(
        rect(
          cx - 55,
          cy - 55,
          110,
          110,
          i === 2 ? accent : 'rgba(255,246,226,0.15)',
          24,
          `stroke="${i === 2 ? cream : 'rgba(255,246,226,0.35)'}" stroke-width="5"`,
        ),
      );
      parts.push(
        `<text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="50" fill="${i === 2 ? dark : cream}">♫</text>`,
      );
    }
  } else if (icon === 'sack') {
    parts.push(line(310, 520, 970, 520, cream, 10));
    parts.push(line(310, 180, 970, 180, 'rgba(255,246,226,0.3)', 6, 'stroke-dasharray="16 14"'));
    parts.push(
      `<path d="M420 470 Q 380 380 430 280 Q 500 210 580 280 Q 630 380 590 470 Z" fill="${accent}" stroke="${cream}" stroke-width="8" />`,
    );
    parts.push(
      `<path d="M430 280 Q 500 330 580 280" fill="none" stroke="${cream}" stroke-width="8" />`,
    );
    parts.push(dot(510, 210, 46, accent2, `stroke="${cream}" stroke-width="6"`));
    parts.push(rect(840, 360, 70, 150, accent2, 16, `stroke="${cream}" stroke-width="6"`));
    parts.push(dot(875, 330, 40, coral, `stroke="${cream}" stroke-width="6"`));
  } else if (icon === 'word') {
    for (let i = 0; i < 3; i += 1) {
      parts.push(
        rect(
          330 + i * 18,
          130 + i * 16,
          570,
          430,
          i === 2 ? '#f5ead2' : 'rgba(255,246,226,0.25)',
          32,
          `stroke="rgba(60,35,10,0.3)" stroke-width="5"`,
        ),
      );
    }
    const big = pixelText('A', 430, 200, 36, dark, 260);
    parts.push(big.svg);
    for (let i = 0; i < 4; i += 1)
      parts.push(rect(680, 220 + i * 62, 170 - (i % 2) * 40, 22, 'rgba(60,35,10,0.35)', 10));
    parts.push(dot(820, 500, 28, coral));
  } else if (icon === 'chain') {
    for (let i = 0; i < 4; i += 1) {
      const cx = 390 + i * 170;
      const cy = 330 + (i % 2 === 0 ? -40 : 40);
      parts.push(
        rect(
          cx,
          cy,
          160,
          100,
          i % 2 === 0 ? accent : accent2,
          50,
          'fill-opacity="0.85" stroke="#fff6e2" stroke-width="6"',
        ),
      );
      parts.push(dot(cx + 80, cy + 50, 24, dark, 'opacity="0.55"'));
      if (i < 3)
        parts.push(line(cx + 150, cy + 50, cx + 190, cy + 50 + (i % 2 === 0 ? 80 : -80), cream, 8));
    }
  } else if (icon === 'quiz') {
    const mark = pixelText('?', 500, 130, 30, accent, 280);
    parts.push(mark.svg);
    for (let i = 0; i < 4; i += 1) {
      parts.push(
        rect(
          760,
          170 + i * 95,
          230,
          70,
          i === 1 ? accent2 : 'rgba(255,246,226,0.14)',
          26,
          `stroke="rgba(255,246,226,0.35)" stroke-width="5"`,
        ),
      );
      parts.push(dot(798, 205 + i * 95, 15, i === 1 ? dark : 'rgba(255,246,226,0.5)'));
      parts.push(rect(828, 196 + i * 95, 120, 18, i === 1 ? dark : 'rgba(255,246,226,0.4)', 9));
    }
  } else if (icon === 'catch') {
    parts.push(
      `<path d="M430 500 L850 500 L790 610 L490 610 Z" fill="${accent}" stroke="${cream}" stroke-width="8" />`,
    );
    for (let i = 0; i < 6; i += 1) {
      const cx = 380 + rand() * 520;
      const cy = 130 + rand() * 300;
      parts.push(
        dot(
          cx,
          cy,
          34,
          i % 3 === 0 ? '#2a1f4a' : accent2,
          `stroke="${i % 3 === 0 ? '#8b7cc9' : cream}" stroke-width="5"`,
        ),
      );
    }
    parts.push(
      `<text x="640" y="578" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="46" font-weight="800" fill="${dark}">✦</text>`,
    );
  } else if (icon === 'pattern') {
    for (let ring = 0; ring < 4; ring += 1) {
      const n = 6 + ring * 6;
      const radius = 70 + ring * 62;
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * Math.PI * 2 + ring * 0.3;
        parts.push(
          dot(
            640 + Math.cos(a) * radius,
            340 + Math.sin(a) * radius * 0.82,
            22 - ring * 2,
            [accent, accent2, coral, cream][(i + ring) % 4] ?? accent,
          ),
        );
      }
    }
    parts.push(dot(640, 340, 35, cream));
  } else if (icon === 'rhythm') {
    parts.push(
      dot(640, 350, 175, 'rgba(255,246,226,0.08)', `stroke="${accent}" stroke-width="12"`),
    );
    parts.push(
      `<ellipse cx="640" cy="380" rx="140" ry="110" fill="${accent}" stroke="${cream}" stroke-width="8" />`,
    );
    parts.push(
      `<ellipse cx="640" cy="320" rx="115" ry="55" fill="${accent2}" stroke="${cream}" stroke-width="7" />`,
    );
    parts.push(line(430, 160, 600, 300, cream, 12));
    parts.push(line(850, 160, 680, 300, cream, 12));
    parts.push(dot(430, 160, 22, coral));
    parts.push(dot(850, 160, 22, coral));
    for (let i = 0; i < 4; i += 1)
      parts.push(dot(320 + i * 210, 590, 18, i % 2 === 0 ? accent2 : coral));
  } else if (icon === 'pot') {
    parts.push(
      `<path d="M490 290 Q 470 540 640 560 Q 810 540 790 290 Z" fill="${accent}" stroke="${cream}" stroke-width="9" />`,
    );
    parts.push(
      `<ellipse cx="640" cy="290" rx="150" ry="42" fill="${accent2}" stroke="${cream}" stroke-width="9" />`,
    );
    parts.push(`<path d="M590 240 Q 610 150 640 120 Q 670 150 690 240 Z" fill="${coral}" />`);
    parts.push(`<circle cx="560" cy="190" r="16" fill="${accent2}" />`);
    parts.push(`<circle cx="720" cy="210" r="12" fill="${cream}" />`);
    parts.push(`<circle cx="640" cy="360" r="28" fill="rgba(255,246,226,0.35)" />`);
  } else if (icon === 'memory') {
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        const x = 420 + c * 150;
        const y = 180 + r * 170;
        const open = (r + c) % 2 === 0;
        parts.push(
          rect(
            x,
            y,
            125,
            145,
            open ? accent : 'rgba(255,246,226,0.14)',
            22,
            `stroke="${open ? cream : 'rgba(255,246,226,0.35)'}" stroke-width="6"`,
          ),
        );
        parts.push(
          `<text x="${x + 62}" y="${y + 96}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="62" font-weight="800" fill="${open ? dark : cream}">${open ? '✦' : '?'}</text>`,
        );
      }
    }
  } else if (icon === 'numbers') {
    for (let i = 0; i < 4; i += 1) {
      const y = 180 + i * 95;
      parts.push(line(380, y, 900, y, cream, 9));
      const count = 3 + Math.floor(rand() * 4);
      for (let b = 0; b < count; b += 1) {
        const x = 420 + b * 115 + (i % 2) * 40;
        parts.push(
          dot(x, y, 34, i % 2 === 0 ? accent : accent2, `stroke="${cream}" stroke-width="5"`),
        );
      }
    }
    parts.push(rect(390, 110, 30, 390, '#8b5a1e', 10));
    parts.push(rect(870, 110, 30, 390, '#8b5a1e', 10));
  } else {
    parts.push(dot(640, 340, 190, accent, `stroke="${cream}" stroke-width="10"`));
    parts.push(dot(640, 340, 70, dark));
  }
  return `<g>${parts.join('')}</g>`;
}

export function thumbnailSvg(game: DesiGame, palette: Palette, index: number): string {
  const rand = (() => {
    let state = (index + 1) * 2654435761;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return ((state >>> 0) % 10000) / 10000;
    };
  })();
  const [bg, accent, accent2] = palette;
  const width = 1280;
  const height = 800;
  const blobs = Array.from({ length: 4 }, (_, i) => {
    const cx = 140 + rand() * 1000;
    const cy = 80 + rand() * 560;
    const r = 150 + rand() * 190;
    const fill = i % 2 === 0 ? accent : accent2;
    return `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(0)}" fill="${fill}" opacity="0.26" filter="url(#blur)" />`;
  }).join('');
  const stripes = Array.from({ length: 7 }, (_, i) => {
    const x = -200 + i * 250 + rand() * 60;
    return `<rect x="${x.toFixed(0)}" y="-100" width="${18 + Math.floor(rand() * 22)}" height="1000" fill="${i % 2 === 0 ? accent : accent2}" opacity="0.055" transform="rotate(${18 + (i % 3) * 6} 640 400)" />`;
  }).join('');
  const stars = Array.from({ length: 22 }, () => {
    const x = 50 + rand() * 1180;
    const y = 40 + rand() * 500;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.5 + rand() * 3).toFixed(1)}" fill="${accent2}" opacity="0.35" />`;
  }).join('');
  const title = pixelText(game.title, 64, 610, 9, '#fff8ea', 1150);
  const region = pixelText(game.state, 66, 560, 3, accent2, 1000);
  const brand = pixelText('BHARAT GAMES', 64, 46, 3.4, accent, 520);
  const tagged = pixelText(`#${String(index + 1).padStart(3, '0')}`, 1040, 46, 3.4, accent2, 190);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${bg}" />
        <stop offset="0.55" stop-color="#0a101c" />
        <stop offset="1" stop-color="#050810" />
      </linearGradient>
      <filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="42" /></filter>
      <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#050810" stop-opacity="0" />
        <stop offset="0.72" stop-color="#050810" stop-opacity="0.7" />
        <stop offset="1" stop-color="#050810" stop-opacity="0.95" />
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)" />
    ${blobs}
    ${stripes}
    ${stars}
    <circle cx="640" cy="330" r="300" fill="rgba(5,8,16,0.4)" stroke="${accent}" stroke-opacity="0.22" stroke-width="3" />
    ${iconArt(game.icon, palette, rand)}
    <rect x="0" y="480" width="${width}" height="320" fill="url(#shade)" />
    ${brand.svg}
    ${tagged.svg}
    ${region.svg}
    ${title.svg}
  </svg>`;
}
