import { waLink } from './api.js';
import { mountPole } from './pole.js';

// Links de WhatsApp com mensagem pronta
document.querySelectorAll('[data-wa]').forEach((a) => {
  a.href = waLink(a.dataset.wa || 'Olá! Vim pelo site da Barbearia Rodrigues.');
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
});

// Barra do topo ganha fundo ao rolar
const bar = document.querySelector('.topbar');
const onScroll = () => bar?.classList.toggle('is-scrolled', scrollY > 8);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

// Poste 3D
const pole = document.getElementById('pole');
if (pole) {
  try { mountPole(pole); } catch { pole.classList.add('pole--fallback'); }
}

// Revelar ao rolar
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
