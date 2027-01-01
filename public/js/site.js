import { track, initConsent } from './track.js';
import { initForm } from './form.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
initConsent();

// Menu no celular
const btn = $('.menu-btn'), menu = $('#menu');
const toggle = open => { menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Fechar' : 'Menu'; document.documentElement.style.overflow = open ? 'hidden' : ''; };
btn.addEventListener('click', () => toggle(!menu.classList.contains('open')));
menu.addEventListener('click', e => e.target.closest('a') && toggle(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); btn.focus(); } });
matchMedia('(min-width:1000px)').addEventListener('change', () => toggle(false));

// Cliques medidos e material já marcado no formulário
document.addEventListener('click', e => {
  const a = e.target.closest('[data-track]');
  if (!a) return;
  track(a.dataset.track === 'whatsapp' ? 'whatsapp_click' : 'cta_click', { local: a.dataset.track });
  const radio = a.dataset.material && $(`input[name=tipo_material][value="${a.dataset.material}"]`);
  if (radio && !$('input[name=tipo_material]:checked')) radio.checked = true;
});

// Lista de sucatas troca a foto
$$('[data-tabs]').forEach(box => {
  const tabs = $$('[data-tab]', box), pics = $$('.ele-pics img', box);
  tabs.forEach((t, i) => t.addEventListener('click', () => {
    tabs.forEach((x, j) => x.setAttribute('aria-pressed', i === j));
    pics.forEach((p, j) => p.classList.toggle('on', i === j));
  }));
});

// Carrossel automático
const car = $('.car');
if (car) {
  const slides = $$('.slide', car), nav = $$('.car-nav button', car), play = $('.car-play', car), stage = $('.car-stage', car);
  const HOLD = 6000;
  let at = 0, timer, paused = calm, visible = false;
  slides[0].classList.add('first');
  const schedule = () => { clearTimeout(timer); if (!paused && visible && !document.hidden) timer = setTimeout(() => go(at + 1), HOLD); };
  function go(n) {
    n = (n + slides.length) % slides.length;
    if (n !== at) {
      slides.forEach((s, i) => { s.classList.toggle('was', i === at); s.classList.toggle('on', i === n); s.classList.remove('first'); s.setAttribute('aria-hidden', i !== n); });
      nav.forEach((b, i) => b.setAttribute('aria-current', i === n));
      at = n;
    }
    schedule();
  }
  const setPaused = p => { paused = p; car.classList.toggle('paused', p); play.textContent = p ? 'Reproduzir' : 'Pausar'; play.setAttribute('aria-pressed', p); schedule(); };
  play.addEventListener('click', () => setPaused(!paused));
  nav.forEach((b, i) => b.addEventListener('click', () => go(i)));
  let x = null;
  stage.addEventListener('pointerdown', e => { x = e.clientX; });
  addEventListener('pointerup', e => { if (x !== null && Math.abs(e.clientX - x) > 45) go(at + (e.clientX < x ? 1 : -1)); x = null; });
  stage.addEventListener('pointercancel', () => { x = null; });
  stage.addEventListener('dragstart', e => e.preventDefault());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }, { threshold: .25 }).observe(stage);
  document.addEventListener('visibilitychange', schedule);
  setPaused(paused);
}

// Parallax: a foto anda mais devagar que a página, em qualquer aparelho
const sus = $('.sus'), photo = sus && $('.sus-photo img', sus);
if (photo && !calm) {
  let queued = false;
  const move = () => {
    queued = false;
    const r = sus.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = (innerHeight - r.top) / (innerHeight + r.height); // 0 ao entrar, 1 ao sair
    photo.style.transform = `translate3d(0,${((.5 - p) * 21).toFixed(2)}%,0)`;
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
  addEventListener('resize', move); move();
}

initForm();
