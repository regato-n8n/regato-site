import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, readdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import * as store from './store.js';
import * as auth from './auth.js';
import { homePage, privacyPage, notFoundPage, siteUrl } from './page.js';
import { imagePath, logoPath, imageUrl, logoUrl, saveImage, resetImage, saveLogo, setLogoMode } from './images.js';
import { renderMail, smtpConfig, mailReady, sendLead, sendTest, flushPending, SAMPLE } from './mail.js';
import { parseLead } from './validate.js';
import { parseSettings } from './settings.js';
import { GROUPS } from './content.js';
import { SLOTS } from './slots.js';
import { HttpError } from './util.js';

const ROOT = join(import.meta.dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

// ---------- arquivos estáticos em memória ----------
const statics = new Map();
(function load(dir, base) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) load(join(dir, e.name), `${base}${e.name}/`);
    else statics.set(base + e.name, readFileSync(join(dir, e.name)));
  }
})(join(ROOT, 'public'), '/');
const BUILD = createHash('sha256').update(Buffer.concat([...statics.values()])).digest('hex').slice(0, 10);

const CSP = ["default-src 'self'", "script-src 'self' https://www.googletagmanager.com https://connect.facebook.net", "style-src 'self'", "img-src 'self' data: https://www.googletagmanager.com https://*.google-analytics.com https://www.facebook.com", "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com", "font-src 'self'", "frame-src 'self'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'"].join('; ');
const HEAD = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': CSP };
if (siteUrl().startsWith('https://')) HEAD['Strict-Transport-Security'] = 'max-age=31536000';

const packed = new Map();
function send(req, res, status, data, type, extra = {}) {
  let body = Buffer.isBuffer(data) ? data : Buffer.from(data);
  const h = { ...HEAD, 'Content-Type': type, ...extra };
  if (/^(text|application\/(json|xml)|image\/svg)/.test(type) && body.length > 1000) {
    h.Vary = 'Accept-Encoding';
    const ae = req.headers['accept-encoding'] || '', enc = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : '';
    if (enc) {
      // Só conteúdo público entra no cache de compressão.
      const key = h['Cache-Control'] === 'no-store' ? null : enc + createHash('sha1').update(body).digest('hex');
      let z = key && packed.get(key);
      if (!z) {
        z = enc === 'br' ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: key ? 9 : 4 } }) : gzipSync(body);
        if (key) { if (packed.size > 60) packed.clear(); packed.set(key, z); }
      }
      body = z; h['Content-Encoding'] = enc;
    }
  }
  h['Content-Length'] = body.length;
  res.writeHead(status, h); res.end(req.method === 'HEAD' ? undefined : body);
}
const json = (req, res, status, obj, extra) => send(req, res, status, JSON.stringify(obj), MIME['.json'], { 'Cache-Control': 'no-store', ...extra });

async function readBody(req, max) {
  if (Number(req.headers['content-length']) > max) throw new HttpError(413, 'Arquivo ou texto grande demais.');
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > max) throw new HttpError(413, 'Arquivo ou texto grande demais.'); parts.push(c); }
  return Buffer.concat(parts);
}
async function readJson(req, max = 64e3) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) throw new HttpError(415, 'Formato não aceito.');
  try { const v = JSON.parse(await readBody(req, max)); if (v && typeof v === 'object') return v; } catch (e) { if (e instanceof HttpError) throw e; }
  throw new HttpError(400, 'Dados inválidos.');
}
// Atrás do Traefik, o último endereço da lista é o que o próprio proxy registrou.
const clientIp = req => (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;

// ---------- página pública ----------
let cache = {};
function page(name, make) {
  if (cache.rev !== store.revision) cache = { rev: store.revision };
  return cache[name] ??= make(BUILD);
}

// ---------- formulário ----------
const sign = ts => createHmac('sha256', store.SECRET).update(`form:${ts}`).digest('base64url');
const formToken = () => { const ts = Date.now().toString(36); return `${ts}.${sign(ts)}`; };
function checkToken(tok) {
  const [ts, mac = ''] = String(tok ?? '').split('.'), good = sign(ts);
  const age = Date.now() - parseInt(ts, 36);
  if (mac.length !== good.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(good)) || !(age >= 2000 && age < 864e5)) throw new HttpError(409, 'Não conseguimos confirmar o envio. Tente novamente.', { retry: true });
}
async function submitLead(req, res) {
  const b = await readJson(req, 16e3);
  if (b.empresa_site) return json(req, res, 200, { ok: true }); // robô: campo invisível preenchido
  const lead = parseLead(b);
  checkToken(b.token);
  if (!/^[\w-]{16,64}$/.test(b.id || '')) throw new HttpError(400, 'Dados inválidos.');
  if (!store.leads.get(b.id)) {
    auth.limit(`lead:${clientIp(req)}`, 5, 6e5); auth.limit('lead', 300, 36e5);
    store.leads.add(b.id, { ...lead, consentimento: new Date().toISOString() });
    sendLead(b.id); // o cadastro já está salvo; se o e-mail falhar, é reenviado depois
  }
  json(req, res, 201, { ok: true });
}

// ---------- painel ----------
const previews = new Map();
function adminState() {
  const c = smtpConfig();
  return {
    groups: GROUPS, texts: store.get('texts'), faq: store.get('faq'), site: store.get('site'), mail: store.get('mail'),
    smtp: { host: c.host, port: c.port, user: c.user, hasPass: !!c.pass, source: c.source }, mailReady: mailReady(),
    slots: Object.entries(SLOTS).map(([key, s]) => ({ key, label: s.label, ratio: s.ratio, url: imageUrl(key, 640), custom: !!store.get('images')[key] })),
    logo: { url: logoUrl(), mode: store.get('logo').mode },
    defaults: { texts: store.DEFAULTS.texts, mail: store.DEFAULTS.mail, faq: store.DEFAULTS.faq },
  };
}
const admin = {
  'GET state': async () => adminState(),
  'GET leads': async () => ({ leads: store.leads.list(), mailReady: mailReady() }),
  'DELETE leads': async (_, id) => { if (!store.leads.remove(id)) throw new HttpError(404, 'Cadastro não encontrado.'); return {}; },
  'POST resend': async () => { if (!mailReady()) throw new HttpError(409, 'Configure a conta de envio primeiro.'); return { sent: await flushPending(true), left: store.leads.pending(true).length }; },
  'PUT settings': async (req, key) => { store.set(key, parseSettings(key, await readJson(req, 400e3))); return adminState(); },
  'PUT smtp': async req => {
    const v = parseSettings('smtp', await readJson(req)), old = store.get('smtp');
    store.set('smtp', { host: v.host, port: v.port, user: v.user, pass: v.pass ? store.seal(v.pass) : v.user === old.user && v.host === old.host ? old.pass : '' });
    flushPending(true); return adminState();
  },
  'POST mail-test': async req => {
    auth.limit(`test:${clientIp(req)}`, 10, 6e5);
    try { await sendTest(); } catch (e) { throw new HttpError(502, e.code === 'EAUTH' ? 'O servidor recusou o usuário ou a senha de app.' : `Não foi possível enviar: ${e.message}`); }
    return { to: store.get('mail').to };
  },
  'POST mail-preview': async req => {
    const { subject, html } = renderMail(parseSettings('mail', await readJson(req)), SAMPLE, siteUrl() || `http://${req.headers.host}`);
    const id = randomBytes(12).toString('hex');
    if (previews.size > 20) previews.clear();
    previews.set(id, html);
    return { subject, url: `/admin/preview/${id}` };
  },
  'PUT image': async (req, slot) => { await saveImage(slot, await readBody(req, 15e6)); return adminState(); },
  'DELETE image': async (_, slot) => { await resetImage(slot); return adminState(); },
  'PUT logo': async req => { await saveLogo(await readBody(req, 5e6)); return adminState(); },
  'DELETE logo': async (_, mode) => { setLogoMode(mode); return adminState(); },
};
async function adminApi(req, res, path) {
  // Cabeçalho próprio + cookie SameSite=Strict impedem chamadas disparadas por outros sites.
  if (req.method !== 'GET' && req.headers['x-regato'] !== '1') throw new HttpError(403, 'Requisição recusada.');
  const [, , , name, arg] = path.split('/'), ip = clientIp(req);
  if (name === 'session' && req.method === 'GET') return json(req, res, 200, { authed: auth.authed(req), setup: auth.needsSetup() });
  if (req.method === 'POST' && name === 'setup') { const b = await readJson(req); return json(req, res, 200, {}, { 'Set-Cookie': auth.setup(ip, b.code, b.password) }); }
  if (req.method === 'POST' && name === 'login') { const b = await readJson(req); return json(req, res, 200, {}, { 'Set-Cookie': auth.login(ip, b.password) }); }
  if (!auth.authed(req)) throw new HttpError(401, 'Sua sessão terminou. Entre novamente.');
  if (req.method === 'POST' && name === 'logout') return json(req, res, 200, {}, { 'Set-Cookie': auth.logout(req) });
  if (req.method === 'POST' && name === 'password') { const b = await readJson(req); return json(req, res, 200, {}, { 'Set-Cookie': auth.changePassword(ip, b.current, b.next) }); }
  const fn = admin[`${req.method} ${name}`];
  if (!fn) throw new HttpError(404, 'Não encontrado.');
  json(req, res, 200, await fn(req, arg && decodeURIComponent(arg)));
}

// ---------- rotas ----------
const LONG = { 'Cache-Control': 'public, max-age=31536000, immutable' }, SHORT = { 'Cache-Control': 'public, max-age=3600' }, PAGE = { 'Cache-Control': 'no-cache' };
async function route(req, res) {
  const url = new URL(req.url, 'http://x'), path = url.pathname;
  if (path.startsWith('/api/admin/')) return adminApi(req, res, path);
  if (path === '/api/leads' && req.method === 'POST') return submitLead(req, res);
  if (!['GET', 'HEAD'].includes(req.method)) throw new HttpError(405, 'Método não aceito.');
  const html = (body, status = 200) => send(req, res, status, body, MIME['.html'], PAGE);

  if (path === '/') return html(page('home', homePage));
  if (path === '/privacidade') return html(page('privacy', privacyPage));
  if (path === '/api/form-token') return json(req, res, 200, { token: formToken() });
  if (path === '/healthz') return send(req, res, 200, 'ok', MIME['.txt'], { 'Cache-Control': 'no-store' });
  if (path === '/admin' || path === '/admin/') return send(req, res, 200, statics.get('/admin/index.html').toString().replaceAll('{{v}}', BUILD), MIME['.html'], { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  if (path.startsWith('/admin/preview/')) {
    const body = auth.authed(req) && previews.get(path.slice(15));
    if (body) return send(req, res, 200, body, MIME['.html'], { 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src * data:; frame-ancestors 'self'; sandbox" });
  }
  if (path === '/robots.txt') return send(req, res, 200, store.get('site').indexable ? `User-agent: *\nDisallow: /admin\nSitemap: ${siteUrl()}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n', MIME['.txt'], PAGE);
  if (path === '/sitemap.xml') return send(req, res, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${siteUrl()}/</loc></url><url><loc>${siteUrl()}/privacidade</loc></url></urlset>`, MIME['.xml'], PAGE);

  let m = path.match(/^\/img\/([a-z0-9]+)-(\d+)\.webp$/);
  if (m) { const f = imagePath(m[1], Number(m[2])); if (f) return send(req, res, 200, await readFile(f), MIME['.webp'], url.searchParams.has('v') ? LONG : SHORT); }
  m = path.match(/^\/logo\.(png|webp|svg)$/);
  if (m) { const f = logoPath(m[1]); if (f) return send(req, res, 200, await readFile(f), MIME[`.${m[1]}`], { ...(url.searchParams.has('v') ? LONG : SHORT), 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" }); }
  const file = path !== '/admin/index.html' && statics.get(path);
  if (file) return send(req, res, 200, file, MIME[extname(path)] || 'application/octet-stream', url.searchParams.has('v') || path.startsWith('/fonts/') ? LONG : SHORT);
  html(page('404', notFoundPage), 404);
}

const server = http.createServer((req, res) => route(req, res).catch(e => {
  const known = e instanceof HttpError || e.code === 'ENOENT';
  if (!known) console.error('[erro]', req.method, req.url.split('?')[0], e);
  if (res.headersSent) return res.destroy();
  const status = e instanceof HttpError ? e.status : e.code === 'ENOENT' ? 404 : 500;
  json(req, res, status, { error: known && status !== 404 || e instanceof HttpError ? e.message : status === 404 ? 'Não encontrado.' : 'Algo falhou no servidor. Tente novamente.', ...e.extra }, status === 413 ? { Connection: 'close' } : undefined);
}));
server.requestTimeout = 60e3;
server.listen(Number(process.env.PORT || 3000), () => console.log(`Site da Regato Minérios no ar, porta ${server.address().port}`));

store.purge(); flushPending();
setInterval(() => flushPending().catch(console.error), 6e4).unref();
setInterval(store.purge, 36e5).unref();
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); });
