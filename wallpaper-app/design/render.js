// Renders every icon / store image from mark.js. Usage: node design/render.js <appDir>
const { chromium } = require('playwright');
const path = require('path');
const { defs, card, silhouette } = require('./mark');
const app = process.argv[2];
const svg = (size, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024"><defs>${defs}</defs>${body}</svg>`;

const full = svg(1024, `<rect width="1024" height="1024" fill="url(#bg)"/><circle cx="512" cy="512" r="430" fill="url(#glow)"/>${card({ w: 430, h: 716 })}`);
const jobs = [
  // iOS + generic icon: full-bleed, no transparency.
  { out: 'assets/icon.png', size: 1024, body: full, opaque: true },
  { out: 'assets/favicon.png', size: 48, body: full, opaque: true },
  { out: 'store/play-icon-512.png', size: 512, body: full, opaque: true },
  // Android adaptive icon: card kept inside the 61% safe circle.
  { out: 'assets/android-icon-foreground.png', size: 512, body: svg(512, card({ w: 300, h: 500 })) },
  { out: 'assets/android-icon-background.png', size: 512, body: svg(512, `<rect width="1024" height="1024" fill="url(#bg)"/><circle cx="512" cy="512" r="420" fill="url(#glow)"/>`), opaque: true },
  { out: 'assets/android-icon-monochrome.png', size: 432, body: svg(432, silhouette({ w: 300, h: 500 })) },
  // Splash: mark alone on transparent background (app.json sets the colour).
  { out: 'assets/splash-icon.png', size: 1024, body: svg(1024, card({ w: 520, h: 866 })) },
];

// Google Play feature graphic: 1024x500, text kept left of the phone cards.
const feature = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>${defs}
    <linearGradient id="sky2" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#00C2FF"/><stop offset="1" stop-color="#3A2BD9"/></linearGradient>
    <linearGradient id="sky3" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#16E0A0"/><stop offset="1" stop-color="#0B4F6C"/></linearGradient>
  </defs>
  <rect width="1024" height="500" fill="url(#bg)"/>
  <circle cx="800" cy="250" r="300" fill="url(#glow)"/>
  <g transform="rotate(-12 727 245)"><rect x="640" y="95" width="175" height="300" rx="30" fill="url(#sky2)"/></g>
  <g transform="rotate(12 877 245)"><rect x="790" y="95" width="175" height="300" rx="30" fill="url(#sky3)"/></g>
  <g transform="translate(802 250) scale(0.48) translate(-512 -512)">${card({ w: 420, h: 700, id: 'fc' })}</g>
  <text x="64" y="215" font-family="Inter" font-weight="800" font-size="80" fill="#F4F4F7">Vivid Walls</text>
  <text x="66" y="272" font-family="Inter" font-weight="500" font-size="28" fill="#B9B9C8">4K, 1440p &amp; HD wallpapers</text>
  <text x="66" y="312" font-family="Inter" font-weight="500" font-size="28" fill="#B9B9C8">20 categories · endless scrolling</text>
</svg>`;

(async () => {
  const b = await chromium.launch();
  for (const j of jobs) {
    const p = await b.newPage({ viewport: { width: j.size, height: j.size }, deviceScaleFactor: 1 });
    await p.setContent(`<html><body style="margin:0;background:transparent">${j.body}</body></html>`);
    await p.screenshot({ path: path.join(app, j.out), omitBackground: !j.opaque });
    await p.close();
  }
  const p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0">${feature}</body></html>`);
  await p.screenshot({ path: path.join(app, 'store/feature-graphic-1024x500.png') });
  await b.close();
})();
