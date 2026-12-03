// Renders the app icons (favicon, Apple touch icon, PWA icons) from the
// brand mark in public/favicon.svg.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { path } from './lib/io.mjs';

const mark = readFileSync(path('public/favicon.svg'));
// Maskable icons need the mark inside the central safe zone on a full-bleed background.
const maskable = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#1f2a6b"/><g transform="translate(6.4 6.4) scale(0.6)"><path d="M9.5 23.5H16.5A4 4 0 0 0 16.5 15.5H15.5A4 4 0 0 1 15.5 7.5H19" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23.5" cy="7.5" r="2.6" fill="#f2a93b"/></g></svg>`,
);
// Apple adds its own rounded corners, so the touch icon is square.
const square = Buffer.from(mark.toString().replace('rx="8"', 'rx="0"'));

const jobs = [
  [mark, 'public/icons/icon-192.png', 192],
  [mark, 'public/icons/icon-512.png', 512],
  [maskable, 'public/icons/maskable-512.png', 512],
  [square, 'public/apple-touch-icon.png', 180],
  [mark, 'public/favicon-32.png', 32],
];
for (const [svg, out, size] of jobs) {
  await sharp(svg, { density: Math.ceil((size / 32) * 72) })
    .resize(size, size)
    .png()
    .toFile(path(out));
}
console.log(`${jobs.length} icons written`);
