// GA4 e Meta Pixel só carregam depois do aceite. Sem IDs configurados, nada é carregado.
const cfg = JSON.parse(document.getElementById('cfg').textContent);
const KEY = 'regato-cookies';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let on = false;
const script = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };

function start() {
  if (on) return;
  on = true;
  if (cfg.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date()); window.gtag('config', cfg.ga4);
    script(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4)}`);
  }
  if (cfg.pixel) {
    const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); };
    window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    f('init', cfg.pixel); f('track', 'PageView');
    script('https://connect.facebook.net/en_US/fbevents.js');
  }
}
const META = { generate_lead: 'Lead', whatsapp_click: 'Contact' };
export function track(name, params = {}) {
  if (!on) return;
  window.gtag?.('event', name, params);
  if (window.fbq) META[name] ? window.fbq('track', META[name]) : window.fbq('trackCustom', name, params);
}
export function initConsent() {
  const bar = document.getElementById('cookies');
  if (!bar) return;
  const c = read();
  if (c === 'sim') start(); else if (c !== 'nao') bar.hidden = false;
  bar.addEventListener('click', e => {
    const v = e.target.dataset.consent;
    if (!v) return;
    try { localStorage.setItem(KEY, v); } catch { /* navegação privada */ }
    bar.hidden = true;
    if (v === 'sim') start(); else if (on) location.reload();
  });
  document.getElementById('cookie-prefs')?.addEventListener('click', () => { bar.hidden = false; bar.querySelector('button').focus(); });
}
