// Sobe o servidor real em uma pasta temporária, com um SMTP falso.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 3987, MAIL = 2587, U = `http://127.0.0.1:${PORT}`;
let proc, smtp, code, cookie, mails = [], refuse = false;
const wait = ms => new Promise(r => setTimeout(r, ms));
const H = { 'X-Regato': '1' }, J = { ...H, 'Content-Type': 'application/json' };
const adm = (m, p, b, headers) => fetch(`${U}/api/admin/${p}`, { method: m, headers: { ...J, cookie, ...headers }, body: b instanceof Uint8Array || b == null ? b : JSON.stringify(b) });

before(async () => {
  smtp = net.createServer(s => {
    let data = false, b = ''; const w = x => s.write(`${x}\r\n`); w('220 teste'); s.on('error', () => {});
    s.on('data', c => { b += c;
      for (;;) {
        if (data) { const i = b.indexOf('\r\n.\r\n'); if (i < 0) return; mails.push(b.slice(0, i)); b = b.slice(i + 5); data = false; w('250 ok'); continue; }
        const i = b.indexOf('\r\n'); if (i < 0) return; const l = b.slice(0, i).toUpperCase(); b = b.slice(i + 2);
        if (l.startsWith('EHLO')) s.write('250-t\r\n250 AUTH PLAIN\r\n'); else if (l.startsWith('AUTH')) w(refuse ? '535 nao' : '235 ok'); else if (l.startsWith('DATA')) { w('354'); data = true; } else if (l.startsWith('QUIT')) { w('221'); s.end(); } else w('250 ok');
      } });
  }).listen(MAIL);
  proc = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(import.meta.dirname, '../src/server.js')], { env: { ...process.env, PORT, SITE_URL: U, TRUST_PROXY: '1', DATA_DIR: mkdtempSync(join(tmpdir(), 'regato-')), SMTP_HOST: '127.0.0.1', SMTP_PORT: MAIL, SMTP_USER: 'site@teste.com', SMTP_PASS: 'x', SMTP_ALLOW_PLAIN: '1' } });
  let out = ''; proc.stdout.on('data', d => { out += d; }); proc.stderr.on('data', d => { out += d; });
  for (let i = 0; i < 60 && !/no ar/.test(out); i++) await wait(100);
  code = out.match(/código: (\S+)/)?.[1]; assert.ok(code, out);
});
after(() => { proc.kill(); smtp.close(); });

const lead = (x = {}) => ({ nome: 'Ana', sobrenome: '<b>Silva</b>', telefone: '(11) 98765-4321', tipo_material: 'Catalisadores', consentimento: true, id: crypto.randomUUID(), ...x });
const post = (b, ip = '9.9.9.9') => fetch(`${U}/api/leads`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip }, body: JSON.stringify(b) });
const token = async () => { const t = (await (await fetch(`${U}/api/form-token`)).json()).token; await wait(2100); return t; };

test('painel exige acesso', async () => {
  assert.equal((await adm('GET', 'state')).status, 401);
  assert.equal((await adm('POST', 'setup', { code: 'ERRADO', password: 'senha-de-teste' })).status, 401);
  assert.equal((await adm('POST', 'setup', { code, password: 'curta' })).status, 422);
  const r = await adm('POST', 'setup', { code, password: 'senha-de-teste' });
  assert.equal(r.status, 200);
  const c = r.headers.get('set-cookie'); assert.match(c, /HttpOnly; SameSite=Strict/); cookie = c.split(';')[0];
  assert.equal((await adm('POST', 'setup', { code, password: 'outra-senha-123' })).status, 409);
  assert.equal((await fetch(`${U}/api/admin/settings/site`, { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
  assert.equal((await adm('POST', 'login', { password: 'errada-errada' })).status, 401);
});
test('envio real, sem duplicar e sem HTML injetado', async () => {
  const t = await token(), b = lead({ token: t, descricao: 'linha 1\nlinha 2' });
  assert.equal((await post(b)).status, 201); assert.equal((await post(b)).status, 201);
  await wait(500);
  assert.equal(mails.length, 1);
  const m = mails[0].replace(/=\r\n/g, '');
  assert.match(m, /To: regato\.minerios@gmail\.com/); assert.match(m, /\(11\) 98765-4321/); assert.match(m, /Ana &#60;b&#62;Silva/);
  const { leads } = await (await adm('GET', 'leads')).json();
  assert.equal(leads.length, 1); assert.equal(leads[0].mail, 'enviado');
});
test('spam e dados inválidos', async () => {
  assert.equal((await post(lead({ token: 'x.y' }))).status, 409);
  const fresh = (await (await fetch(`${U}/api/form-token`)).json()).token;
  assert.equal((await post(lead({ token: fresh }))).status, 409); // rápido demais
  assert.equal((await post(lead({ telefone: '123' }))).status, 422);
  assert.equal((await post({ empresa_site: 'x' })).status, 200);
  assert.equal((await (await adm('GET', 'leads')).json()).leads.length, 1);
});
test('falha no SMTP guarda e reenvia', async () => {
  refuse = true; assert.equal((await post(lead({ token: await token() }))).status, 201); await wait(500);
  assert.equal(mails.length, 1); refuse = false;
  assert.deepEqual(await (await adm('POST', 'resend', {})).json(), { sent: 1, left: 0 }); assert.equal(mails.length, 2);
});
test('limite de envios por endereço', async () => {
  const t = await token(), codes = [];
  for (let i = 0; i < 6; i++) codes.push((await post(lead({ token: t }), '7.7.7.7')).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429]);
});
test('modelo do e-mail, textos e perguntas', async () => {
  const s = await (await adm('GET', 'state')).json();
  assert.ok(!JSON.stringify(s.smtp).includes('"pass"'));
  const mail = { ...s.mail, subject: 'Lead {{nome}} {{tipo_material}}', body: 'Oi {{sobrenome}}\n{{dados}}', fields: [...s.mail.fields].reverse() };
  assert.equal((await adm('PUT', 'settings/mail', mail)).status, 200);
  assert.equal((await adm('PUT', 'settings/mail', { ...mail, to: 'invalido' })).status, 422);
  const p = await (await adm('POST', 'mail-preview', mail)).json(); assert.equal(p.subject, 'Lead Nome Catalisadores e sucatas eletrônicas');
  const html = await (await adm('GET', `../..${p.url}`)).text(); assert.ok(html.indexOf('Descrição') < html.indexOf('Telefone')); assert.match(html, /Oi Exemplo/);
  assert.equal((await adm('POST', 'mail-test', {})).status, 200); assert.match(mails.at(-1), /TESTE/);
  await adm('PUT', 'settings/texts', { ...s.texts, 'hero.titulo1': 'Novo <i>título</i>' });
  await adm('PUT', 'settings/faq', [{ q: 'Pergunta nova?', a: 'Resposta nova.' }]);
  const home = await (await fetch(U)).text(); assert.match(home, /Novo &#60;i&#62;/); assert.match(home, /Resposta nova\./);
});
test('WhatsApp e medição', async () => {
  let home = await (await fetch(U)).text(); assert.ok(!home.includes('wa.me')); assert.ok(!home.includes('id="cookies"'));
  const { site } = await (await adm('GET', 'state')).json();
  assert.equal((await adm('PUT', 'settings/site', { ...site, whatsapp: '123' })).status, 422);
  assert.equal((await adm('PUT', 'settings/site', { ...site, whatsapp: '55 11 98765-4321', ga4: 'G-ABC1234567' })).status, 200);
  home = await (await fetch(U)).text(); assert.match(home, /wa\.me\/5511987654321/); assert.match(home, /id="cookies"/);
});
test('redes sociais no rodapé', async () => {
  const { site } = await (await adm('GET', 'state')).json(), put = x => adm('PUT', 'settings/site', { ...site, ...x });
  let home = await (await fetch(U)).text(); assert.ok(!home.includes('class="social"'));
  for (const x of ['javascript:alert(1)', 'https://instagram.com.golpe.net/a', 'https://exemplo.com/regato', 'https://instagram.com/', 'a"b']) assert.equal((await put({ instagram: x })).status, 422, x);
  assert.equal((await put({ facebook: 'https://facebook.com/profile.php' })).status, 422);
  assert.equal((await put({ instagram: '@regato.teste', facebook: 'facebook.com/profile.php?id=123&ref=x' })).status, 200);
  home = await (await fetch(U)).text();
  assert.match(home, /href="https:\/\/www\.instagram\.com\/regato\.teste"/); assert.match(home, /href="https:\/\/facebook\.com\/profile\.php\?id=123"/);
  assert.equal((await put({ instagram: 'https://www.instagram.com/regato.teste/?igsh=abc', facebook: '' })).status, 200);
  home = await (await fetch(U)).text(); assert.match(home, /instagram\.com\/regato\.teste\/"/); assert.ok(!home.includes('data-track="facebook"'));
});
test('logo: SVG seguro entra, SVG com script não', async () => {
  const svg = x => new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60">${x}<rect width="200" height="60" fill="green"/></svg>`);
  const raw = { 'Content-Type': 'application/octet-stream' };
  for (const x of ['<script>1</script>', '<g onload="x"/>', '<image href="http://x/a.png"/>']) assert.equal((await adm('PUT', 'logo', svg(x), raw)).status, 422, x);
  assert.equal((await adm('PUT', 'logo', svg(''), raw)).status, 200);
  const r = await fetch(`${U}/logo.svg`); assert.equal(r.headers.get('content-type'), 'image/svg+xml'); assert.match(r.headers.get('content-security-policy'), /sandbox/);
  assert.equal((await fetch(`${U}/logo.png`)).status, 200);
  assert.equal((await adm('PUT', 'logo', new TextEncoder().encode('não é imagem'), raw)).status, 422);
  assert.equal((await adm('DELETE', 'logo/texto')).status, 200); assert.match(await (await fetch(U)).text(), /logo-txt/);
  const png = new Uint8Array(await (await fetch(`${U}/favicon.png`)).arrayBuffer());
  assert.equal((await adm('PUT', 'image/carrossel1', png, raw)).status, 200); assert.equal((await adm('DELETE', 'image/carrossel1')).status, 200);
  assert.equal((await fetch(`${U}/img/carrossel1-640.webp`)).status, 200);
});
test('rotas públicas', async () => {
  for (const [p, s] of [['/privacidade', 200], ['/robots.txt', 200], ['/sitemap.xml', 200], ['/nao-existe', 404], ['/..%2f..%2fpackage.json', 404], ['/admin', 200], ['/og.jpg', 200]]) assert.equal((await fetch(U + p)).status, s, p);
  assert.match(await (await fetch(`${U}/robots.txt`)).text(), /Disallow: \/\n/);
});
