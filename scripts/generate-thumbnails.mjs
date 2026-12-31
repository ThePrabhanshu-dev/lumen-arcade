import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = join(root, 'apps/portal/public/thumbs');
const width = 1280;
const height = 800;

const frame = (art, accent) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <filter id="blur" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="26" />
    </filter>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="7" />
    </filter>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#02060d" stop-opacity="0" />
      <stop offset="1" stop-color="#02060d" stop-opacity="0.72" />
    </linearGradient>
  </defs>
  ${art}
  <rect width="${width}" height="${height}" fill="url(#shade)" />
  <g font-family="Georgia, 'Times New Roman', serif" fill="#fff8ea">
    <text x="64" y="80" font-family="'DejaVu Sans', Arial, sans-serif" font-size="20" font-weight="700" letter-spacing="5" fill="${accent}">LUMEN ARCADE ORIGINAL</text>
  </g>
</svg>`;

const art = {
  'orbit-garden': frame(
    `
    <defs>
      <radialGradient id="og-bg" cx="50%" cy="44%" r="75%">
        <stop offset="0" stop-color="#1a3b5d" />
        <stop offset="0.55" stop-color="#0d2038" />
        <stop offset="1" stop-color="#060d1a" />
      </radialGradient>
      <radialGradient id="og-orb" cx="38%" cy="32%" r="75%">
        <stop offset="0" stop-color="#fff8d8" />
        <stop offset="0.45" stop-color="#ffc857" />
        <stop offset="1" stop-color="#d77a10" />
      </radialGradient>
      <radialGradient id="og-seed" cx="35%" cy="32%" r="75%">
        <stop offset="0" stop-color="#fff3bd" />
        <stop offset="0.6" stop-color="#ffd166" />
        <stop offset="1" stop-color="#e39218" />
      </radialGradient>
      <radialGradient id="og-thorn" cx="35%" cy="30%" r="75%">
        <stop offset="0" stop-color="#ff9a8f" />
        <stop offset="0.55" stop-color="#e7524d" />
        <stop offset="1" stop-color="#8e1f2c" />
      </radialGradient>
    </defs>
    <rect width="1280" height="800" fill="url(#og-bg)" />
    <g filter="url(#blur)" opacity="0.5">
      <circle cx="220" cy="600" r="190" fill="#27b8aa" />
      <circle cx="1040" cy="190" r="160" fill="#f5a524" />
    </g>
    <ellipse cx="640" cy="610" rx="510" ry="170" fill="#0a1a30" stroke="#2b4d6d" stroke-width="3" />
    <ellipse cx="640" cy="600" rx="440" ry="146" fill="#122a47" />
    <ellipse cx="640" cy="600" rx="438" ry="144" fill="none" stroke="#36d6c4" stroke-width="8" />
    <ellipse cx="640" cy="600" rx="240" ry="78" fill="none" stroke="#2c587a" stroke-width="4" stroke-dasharray="4 14" />
    <g filter="url(#soft)" opacity="0.7">
      <circle cx="552" cy="510" r="76" fill="#ffb627" />
    </g>
    <circle cx="552" cy="486" r="64" fill="url(#og-orb)" />
    <ellipse cx="532" cy="462" rx="18" ry="12" fill="#fffdf1" opacity="0.65" transform="rotate(-28 532 462)" />
    ${[
      [330, 560, 27],
      [760, 430, 24],
      [920, 620, 25],
      [492, 668, 22],
      [842, 300, 20],
    ]
      .map(
        ([cx, cy, r]) => `
          <g filter="url(#soft)" opacity="0.55"><circle cx="${cx}" cy="${cy}" r="${r + 10}" fill="#ffb627" /></g>
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#og-seed)" />
          <circle cx="${cx - r * 0.3}" cy="${cy - r * 0.32}" r="${r * 0.24}" fill="#fffbe6" opacity="0.8" />`,
      )
      .join('')}
    ${[
      [240, 690, 34],
      [1000, 500, 40],
      [690, 704, 32],
    ]
      .map(
        ([cx, cy, r]) => `
          <g transform="translate(${cx} ${cy})">
            <path d="M0 -${r} L${r * 0.86} 0 L0 ${r} L-${r * 0.86} 0 Z" fill="url(#og-thorn)" />
            <path d="M0 -${r} L0 0 L-${r * 0.86} 0 Z" fill="#ffb3a8" opacity="0.35" />
          </g>`,
      )
      .join('')}
  `,
    '#36d6c4',
  ),
  'prism-tide': frame(
    `
    <defs>
      <linearGradient id="pt-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#03141f" />
        <stop offset="0.52" stop-color="#083d4e" />
        <stop offset="1" stop-color="#03111d" />
      </linearGradient>
      <radialGradient id="pt-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#ffe1a3" stop-opacity="0.95" />
        <stop offset="0.45" stop-color="#ffc857" stop-opacity="0.42" />
        <stop offset="1" stop-color="#ffc857" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="pt-glow2" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#b9fff4" stop-opacity="0.95" />
        <stop offset="0.45" stop-color="#57e0cf" stop-opacity="0.4" />
        <stop offset="1" stop-color="#57e0cf" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="1280" height="800" fill="url(#pt-bg)" />
    <g filter="url(#blur)" opacity="0.55">
      <path d="M-60 560 C 180 390, 380 720, 640 520 S 1080 360, 1360 520" fill="none" stroke="#1cc7bb" stroke-width="110" />
      <path d="M-80 260 C 240 130, 430 350, 690 220 S 1060 120, 1340 300" fill="none" stroke="#f5a524" stroke-width="72" opacity="0.62" />
    </g>
    <g fill="none" stroke-linecap="round">
      <path d="M-30 650 C 190 510, 400 750, 640 600 S 1070 450, 1310 590" stroke="#8ff3e6" stroke-width="3" opacity="0.5" />
      <path d="M-30 540 C 230 400, 410 640, 650 490 S 1080 350, 1310 490" stroke="#8ff3e6" stroke-width="2" opacity="0.32" />
      <path d="M-20 250 C 230 140, 440 320, 680 200 S 1060 150, 1300 280" stroke="#ffd27a" stroke-width="3" opacity="0.42" />
    </g>
    ${[
      [430, 490, 86, 'pt-glow', '#ffd27a', '#ffb627'],
      [820, 350, 68, 'pt-glow2', '#c7fff6', '#56dbc9'],
      [770, 610, 54, 'pt-glow2', '#c7fff6', '#56dbc9'],
    ]
      .map(
        ([cx, cy, r, glow, light, mid]) => `
          <circle cx="${cx}" cy="${cy}" r="${r * 1.75}" fill="url(#${glow})" opacity="0.7" />
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${mid}" stroke-width="${r * 0.19}" opacity="0.92" />
          <circle cx="${cx}" cy="${cy}" r="${r - 11}" fill="none" stroke="${light}" stroke-width="4" opacity="0.8" />
          <circle cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="${mid}" opacity="0.42" filter="url(#soft)" />
          <circle cx="${cx}" cy="${cy}" r="${r * 0.16}" fill="${light}" opacity="0.9" />`,
      )
      .join('')}
    <g fill="#d5fffa" opacity="0.55">
      ${Array.from({ length: 26 }, (_, index) => {
        const x = 80 + ((index * 197) % 1120);
        const y = 110 + ((index * 89) % 580);
        const r = 1.5 + (index % 4);
        return `<circle cx="${x}" cy="${y}" r="${r}" />`;
      }).join('')}
    </g>
  `,
    '#ffd27a',
  ),
  'echo-bloom': frame(
    `
    <defs>
      <radialGradient id="eb-bg" cx="50%" cy="46%" r="78%">
        <stop offset="0" stop-color="#2b2162" />
        <stop offset="0.58" stop-color="#130f31" />
        <stop offset="1" stop-color="#080618" />
      </radialGradient>
      <linearGradient id="eb-sun" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffe0a8" />
        <stop offset="1" stop-color="#ff9a4b" />
      </linearGradient>
      <linearGradient id="eb-mint" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#c6fff4" />
        <stop offset="1" stop-color="#4cdcc6" />
      </linearGradient>
      <linearGradient id="eb-iris" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ded4ff" />
        <stop offset="1" stop-color="#8c74ff" />
      </linearGradient>
      <linearGradient id="eb-rose" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffd3e3" />
        <stop offset="1" stop-color="#ff6b9e" />
      </linearGradient>
    </defs>
    <rect width="1280" height="800" fill="url(#eb-bg)" />
    <g filter="url(#blur)" opacity="0.5">
      <circle cx="180" cy="160" r="210" fill="#6f55ff" />
      <circle cx="1100" cy="650" r="220" fill="#ff6b9e" />
      <circle cx="1000" cy="140" r="150" fill="#47d8c3" />
    </g>
    <g fill="none" transform="translate(640 440)">
      ${[150, 240, 330, 430, 540, 660].map((r, index) => `<circle r="${r}" stroke="${index % 2 === 0 ? '#b7a6ff' : '#ffd48a'}" stroke-width="${index % 2 === 0 ? 2 : 1.5}" opacity="${0.3 - index * 0.03}" />`).join('')}
      ${Array.from({ length: 12 }, (_, index) => {
        const a = (index * Math.PI) / 6;
        return `<path d="M0 0 Q ${Math.cos(a + 0.25) * 240} ${Math.sin(a + 0.25) * 240} ${Math.cos(a) * 500} ${Math.sin(a) * 500}" stroke="#b7a6ff" stroke-width="1.4" opacity="0.1" />`;
      }).join('')}
    </g>
    <g transform="translate(640 430)">
      ${[
        [-150, -122, 'eb-sun', 'eb-sun'],
        [150, -122, 'eb-mint', 'eb-mint'],
        [-150, 122, 'eb-iris', 'eb-iris'],
        [150, 122, 'eb-rose', 'eb-rose'],
      ]
        .map(
          ([dx, dy, fill, glow], index) => `
            <g transform="translate(${dx} ${dy})">
              <circle r="${index === 0 ? 128 : 102}" fill="url(#${glow})" opacity="${index === 0 ? 0.34 : 0.18}" filter="url(#blur)" />
              <rect x="-98" y="-88" width="196" height="176" rx="40" fill="#0f0b28" stroke="url(#${fill})" stroke-width="5" opacity="0.96" />
              ${index === 0 ? `<circle cx="0" cy="0" r="34" fill="url(#${fill})" />` : ''}
              ${index === 1 ? `<path d="M0 -40 L38 30 L-38 30 Z" fill="url(#${fill})" />` : ''}
              ${index === 2 ? `<path d="M0 -42 L42 0 L0 42 L-42 0 Z" fill="url(#${fill})" />` : ''}
              ${index === 3 ? `<rect x="-32" y="-32" width="64" height="64" rx="8" fill="url(#${fill})" />` : ''}
            </g>`,
        )
        .join('')}
    </g>
  `,
    '#ffd48a',
  ),
};

await mkdir(outputDirectory, { recursive: true });
for (const [slug, svg] of Object.entries(art)) {
  const input = Buffer.from(svg);
  const base = sharp(input).resize(width, height);
  await writeFile(
    join(outputDirectory, `${slug}.avif`),
    await base.clone().avif({ quality: 58, effort: 5 }).toBuffer(),
  );
  await writeFile(
    join(outputDirectory, `${slug}.webp`),
    await base.clone().webp({ quality: 82 }).toBuffer(),
  );
  await writeFile(
    join(outputDirectory, `${slug}.jpg`),
    await base.clone().jpeg({ quality: 86, mozjpeg: true }).toBuffer(),
  );
  console.log(`thumbnails: ${slug} (avif, webp, jpeg)`);
}
