import { EVENTS, GENRES } from './events.js?v=2';

const WHATSAPP = '5531982436230';
const TZ = 'America/Sao_Paulo';
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const waLink = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

// ---------- WhatsApp ----------
function bindWa(root = document) {
  root.querySelectorAll('[data-wa]').forEach((a) => {
    a.href = waLink(a.dataset.wa);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
}
bindWa();

// ---------- Topo, revelar, ano ----------
const top = $('#top');
const onScroll = () => top.classList.toggle('is-scrolled', scrollY > 10);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// ---------- Datas (fuso de Brasília, UTC-3 fixo) ----------
const startOf = (ev) => new Date(`${ev.date}T${ev.time}:00-03:00`);
const isPast = (ev) => startOf(ev).getTime() + 4 * 3600e3 < Date.now();
const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const fmt = (d, o) => d.toLocaleDateString('pt-BR', { timeZone: TZ, ...o });
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const money = (v) => (v == null ? 'Consulte' : v === 0 ? 'Sem couvert' : `R$ ${v.toFixed(2).replace('.', ',')}`);

const events = [...EVENTS].sort((a, b) => startOf(a) - startOf(b));
const nextShow = events.find((e) => !isPast(e));

// ---------- Próximo show (hero) ----------
if (nextShow) {
  const d = startOf(nextShow);
  const isToday = nextShow.date === todayKey;
  $('#next-date').textContent = isToday ? 'Hoje' : fmt(d, { weekday: 'short', day: '2-digit', month: 'short' }).replace('.', '');
  $('#next-title').textContent = nextShow.title;
  $('#next-meta').textContent = `${GENRES[nextShow.genre].label} · ${nextShow.time.replace(':', 'h')} · ${nextShow.couvert === 0 ? 'Sem couvert' : `Couvert ${money(nextShow.couvert)}`}`;
  const t = $('#next-show');
  t.hidden = false;
  t.addEventListener('click', (e) => { e.preventDefault(); $('#agenda').scrollIntoView(); setTimeout(() => openShow(nextShow), 500); });
}

// ---------- Filtros ----------
const paint = (root) => root.querySelectorAll('[data-c]').forEach((el) => el.style.setProperty('--c', el.dataset.c));
let filter = 'all';
const filtersEl = $('#filters');
filtersEl.innerHTML = `<button class="chip chip--all" type="button" data-f="all" aria-pressed="true">Todos</button>` +
  Object.entries(GENRES).map(([k, g]) => `<button class="chip" type="button" data-f="${k}" aria-pressed="false" data-c="${g.color}">${g.label}</button>`).join('');
paint(filtersEl);
filtersEl.addEventListener('click', (e) => {
  const b = e.target.closest('[data-f]');
  if (!b) return;
  filter = b.dataset.f;
  filtersEl.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  render();
});
const visible = (ev) => filter === 'all' || ev.genre === filter;

// ---------- Calendário ----------
const base = nextShow ? nextShow.date : todayKey;
let ym = { y: +base.slice(0, 4), m: +base.slice(5, 7) - 1 };
const grid = $('#cal-grid');

function render(dir = 0) {
  const draw = () => {
    const { y, m } = ym;
    $('#cal-month').textContent = `${MONTHS[m]} ${y}`;
    const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
    const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    const monthEvents = events.filter((e) => e.date.startsWith(monthKey));

    let html = '';
    for (let i = 0; i < first; i++) html += '<span class="day day--out" aria-hidden="true"></span>';
    for (let d = 1; d <= days; d++) {
      const key = `${monthKey}-${String(d).padStart(2, '0')}`;
      const ev = monthEvents.find((e) => e.date === key);
      const cls = ['day'];
      if (key === todayKey) cls.push('day--today');
      if (key < todayKey) cls.push('day--past');
      if (ev) {
        cls.push('day--event');
        if (!visible(ev)) cls.push('day--dim');
        const label = `${d} de ${MONTHS[m]}: ${ev.title}, ${ev.time.replace(':', 'h')}`;
        html += `<button type="button" class="${cls.join(' ')}" data-c="${GENRES[ev.genre].color}" data-date="${key}" aria-label="${esc(label)}">${d}</button>`;
      } else {
        html += `<span class="${cls.join(' ')}">${d}</span>`;
      }
    }
    grid.innerHTML = html;

    const shown = monthEvents.filter(visible);
    $('#lineup-t').textContent = `${MONTHS[m]}: ${shown.length ? `${shown.length} ${shown.length > 1 ? 'noites' : 'noite'}` : 'agenda aberta'}`;
    $('#lineup').innerHTML = shown.length ? shown.map((ev) => {
      const d = startOf(ev);
      const g = GENRES[ev.genre];
      return `<li><button type="button" class="gig${isPast(ev) ? ' gig--past' : ''}" data-c="${g.color}" data-date="${ev.date}">
        <span class="gig__date"><b>${ev.date.slice(8)}</b><span>${fmt(d, { weekday: 'short' }).replace('.', '')}</span></span>
        <span class="gig__info"><b>${esc(ev.title)}</b><small><span class="gig__tag">${g.label}</span>${ev.time.replace(':', 'h')} · ${ev.couvert === 0 ? 'Sem couvert' : `Couvert ${money(ev.couvert)}`}${isPast(ev) ? ' · já rolou' : ''}</small></span>
        <img src="${ev.poster}" alt="" loading="lazy">
      </button></li>`;
    }).join('') : `<li class="lineup__empty">${filter === 'all' ? 'Nenhum show anunciado neste mês ainda. Fique de olho no Instagram @toaqui.bar.' : `Sem noites de ${GENRES[filter].label} neste mês. Tente outro mês ou outro estilo.`}</li>`;

    paint(grid); paint($('#lineup'));
    const notes = [];
    if (monthEvents.some((e) => e.demo)) notes.push('Datas ilustrativas da prévia, com os artistas que já tocaram na casa.');
    if (monthEvents.some((e) => !e.demo && isPast(e))) notes.push('Noites que já rolaram, com os cartazes originais.');
    $('#cal-note').textContent = notes.join(' ');
  };

  if (!dir || matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(); return; }
  grid.style.setProperty('--dx', `${dir * 14}px`);
  grid.classList.add('is-swapping');
  setTimeout(() => { draw(); grid.style.setProperty('--dx', `${-dir * 14}px`); requestAnimationFrame(() => grid.classList.remove('is-swapping')); }, 180);
}

const step = (n) => {
  ym = { y: ym.y + Math.floor((ym.m + n) / 12), m: (ym.m + n + 12) % 12 };
  render(n);
};
$('#cal-prev').addEventListener('click', () => step(-1));
$('#cal-next').addEventListener('click', () => step(1));

// Arrastar para trocar de mês no celular
let sx = null;
grid.addEventListener('pointerdown', (e) => { sx = e.clientX; });
grid.addEventListener('pointerup', (e) => {
  if (sx == null) return;
  const dx = e.clientX - sx;
  sx = null;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
});

const byDate = (date) => events.find((e) => e.date === date);
document.addEventListener('click', (e) => {
  const b = e.target.closest('#cal-grid [data-date], #lineup [data-date]');
  if (b) openShow(byDate(b.dataset.date));
});

render();

// ---------- Detalhe do show ----------
const dlg = $('#show');
let current = null;

function openShow(ev) {
  if (!ev) return;
  current = ev;
  const d = startOf(ev);
  const g = GENRES[ev.genre];
  const past = isPast(ev);
  const dayLabel = fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
  $('#show-poster').src = ev.poster;
  $('#show-poster').alt = `Cartaz: ${ev.title}`;
  const tag = $('#show-genre');
  tag.textContent = past ? `${g.label} · já rolou` : g.label;
  tag.style.cssText = `background:${g.color};color:#120d05`;
  $('#show-title').textContent = ev.title;
  $('#show-sub').textContent = ev.subtitle || '';
  $('#show-facts').innerHTML = [
    ['Dia', dayLabel], ['Horário', ev.time.replace(':', 'h')], ['Couvert', money(ev.couvert)], ...ev.extras.map((x) => ['Na noite', x]),
  ].map(([k, v]) => `<li><span>${k}</span><span>${esc(v)}</span></li>`).join('');
  $('#show-demo').hidden = !ev.demo;

  const shortDay = fmt(d, { day: '2-digit', month: '2-digit' });
  $('#show-cta').innerHTML = past
    ? `<a class="btn btn--amber btn--lg" href="#agenda" data-close>Ver próximos shows</a>
       <a class="btn btn--ghost" href="https://www.instagram.com/toaqui.bar/" target="_blank" rel="noopener noreferrer">Ver no Instagram</a>`
    : `<a class="btn btn--amber btn--lg" data-wa="Olá! Quero reservar uma mesa para ${ev.title} no dia ${shortDay}.">Reservar mesa</a>
       <a class="btn btn--ghost" data-wa="Olá! Quero comemorar meu aniversário no show ${ev.title}, dia ${shortDay}. Pode me passar as informações?">Comemorar aniversário aqui</a>
       <button class="btn btn--ghost" type="button" id="show-ics">Salvar na minha agenda</button>`;
  bindWa($('#show-cta'));
  if (!dlg.open) dlg.showModal();
}

$('#show-close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => {
  if (e.target === dlg || e.target.closest('[data-close]')) {
    if (e.target.closest('[data-close]')) {
      e.preventDefault();
      const n = events.find((x) => !isPast(x));
      if (n) { ym = { y: +n.date.slice(0, 4), m: +n.date.slice(5, 7) - 1 }; render(); }
    }
    dlg.close();
  }
  if (e.target.id === 'show-ics' && current) saveIcs(current);
});

function saveIcs(ev) {
  const s = startOf(ev);
  const end = new Date(s.getTime() + 4 * 3600e3);
  const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//To Aqui Bar//Agenda//PT', 'BEGIN:VEVENT',
    `UID:${ev.date}-${ev.genre}@toaquibar`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(end)}`,
    `SUMMARY:${ev.title} · Tô Aqui Bar`, `DESCRIPTION:${GENRES[ev.genre].label}. Couvert: ${money(ev.couvert)}. Reservas: (31) 98243-6230`,
    'LOCATION:Rua Elói Cândido de Melo\\, 344 - Centro\\, Sarzedo - MG',
    'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Show no Tô Aqui em 2 horas', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = `toaqui-${ev.date}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
