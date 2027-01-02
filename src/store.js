import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes, createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { join } from 'node:path';
import { TEXT_DEFAULTS, FAQ_DEFAULTS } from './content.js';

export const DATA_DIR = process.env.DATA_DIR || join(import.meta.dirname, '../data');
mkdirSync(join(DATA_DIR, 'img'), { recursive: true });

const db = new DatabaseSync(join(DATA_DIR, 'regato.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS leads(
  id TEXT PRIMARY KEY, created INTEGER NOT NULL, data TEXT NOT NULL,
  mail TEXT NOT NULL DEFAULT 'pendente', tries INTEGER NOT NULL DEFAULT 0, next_try INTEGER NOT NULL DEFAULT 0);`);

// ---------- configurações ----------
export const DEFAULTS = {
  texts: TEXT_DEFAULTS,
  faq: FAQ_DEFAULTS,
  site: { whatsapp: '', whatsappMsg: 'Olá! Tenho materiais para negociar com a Regato Minérios.', contactEmail: 'regato.minerios@gmail.com', instagram: '', facebook: '', ga4: '', pixel: '', indexable: false, retentionDays: 365 },
  images: {}, // slot -> versão do arquivo enviado
  logo: { mode: 'padrao', v: '1' }, // padrao | svg | raster | texto
  smtp: { host: 'smtp.gmail.com', port: 465, user: '', pass: '' },
  mail: {
    fromName: 'Site Regato Minérios', to: 'regato.minerios@gmail.com',
    subject: 'Novo fornecedor: {{nome}} {{sobrenome}} ({{tipo_material}})',
    title: 'Novo cadastro de fornecedor',
    intro: '{{nome}} preencheu o formulário do site e quer negociar com a Regato Minérios.',
    body: 'Dados informados:\n\n{{dados}}',
    closing: 'Entre em contato com o fornecedor para dar sequência à negociação.',
    signature: 'Regato Minérios',
    headerColor: '#0B1317', accentColor: '#2E8B3D', showLogo: true,
    fields: [
      { key: 'nome_completo', label: 'Nome', show: true }, { key: 'telefone', label: 'Telefone', show: true },
      { key: 'email', label: 'E-mail', show: true }, { key: 'tipo_material', label: 'Tipo de material', show: true },
      { key: 'quantidade', label: 'Quantidade aproximada', show: true }, { key: 'descricao', label: 'Descrição', show: true },
    ],
  },
};
const qGet = db.prepare('SELECT value FROM settings WHERE key=?');
const qSet = db.prepare('INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
const qDel = db.prepare('DELETE FROM settings WHERE key=?');
export let revision = 1; // muda a cada gravação e invalida o cache da página

export const raw = { get: k => qGet.get(k)?.value, set: (k, v) => qSet.run(k, v), del: k => qDel.run(k) };
export function get(key) {
  const saved = JSON.parse(qGet.get(key)?.value ?? 'null'), def = DEFAULTS[key];
  return Array.isArray(def) ? saved ?? def : { ...def, ...saved };
}
export function set(key, value) { qSet.run(key, JSON.stringify(value)); revision++; }

// ---------- segredos cifrados em repouso ----------
function secretKey() {
  if (process.env.APP_SECRET) return createHash('sha256').update(process.env.APP_SECRET).digest();
  const file = join(DATA_DIR, 'secret.key');
  if (!existsSync(file)) writeFileSync(file, randomBytes(32), { mode: 0o600 });
  return readFileSync(file);
}
export const SECRET = secretKey();
export function seal(text) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', SECRET, iv);
  return Buffer.concat([iv, c.update(text, 'utf8'), c.final(), c.getAuthTag()]).toString('base64');
}
export function unseal(b64) {
  try {
    const b = Buffer.from(b64, 'base64'), d = createDecipheriv('aes-256-gcm', SECRET, b.subarray(0, 12));
    d.setAuthTag(b.subarray(-16));
    return d.update(b.subarray(12, -16), undefined, 'utf8') + d.final('utf8');
  } catch { return ''; }
}

// ---------- sessões ----------
const hash = t => createHash('sha256').update(t).digest('hex');
export const sessions = {
  create(ms) { const t = randomBytes(32).toString('base64url'); db.prepare('INSERT INTO sessions VALUES(?,?)').run(hash(t), Date.now() + ms); return t; },
  valid: t => !!t && !!db.prepare('SELECT 1 FROM sessions WHERE token=? AND expires>?').get(hash(t), Date.now()),
  drop: t => t && db.prepare('DELETE FROM sessions WHERE token=?').run(hash(t)),
  dropAll: () => db.exec('DELETE FROM sessions'),
};

// ---------- cadastros ----------
const row = r => r && { ...JSON.parse(r.data), id: r.id, created: r.created, mail: r.mail, tries: r.tries };
export const leads = {
  /** false quando o mesmo envio já foi gravado */
  add: (id, lead) => db.prepare('INSERT OR IGNORE INTO leads(id,created,data) VALUES(?,?,?)').run(id, Date.now(), JSON.stringify(lead)).changes === 1,
  get: id => row(db.prepare('SELECT * FROM leads WHERE id=?').get(id)),
  list: () => db.prepare('SELECT * FROM leads ORDER BY created DESC LIMIT 2000').all().map(row),
  pending: (all = false) => db.prepare(`SELECT * FROM leads WHERE mail='pendente' AND (next_try<=? OR ?) ORDER BY created LIMIT 20`).all(Date.now(), all ? 1 : 0).map(row),
  sent: id => db.prepare(`UPDATE leads SET mail='enviado' WHERE id=?`).run(id),
  failed: (id, tries) => db.prepare('UPDATE leads SET tries=?, next_try=? WHERE id=?').run(tries + 1, Date.now() + Math.min(6 * 36e5, 6e4 * 2 ** tries), id),
  remove: id => db.prepare('DELETE FROM leads WHERE id=?').run(id).changes,
};
export function purge() {
  db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());
  db.prepare('DELETE FROM leads WHERE created<?').run(Date.now() - get('site').retentionDays * 864e5);
}
