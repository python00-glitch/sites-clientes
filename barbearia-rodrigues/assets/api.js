import { SUPABASE_URL, SUPABASE_KEY, TZ, SLOT_MIN, WHATSAPP } from './config.js';

const base = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };

async function call(path, { method = 'GET', body, token, headers = {} } = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: { ...base, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error((data && (data.message || data.msg || data.error_description)) || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---------- Público ----------
export const getServices = () => call('/rest/v1/services?select=id,name,category,price_cents,duration_min&order=sort');
export const getBarbers = () => call('/rest/v1/barbers?select=id,name,role&order=sort');
export const getHours = () => call('/rest/v1/opening_hours?select=weekday,opens,closes&order=weekday,opens');
export const getBusy = (from, to) => call('/rest/v1/rpc/get_busy', { method: 'POST', body: { p_from: from.toISOString(), p_to: to.toISOString() } });
export const createBooking = ({ barber, service, start, name, phone }) =>
  call('/rest/v1/rpc/create_booking', {
    method: 'POST',
    body: { p_barber: barber, p_service: service, p_start: start.toISOString(), p_name: name, p_phone: phone },
  }).then((rows) => rows[0]);

// Cancelamento pelo próprio cliente (código secreto só ele recebe)
export const getMyBooking = (token) =>
  call('/rest/v1/rpc/get_my_booking', { method: 'POST', body: { p_token: token } }).then((r) => r[0] || null);
export const cancelBooking = (token) =>
  call('/rest/v1/rpc/cancel_booking', { method: 'POST', body: { p_token: token } }).then((r) => r[0]);
export const cancelUrl = (token) => `${location.origin}/cancelar/#${token}`;

// Horários marcados neste aparelho
const MINE = 'rb-meus-horarios';
export const mine = {
  list() {
    try { return (JSON.parse(localStorage.getItem(MINE)) || []).filter((b) => new Date(b.starts_at) > new Date()); } catch { return []; }
  },
  add(b) { localStorage.setItem(MINE, JSON.stringify([...mine.list().filter((x) => x.t !== b.t), b])); },
  remove(t) { localStorage.setItem(MINE, JSON.stringify(mine.list().filter((x) => x.t !== t))); },
};

export const ERRORS = {
  codigo_invalido: 'Link de cancelamento inválido. Confira se copiou o link completo.',
  nao_cancelavel: 'Esse horário já passou ou não pode mais ser cancelado pelo site.',
  horario_ocupado: 'Esse horário acabou de ser reservado. Escolha outro, por favor.',
  fora_do_expediente: 'Esse horário está fora do expediente para a duração do serviço.',
  data_fora_do_prazo: 'Escolha um horário a partir de 15 minutos de agora e em até 30 dias.',
  telefone_invalido: 'Confira o número de WhatsApp com DDD.',
  nome_invalido: 'Digite seu nome (2 a 60 letras).',
  limite_de_reservas: 'Você já tem 3 horários marcados. Fale com a barbearia pelo WhatsApp.',
  servico_invalido: 'Serviço indisponível no momento.',
  horario_invalido: 'Horário inválido.',
};
export const friendly = (e) => ERRORS[e?.message] || 'Não foi possível concluir agora. Tente de novo ou chame no WhatsApp.';

// ---------- Datas no fuso de Brasília ----------
const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
});
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export function zoned(date = new Date()) {
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour, mm: +p.minute, wd: WD[p.weekday], key: `${p.year}-${p.month}-${p.day}` };
}
// Brasília não tem horário de verão desde 2019: UTC-3 fixo
export const atLocal = (key, hhmm) => new Date(`${key}T${hhmm}:00-03:00`);
export const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00-03:00`);
  d.setUTCDate(d.getUTCDate() + n);
  return zoned(d).key;
};
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const fmtMin = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
export const money = (c) => (c == null ? 'Consultar' : (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
export const dur = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);

// Horários livres de um dia (por barbeiro). busy: [{barber_id, starts_at, ends_at}]
export function freeSlots({ key, hours, busy, barbers, duration, barberId = null, now = new Date() }) {
  const wd = new Date(`${key}T12:00:00-03:00`).getUTCDay();
  const windows = hours.filter((h) => h.weekday === wd);
  const ids = barberId ? [barberId] : barbers.map((b) => b.id);
  const minStart = now.getTime() + 15 * 60000;
  const out = [];
  for (const w of windows) {
    const o = toMin(w.opens.slice(0, 5));
    const c = toMin(w.closes.slice(0, 5));
    for (let t = o; t + duration <= c; t += SLOT_MIN) {
      const s = atLocal(key, fmtMin(t)).getTime();
      const e = s + duration * 60000;
      if (s < minStart) continue;
      const freeFor = ids.filter((id) => !busy.some((b) =>
        (b.barber_id == null || b.barber_id === id) && new Date(b.starts_at).getTime() < e && new Date(b.ends_at).getTime() > s));
      if (freeFor.length) out.push({ min: t, label: fmtMin(t), start: new Date(s), barbers: freeFor });
    }
  }
  return out;
}

export const waLink = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
