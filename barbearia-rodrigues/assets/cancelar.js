import { getMyBooking, cancelBooking, friendly, mine, waLink } from './api.js';

const box = document.getElementById('box');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDay = (iso) => new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' });
const fmtTime = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

// O código fica depois do "#": não vai para o servidor do site nem aparece em logs
const token = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase();

const summary = (b) => `<div class="summary">${[
  ['Serviço', b.service_name], ['Profissional', b.barber_name], ['Dia', fmtDay(b.starts_at)], ['Horário', fmtTime(b.starts_at)],
].map(([k, v]) => `<div class="list__row"><span>${k}</span><span>${esc(v)}</span></div>`).join('')}</div>`;

function showError(msg) {
  box.innerHTML = `<span class="tag tag--no">Não encontrado</span>
    <h1>Link inválido</h1>
    <p>${esc(msg)}</p>
    <a class="btn btn--ink btn--lg btn--block" href="/">Ir para o site</a>
    <a class="btn btn--ghost btn--lg btn--block" href="${waLink('Olá! Preciso de ajuda para cancelar meu horário.')}" target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a>`;
}

function showDone(b) {
  mine.remove(token);
  box.innerHTML = `<span class="tag">Cancelado</span>
    <h1>Horário cancelado</h1>
    <p>Pronto, ${esc(b.customer_name)}. A vaga já está livre na agenda para outra pessoa.</p>
    ${summary(b)}
    <a class="btn btn--ink btn--lg btn--block" href="/">Marcar outro horário</a>`;
}

function showBooking(b) {
  if (b.status === 'cancelled') return showDone(b);
  if (!b.can_cancel) {
    box.innerHTML = `<span class="tag">Encerrado</span>
      <h1>Esse horário já passou</h1>
      <p>Não é possível cancelar um horário que já começou ou foi concluído.</p>
      ${summary(b)}
      <a class="btn btn--ink btn--lg btn--block" href="/">Marcar novo horário</a>`;
    return;
  }
  box.innerHTML = `<span class="tag tag--ok">Confirmado</span>
    <h1>Olá, ${esc(b.customer_name)}</h1>
    <p>Este é o seu horário. Se não puder ir, cancele abaixo: a vaga fica livre na hora.</p>
    ${summary(b)}
    <button class="btn btn--danger btn--lg btn--block" type="button" id="cancel">Cancelar meu horário</button>
    <a class="btn btn--ghost btn--lg btn--block" href="/">Manter horário</a>
    <p class="form__error" id="err" role="alert"></p>`;

  const btn = document.getElementById('cancel');
  let armed = false;
  btn.addEventListener('click', async () => {
    if (!armed) { armed = true; btn.textContent = 'Toque de novo para confirmar'; return; }
    btn.disabled = true; btn.textContent = 'Cancelando…';
    try {
      await cancelBooking(token);
      showDone({ ...b, status: 'cancelled' });
    } catch (e) {
      document.getElementById('err').textContent = friendly(e);
      btn.disabled = false; btn.textContent = 'Cancelar meu horário'; armed = false;
    }
  });
}

if (!/^[0-9a-f]{48}$/.test(token)) {
  // Sem código: mostra os horários marcados neste aparelho, se houver
  const list = mine.list();
  if (list.length) {
    box.innerHTML = `<h1>Seus horários</h1><p>Escolha qual deseja cancelar.</p>
      <ul class="list">${list.map((x) => `<li class="list__row" style="justify-content:space-between"><span><b>${esc(x.service)}</b><br><small class="muted">${esc(fmtDay(x.starts_at))} · ${esc(fmtTime(x.starts_at))}</small></span>
      <a class="btn btn--ghost btn--sm" href="#${esc(x.t)}">Abrir</a></li>`).join('')}</ul>`;
    addEventListener('hashchange', () => location.reload());
  } else {
    showError('Use o link de cancelamento que apareceu quando você marcou o horário.');
  }
} else {
  try {
    const b = await getMyBooking(token);
    if (!b) showError('Não encontramos um horário com este link.');
    else showBooking(b);
  } catch (e) {
    showError(friendly(e));
  }
}
