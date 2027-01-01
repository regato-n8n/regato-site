import { track } from './track.js';

/** (11) 99999-9999, (21) 3333-4444 ou +código internacional */
export function maskPhone(v) {
  if (v.trim().startsWith('+')) return '+' + v.replace(/[^\d ]/g, '').trimStart().slice(0, 18);
  let d = v.replace(/\D/g, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
  d = d.replace(/^0+/, '').slice(0, 11);
  if (d.length < 3) return d.length ? `(${d}` : '';
  const n = d.slice(2), cut = d.length === 11 ? 5 : 4;
  return `(${d.slice(0, 2)}) ${n.slice(0, cut)}${n.length > cut ? '-' + n.slice(cut) : ''}`;
}
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');

export function initForm() {
  const form = document.getElementById('lead');
  if (!form) return;
  const btn = form.querySelector('[type=submit]'), label = btn.firstElementChild, idle = label.textContent, msg = form.querySelector('.form-msg');
  let id = uid(), token = null, tokenAt = 0, started = false, sending = false;

  const getToken = async () => {
    const r = await fetch('/api/form-token', { cache: 'no-store' });
    if (!r.ok) throw new Error('token');
    token = (await r.json()).token; tokenAt = Date.now();
  };
  form.addEventListener('focusin', () => {
    if (started) return;
    started = true; getToken().catch(() => { token = null; }); track('form_start');
  });

  const tel = form.telefone;
  tel.addEventListener('input', () => {
    const end = tel.selectionStart === tel.value.length, pos = tel.value.slice(0, tel.selectionStart).replace(/\D/g, '').length;
    tel.value = maskPhone(tel.value);
    if (!end) { let i = 0, n = 0; while (i < tel.value.length && n < pos) if (/\d/.test(tel.value[i++])) n++; tel.setSelectionRange(i, i); }
  });

  const show = (name, text) => {
    const err = document.getElementById(`e-${name}`);
    if (!err) return;
    err.textContent = text || '';
    err.parentElement.classList.toggle('bad', !!text);
    form.querySelectorAll(`[name=${name}]`).forEach(i => (text ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')));
  };
  // Conferência rápida no navegador; a validação definitiva é a do servidor.
  const check = {
    nome: v => v.trim().length < 2 && 'Informe seu nome.',
    sobrenome: v => v.trim().length < 2 && 'Informe seu sobrenome.',
    telefone: v => { const d = v.replace(/\D/g, ''); return !(v.startsWith('+') ? d.length >= 8 && d.length <= 15 : /^[1-9]{2}(9\d{8}|[2-5]\d{7})$/.test(d)) && 'Informe um telefone válido com DDD, como (11) 99999-9999.'; },
    email: v => v.trim() && !/^\S+@\S+\.[a-z]{2,}$/i.test(v.trim()) && 'Confira o e-mail ou deixe o campo em branco.',
    tipo_material: v => !v && 'Escolha o tipo de material.',
    consentimento: v => !v && 'Marque a autorização para podermos entrar em contato.',
  };
  const value = n => (n === 'consentimento' ? form.consentimento.checked : form[n].value);
  form.addEventListener('change', e => { const n = e.target.name; if (check[n]) show(n, check[n](value(n))); });

  const focusFirst = names => { const el = form.querySelector(`[name=${names[0]}]`); el?.focus({ preventScroll: true }); el?.closest('.fld,fieldset,.consent')?.scrollIntoView({ block: 'center' }); };
  const busy = on => { sending = on; btn.disabled = on; btn.setAttribute('aria-busy', on); label.textContent = on ? 'Enviando' : idle; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function post(data) {
    if (!token) await getToken();
    const age = Date.now() - tokenAt;
    if (age < 2200) await wait(2200 - age);
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, token, id }), signal: ctl.signal });
      return { ok: r.ok, ...(await r.json().catch(() => ({}))) };
    } finally { clearTimeout(t); }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    msg.textContent = '';
    const bad = Object.keys(check).filter(n => { const m = check[n](value(n)); show(n, m); return m; });
    if (bad.length) return focusFirst(bad);
    const data = Object.fromEntries(new FormData(form)); data.consentimento = form.consentimento.checked;
    busy(true);
    try {
      let r = await post(data);
      if (r.retry) { token = null; r = await post(data); }
      if (r.ok) {
        track('generate_lead', { tipo_material: data.tipo_material });
        form.hidden = true; document.querySelector('.form-head').hidden = true;
        const done = document.getElementById('done');
        done.hidden = false; done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center' });
        return;
      }
      if (r.errors) { const names = Object.keys(r.errors); names.forEach(n => show(n, r.errors[n])); focusFirst(names); }
      msg.textContent = r.error || 'Não foi possível enviar agora. Tente novamente.';
    } catch {
      msg.textContent = 'Não foi possível enviar. Confira sua conexão e tente de novo. Seus dados continuam preenchidos.';
    } finally { busy(false); }
  });
}
