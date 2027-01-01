import nodemailer from 'nodemailer';
import { get, leads, unseal } from './store.js';
import { esc, br } from './util.js';

const E = process.env;
/** Variáveis de ambiente têm prioridade sobre o que foi salvo no painel. */
export function smtpConfig() {
  const s = get('smtp');
  if (E.SMTP_USER && E.SMTP_PASS) return { host: E.SMTP_HOST || 'smtp.gmail.com', port: Number(E.SMTP_PORT || 465), user: E.SMTP_USER, pass: E.SMTP_PASS, from: E.SMTP_FROM || E.SMTP_USER, source: 'env' };
  return { host: s.host, port: Number(s.port), user: s.user, pass: s.pass ? unseal(s.pass) : '', from: s.user, source: 'painel' };
}
export const mailReady = () => { const c = smtpConfig(); return !!(c.host && c.user && c.pass); };

export const SAMPLE = { nome: 'Nome', sobrenome: 'Exemplo', telefone: '(11) 99999-9999', email: 'fornecedor@exemplo.com', tipo_material: 'Catalisadores e sucatas eletrônicas', quantidade: '12 peças e 40 kg de placas', descricao: 'Texto de exemplo usado apenas na prévia.\nNenhum dado real aparece aqui.' };

/** Monta assunto, HTML e texto puro. Valores do formulário são sempre escapados no HTML. */
export function renderMail(m, lead, baseUrl) {
  const vars = { ...lead, nome_completo: `${lead.nome} ${lead.sobrenome}` };
  const val = k => vars[k] || 'Não informado';
  const sub = t => String(t).replace(/{{\s*(\w+)\s*}}/g, (all, k) => (k === 'dados' ? all : k in vars ? val(k) : all));
  const color = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const head = color(m.headerColor, '#0B1317'), accent = color(m.accentColor, '#2E8B3D');
  const shown = m.fields.filter(f => f.show);
  const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0">${shown.map(f =>
    `<tr><td style="padding:12px 16px 12px 0;border-bottom:1px solid #dfe5e0;color:#5b6a62;font-size:14px;vertical-align:top;width:36%">${esc(f.label)}</td><td style="padding:12px 0;border-bottom:1px solid #dfe5e0;color:#0b1317;font-size:16px;font-weight:600;vertical-align:top">${br(val(f.key))}</td></tr>`).join('')}</table>`;
  const block = t => br(sub(t)).replace(/(<br>)*{{\s*dados\s*}}(<br>)*/g, table);
  const p = (t, s = '') => (t.trim() ? `<div style="margin:0 0 20px;${s}">${block(t)}</div>` : '');
  const logo = m.showLogo && get('logo').mode !== 'texto' && baseUrl ? `<img src="${esc(baseUrl)}/logo.png?v=${get('logo').v}" height="52" alt="Regato Minérios" style="display:block;height:52px;width:auto;margin:0 0 24px;border:0">` : '';
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#eef2ee">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2ee"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;color:#26332c;font-size:16px;line-height:1.55">
<tr><td style="background:${head};border-bottom:6px solid ${accent};padding:28px 32px">${logo}<div style="color:#ffffff;font-size:24px;line-height:1.25;font-weight:700">${br(sub(m.title))}</div></td></tr>
<tr><td style="padding:32px">${p(m.intro)}${p(m.body)}${p(m.closing)}${p(m.signature, `color:${accent};font-weight:700;margin-bottom:0`)}</td></tr>
</table></td></tr></table></body></html>`;
  const plain = shown.map(f => `${f.label}: ${val(f.key)}`).join('\n');
  const text = [m.title, m.intro, m.body, m.closing, m.signature].map(t => sub(t).replace(/{{\s*dados\s*}}/g, plain)).filter(Boolean).join('\n\n');
  return { subject: sub(m.subject).replace(/[\r\n]+/g, ' ').slice(0, 200), html, text };
}

function transport(c) {
  return nodemailer.createTransport({ host: c.host, port: c.port, secure: c.port === 465, requireTLS: c.port !== 465 && E.SMTP_ALLOW_PLAIN !== '1', auth: { user: c.user, pass: c.pass }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000 });
}
async function deliver(lead, prefix = '') {
  const c = smtpConfig(), m = get('mail');
  if (!c.user || !c.pass) throw new Error('E-mail ainda não configurado.');
  const { subject, html, text } = renderMail(m, lead, E.SITE_URL);
  const info = await transport(c).sendMail({ from: { name: m.fromName, address: c.from }, to: m.to, replyTo: lead.email || undefined, subject: prefix + subject, html, text });
  if (!info.accepted?.length) throw new Error('O servidor de e-mail recusou o destinatário.');
}
export const sendTest = () => deliver({ ...SAMPLE, email: '' }, '[TESTE] ');

const busy = new Set();
export async function sendLead(id) {
  const lead = leads.get(id);
  if (!lead || lead.mail === 'enviado' || busy.has(id)) return false;
  busy.add(id);
  try { await deliver(lead); leads.sent(id); return true; }
  catch (e) { leads.failed(id, lead.tries); console.error('[e-mail] falha no envio:', e.code || e.message); return false; }
  finally { busy.delete(id); }
}
/** Reenvia o que ficou pendente (queda do SMTP ou e-mail configurado depois). */
export async function flushPending(all = false) {
  if (!mailReady()) return 0;
  let n = 0;
  for (const l of leads.pending(all)) if (await sendLead(l.id)) n++;
  return n;
}
