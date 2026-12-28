import {
  getServices, getBarbers, getHours, getBusy, createBooking, friendly, cancelUrl, mine,
  zoned, addDays, atLocal, toMin, fmtMin, money, dur, freeSlots, waLink,
} from './api.js';
import { MAX_DAYS } from './config.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WD_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const WD_LONG = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const CAT_ORDER = ['Cortes', 'Barba', 'Combos', 'Química e tratamentos', 'Detalhes'];

const state = { services: [], barbers: [], hours: [], busy: [], busyLoadedAt: 0 };
const pick = { service: null, barber: null, day: null, slot: null };

// ---------- Carregar dados ----------
async function load() {
  const [services, barbers, hours] = await Promise.all([getServices(), getBarbers(), getHours()]);
  Object.assign(state, { services, barbers, hours });
}
async function loadBusy(force = false) {
  if (!force && Date.now() - state.busyLoadedAt < 60000) return;
  const today = zoned().key;
  state.busy = await getBusy(atLocal(today, '00:00'), atLocal(addDays(today, MAX_DAYS + 1), '00:00'));
  state.busyLoadedAt = Date.now();
}
const wdOf = (key) => new Date(`${key}T12:00:00-03:00`).getUTCDay();
const openDays = () => new Set(state.hours.map((h) => h.weekday));

// ---------- Lista de serviços na página ----------
function renderServices() {
  const cats = CAT_ORDER.filter((c) => state.services.some((s) => s.category === c));
  const seg = $('#cats');
  seg.innerHTML = cats.map((c, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  const show = (cat) => {
    seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.cat === cat));
    $('#service-list').innerHTML = state.services.filter((s) => s.category === cat).map(rowHTML).join('');
  };
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(b.dataset.cat); });
  $('#service-list').addEventListener('click', (e) => {
    const r = e.target.closest('[data-svc]');
    if (r) openSheet({ service: +r.dataset.svc });
  });
  show(cats[0]);
}
const rowHTML = (s) => `<li><button type="button" class="list__row" data-svc="${s.id}">
  <span class="svc__name">${esc(s.name)}<span class="svc__dur">${dur(s.duration_min)}</span></span>
  <span class="svc__price">${money(s.price_cents)}</span>
  <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></li>`;

// ---------- Status (aberto agora) e próximo horário ----------
function renderStatus() {
  const z = zoned();
  const now = z.hh * 60 + z.mm;
  const today = state.hours.filter((h) => h.weekday === z.wd).map((h) => [toMin(h.opens.slice(0, 5)), toMin(h.closes.slice(0, 5))]);
  const open = today.find(([o, c]) => now >= o && now < c);
  const later = today.find(([o]) => o > now);
  const dot = $('.js-status-dot');
  let title, sub;
  if (open) { title = 'Aberto agora'; sub = `até ${fmtMin(open[1]).replace(':00', 'h').replace(':', 'h')}`; dot.classList.add('is-open'); }
  else if (later) { title = 'Fechado no momento'; sub = `Abre hoje às ${fmtMin(later[0]).replace(':', 'h')}`; }
  else {
    let k = z.key; let found = null;
    for (let i = 1; i <= 7 && !found; i++) { k = addDays(z.key, i); const w = state.hours.filter((h) => h.weekday === wdOf(k)); if (w.length) found = { k, w: w[0] }; }
    title = 'Fechado agora';
    sub = found ? `Abre ${wdOf(found.k) === (z.wd + 1) % 7 ? 'amanhã' : WD_LONG[wdOf(found.k)]} às ${found.w.opens.slice(0, 5).replace(':', 'h')}` : '';
  }
  $('.js-status').textContent = title;
  $('.js-status-sub').textContent = sub;
  document.querySelectorAll('#hours-list .list__row').forEach((li, i) => {
    const days = [[2, 3, 4, 5], [6], [0, 1]][i];
    li.classList.toggle('is-today', days?.includes(z.wd));
  });
}

function nextFree() {
  const base = state.services.find((s) => s.name === 'Corte') || state.services[0];
  const today = zoned().key;
  for (let i = 0; i <= MAX_DAYS; i++) {
    const key = addDays(today, i);
    const slots = freeSlots({ key, hours: state.hours, busy: state.busy, barbers: state.barbers, duration: base.duration_min });
    if (slots.length) return { key, slot: slots[0], i };
  }
  return null;
}
function renderNext() {
  const n = nextFree();
  const el = $('.js-next');
  if (!n) { el.textContent = 'Agenda cheia'; return; }
  const when = n.i === 0 ? 'Hoje' : n.i === 1 ? 'Amanhã' : WD_LONG[wdOf(n.key)].replace(/^./, (c) => c.toUpperCase());
  el.textContent = `${when}, ${n.slot.label}`;
  $('[data-next]').dataset.day = n.key;
  $('[data-next]').dataset.slot = n.slot.min;
}

// ---------- Folha de agendamento ----------
const sheet = $('#sheet');
let step = 1;

function go(n) {
  step = n;
  sheet.querySelectorAll('.step').forEach((s) => { s.hidden = +s.dataset.step !== n; });
  sheet.querySelectorAll('.steps li').forEach((li, i) => li.classList.toggle('on', i < n));
  $('#sheet-back').hidden = n === 1 || n === 4;
  $('#sheet-title').textContent = ['', 'Serviço', 'Horário', 'Seus dados', 'Pronto'][n];
  $('.sheet__body').scrollTop = 0;
  if (n === 2) renderWhen();
  if (n === 3) renderSummary($('#summary'));
}

function renderServicePick(filter = '') {
  const f = filter.trim().toLowerCase();
  const html = CAT_ORDER.map((cat) => {
    const items = state.services.filter((s) => s.category === cat && (!f || s.name.toLowerCase().includes(f)));
    if (!items.length) return '';
    return `<p class="cat-title">${esc(cat)}</p><ul class="list">${items.map(rowHTML).join('')}</ul>`;
  }).join('');
  $('#svc-pick').innerHTML = html || '<p class="slots__empty">Nenhum serviço encontrado.</p>';
}

function renderWhen() {
  const svc = state.services.find((s) => s.id === pick.service);
  $('.js-dur').textContent = `· ${svc.name} (${dur(svc.duration_min)})`;
  // Profissional
  const opts = [{ id: null, name: 'Qualquer um' }, ...state.barbers];
  $('#barber-pick').innerHTML = opts.map((b) => `<button type="button" role="radio" aria-checked="${pick.barber === b.id}" data-barber="${b.id ?? ''}">${esc(b.name)}</button>`).join('');
  // Dias
  const today = zoned().key;
  const open = openDays();
  const days = [];
  for (let i = 0; i <= MAX_DAYS; i++) {
    const key = addDays(today, i);
    const wd = wdOf(key);
    const has = open.has(wd) && freeSlots({ key, hours: state.hours, busy: state.busy, barbers: state.barbers, duration: svc.duration_min, barberId: pick.barber }).length > 0;
    days.push({ key, wd, has, label: i === 0 ? 'hoje' : i === 1 ? 'amanhã' : WD_SHORT[wd] });
  }
  if (!pick.day || !days.find((d) => d.key === pick.day && d.has)) pick.day = days.find((d) => d.has)?.key || null;
  $('#day-pick').innerHTML = days.map((d) => `<button type="button" class="day" role="radio" aria-checked="${d.key === pick.day}" data-day="${d.key}" ${d.has ? '' : 'disabled'} aria-label="${WD_LONG[d.wd]} ${+d.key.slice(8)}">
    <small>${d.label}</small><b>${+d.key.slice(8)}</b></button>`).join('');
  $('#day-pick [aria-checked="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  renderSlots();
}

function renderSlots() {
  const svc = state.services.find((s) => s.id === pick.service);
  const box = $('#slot-pick');
  if (!pick.day) { box.innerHTML = '<p class="slots__empty">Sem horários livres nos próximos 30 dias. Chame no WhatsApp.</p>'; return; }
  const slots = freeSlots({ key: pick.day, hours: state.hours, busy: state.busy, barbers: state.barbers, duration: svc.duration_min, barberId: pick.barber });
  box.innerHTML = slots.length
    ? slots.map((s) => `<button type="button" class="slot" role="radio" aria-checked="false" data-min="${s.min}">${s.label}</button>`).join('')
    : '<p class="slots__empty">Nenhum horário livre neste dia.</p>';
}

function renderSummary(box, booking) {
  const svc = state.services.find((s) => s.id === pick.service);
  const barberName = booking?.barber_name || (pick.barber ? state.barbers.find((b) => b.id === pick.barber).name : 'Primeiro disponível');
  const dt = new Date(`${pick.day}T12:00:00-03:00`);
  const dateLabel = dt.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
  box.innerHTML = [
    ['Serviço', svc.name], ['Profissional', barberName], ['Dia', dateLabel], ['Horário', fmtMin(pick.slot)], ['Valor', money(svc.price_cents)],
  ].map(([k, v]) => `<div class="list__row"><span>${k}</span><span>${esc(v)}</span></div>`).join('');
}

function openSheet({ service = null, barber = null, day = null, slot = null } = {}) {
  Object.assign(pick, { service, barber, day, slot });
  $('#form-error').textContent = '';
  $('#svc-search').value = '';
  renderServicePick();
  if (!sheet.open) sheet.showModal();
  go(service ? 2 : 1);
  loadBusy().then(() => { if (step === 2) renderWhen(); }).catch(() => {});
  if (day && slot != null) {
    // veio do "próximo horário livre": marca o horário
    setTimeout(() => { const b = $(`#slot-pick [data-min="${slot}"]`); b?.click(); }, 0);
  }
}

// Eventos da folha
$('#svc-search').addEventListener('input', (e) => renderServicePick(e.target.value));
$('#svc-pick').addEventListener('click', (e) => { const r = e.target.closest('[data-svc]'); if (r) { pick.service = +r.dataset.svc; go(2); } });
$('#barber-pick').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  pick.barber = b.dataset.barber ? +b.dataset.barber : null; renderWhen();
});
$('#day-pick').addEventListener('click', (e) => {
  const b = e.target.closest('.day'); if (!b || b.disabled) return;
  pick.day = b.dataset.day;
  $('#day-pick').querySelectorAll('.day').forEach((d) => d.setAttribute('aria-checked', d === b));
  renderSlots();
});
$('#slot-pick').addEventListener('click', (e) => {
  const b = e.target.closest('.slot'); if (!b) return;
  pick.slot = +b.dataset.min;
  b.setAttribute('aria-checked', 'true');
  setTimeout(() => go(3), 140);
});
$('#sheet-back').addEventListener('click', () => go(Math.max(1, step - 1)));
$('#sheet-close').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });

// Máscara simples de telefone
const phoneInput = $('#form [name="phone"]');
phoneInput.addEventListener('input', () => {
  const d = phoneInput.value.replace(/\D/g, '').slice(0, 11);
  phoneInput.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
});

let lastBooking = null;
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const name = String(fd.get('name') || '').trim();
  let phone = String(fd.get('phone') || '').replace(/\D/g, '');
  const err = $('#form-error');
  if (name.length < 2) { err.textContent = 'Digite seu nome.'; return; }
  if (phone.length < 10 || phone.length > 11) { err.textContent = 'Digite o WhatsApp com DDD.'; return; }
  phone = `55${phone}`;
  const btn = $('#confirm');
  btn.disabled = true; btn.textContent = 'Reservando…'; err.textContent = '';
  try {
    const start = atLocal(pick.day, fmtMin(pick.slot));
    lastBooking = await createBooking({ barber: pick.barber, service: pick.service, start, name, phone });
    lastBooking.name = name;
    renderSummary($('#done-summary'), lastBooking);
    const svc = state.services.find((s) => s.id === pick.service);
    const dateLabel = new Date(`${pick.day}T12:00:00-03:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
    const link = cancelUrl(lastBooking.cancel_token);
    lastBooking.link = link;
    mine.add({ t: lastBooking.cancel_token, starts_at: lastBooking.starts_at, service: svc.name, barber: lastBooking.barber_name });
    $('#done-save').href = `https://wa.me/?text=${encodeURIComponent(`Meu horário na Barbearia Rodrigues: ${svc.name} com ${lastBooking.barber_name}, ${dateLabel} às ${fmtMin(pick.slot)}.
Se precisar cancelar: ${link}`)}`;
    renderMine();
    $('#done-wa').href = waLink(`Olá! Sou ${name} e acabei de agendar pelo site: ${svc.name} com ${lastBooking.barber_name}, ${dateLabel} às ${fmtMin(pick.slot)}.`);
    go(4);
    state.busyLoadedAt = 0;
    loadBusy(true).then(renderNext).catch(() => {});
    e.target.reset();
  } catch (ex) {
    err.textContent = friendly(ex);
    if (ex.message === 'horario_ocupado') { state.busyLoadedAt = 0; await loadBusy(true).catch(() => {}); setTimeout(() => go(2), 1200); }
  } finally {
    btn.disabled = false; btn.textContent = 'Confirmar agendamento';
  }
});

// Calendário (.ics)
$('#done-ics').addEventListener('click', () => {
  if (!lastBooking) return;
  const svc = state.services.find((s) => s.id === pick.service);
  const f = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Barbearia Rodrigues//Agenda//PT', 'BEGIN:VEVENT',
    `UID:${lastBooking.booking_id}@barbeariarodrigues`, `DTSTAMP:${f(Date.now())}`,
    `DTSTART:${f(lastBooking.starts_at)}`, `DTEND:${f(lastBooking.ends_at)}`,
    `SUMMARY:${svc.name} · Barbearia Rodrigues`, `DESCRIPTION:Com ${lastBooking.barber_name}. Para cancelar: ${lastBooking.link}`,
    'LOCATION:Av. Nova Jerusalém\\, 106 - Santa Mônica\\, Sarzedo - MG',
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Barbearia em 1 hora', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'barbearia-rodrigues.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

// Copiar link de cancelamento
$('#done-copy').addEventListener('click', async (e) => {
  if (!lastBooking) return;
  try { await navigator.clipboard.writeText(lastBooking.link); e.currentTarget.textContent = 'Link copiado ✓'; }
  catch { prompt('Copie seu link de cancelamento:', lastBooking.link); }
});

// "Seus horários" marcados neste aparelho
function renderMine() {
  const list = mine.list().sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  const box = $('#mine');
  box.hidden = !list.length;
  $('#mine-list').innerHTML = list.map((b) => {
    const d = new Date(b.starts_at);
    const when = d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Sao_Paulo' })
      + ' · ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    return `<li class="list__row"><span><b>${esc(b.service)}</b><br><small class="muted">${esc(when)} · ${esc(b.barber)}</small></span>
      <a class="btn btn--ghost btn--sm" href="/cancelar/#${esc(b.t)}">Cancelar</a></li>`;
  }).join('');
}
renderMine();

// Botões "Agendar"
document.addEventListener('click', (e) => {
  const b = e.target.closest('.js-book');
  if (!b) return;
  if (!state.services.length) return;
  const base = state.services.find((s) => s.name === 'Corte');
  if (b.dataset.next !== undefined && b.dataset.day) {
    openSheet({ service: base.id, day: b.dataset.day, slot: +b.dataset.slot });
  } else {
    openSheet({ barber: b.dataset.barber ? +b.dataset.barber : null });
  }
});

// ---------- Início ----------
try {
  await load();
  renderServices();
  renderStatus();
  await loadBusy(true);
  renderNext();
  setInterval(() => { renderStatus(); loadBusy().then(renderNext).catch(() => {}); }, 60000);
} catch (e) {
  $('#service-list').innerHTML = '<li class="list__row">Não foi possível carregar os serviços agora. Chame no WhatsApp: (31) 99968-4127.</li>';
  $('.js-next').textContent = 'Indisponível';
}
