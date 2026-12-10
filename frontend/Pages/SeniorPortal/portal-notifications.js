(function () {
  'use strict';

  const api = window.ArkheionAPI;
  const userArea = document.querySelector('.portal-user');
  if (!api || !userArea) return;

  const allowedTargets = new Set(['portal-records.html', 'portal-services.html']);
  let notifications = [];
  let open = false;

  const style = document.createElement('style');
  style.textContent = `
    .senior-notification-wrap { position:relative; margin-left:8px; }
    .senior-notification-button { position:relative; width:38px; height:38px; display:grid; place-items:center; border:1px solid rgba(255,255,255,.28); border-radius:9px; background:transparent; color:var(--white); cursor:pointer; font-size:18px; }
    .senior-notification-count { position:absolute; top:-5px; right:-5px; min-width:17px; height:17px; padding:0 4px; border-radius:999px; display:grid; place-items:center; background:#b42318; color:#fff; font-size:10px; font-weight:700; }
    .senior-notification-panel { position:absolute; z-index:100; top:46px; right:0; width:min(360px, calc(100vw - 24px)); max-height:420px; overflow:auto; border:1px solid var(--gray-200); border-radius:12px; background:#fff; color:var(--gray-900); box-shadow:0 12px 32px rgba(0,0,0,.18); }
    .senior-notification-head { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:13px 15px; border-bottom:1px solid var(--gray-200); font-weight:600; }
    .senior-notification-read-all { border:0; background:none; color:var(--navy-light); font:inherit; font-size:12px; cursor:pointer; }
    .senior-notification-item { display:block; width:100%; padding:13px 15px; border:0; border-bottom:1px solid var(--gray-100); background:#fff; color:inherit; text-align:left; cursor:pointer; }
    .senior-notification-item:hover { background:var(--gray-100); }
    .senior-notification-item.unread { background:#effaf7; }
    .senior-notification-title { margin-bottom:4px; font-size:13px; font-weight:600; }
    .senior-notification-message { font-size:12px; line-height:1.5; color:var(--gray-600); white-space:normal; }
    .senior-notification-date { margin-top:6px; font-size:11px; color:var(--gray-400); }
    .senior-notification-empty { padding:20px 15px; color:var(--gray-500); font-size:13px; text-align:center; }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'senior-notification-wrap';
  wrap.innerHTML = `
    <button type="button" class="senior-notification-button" aria-label="Notifications" aria-expanded="false" title="Notifications">
      <i class="ti ti-bell" aria-hidden="true"></i><span class="senior-notification-count" hidden></span>
    </button>
    <section class="senior-notification-panel" aria-label="Notifications" hidden>
      <div class="senior-notification-head"><span>Notifications</span><button type="button" class="senior-notification-read-all">Mark all read</button></div>
      <div class="senior-notification-list" aria-live="polite"></div>
    </section>`;
  const logout = userArea.querySelector('button');
  userArea.insertBefore(wrap, logout || null);

  const button = wrap.querySelector('.senior-notification-button');
  const panel = wrap.querySelector('.senior-notification-panel');
  const count = wrap.querySelector('.senior-notification-count');
  const list = wrap.querySelector('.senior-notification-list');

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[char]);
  }

  function relativeDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function render() {
    const unread = notifications.filter((item) => !item.read_at).length;
    count.hidden = unread === 0;
    count.textContent = unread > 99 ? '99+' : String(unread);
    wrap.querySelector('.senior-notification-read-all').hidden = unread === 0;
    if (!notifications.length) {
      list.innerHTML = '<div class="senior-notification-empty">Wala pay notification.</div>';
      return;
    }
    list.innerHTML = notifications.map((item) => `
      <button type="button" class="senior-notification-item ${item.read_at ? '' : 'unread'}" data-id="${Number(item.id)}" data-target="${allowedTargets.has(item.target) ? item.target : ''}">
        <div class="senior-notification-title">${escapeHtml(item.title)}</div>
        <div class="senior-notification-message">${escapeHtml(item.message)}</div>
        <div class="senior-notification-date">${escapeHtml(relativeDate(item.created_at))}</div>
      </button>`).join('');
  }

  async function refresh() {
    const result = await api.get('/api/my/notifications/');
    notifications = Array.isArray(result.results) ? result.results : [];
    render();
  }

  async function markRead(id) {
    const item = notifications.find((entry) => entry.id === id);
    if (!item || item.read_at) return;
    const saved = await api.request(`/api/my/notifications/${id}/read/`, { method: 'PATCH' });
    notifications = notifications.map((entry) => entry.id === id ? saved : entry);
    render();
  }

  button.addEventListener('click', async () => {
    open = !open;
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    if (open) {
      try { await refresh(); }
      catch (_) { list.innerHTML = '<div class="senior-notification-empty">Dili makuha ang notifications. Palihug sulayi pag-usab.</div>'; }
    }
  });

  list.addEventListener('click', async (event) => {
    const item = event.target.closest('.senior-notification-item');
    if (!item) return;
    try { await markRead(Number(item.dataset.id)); } catch (_) { /* Keep the item visible if saving read state fails. */ }
    const target = item.dataset.target;
    if (allowedTargets.has(target)) window.location.href = target;
  });

  wrap.querySelector('.senior-notification-read-all').addEventListener('click', async () => {
    try {
      await api.post('/api/my/notifications/', { action: 'read_all' });
      const now = new Date().toISOString();
      notifications = notifications.map((item) => ({ ...item, read_at: item.read_at || now }));
      render();
    } catch (_) {
      list.insertAdjacentHTML('afterbegin', '<div class="senior-notification-empty">Wala na-save ang status. Sulayi pag-usab.</div>');
    }
  });

  document.addEventListener('click', (event) => {
    if (!wrap.contains(event.target) && open) {
      open = false;
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }
  });

  api.getCurrentUser().then((user) => {
    if (user.role !== 'senior' || !user.senior_citizen || !user.senior_citizen.id) {
      wrap.remove();
      style.remove();
      return;
    }
    refresh().catch(() => {});
    window.setInterval(() => {
      if (!document.hidden) refresh().catch(() => {});
    }, 60000);
  }).catch(() => {
    wrap.remove();
    style.remove();
  });
})();
