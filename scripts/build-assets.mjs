// Gera as versões otimizadas das imagens padrão. Uso: node scripts/build-assets.mjs <pasta-originais>
import sharp from 'sharp';
import { mkdir, access } from 'node:fs/promises';
import { SLOTS, WIDTHS } from '../src/slots.js';

const src = process.argv[2];
if (!src) throw new Error('Informe a pasta com as imagens originais.');
const out = new URL('../assets/img/', import.meta.url).pathname;
await mkdir(out, { recursive: true });

for (const [key, slot] of Object.entries(SLOTS)) {
  const file = `${src}/${key}.png`;
  try { await access(file); } catch { console.warn('sem original:', key); continue; }
  const meta = await sharp(file).metadata();
  for (const w of slot.widths ?? WIDTHS) {
    await sharp(file).resize({ width: Math.min(w, Math.round(meta.width * 1.25)) })
      .webp({ ...(slot.flat ? { nearLossless: true, quality: 60 } : { quality: slot.quality ?? 78 }), effort: 6 }).toFile(`${out}${key}-${w}.webp`);
  }
  console.log(key, meta.width, meta.height);
}
