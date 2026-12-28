(() => {
  'use strict';

  // ⚠️ Preencha com o WhatsApp do Tanico's (somente números, com DDI e DDD). Ex.: '5531999999999'
  const WHATSAPP = '';
  const DEFAULT_MSG = "Olá! Gostaria de reservar uma mesa no Tanico's.";
  const FALLBACK = 'https://www.instagram.com/tanicosbar/';

  document.querySelectorAll('.js-whats').forEach((a) => {
    const msg = a.dataset.msg || DEFAULT_MSG;
    a.href = /^\d{12,13}$/.test(WHATSAPP)
      ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`
      : FALLBACK;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });

  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---------- Horários (minutos desde 00:00; 0 = domingo) ----------
  const h = (x) => x * 60;
  const SCHEDULE = {
    0: [[h(18), h(23)]],
    1: [[h(11), h(14)]],
    2: [[h(11), h(14)], [h(18), h(23)]],
    3: [[h(11), h(14)], [h(18), h(23)]],
    4: [[h(11), h(14)], [h(18), h(23)]],
    5: [[h(11), h(14)], [h(18), h(24)]],
    6: [[h(19), h(24)]],
  };
  const fmt = (m) => (m % 1440 === 0 ? '0h' : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`);
  const windowsText = (w) => w.map(([s, e]) => `${fmt(s)} às ${fmt(e)}`).join(' e ');

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  const now = Number(get('hour')) * 60 + Number(get('minute'));
  const today = SCHEDULE[day];

  document.querySelectorAll('.hours tr').forEach((tr) => {
    if (tr.dataset.days.split(',').map(Number).includes(day)) tr.classList.add('is-today');
  });

  const open = today.find(([s, e]) => now >= s && now < e);
  const next = today.find(([s]) => now < s);
  let statusText;
  if (open) statusText = `Aberto agora, até ${fmt(open[1])}`;
  else if (next) statusText = `Abrimos hoje às ${fmt(next[0])}`;
  else statusText = `Abrimos amanhã às ${fmt(SCHEDULE[(day + 1) % 7][0][0])}`;

  const status = document.querySelector('.js-status');
  if (status) {
    status.textContent = statusText;
    status.classList.toggle('is-open', Boolean(open));
  }

  // Arco: do primeiro horário de abertura ao último fechamento do dia
  const arc = document.querySelector('.js-arc');
  const dot = document.querySelector('.js-arc-dot');
  if (arc && dot) {
    const start = today[0][0];
    const end = today[today.length - 1][1];
    const t = Math.min(1, Math.max(0, (now - start) / (end - start)));
    const len = arc.getTotalLength();
    arc.style.strokeDasharray = `${len}`;
    arc.style.strokeDashoffset = `${len * (1 - t)}`;
    const p = arc.getPointAtLength(len * t);
    dot.setAttribute('cx', p.x.toFixed(1));
    dot.setAttribute('cy', p.y.toFixed(1));
  }

  // Linha do dia
  const bar = document.querySelector('.js-dayline');
  const nowMark = document.querySelector('.js-now');
  if (bar) {
    today.forEach(([s, e]) => {
      const i = document.createElement('i');
      i.style.left = `${(s / 1440) * 100}%`;
      i.style.width = `${((e - s) / 1440) * 100}%`;
      bar.appendChild(i);
    });
    nowMark.style.left = `${(now / 1440) * 100}%`;
    const txt = document.querySelector('.js-today-text');
    if (txt) txt.textContent = `${windowsText(today)}. ${statusText}.`;
  }

  // ---------- Cartões com inclinação 3D (só com mouse e sem redução de movimento) ----------
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (fine && !reduce) {
    document.querySelectorAll('.card3d').forEach((card) => {
      card.style.position = 'relative';
      const shine = document.createElement('div');
      shine.className = 'shine';
      card.appendChild(shine);
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 12}deg) translateZ(10px)`;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }
})();
