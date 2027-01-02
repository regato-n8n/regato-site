// Valida tudo o que o painel grava. Campos desconhecidos são descartados.
import { DEFAULTS } from './store.js';
import { validEmail } from './validate.js';
import { HttpError } from './util.js';

const bad = m => { throw new HttpError(422, m); };
const str = (v, max) => String(v ?? '').slice(0, max);
const line = (v, max) => str(v, max).replace(/[\r\n]+/g, ' ').trim();
const emails = v => { const a = line(v, 500).split(',').map(s => s.trim()).filter(Boolean); if (!a.length || a.length > 5 || !a.every(validEmail)) bad('Confira o e-mail de destino.'); return a.join(', '); };
const hex = v => (/^#[0-9a-f]{6}$/i.test(v) ? v : bad('Use cores no formato #RRGGBB.'));

/** Aceita o link do perfil, com ou sem https, ou só o nome de usuário. Devolve sempre um link https da própria rede. */
function social(v, name, hosts, userRe) {
  const s = line(v, 300); if (!s) return '';
  const err = () => bad(`${name}: cole o link do perfil ou escreva só o nome de usuário.`);
  const user = s.replace(/^@/, '');
  if (userRe.test(user) && !/\.com$/i.test(user)) return `https://www.${hosts[0]}/${user}`;
  let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { err(); }
  const host = u.hostname.toLowerCase();
  if (u.username || u.port || !hosts.some(h => host === h || host.endsWith(`.${h}`)) || u.pathname.length < 2) err();
  const id = u.pathname === '/profile.php' ? u.searchParams.get('id') : null;
  if (u.pathname === '/profile.php' && !/^\d+$/.test(id ?? '')) err();
  return `https://${host}${u.pathname}${id ? `?id=${id}` : ''}`;
}
const parsers = {
  texts: b => Object.fromEntries(Object.keys(DEFAULTS.texts).filter(k => typeof b[k] === 'string').map(k => [k, str(b[k], 12000).trim()])),
  faq: b => {
    if (!Array.isArray(b) || b.length > 30) bad('Lista de perguntas inválida.');
    return b.map(x => ({ q: line(x?.q, 300), a: str(x?.a, 3000).trim() })).map(x => (x.q && x.a ? x : bad('Preencha a pergunta e a resposta de todos os itens.')));
  },
  site: b => {
    const w = str(b.whatsapp, 40).replace(/\D/g, '');
    if (w && (w.length < 11 || w.length > 15)) bad('WhatsApp: use código do país, DDD e número. Exemplo: 55 11 99999-9999.');
    const ga4 = line(b.ga4, 30).toUpperCase(), pixel = line(b.pixel, 30);
    if (ga4 && !/^G-[A-Z0-9]{6,14}$/.test(ga4)) bad('O ID do Google Analytics 4 tem o formato G-XXXXXXXXXX.');
    if (pixel && !/^\d{10,20}$/.test(pixel)) bad('O ID do Meta Pixel tem só números.');
    const mail = line(b.contactEmail, 160); if (mail && !validEmail(mail)) bad('Confira o e-mail de contato.');
    const instagram = social(b.instagram, 'Instagram', ['instagram.com'], /^[\w.]{1,30}$/), facebook = social(b.facebook, 'Facebook', ['facebook.com', 'fb.com'], /^[\w.-]{3,60}$/);
    const days = Number(b.retentionDays); if (!Number.isInteger(days) || days < 30 || days > 1825) bad('Guarde os cadastros entre 30 e 1825 dias.');
    return { whatsapp: w, whatsappMsg: line(b.whatsappMsg, 300), contactEmail: mail, instagram, facebook, ga4, pixel, indexable: b.indexable === true, retentionDays: days };
  },
  mail: b => {
    const keys = DEFAULTS.mail.fields.map(f => f.key), fields = (Array.isArray(b.fields) ? b.fields : []).filter((f, i, a) => keys.includes(f?.key) && a.findIndex(x => x.key === f.key) === i);
    if (fields.length !== keys.length) bad('Lista de campos do e-mail incompleta.');
    return {
      fromName: line(b.fromName, 100) || bad('Informe o nome do remetente.'), to: emails(b.to), subject: line(b.subject, 200) || bad('Informe o assunto.'),
      title: str(b.title, 300), intro: str(b.intro, 3000), body: str(b.body, 8000), closing: str(b.closing, 3000), signature: str(b.signature, 1000),
      headerColor: hex(b.headerColor), accentColor: hex(b.accentColor), showLogo: b.showLogo === true,
      fields: fields.map(f => ({ key: f.key, label: line(f.label, 80) || f.key, show: f.show === true })),
    };
  },
  smtp: b => {
    const host = line(b.host, 200), port = Number(b.port), user = line(b.user, 200);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host)) bad('Confira o servidor SMTP.');
    if (![465, 587, 2525].includes(port)) bad('Use a porta 465, 587 ou 2525.');
    if (!validEmail(user)) bad('Informe o e-mail da conta que envia.');
    return { host, port, user, pass: str(b.pass, 300).replace(/\s/g, '') };
  },
};
export function parseSettings(key, body) { return (Object.hasOwn(parsers, key) ? parsers[key] : bad('Configuração desconhecida.'))(body); }
