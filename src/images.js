import sharp from 'sharp';
import { join } from 'node:path';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { DATA_DIR, get, set } from './store.js';
import { SLOTS, WIDTHS } from './slots.js';
import { HttpError } from './util.js';

const ASSETS = join(import.meta.dirname, '../assets/img');
const DIR = join(DATA_DIR, 'img');
const OPTS = { limitInputPixels: 60e6, failOn: 'error' };
const ver = () => randomBytes(5).toString('hex');

export const imageUrl = (slot, w) => `/img/${slot}-${w}.webp?v=${get('images')[slot] || '2'}`; // suba este número ao trocar as fotos padrão (cache longo)
/** Larguras disponíveis: as fotos padrão podem ter versões maiores; as enviadas no painel usam WIDTHS. */
export const imageWidths = slot => (!get('images')[slot] && SLOTS[slot].widths) || WIDTHS;
export function imagePath(slot, w) {
  if (!SLOTS[slot] || !imageWidths(slot).includes(w)) return null;
  const v = get('images')[slot];
  return v ? join(DIR, `${slot}.${v}-${w}.webp`) : join(ASSETS, `${slot}-${w}.webp`);
}
async function probe(buf, allowed) {
  let meta;
  try { meta = await sharp(buf, OPTS).metadata(); } catch { throw new HttpError(422, 'Não foi possível ler esta imagem.'); }
  if (!allowed.includes(meta.format)) throw new HttpError(422, 'Formato não aceito para esta imagem.');
  return meta;
}
/** Recodifica a foto em WebP: reduz o peso e descarta metadados e qualquer conteúdo embutido. */
export async function saveImage(slot, buf) {
  if (!SLOTS[slot]) throw new HttpError(404, 'Imagem desconhecida.');
  await probe(buf, ['png', 'jpeg', 'webp']);
  const v = ver();
  for (const w of WIDTHS) await sharp(buf, OPTS).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(DIR, `${slot}.${v}-${w}.webp`));
  await swap(slot, v);
}
async function swap(slot, v) {
  const all = get('images'), old = all[slot];
  if (v) all[slot] = v; else delete all[slot];
  set('images', all);
  if (old) for (const w of WIDTHS) await rm(join(DIR, `${slot}.${old}-${w}.webp`), { force: true });
}
export const resetImage = slot => { if (!SLOTS[slot]) throw new HttpError(404, 'Imagem desconhecida.'); return swap(slot, null); };

// ---------- logo ----------
const BAD_SVG = /<\s*(script|foreignObject|iframe|object|embed|image|use|a|animate|set|handler)\b|<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|\son[a-z]+\s*=|javascript:|data:|@import|url\(\s*['"]?(?!#)|(href|src)\s*=/i;
export async function saveLogo(buf) {
  const meta = await probe(buf, ['png', 'webp', 'svg']);
  const isSvg = meta.format === 'svg';
  if (isSvg && (buf.length > 5e5 || BAD_SVG.test(buf.toString('utf8')))) throw new HttpError(422, 'Este SVG contém scripts, links ou arquivos externos. Exporte uma versão só com formas ou envie em PNG.');
  await mkdir(DIR, { recursive: true });
  const write = async (name, data) => { const tmp = join(DIR, `${name}.tmp`); await writeFile(tmp, data); await rename(tmp, join(DIR, name)); };
  const r = () => sharp(buf, { ...OPTS, density: isSvg ? 300 : undefined }).resize({ width: 900, height: 360, fit: 'inside', withoutEnlargement: !isSvg });
  await write('logo.png', await r().png().toBuffer());
  if (isSvg) await write('logo.svg', buf); else await write('logo.webp', await r().webp({ quality: 92 }).toBuffer());
  set('logo', { mode: isSvg ? 'svg' : 'raster', v: ver() });
}
export const setLogoMode = mode => set('logo', { mode: mode === 'texto' ? 'texto' : 'padrao', v: ver() });
export const logoUrl = () => { const l = get('logo'); return l.mode === 'texto' ? null : `/logo.${l.mode === 'svg' ? 'svg' : 'webp'}?v=${l.v}`; };
export function logoPath(ext) {
  const { mode } = get('logo');
  if (mode === 'texto') return null;
  if (mode === 'padrao') return ext === 'svg' ? null : join(ASSETS, `logo-claro.${ext}`);
  return join(DIR, `logo.${ext}`);
}
