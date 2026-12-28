(() => {
  'use strict';

  // WhatsApp público da bio do Instagram (@colderpubsarzedo)
  const WHATSAPP = '5531987277951';
  const DEFAULT_MSG = 'Olá! Vi o site do Colder Pub e quero reservar uma mesa.';
  const FALLBACK = 'https://www.instagram.com/colderpubsarzedo/';

  // Botões de reserva → WhatsApp com mensagem pronta
  const validPhone = /^\d{12,13}$/.test(WHATSAPP);
  document.querySelectorAll('.js-whats').forEach((el) => {
    const msg = el.dataset.msg || DEFAULT_MSG;
    el.href = validPhone
      ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
      : FALLBACK;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
  });

  // Nav sólida ao rolar
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Inclinação 3D dos cards (só mouse, sem redução de movimento)
  const canTilt = matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canTilt) {
    document.querySelectorAll('.card3d').forEach((card) => {
      const shine = document.createElement('span');
      shine.className = 'shine';
      card.appendChild(shine);
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 12}deg)`;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
