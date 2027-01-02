import { get } from './store.js';
import { esc, br } from './util.js';
import { imageUrl, imageWidths, logoUrl } from './images.js';
import { SLOTS } from './slots.js';
import { MATERIAIS } from './validate.js';

const WA_GLYPH = 'M12.04 2a9.9 9.9 0 0 0-8.5 14.96L2 22l5.2-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.89.9-3-.2-.31a8.19 8.19 0 1 1 6.88 3.75Zm4.5-6.13c-.25-.13-1.46-.72-1.69-.8-.22-.09-.39-.13-.55.12-.17.25-.64.8-.78.97-.15.17-.29.19-.54.06a6.7 6.7 0 0 1-3.35-2.93c-.25-.43.25-.4.72-1.34.08-.17.04-.31-.02-.43-.06-.13-.55-1.34-.76-1.83-.2-.48-.4-.42-.55-.42h-.47c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.13.17 1.75 2.67 4.24 3.74 1.58.68 2.2.74 2.98.62.48-.07 1.47-.6 1.68-1.18.2-.58.2-1.08.14-1.18-.06-.1-.23-.17-.48-.29Z';
// Botão em volume: base (espessura), face com luz vinda de cima e símbolo em relevo.
const WA_ICON = `<svg viewBox="0 0 80 88" width="80" height="88" aria-hidden="true" focusable="false"><defs>
<linearGradient id="wa-b" x1="0" x2="1" y1="0" y2="0"><stop stop-color="#0a4a26"/><stop offset=".3" stop-color="#15803f"/><stop offset="1" stop-color="#07351b"/></linearGradient>
<radialGradient id="wa-f" cx=".36" cy=".2" r=".95"><stop stop-color="#6be07f"/><stop offset=".42" stop-color="#2fb457"/><stop offset="1" stop-color="#138040"/></radialGradient>
<linearGradient id="wa-r" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e4ffe6" stop-opacity=".95"/><stop offset=".45" stop-color="#e4ffe6" stop-opacity=".12"/><stop offset="1" stop-color="#05391b" stop-opacity=".55"/></linearGradient>
<linearGradient id="wa-h" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="wa-g" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#dff3e2"/></linearGradient>
<path id="wa-p" d="${WA_GLYPH}"/></defs>
<path fill="url(#wa-b)" d="M4 40V47A36 36 0 0 0 76 47V40Z"/>
<g class="wa-top"><circle cx="40" cy="40" r="36" fill="url(#wa-f)"/><circle cx="40" cy="40" r="35.1" fill="none" stroke="url(#wa-r)" stroke-width="1.8"/>
<path fill="url(#wa-h)" d="M40 7.5C56 7.5 68.5 17.5 70.5 30C62 24.5 51.5 22 40 22S18 24.5 9.5 30C11.5 17.5 24 7.5 40 7.500Z"/>
<g transform="translate(18.4 18.2) scale(1.8)"><g fill="#0b5c2c">${[1.7, 1.3, .9, .45].map(y => `<use href="#wa-p" y="${y}"/>`).join('')}</g><use href="#wa-p" fill="url(#wa-g)"/></g></g></svg>`;
const SOCIAL = [
  ['instagram', 'Instagram', '<rect x="1.9" y="1.9" width="20.2" height="20.2" rx="5.8" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="4.7" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="17.7" cy="6.3" r="1.450" fill="currentColor"/>'],
  ['facebook', 'Facebook', '<path fill="currentColor" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z"/>'],
];
const socialLinks = site => {
  const on = SOCIAL.filter(([k]) => site[k]);
  return on.length ? `<div class="social">${on.map(([k, name, d]) => `<a href="${esc(site[k])}" target="_blank" rel="noopener" data-track="${k}" aria-label="${name} da Regato Minérios"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">${d}</svg></a>`).join('')}</div>` : '';
};
const NAV = [['#materiais', 'Materiais'], ['#sustentabilidade', 'Sustentabilidade'], ['#compromisso', 'Compromisso'], ['#como-funciona', 'Como funciona'], ['#perguntas', 'Perguntas']];

export const siteUrl = () => (process.env.SITE_URL || '').replace(/\/$/, '');
export const waLink = s => (s.whatsapp ? `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(s.whatsappMsg)}` : '');

function picture(slot, { sizes, cls = '', eager = false, alt } = {}) {
  const s = SLOTS[slot];
  return `<img class="${cls}" src="${imageUrl(slot, 1080)}" srcset="${imageWidths(slot).map(w => `${imageUrl(slot, w)} ${w}w`).join(', ')}" sizes="${sizes}" width="${s.w}" height="${s.h}" alt="${esc(alt ?? s.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
}
const logo = () => (logoUrl()
  ? `<img src="${logoUrl()}" alt="Regato Minérios" class="logo-img">`
  : '<span class="logo-txt">Regato <b>Minérios</b></span>');

function shell({ title, description, path, body, ctx, jsonLd }) {
  const { site } = ctx, url = siteUrl();
  const cfg = { ga4: site.ga4, pixel: site.pixel };
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${site.indexable ? 'index, follow' : 'noindex, nofollow'}">
<meta name="theme-color" content="#0b1317">
<link rel="canonical" href="${esc(url + path)}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Regato Minérios">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url + path)}"><meta property="og:image" content="${esc(url)}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.png?v=${ctx.build}" type="image/png" sizes="96x96"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/saira.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v=${ctx.build}">
<script type="application/json" id="cfg">${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
<script type="module" src="/js/site.js?v=${ctx.build}"></script>
</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
${header(path)}
<main id="conteudo">${body}</main>
${footer(ctx)}
${site.whatsapp ? `<a class="wa" href="${esc(waLink(site))}" target="_blank" rel="noopener" data-track="whatsapp" aria-label="Conversar pelo WhatsApp">${WA_ICON}</a>` : ''}
${site.ga4 || site.pixel ? `<section class="cookies" id="cookies" aria-label="Preferências de cookies" hidden>
<p>Podemos usar cookies para medir visitas e campanhas? O site funciona normalmente sem eles. <a href="/privacidade#politica">Política de privacidade</a></p>
<div><button type="button" data-consent="nao">Recusar</button><button type="button" data-consent="sim">Aceitar</button></div></section>` : ''}
</body></html>`;
}

function header(path) {
  const at = path === '/' ? '' : '/';
  return `<header class="top"><div class="top-in">
<a class="logo" href="${at || '#topo'}" aria-label="Regato Minérios, início">${logo()}</a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
<nav id="menu" aria-label="Principal">${NAV.map(([h, l]) => `<a href="${at}${h}">${l}</a>`).join('')}<a class="nav-cta" href="${at}#contato" data-track="cta_menu">Vender materiais</a></nav>
</div></header>`;
}

function footer({ t, site }) {
  return `<footer class="foot"><div class="wrap foot-in">
<div class="foot-brand">${logo()}<p>${br(t('rod.texto'))}</p>${socialLinks(site)}</div>
<nav aria-label="Rodapé">${NAV.map(([h, l]) => `<a href="/${h}">${l}</a>`).join('')}</nav>
<div class="foot-contact"><h2>Contato</h2>
<a href="/#contato">Formulário de cadastro</a>
${site.contactEmail ? `<a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a>` : ''}
${site.whatsapp ? `<a href="${esc(waLink(site))}" target="_blank" rel="noopener" data-track="whatsapp">WhatsApp</a>` : ''}</div>
</div>
<div class="wrap foot-end"><span>© SDG Neurallabs 2027</span><span>${site.ga4 || site.pixel ? '<button type="button" id="cookie-prefs">Preferências de cookies</button>' : ''}<a href="/privacidade">Política de privacidade</a></span></div>
</footer>`;
}

export function context(build) {
  const texts = get('texts'), site = get('site');
  const vars = { retencao: site.retentionDays, email_contato: site.contactEmail };
  return { build, site, t: k => String(texts[k] ?? '').replace(/{{(retencao|email_contato)}}/g, (_, v) => vars[v]) };
}

export function homePage(build) {
  const ctx = context(build), { t, site } = ctx, faq = get('faq'), url = siteUrl();
  const T = k => br(t(k));
  const cta = (k, track, extra = '') => `<a class="btn ${extra}" href="#contato" data-track="${track}">${T(k)}</a>`;
  const ele = ['placas', 'computadores', 'notebooks', 'outros'];

  const body = `
<section class="hero" id="topo">
  <div class="hero-copy">
    <h1><span>${T('hero.titulo1')}</span> <em>${T('hero.titulo2')}</em></h1>
    <p>${T('hero.texto')}</p>
    ${cta('hero.botao', 'cta_hero')}
  </div>
  <div class="hero-pic">${picture('hero', { sizes: '(min-width: 900px) 50vw, 100vw', eager: true })}</div>
</section>

<section class="mat" id="materiais">
  <svg class="crest" viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true"><path d="M0 111V110L74 24Q94 0 140 0H1300Q1346 0 1366 24L1440 110V111Z"/></svg>
  <div class="mat-body">
  <div class="wrap mat-head"><h2>${T('mat.titulo')}</h2><p>${T('mat.texto')}</p></div>
  <div class="wrap cat">
    <figure>${picture('catalisador', { sizes: '(min-width: 900px) 58vw, 100vw' })}</figure>
    <div><h3>${T('mat.cat.titulo')}</h3><p>${T('mat.cat.texto')}</p><a class="link" href="#contato" data-track="cta_catalisadores" data-material="Catalisadores">${T('mat.cat.botao')}</a></div>
  </div>
  <div class="ele" data-tabs>
    <div class="ele-copy"><h3>${T('mat.ele.titulo')}</h3><p>${T('mat.ele.texto')}</p>
      <ul>${ele.map((_, i) => `<li><button type="button" aria-pressed="${i === 0}" data-tab="${i}">${T(`mat.ele.${i + 1}t`)}</button><p>${T(`mat.ele.${i + 1}d`)}</p></li>`).join('')}</ul>
      <a class="link" href="#contato" data-track="cta_sucatas" data-material="Sucatas eletrônicas">${T('mat.ele.botao')}</a></div>
    <div class="ele-pics">${ele.map((s, i) => picture(s, { sizes: '(min-width: 900px) 50vw, 100vw', cls: i ? '' : 'on' })).join('')}</div>
  </div>
  </div>
</section>

<section class="car" id="carrossel" aria-roledescription="carrossel" aria-labelledby="car-t">
  <div class="wrap car-head"><h2 id="car-t">${T('car.titulo')}</h2><button type="button" class="car-play" aria-pressed="false">Pausar</button></div>
  <div class="car-stage">${[1, 2, 3].map(i => `<figure class="slide${i === 1 ? ' on' : ''}" aria-hidden="${i !== 1}">${picture(`carrossel${i}`, { sizes: '100vw' })}</figure>`).join('')}</div>
  <div class="wrap car-nav">${[1, 2, 3].map(i => `<button type="button" aria-current="${i === 1}"><i></i>${T(`car.${i}`)}</button>`).join('')}</div>
</section>

<section class="sus" id="sustentabilidade">
  <div class="sus-photo" aria-hidden="true">${picture('natureza', { sizes: '(min-aspect-ratio: 16/9) 100vw, 220vh' })}</div>
  <div class="sus-grid">
    <div class="sus-title"><h2>${T('sus.titulo')}</h2></div>
    <div class="sus-panel"><svg class="crest" viewBox="0 0 720 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 91V90L46 20Q60 0 92 0H628Q660 0 674 20L720 90V91Z"/></svg>
      <div>${[1, 2, 3, 4, 5].map(i => `<article><h3>${T(`sus.${i}t`)}</h3><p>${T(`sus.${i}d`)}</p></article>`).join('')}</div></div>
  </div>
</section>

<section class="com" id="compromisso"><div class="wrap">
  <div class="com-head"><h2>${T('com.titulo')}</h2><p>${T('com.texto')}</p></div>
  <div class="com-grid">${[1, 2, 3, 4].map(i => `<article><h3>${T(`com.${i}t`)}</h3><p>${T(`com.${i}d`)}</p></article>`).join('')}<img src="/simbolo.webp" alt="" width="378" height="368" loading="lazy"></div>
</div></section>

<section class="pro" id="como-funciona"><div class="wrap">
  <h2>${T('pro.titulo')}</h2>
  <ol>${[1, 2, 3].map(i => `<li><span aria-hidden="true">${i}</span><h3>${T(`pro.${i}t`)}</h3><p>${T(`pro.${i}d`)}</p></li>`).join('')}</ol>
  ${cta('pro.botao', 'cta_processo')}
</div></section>

<section class="faq" id="perguntas"><div class="wrap faq-in">
  <h2>Perguntas frequentes</h2>
  <div>${faq.map(x => `<details><summary>${esc(x.q)}</summary><p>${br(x.a)}</p></details>`).join('')}</div>
</div></section>

<section class="form" id="contato">
  ${picture('padrao', { sizes: '(min-width: 900px) 100vw, 1600px', cls: 'form-frame' })}
  <div class="form-panel">
    <div class="form-head"><h2>${T('for.titulo')}</h2><p>${T('for.texto')}</p></div>
    <form id="lead" novalidate>
      ${field('nome', 'Nome', 'autocomplete="given-name" maxlength="80" required')}
      ${field('sobrenome', 'Sobrenome', 'autocomplete="family-name" maxlength="80" required')}
      ${field('telefone', 'Telefone com DDD', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="24" placeholder="(11) 99999-9999" required', '', 'Número de outro país? Comece com + e o código.')}
      ${field('email', 'E-mail', 'type="email" inputmode="email" autocomplete="email" maxlength="160"', 'opcional')}
      <fieldset class="full" id="f-tipo_material"><legend>Tipo de material</legend><div class="opts">${MATERIAIS.map(m => `<label><input type="radio" name="tipo_material" value="${esc(m)}" required aria-describedby="e-tipo_material"><span>${esc(m)}</span></label>`).join('')}</div><p class="err" id="e-tipo_material"></p></fieldset>
      ${field('quantidade', 'Quantidade aproximada', 'maxlength="120" placeholder="Ex.: 10 peças, 50 kg"', 'opcional', '', 'full')}
      <div class="full fld"><label for="i-descricao">Descrição do material <small>opcional</small></label><textarea id="i-descricao" name="descricao" rows="4" maxlength="2000"></textarea></div>
      <div class="hp" aria-hidden="true"><label>Não preencha<input name="empresa_site" tabindex="-1" autocomplete="off"></label></div>
      <div class="full consent"><label><input type="checkbox" name="consentimento" required aria-describedby="e-consentimento"><span>${T('for.consentimento')} <a href="/privacidade" target="_blank">Política de privacidade</a></span></label><p class="err" id="e-consentimento"></p></div>
      <div class="full send"><button class="btn dark" type="submit"><span>${T('for.botao')}</span></button><p class="form-msg" role="alert"></p></div>
      <noscript><p class="full">Para enviar o cadastro, ative o JavaScript ou escreva para ${esc(site.contactEmail)}.</p></noscript>
    </form>
    <div class="done" id="done" tabindex="-1" hidden><h2>${T('for.sucessoTitulo')}</h2><p>${T('for.sucesso')}</p></div>
  </div>
</section>`;

  const jsonLd = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': `${url}/#org`, name: 'Regato Minérios', url: `${url}/`, logo: `${url}/logo.png`, ...(site.contactEmail && { email: site.contactEmail }), ...(site.whatsapp && { telephone: `+${site.whatsapp}` }), ...((site.instagram || site.facebook) && { sameAs: [site.instagram, site.facebook].filter(Boolean) }) },
    { '@type': 'WebSite', url: `${url}/`, name: 'Regato Minérios', inLanguage: 'pt-BR', publisher: { '@id': `${url}/#org` } },
    { '@type': 'FAQPage', mainEntity: faq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
  ] };
  return shell({ title: t('seo.titulo'), description: t('seo.descricao'), path: '/', body, ctx, jsonLd });
}

function field(name, label, attrs, hint = '', help = '', cls = '') {
  return `<div class="fld ${cls}"><label for="i-${name}">${label}${hint ? ` <small>${hint}</small>` : ''}</label><input id="i-${name}" name="${name}" ${attrs} aria-describedby="e-${name}${help ? ` h-${name}` : ''}">${help ? `<p class="help" id="h-${name}">${help}</p>` : ''}<p class="err" id="e-${name}"></p></div>`;
}

export function privacyPage(build) {
  const ctx = context(build);
  const html = ctx.t('pri.texto').split(/\n{2,}|\n(?=## )/).map(b => {
    const m = b.match(/^## (.+)(?:\n([\s\S]*))?$/);
    return m ? `<h2>${esc(m[1])}</h2>${m[2] ? `<p>${br(m[2])}</p>` : ''}` : `<p>${br(b)}</p>`;
  }).join('');
  return shell({ title: 'Política de privacidade | Regato Minérios', description: 'Como a Regato Minérios trata os dados enviados pelo site.', path: '/privacidade', ctx, body: `<article class="legal" id="politica"><h1>Política de privacidade</h1>${html}</article>` });
}
export function notFoundPage(build) {
  const ctx = context(build);
  return shell({ title: 'Página não encontrada | Regato Minérios', description: '', path: '/404', ctx: { ...ctx, site: { ...ctx.site, indexable: false } }, body: '<article class="legal"><h1>Página não encontrada</h1><p>O endereço pode ter mudado.</p><p><a class="btn dark" href="/">Voltar ao início</a></p></article>' });
}
