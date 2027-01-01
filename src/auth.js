import { scryptSync, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { raw, sessions } from './store.js';
import { HttpError } from './util.js';

const SESSION_MS = 12 * 36e5;
const secure = (process.env.SITE_URL || '').startsWith('https://');
const COOKIE = secure ? '__Host-regato' : 'regato';
const digest = (pw, salt) => scryptSync(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });

// Primeiro acesso: o código aparece só no log do servidor; quem administra a VPS cria a própria senha.
if (process.env.ADMIN_RESET === '1') { raw.del('admin'); sessions.dropAll(); }
let setupCode = null;
if (!raw.get('admin')) {
  setupCode = Array.from({ length: 12 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[randomInt(31)]).join('').replace(/(.{4})(?=.)/g, '$1-');
  console.log(`\n=== PRIMEIRO ACESSO AO PAINEL ===\nAbra /admin e use o código: ${setupCode}\n=================================\n`);
}
export const needsSetup = () => !raw.get('admin');

// ---------- limite de tentativas ----------
const hits = new Map();
export function limit(key, max, ms) {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms);
  if (a.length >= max) throw new HttpError(429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.');
  a.push(now); hits.set(key, a);
}
export const unlimit = key => hits.delete(key);
setInterval(() => { for (const [k, a] of hits) if (Date.now() - a.at(-1) > 36e5) hits.delete(k); }, 6e5).unref();

const same = (a, b) => a.length === b.length && timingSafeEqual(a, b);
function savePassword(pw) {
  if (typeof pw !== 'string' || pw.length < 10 || pw.length > 200) throw new HttpError(422, 'Use uma senha com pelo menos 10 caracteres.');
  const salt = randomBytes(16);
  raw.set('admin', `${salt.toString('hex')}:${digest(pw, salt).toString('hex')}`);
  sessions.dropAll();
}
function check(pw) {
  const [salt, h] = (raw.get('admin') || ':').split(':');
  return !!h && typeof pw === 'string' && pw.length <= 200 && same(digest(pw, Buffer.from(salt, 'hex')), Buffer.from(h, 'hex'));
}
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
const open = () => cookie(sessions.create(SESSION_MS), SESSION_MS / 1000);

export function setup(ip, code, pw) {
  limit(`setup:${ip}`, 6, 9e5); limit('setup', 40, 36e5);
  if (!needsSetup() || !setupCode) throw new HttpError(409, 'O painel já tem senha. Entre com ela.');
  const norm = String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!same(Buffer.from(norm), Buffer.from(setupCode.replaceAll('-', '')))) throw new HttpError(401, 'Código incorreto. Confira no log do servidor.');
  savePassword(pw); setupCode = null;
  return open();
}
export function login(ip, pw) {
  limit(`login:${ip}`, 6, 9e5); limit('login', 60, 36e5);
  if (!check(pw)) throw new HttpError(401, 'Senha incorreta.');
  unlimit(`login:${ip}`);
  return open();
}
export function changePassword(ip, current, next) {
  limit(`login:${ip}`, 6, 9e5);
  if (!check(current)) throw new HttpError(403, 'A senha atual está incorreta.');
  unlimit(`login:${ip}`);
  savePassword(next);
  return open();
}
export const token = req => (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
export const authed = req => sessions.valid(token(req));
export const logout = req => { sessions.drop(token(req)); return cookie('', 0); };
