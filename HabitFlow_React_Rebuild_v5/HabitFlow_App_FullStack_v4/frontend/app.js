(() => {
'use strict';
/* ============ helpers ============ */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => keyOf(new Date());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
const initials = n => (String(n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('') || '?').toUpperCase();
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const P = { // inline SVG icon paths (stroke icons, 24x24)
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  archive: '<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M10 12h4"/>',
  note: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
  restore: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'
};
const ic = (n, extra = '') => `<svg class="ic ${extra}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

const CATEGORIES = ['Wellness', 'Fitness', 'Learning', 'Personal', 'Productivity', 'Mindfulness', 'Finance', 'Creative', 'Social'];
const ICON_GROUPS = {
  Health: ['💧', '🏃', '🧘', '💤', '🥗', '🍎', '🚴', '🏋️', '🚶', '🦷', '🩺', '🧴'],
  Mind: ['📚', '✍️', '🧠', '🎯', '🎓', '📖', '🧩', '🗣️', '🔬', '🌐'],
  Work: ['💻', '📅', '📧', '💼', '🗂️', '⏱️', '📝', '📞'],
  Creative: ['🎨', '🎵', '🎸', '📷', '🎬', '✂️', '🎹', '🪡'],
  Life: ['🌱', '🧹', '🐶', '💰', '🙏', '☀️', '🌙', '📵', '🚿', '🍳', '🪴', '🛏️']
};
const COLORS = ['#7561ee', '#e5566a', '#ff8a5b', '#f2b134', '#25b37a', '#1fa8c9', '#3d7be8', '#c45bd9', '#e86aa5', '#6b7a90'];
const MOODS = ['😞', '🙁', '😐', '🙂', '😄'];
const QUOTES = ['Small steps every day beat big leaps once in a while.', 'You do not rise to your goals, you fall to your systems.', 'Never miss twice. One slip is an accident, two is the start of a new habit.', 'Motivation gets you started. Habit keeps you going.', 'Progress, not perfection.', 'Make it easy, make it obvious, make it yours.', 'Today is a good day to keep your streak alive.'];
const NAV = [['dashboard', '🏠', 'Dashboard'], ['habits', '✅', 'Habits'], ['progress', '📈', 'Progress'], ['achievements', '🏆', 'Badges'], ['reminders', '⏰', 'Reminders'], ['profile', '👤', 'Profile']];
const DAYS = HF.lang === 'ta' ? HF.wd : ['S', 'M', 'T', 'W', 'T', 'F', 'S'], DAY_NAMES = HF.wd;

/* ============ state ============ */
const state = { user: null, habits: [], stats: null, reminders: [], page: 'dashboard', filter: 'All', search: '', showArchived: false, authMode: 'login', today: todayKey() };
let renderToken = 0;
const fired = new Set();

/* ============ API ============ */
let csrfToken = null;
async function fetchCsrf() { try { const r = await fetch('/api/csrf', { credentials: 'same-origin' }); csrfToken = (await r.json()).csrfToken; } catch (_) { /* retried on demand */ } }
async function api(path, opts = {}, retry = true) {
  const method = (opts.method || 'GET').toUpperCase();
  const headers = { 'Content-Type': 'application/json', ...(method !== 'GET' && csrfToken ? { 'X-CSRF-Token': csrfToken } : {}) };
  const res = await fetch('/api' + path, { credentials: 'same-origin', ...opts, headers });
  let data = {}; try { data = await res.json(); } catch (_) { /* non-JSON */ }
  if (res.status === 403 && data.code === 'CSRF_INVALID' && retry) { await fetchCsrf(); return api(path, opts, false); }
  if (data.csrfToken) csrfToken = data.csrfToken;
  if (!res.ok) { const e = new Error(HF.tr(data.message || 'Request failed')); e.status = res.status; e.code = data.code; throw e; }
  return data;
}
const send = (method, path, body) => api(path, { method, body: JSON.stringify(body || {}) });

/* ============ toasts, confetti, modal ============ */
function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
  $('toasts').appendChild(t); setTimeout(() => t.remove(), 3800);
}
function confetti() {
  const box = $('confetti'), cols = ['#7561ee', '#ff8a5b', '#f2b134', '#25b37a', '#e86aa5', '#1fa8c9'];
  for (let i = 0; i < 36; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % cols.length];
    p.style.animationDelay = Math.random() * .4 + 's'; p.style.animationDuration = 1.4 + Math.random() * 1 + 's';
    box.appendChild(p); setTimeout(() => p.remove(), 2800);
  }
}
function celebrate(badges) {
  if (!badges || !badges.length) return;
  badges.forEach(b => toast(`${b.icon} Badge unlocked: ${b.title}!`, 'badge-toast')); confetti();
}
let lastFocus = null;
function openModal(title, body, { wide = false } = {}) {
  closeModal(); lastFocus = document.activeElement;
  $('modalRoot').innerHTML = `<div class="overlay" data-action="overlay"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn small" data-action="close-modal" aria-label="Close">${ic('x')}</button></div>${body}</div></div>`;
  const f = $('modalRoot').querySelector('input:not([type=hidden]),textarea,select,button.btn'); if (f) f.focus();
}
function closeModal() { $('modalRoot').innerHTML = ''; if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (_) { /* gone */ } } lastFocus = null; }
function confirmDialog(message, okLabel = 'Delete') {
  return new Promise(resolve => {
    openModal('Are you sure?', `<p class="muted" style="margin-bottom:18px">${esc(message)}</p><div class="modal-actions"><button class="btn" data-action="confirm-no">Cancel</button><button class="btn danger" data-action="confirm-yes">${esc(okLabel)}</button></div>`);
    const root = $('modalRoot'), done = v => { root.removeEventListener('click', h, true); resolve(v); };
    const h = e => { const a = e.target.closest('[data-action]'); if (!a) return; const act = a.dataset.action;
      if (act === 'confirm-yes') { done(true); closeModal(); } else if (act === 'confirm-no') { done(false); closeModal(); } else if (['close-modal', 'overlay'].includes(act) && (act !== 'overlay' || e.target === a)) { done(false); } };
    root.addEventListener('click', h, true);
  });
}

/* ============ theme ============ */
function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem('hf-theme', t); } catch (_) { /* private mode */ } const b = $('themeBtn'); if (b) b.innerHTML = ic(t === 'dark' ? 'sun' : 'moon'); }
function initTheme() { let t = 'light'; try { t = localStorage.getItem('hf-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch (_) { /* ignore */ } applyTheme(t); }
async function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; applyTheme(next);
  if (state.user) { try { await send('PATCH', '/profile/theme', { theme: next }); } catch (_) { /* local only */ } }
}

/* ============ auth ============ */
function setAuthMode(mode) {
  state.authMode = mode; const reg = mode === 'register';
  document.querySelectorAll('[data-action=auth-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  $('nameField').classList.toggle('hidden', !reg);
  $('authTitle').textContent = reg ? 'Create your account' : 'Welcome back';
  $('authSub').textContent = reg ? 'Start building habits that stick.' : 'Log in to continue your streak.';
  $('authSubmit').textContent = reg ? 'Create account' : 'Log in';
  $('authPassword').autocomplete = reg ? 'new-password' : 'current-password'; $('authError').textContent = '';
}
async function submitAuth(e) {
  e.preventDefault(); const err = $('authError'); err.textContent = '';
  const email = $('authEmail').value.trim(), password = $('authPassword').value, reg = state.authMode === 'register';
  if (!email || !password) { err.textContent = HF.tr('Please fill in all fields.'); return; }
  const btn = $('authSubmit'); btn.disabled = true;
  try {
    const data = reg ? await send('POST', '/auth/register', { name: $('authName').value, email, password, language: HF.lang, timezone: tzName() }) : await send('POST', '/auth/login', { email, password });
    $('authForm').reset();
    if (data.verificationRequired) { if (state.user && state.user.isGuest) { $('auth').classList.add('hidden'); $('app').classList.remove('hidden'); toast('Account details saved. Verify your email to finish upgrading; your guest session and progress remain available.'); } else { setAuthMode('login'); toast('Account created. Check your email and click the verification link, then log in.'); } return; }
    await startApp(data.user);
    if (reg) toast('Welcome to HabitFlow! 🎉');
  } catch (ex) {
    err.textContent = ex.message;
    if (ex.code === 'EMAIL_NOT_VERIFIED') { const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'link-btn'; b2.dataset.action = 'resend-verify-login'; b2.textContent = HF.tr('Resend email'); err.append(' ', b2); }
  } finally { btn.disabled = false; }
}
async function logout() {
  try { await send('POST', '/auth/logout'); } catch (_) { /* already out */ }
  await fetchCsrf();
  state.user = null; state.habits = []; state.stats = null; state.reminders = []; showAuth();
}
function showAuth() { $('app').classList.add('hidden'); $('auth').classList.remove('hidden'); setAuthMode('login'); }
async function continueAsGuest() {
  const btn = $('guestBtn'); btn.disabled = true;
  try {
    const data = await send('POST', '/auth/guest', { language: HF.lang, timezone: tzName() });
    await startApp(data.user);
    toast('You are exploring HabitFlow as a guest. Save your progress by creating an account.');
  } catch (ex) { $('authError').textContent = ex.message; }
  finally { btn.disabled = false; }
}
function saveProgress() {
  if (!state.user || !state.user.isGuest) return;
  $('app').classList.add('hidden'); $('auth').classList.remove('hidden');
  setAuthMode('register');
  $('authTitle').textContent = 'Save your progress';
  $('authSub').textContent = 'Create an account to keep your habits on this device and sign in later.';
  $('authName').value = 'Guest';
  $('authName').focus();
}

/* ============ app shell ============ */
async function startApp(user) {
  state.user = user; if (user.theme) applyTheme(user.theme);
  $('auth').classList.add('hidden'); $('app').classList.remove('hidden');
  $('sideNav').innerHTML = NAV.map(([id, e, l]) => `<button class="nav-link" data-action="goto" data-page="${id}"><span class="nav-emoji">${e}</span>${l}</button>`).join('');
  $('bottomNav').innerHTML = NAV.map(([id, e, l]) => `<button class="bn" data-action="goto" data-page="${id}"><span>${e}</span>${l}</button>`).join('');
  $('addTop').innerHTML = `${ic('plus')}<span>New habit</span>`; $('saveProgressBtn').hidden = !user.isGuest; applyTheme(document.documentElement.getAttribute('data-theme'));
  renderUser();
  state.page = NAV.some(n => n[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
  await refresh(); loadReminders(); afterLogin();
}
function renderUser() {
  const u = state.user; if (!u) return;
  $('sideAvatar').textContent = initials(u.name); $('sideName').textContent = u.name; $('sideEmail').textContent = u.isGuest ? 'Guest session' : u.email;
}
async function refresh() {
  state.today = todayKey();
  try {
    const [h, s] = await Promise.all([api('/habits?today=' + state.today), api('/stats/summary?today=' + state.today)]);
    state.habits = h.habits; state.stats = s;
  } catch (ex) { if (ex.status === 401) return showAuth(); toast(ex.message, 'error'); }
  const streak = state.stats ? state.stats.longestCurrentStreak : 0;
  $('sideStreak').textContent = `🔥 ${plural(streak, 'day')} streak`;
  renderView();
}
function navigate(page) {
  state.page = page; if (location.hash.slice(1) !== page) history.replaceState(null, '', '#' + page);
  window.scrollTo({ top: 0 }); renderView();
}
function setHeader() {
  const nav = NAV.find(n => n[0] === state.page) || NAV[0];
  $('pageTitle').textContent = nav[2] === 'Badges' ? 'Achievements' : nav[2];
  $('pageDate').textContent = new Date().toLocaleDateString(HF.locale, { weekday: 'long', month: 'long', day: 'numeric' });
  document.querySelectorAll('.nav-link,.bn').forEach(b => b.classList.toggle('active', b.dataset.page === state.page));
}
function skeleton() { return '<div class="stack"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>'; }
async function renderView() {
  if (!state.user) return; const token = ++renderToken; setHeader();
  const view = $('view'), pages = { dashboard: viewDashboard, habits: viewHabits, progress: viewProgress, achievements: viewAchievements, reminders: viewReminders, profile: viewProfile };
  try { const html = await (pages[state.page] || viewDashboard)(); if (token === renderToken) { view.innerHTML = html; afterRender(); } }
  catch (ex) { if (token === renderToken) view.innerHTML = `<div class="card empty"><div class="e-ic">⚠️</div><b>Could not load this page</b><span>${esc(ex.message)}</span></div>`; }
}
function afterRender() {
  const f = $('habitSearch'); if (f) f.value = state.search;
  const rt = $('remTime'); if (rt && !rt.value) rt.value = '08:00';
}

/* ============ view pieces ============ */
const isDone = h => h.completedDates.includes(state.today);
const empty = (e, t, d, btn = true) => `<div class="empty"><div class="e-ic">${e}</div><b>${t}</b><span>${d}</span>${btn ? `<button class="btn primary" data-action="add-habit">${ic('plus')} Add a habit</button>` : ''}</div>`;
function habitRow(h) {
  const done = isDone(h);
  return `<div class="habit-row ${done ? 'done' : ''}" style="--hc:${esc(h.color)}">
    <button class="check" data-action="toggle" data-id="${h._id}" aria-pressed="${done}" aria-label="${done ? 'Mark not done' : 'Mark done'}: ${esc(h.title)}">${ic('check')}</button>
    <div class="h-icon">${esc(h.icon)}</div>
    <div class="h-main"><span class="h-title">${esc(h.title)}</span><span class="h-sub">${esc(h.category)}${h.streak ? ` · <span class="flame">🔥 ${h.streak}</span>` : ''}</span></div>
    ${done ? `<button class="icon-btn small" data-action="note" data-id="${h._id}" aria-label="Add a note">${ic('note')}</button>` : ''}
  </div>`;
}
function habitCard(h) {
  const done = isDone(h), dots = [];
  for (let i = 6; i >= 0; i--) { const k = addDays(state.today, -i); dots.push(`<span class="dot ${h.completedDates.includes(k) ? 'on' : ''} ${i === 0 ? 'today' : ''}" title="${k}">${DAY_NAMES[parseKey(k).getDay()][0]}</span>`); }
  return `<article class="habit-card ${done ? 'done' : ''} ${h.archived ? 'archived' : ''}" style="--hc:${esc(h.color)}">
    <div class="hc-top"><div class="h-icon">${esc(h.icon)}</div><div class="h-main"><span class="h-title">${esc(h.title)}</span><span class="h-sub">${esc(h.category)}</span></div>
      ${h.archived ? '' : `<button class="check" data-action="toggle" data-id="${h._id}" aria-pressed="${done}" aria-label="${done ? 'Mark not done' : 'Mark done'}: ${esc(h.title)}">${ic('check')}</button>`}</div>
    <p class="hc-desc">${esc(h.description)}</p>
    <div class="dots">${dots.join('')}</div>
    <div class="hc-foot"><span class="pill">🔥 ${h.streak} · 🏅 ${h.bestStreak} · ${h.rate30}%</span>
      <div class="hc-actions">
        <button class="icon-btn small" data-action="edit" data-id="${h._id}" aria-label="Edit ${esc(h.title)}">${ic('edit')}</button>
        <button class="icon-btn small" data-action="${h.archived ? 'unarchive' : 'archive'}" data-id="${h._id}" aria-label="${h.archived ? 'Restore' : 'Archive'} ${esc(h.title)}">${ic(h.archived ? 'restore' : 'archive')}</button>
        <button class="icon-btn small danger" data-action="delete" data-id="${h._id}" aria-label="Delete ${esc(h.title)}">${ic('trash')}</button>
      </div></div></article>`;
}
function habitCards() {
  const q = state.search.trim().toLowerCase();
  const list = state.habits.filter(h => (state.showArchived ? h.archived : !h.archived) && (state.filter === 'All' || h.category === state.filter) && (!q || h.title.toLowerCase().includes(q) || h.category.toLowerCase().includes(q)));
  if (!list.length) return state.habits.length ? empty('🔎', 'No habits found', 'Try another search or filter.', false) : empty('🌱', 'Your first habit starts here', 'Add one small thing you want to do every day.');
  return `<div class="habit-grid">${list.map(habitCard).join('')}</div>`;
}

/* ============ pages ============ */
async function viewDashboard() {
  const s = state.stats, name = (state.user.name || '').split(' ')[0], hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const C = 2 * Math.PI * 54, off = C * (1 - s.today.percent / 100);
  const active = state.habits.filter(h => !h.archived), pending = active.filter(h => !isDone(h)).length;
  const sub = !active.length ? 'Add your first habit to get started.' : pending ? `${plural(pending, 'habit')} left today. You can do it!` : 'All done for today. Fantastic work! 🎉';
  let notes = []; try { notes = (await api('/logs/recent')).logs; } catch (_) { /* optional */ }
  const quote = QUOTES[new Date().getDate() % QUOTES.length];
  return `<div class="stack">
  <section class="hero-card"><div><p class="eyebrow">${esc(sub)}</p><h2>${greet}, ${esc(name)} 👋</h2><p class="quote">“${esc(quote)}”</p></div>
    <div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle class="track" cx="66" cy="66" r="54"/><circle class="bar" cx="66" cy="66" r="54" stroke-dasharray="${C}" stroke-dashoffset="${off}"/></svg>
    <div class="ring-label"><b>${s.today.percent}%</b><small>${s.today.done}/${s.today.total} done</small></div></div></section>
  <section class="stats-grid">
    <div class="card stat"><span class="stat-ic">🎯</span><div><b>${s.activeHabits}</b><small>Active habits</small></div></div>
    <div class="card stat"><span class="stat-ic">🔥</span><div><b>${s.longestCurrentStreak}</b><small>Current streak</small></div></div>
    <div class="card stat"><span class="stat-ic">✅</span><div><b>${s.totalCheckins}</b><small>Total check-ins</small></div></div>
    <div class="card stat"><span class="stat-ic">${s.averageMood ? MOODS[Math.round(s.averageMood) - 1] : '🙂'}</span><div><b>${s.averageMood ?? '–'}</b><small>Avg mood (30d)</small></div></div>
  </section>
  <section class="two-col">
    <div class="card"><div class="card-head"><h3>Today's habits</h3><button class="link-btn" data-action="goto" data-page="habits">View all →</button></div>
      <div class="habit-list">${active.length ? active.slice(0, 8).map(habitRow).join('') : empty('🌱', 'Your first habit starts here', 'Add one small thing you want to do every day.')}</div></div>
    <div class="card"><div class="card-head"><h3>📝 Recent notes</h3></div>
      ${notes.length ? notes.map(n => `<div class="note-item"><small>${esc(n.habit.icon)} ${esc(n.habit.title)} · ${esc(n.date)} ${MOODS[n.mood - 1] || ''}</small><p>${esc(n.note)}</p></div>`).join('') : empty('📝', 'No notes yet', 'Tick a habit, then tap the note icon to journal how it went.', false)}</div>
  </section></div>`;
}
async function viewHabits() {
  const cats = ['All', ...new Set(state.habits.map(h => h.category))];
  return `<div class="toolbar"><label class="search">${ic('search')}<input id="habitSearch" type="search" placeholder="Search habits…" aria-label="Search habits"></label>
    <label class="switch"><input type="checkbox" id="showArchived" ${state.showArchived ? 'checked' : ''}> Show archived</label></div>
    <div class="chips" style="margin-bottom:16px" id="catChips">${cats.map(c => `<button class="chip ${state.filter === c ? 'active' : ''}" data-action="filter" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div id="habitCards">${habitCards()}</div>`;
}
async function viewProgress() {
  const s = state.stats, max = Math.max(1, ...s.week.map(d => d.count));
  const bars = s.week.map(d => `<div class="day-col ${d.date === state.today ? 'today' : ''}"><div class="day-bar-wrap"><div class="day-bar" style="height:${d.count ? Math.max(8, d.count / max * 100) : 3}%"></div></div><b>${d.count}</b><small>${DAY_NAMES[parseKey(d.date).getDay()]}</small></div>`).join('');
  const start = addDays(state.today, -139), pad0 = parseKey(start).getDay(), peak = Math.max(1, ...Object.values(s.heatmap)); let cells = '<span class="cell none"></span>'.repeat(pad0);
  for (let i = 0; i < 140; i++) { const k = addDays(start, i), c = s.heatmap[k] || 0, lv = c ? Math.min(4, Math.ceil(c / peak * 4)) : 0; cells += `<span class="cell l${lv}" title="${k}: ${plural(c, 'check-in')}"></span>`; }
  const rows = s.perHabit.length ? s.perHabit.map(h => `<div class="rate-row" style="--hc:${esc(h.color)}"><span class="h-icon" style="--hc:${esc(h.color)}">${esc(h.icon)}</span>
    <div><b>${esc(h.title)}</b><div class="meter"><i style="width:${h.rate30}%"></i></div><small class="muted">${h.rate30}% of last 30 days · ${plural(h.total, 'check-in')}</small></div>
    <span class="pill">🔥 ${h.streak} <span class="muted">/ best ${h.best}</span></span></div>`).join('') : empty('📈', 'Your progress will appear here', 'Add habits and check them off to see charts.');
  return `<div class="stack">
    <div class="card"><div class="card-head"><h3>Weekly activity</h3><span class="pill">${plural(s.weekTotal, 'check-in')} this week</span></div><div class="week-chart">${bars}</div></div>
    <div class="card"><div class="card-head"><h3>Last 20 weeks</h3><span class="pill">🏅 Best streak ever: ${s.bestStreakEver}</span></div><div class="heat-wrap"><div class="heatmap" aria-label="Check-in heatmap">${cells}</div></div>
      <div class="legend">Less <span class="cell"></span><span class="cell l1"></span><span class="cell l2"></span><span class="cell l3"></span><span class="cell l4"></span> More</div></div>
    <div class="card"><div class="card-head"><h3>Habit overview</h3></div>${rows}</div></div>`;
}
async function viewAchievements() {
  const { achievements } = await api('/achievements'), got = achievements.filter(a => a.earned).length;
  return `<div class="stack"><div class="card"><div class="card-head"><h3>${got} of ${achievements.length} unlocked</h3></div><div class="meter"><i style="width:${Math.round(got / achievements.length * 100)}%"></i></div></div>
  <div class="badge-grid">${achievements.map(a => `<div class="card badge ${a.earned ? 'earned' : 'locked'}"><div class="b-ic">${a.earned ? a.icon : '🔒'}</div><b>${esc(a.title)}</b><small>${esc(a.description)}</small>${a.earned ? `<span class="pill">Earned ${new Date(a.earnedAt).toLocaleDateString()}</span>` : ''}</div>`).join('')}</div></div>`;
}
async function loadReminders() { try { state.reminders = (await api('/reminders')).reminders; } catch (_) { /* ignore */ } }
async function viewReminders() {
  await loadReminders(); const active = state.habits.filter(h => !h.archived);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const list = state.reminders.length ? state.reminders.map(r => `<div class="row"><span class="h-icon" style="--hc:${esc(r.habit.color)}">${esc(r.habit.icon)}</span>
    <div class="grow"><b>${esc(r.habit.title)}</b><div class="muted">${esc(r.time)} · ${r.days.length === 7 ? 'Every day' : r.days.map(d => DAY_NAMES[d]).join(', ')}</div></div>
    <label class="switch"><input type="checkbox" data-action="rem-toggle" data-id="${r._id}" ${r.enabled ? 'checked' : ''} aria-label="Enabled"> On</label>
    <button class="icon-btn small danger" data-action="rem-delete" data-id="${r._id}" aria-label="Delete reminder">${ic('trash')}</button></div>`).join('') : empty('⏰', 'No reminders yet', 'Add a reminder so you never forget a habit.', false);
  return `<div class="stack"><div class="card"><div class="card-head"><h3>New reminder</h3>
      ${perm === 'default' ? `<button class="btn small" data-action="notify-perm">${ic('bell')} Enable notifications</button>` : perm === 'granted' ? '<span class="pill">🔔 Notifications on</span>' : '<span class="pill">In-app alerts</span>'}</div>
    ${active.length ? `<form data-form="reminder"><div class="form-grid"><label class="field">Habit<select id="remHabit">${active.map(h => `<option value="${h._id}">${esc(h.icon)} ${esc(h.title)}</option>`).join('')}</select></label>
      <label class="field">Time<input id="remTime" type="time" value="08:00" required></label></div>
      <span class="label">Repeat on</span><div class="day-chips" id="remDays" style="margin-bottom:14px">${DAYS.map((d, i) => `<button type="button" class="day-chip active" data-action="day-chip" data-day="${i}" aria-label="${DAY_NAMES[i]}" aria-pressed="true">${d}</button>`).join('')}</div>
      <p class="form-error" id="remError" role="alert"></p><button class="btn primary" type="submit">${ic('plus')} Add reminder</button></form>` : empty('🌱', 'Create a habit first', 'Reminders belong to a habit.')}</div>
    <div class="card"><div class="card-head"><h3>Your reminders</h3></div>${list}<p class="muted" style="margin-top:12px;font-size:.85rem">Reminders alert you while HabitFlow is open in a browser tab.</p></div></div>`;
}
async function viewProfile() {
  const u = state.user, dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return `<div class="stack"><div class="card"><div class="profile-head"><span class="avatar big">${esc(initials(u.name))}</span><div><h2>${esc(u.name)}</h2><p class="muted">${esc(u.email)}</p><p class="muted">Member since ${new Date(u.joinedAt).toLocaleDateString(HF.locale, { year: 'numeric', month: 'long', day: 'numeric' })}</p></div></div></div>
    <div class="two-col"><div class="card"><div class="card-head"><h3>Profile settings</h3></div><form data-form="profile">
      <label class="field">Name<input id="pfName" value="${esc(u.name)}" maxlength="50" required></label>
      <label class="field">Email<input id="pfEmail" type="email" value="${esc(u.email)}" required></label>
      <p class="form-error" id="pfMsg" role="alert"></p><button class="btn primary" type="submit">Save changes</button></form></div>
    <div class="card"><div class="card-head"><h3>Appearance</h3></div><div class="segmented" style="margin-top:0"><button class="seg ${dark ? '' : 'active'}" data-action="set-theme" data-theme="light">${ic('sun')} Light</button><button class="seg ${dark ? 'active' : ''}" data-action="set-theme" data-theme="dark">${ic('moon')} Dark</button></div>
      <div class="card-head" style="margin-top:20px"><h3>Your data</h3></div><a class="btn block" href="/api/export.csv" download>${ic('download')} Export check-ins (CSV)</a></div></div>
    <div class="two-col"><div class="card"><div class="card-head"><h3>Change password</h3></div><form data-form="password">
      <label class="field">Current password<input id="pwCur" type="password" autocomplete="current-password" required></label>
      <label class="field">New password<input id="pwNew" type="password" autocomplete="new-password" minlength="8" placeholder="At least 8 characters" required></label>
      <p class="form-error" id="pwMsg" role="alert"></p><button class="btn primary" type="submit">Update password</button></form></div>
    <div class="card danger-zone"><div class="card-head"><h3>Session & account</h3></div><button class="btn block" data-action="logout" style="margin-bottom:12px">${ic('logout')} Log out</button>
      <button class="btn danger block" data-action="delete-account">${ic('trash')} Delete my account</button></div></div></div>`;
}

/* ============ modals: habit & note ============ */
function habitModal(h = null) {
  const sel = { icon: h ? h.icon : '💧', color: h ? h.color : COLORS[0], category: h ? h.category : 'Wellness' };
  const cats = CATEGORIES.includes(sel.category) ? CATEGORIES : [...CATEGORIES, sel.category];
  openModal(h ? 'Edit habit' : 'Create a habit', `<form data-form="habit" data-id="${h ? h._id : ''}">
    <label class="field">Habit name<input id="hTitle" maxlength="60" placeholder="e.g. Drink 8 glasses of water" value="${esc(h ? h.title : '')}" required></label>
    <label class="field">Description (optional)<input id="hDesc" maxlength="200" placeholder="Why does this matter to you?" value="${esc(h ? h.description : '')}"></label>
    <label class="field">Category<select id="hCat">${cats.map(c => `<option ${c === sel.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <span class="label">Icon</span><div class="icon-groups" id="iconPicker">${Object.entries(ICON_GROUPS).map(([g, l]) => `<div class="icon-group"><small>${g}</small><div class="emoji-row">${l.map(e => `<button type="button" class="emoji ${e === sel.icon ? 'selected' : ''}" data-action="pick-icon" data-v="${e}" aria-label="Icon ${e}">${e}</button>`).join('')}</div></div>`).join('')}</div>
    <span class="label" style="margin-top:14px">Color</span><div class="swatches" id="swatches" style="margin-bottom:16px">${COLORS.map(c => `<button type="button" class="swatch ${c === sel.color ? 'selected' : ''}" style="background:${c}" data-action="pick-color" data-v="${c}" aria-label="Color ${c}"></button>`).join('')}</div>
    <input type="hidden" id="hIcon" value="${esc(sel.icon)}"><input type="hidden" id="hColor" value="${esc(sel.color)}">
    <p class="form-error" id="hErr" role="alert"></p>
    <div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">${h ? 'Save changes' : 'Create habit'}</button></div></form>`);
}
async function noteModal(habit) {
  let log = null; try { log = (await api(`/habits/${habit._id}/logs`)).logs.find(l => l.date === state.today); } catch (_) { /* none */ }
  const mood = log ? log.mood : 4;
  openModal(`${habit.icon} ${habit.title}`, `<form data-form="note" data-id="${habit._id}"><span class="label">How did it feel today?</span>
    <div class="mood-row" id="moods">${MOODS.map((m, i) => `<button type="button" class="mood ${i + 1 === mood ? 'selected' : ''}" data-action="pick-mood" data-v="${i + 1}" aria-label="Mood ${i + 1} of 5">${m}</button>`).join('')}</div>
    <input type="hidden" id="nMood" value="${mood}"><label class="field">Note (optional)<textarea id="nText" maxlength="300" placeholder="Anything worth remembering?">${esc(log ? log.note : '')}</textarea></label>
    <p class="form-error" id="nErr" role="alert"></p><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn primary" type="submit">Save note</button></div></form>`);
}

/* ============ actions ============ */
const habitById = id => state.habits.find(h => h._id === id);
async function toggleHabit(id) {
  try {
    const r = await send('PATCH', `/habits/${id}/toggle`, { date: state.today });
    if (r.completed) { toast(r.habit.streak > 1 ? `Nice! 🔥 ${r.habit.streak}-day streak` : 'Habit completed ✅'); celebrate(r.newBadges); }
    await refresh();
  } catch (ex) { toast(ex.message, 'error'); }
}
const actions = {
  'auth-mode': el => setAuthMode(el.dataset.mode),
  'continue-guest': continueAsGuest,
  'save-progress': saveProgress,
  'toggle-password': () => { const i = $('authPassword'); i.type = i.type === 'password' ? 'text' : 'password'; },
  goto: el => navigate(el.dataset.page),
  theme: toggleTheme,
  'set-theme': el => { applyTheme(el.dataset.theme); if (state.user) send('PATCH', '/profile/theme', { theme: el.dataset.theme }).catch(() => {}); renderView(); },
  logout,
  'add-habit': () => habitModal(),
  edit: el => habitModal(habitById(el.dataset.id)),
  toggle: el => toggleHabit(el.dataset.id),
  note: el => noteModal(habitById(el.dataset.id)),
  archive: async el => { try { await send('PATCH', `/habits/${el.dataset.id}/archive`, { archived: true }); toast('Habit archived'); await refresh(); } catch (e) { toast(e.message, 'error'); } },
  unarchive: async el => { try { await send('PATCH', `/habits/${el.dataset.id}/archive`, { archived: false }); toast('Habit restored'); await refresh(); } catch (e) { toast(e.message, 'error'); } },
  delete: async el => { const h = habitById(el.dataset.id); if (!await confirmDialog(`Delete “${h.title}” and all its history? This cannot be undone.`)) return; try { await api(`/habits/${h._id}`, { method: 'DELETE' }); toast('Habit deleted'); await refresh(); } catch (e) { toast(e.message, 'error'); } },
  filter: el => { state.filter = el.dataset.cat; renderView(); },
  'pick-icon': el => { $('hIcon').value = el.dataset.v; document.querySelectorAll('.emoji').forEach(b => b.classList.toggle('selected', b === el)); },
  'pick-color': el => { $('hColor').value = el.dataset.v; document.querySelectorAll('.swatch').forEach(b => b.classList.toggle('selected', b === el)); },
  'pick-mood': el => { $('nMood').value = el.dataset.v; document.querySelectorAll('.mood').forEach(b => b.classList.toggle('selected', b === el)); },
  'day-chip': el => { const on = !el.classList.contains('active'); el.classList.toggle('active', on); el.setAttribute('aria-pressed', on); },
  'close-modal': closeModal,
  overlay: (el, e) => { if (e.target === el) closeModal(); },
  'notify-perm': async () => { if ('Notification' in window) { await Notification.requestPermission(); renderView(); } },
  'rem-delete': async el => { try { await api(`/reminders/${el.dataset.id}`, { method: 'DELETE' }); toast('Reminder deleted'); renderView(); } catch (e) { toast(e.message, 'error'); } },
  'delete-account': () => openModal('Delete account', `<form data-form="delete-account"><p class="muted" style="margin-bottom:14px">This permanently removes your account, habits, notes, badges and reminders. Enter your password to confirm.</p>
    <label class="field">Password<input id="delPw" type="password" autocomplete="current-password" required></label><p class="form-error" id="delErr" role="alert"></p>
    <div class="modal-actions"><button type="button" class="btn" data-action="close-modal">Cancel</button><button class="btn danger" type="submit">Delete forever</button></div></form>`)
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-action=confirm-yes],[data-action=confirm-no]')) return; // handled by confirmDialog
  const el = e.target.closest('[data-action]'); if (!el) return;
  const fn = actions[el.dataset.action]; if (fn) { if (el.tagName === 'A') return; fn(el, e); }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'showArchived') { state.showArchived = e.target.checked; $('habitCards').innerHTML = habitCards(); }
  if (e.target.dataset.action === 'rem-toggle') { try { await send('PUT', `/reminders/${e.target.dataset.id}`, { enabled: e.target.checked }); await loadReminders(); } catch (ex) { toast(ex.message, 'error'); } }
});
document.addEventListener('input', e => { if (e.target.id === 'habitSearch') { state.search = e.target.value; $('habitCards').innerHTML = habitCards(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('modalRoot').firstChild) { const no = $('modalRoot').querySelector('[data-action=confirm-no]'); if (no) no.click(); else closeModal(); } });

const forms = {
  async habit(f) {
    const id = f.dataset.id, body = { title: $('hTitle').value.trim(), description: $('hDesc').value.trim(), category: $('hCat').value, icon: $('hIcon').value, color: $('hColor').value, today: state.today };
    if (!body.title) { $('hErr').textContent = 'Please enter a habit name.'; return; }
    try { const r = id ? await send('PUT', `/habits/${id}`, body) : await send('POST', '/habits', body); closeModal(); toast(id ? 'Habit updated' : 'New habit added 🌱'); if (!id) celebrate(r.newBadges); await refresh(); }
    catch (ex) { $('hErr').textContent = ex.message; }
  },
  async note(f) {
    try { await send('PUT', `/habits/${f.dataset.id}/log`, { date: state.today, note: $('nText').value, mood: Number($('nMood').value) }); closeModal(); toast('Note saved 📝'); renderView(); refresh(); }
    catch (ex) { $('nErr').textContent = ex.message; }
  },
  async reminder() {
    const days = [...document.querySelectorAll('#remDays .day-chip.active')].map(b => Number(b.dataset.day)); $('remError').textContent = '';
    if (!days.length) { $('remError').textContent = 'Pick at least one day.'; return; }
    try { await send('POST', '/reminders', { habit: $('remHabit').value, time: $('remTime').value, days }); toast('Reminder added ⏰'); renderView(); } catch (ex) { $('remError').textContent = ex.message; }
  },
  async profile() {
    const m = $('pfMsg'); m.className = 'form-error';
    try { const r = await send('PUT', '/profile', { name: $('pfName').value, email: $('pfEmail').value, theme: document.documentElement.getAttribute('data-theme') }); state.user = r.user; renderUser(); m.className = 'form-error form-ok'; m.textContent = 'Profile updated.'; toast('Profile saved'); }
    catch (ex) { m.textContent = ex.message; }
  },
  async password() {
    const m = $('pwMsg'); m.className = 'form-error';
    try { await send('PUT', '/profile/password', { currentPassword: $('pwCur').value, newPassword: $('pwNew').value }); $('pwCur').value = ''; $('pwNew').value = ''; m.className = 'form-error form-ok'; m.textContent = 'Password changed.'; toast('Password updated 🔒'); }
    catch (ex) { m.textContent = ex.message; }
  },
  async 'delete-account'() {
    try { await send('DELETE', '/profile', { password: $('delPw').value }); closeModal(); state.user = null; await fetchCsrf(); showAuth(); toast('Account deleted'); } catch (ex) { $('delErr').textContent = ex.message; }
  }
};
document.addEventListener('submit', e => {
  if (e.target.id === 'authForm') return submitAuth(e);
  const name = e.target.dataset.form; if (name && forms[name]) { e.preventDefault(); forms[name](e.target); }
});
window.addEventListener('hashchange', () => { const p = location.hash.slice(1); if (state.user && p !== state.page && NAV.some(n => n[0] === p)) navigate(p); });

/* ============ reminders loop & midnight rollover ============ */
function tick() {
  if (!state.user) return;
  if (todayKey() !== state.today) { refresh(); return; }
  const now = new Date(), hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  state.reminders.forEach(r => {
    const id = `${r._id}_${state.today}_${hhmm}`; if (!r.enabled || r.time !== hhmm || !r.days.includes(now.getDay()) || fired.has(id)) return;
    const h = habitById(r.habit._id); if (h && isDone(h)) return; fired.add(id);
    const msg = `${r.habit.icon} Time for: ${r.habit.title}`; toast(msg);
    if ('Notification' in window && Notification.permission === 'granted' && !(state.push && state.push.active)) { try { new Notification('HabitFlow', { body: msg }); } catch (_) { /* unsupported */ } }
  });
}
setInterval(tick, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

/* ============ v4 extension: CSRF, verification, reset, AI ideas, push, reports, analytics, backup, language ============ */
function registerSW() { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* needs https or localhost */ }); }
function takeLinkHash() { const m = location.hash.match(/^#(verify|reset)=([0-9a-f]{64})$/); if (!m) return null; history.replaceState(null, '', location.pathname); return { kind: m[1], token: m[2] }; }
const tzName = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (_) { return undefined; } };

function updateBanner() {
  let b = $('verifyBanner'); const u = state.user, show = u && !u.emailVerified && state.svc && state.svc.email.mode !== 'disabled';
  if (!show) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'verifyBanner'; b.className = 'banner'; $('view').before(b); }
  b.innerHTML = `<span><span aria-hidden="true">📧</span> <span>Please verify your email address.</span></span><button class="btn sm" data-action="resend-verify">Resend email</button>`;
}
const _renderUser = renderUser; renderUser = function () { _renderUser(); updateBanner(); };
const _setAuthMode = setAuthMode; setAuthMode = function (mode) { _setAuthMode(mode); const f = $('forgotLink'); if (f) f.classList.toggle('hidden', mode === 'register'); };

/* ----- push ----- */
const b64 = s => { const r = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function refreshPushState() {
  state.push = { supported: pushSupported(), active: false };
  if (!state.push.supported) return;
  try { const reg = await navigator.serviceWorker.ready; state.push.active = !!(await reg.pushManager.getSubscription()) && Notification.permission === 'granted'; } catch (_) { /* ignore */ }
}
async function enablePush() {
  const c = await api('/push/config');
  if (!c.enabled) return toast('Push notifications are not configured on this server.', 'error');
  if (!pushSupported()) return toast('This browser does not support push notifications.', 'error');
  if (await Notification.requestPermission() !== 'granted') return toast('Notification permission was not granted.', 'error');
  const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(c.publicKey) });
  await send('POST', '/push/subscribe', { subscription: sub.toJSON() });
  state.push.active = true; toast('Push notifications enabled 🔔'); renderView();
}
async function disablePush() {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub) { const endpoint = sub.endpoint; await sub.unsubscribe(); await send('DELETE', '/push/subscribe', { endpoint }); }
  state.push.active = false; toast('Push notifications turned off'); renderView();
}
function afterLogin() {
  const u = state.user, body = {}, tz = tzName();
  if (tz && tz !== u.timezone) body.timezone = tz;
  if (HF.explicit && HF.lang !== u.language) body.language = HF.lang;
  if (Object.keys(body).length) send('PUT', '/profile/preferences', body).then(r => { state.user = r.user; }).catch(() => { /* not critical */ });
  else if (!HF.explicit && u.language === 'ta') HF.setLang('ta');
  api('/config/status').then(s => { state.svc = s; updateBanner(); if (state.page === 'profile') renderView(); }).catch(() => { /* ignore */ });
  refreshPushState();
}

/* ----- dashboard: AI ideas ----- */
const _viewDashboard = viewDashboard;
viewDashboard = async function () {
  const html = await _viewDashboard(), i = html.lastIndexOf('</div>');
  const card = `<div class="card" id="aiCard"><div class="card-head"><h3>✨ AI habit ideas</h3><button class="btn sm" data-action="ai-ideas">Get ideas</button></div><div id="aiOut"><p class="muted">Only habit names, categories and completion numbers are sent to the AI provider - never your name, email or notes.</p></div></div>`;
  return html.slice(0, i) + card + html.slice(i);
};

/* ----- progress: advanced analytics + reports ----- */
const _viewProgress = viewProgress;
viewProgress = async function () {
  const base = await _viewProgress(); let a = null;
  try { a = await api('/stats/advanced?today=' + state.today); } catch (_) { /* optional section */ }
  const col = (h, top, sub, cls = '') => `<div class="day-col ${cls}"><div class="day-bar-wrap"><div class="day-bar" style="height:${Math.max(3, h)}%"></div></div><b>${top}</b><small>${sub}</small></div>`;
  let html = `<div class="card"><div class="card-head"><h3>Reports</h3></div><div class="btn-row"><button class="btn block" data-action="report" data-period="weekly">${ic('download')} Weekly PDF report</button><button class="btn block" data-action="report" data-period="monthly">${ic('download')} Monthly PDF report</button></div></div>`;
  if (a) {
    const maxM = Math.max(1, ...a.monthly.map(m => m.count));
    html += `<div class="card"><div class="card-head"><h3>Advanced analytics</h3><span class="pill">Consistency (30 days): ${a.consistency}%</span></div>
      <h4 class="sub">Best days of the week</h4><div class="week-chart">${a.weekday.map(d => col(d.rate, d.rate + '%', HF.wd[d.day])).join('')}</div>
      <h4 class="sub">Check-ins per month</h4><div class="week-chart">${a.monthly.map(m => col(m.count / maxM * 100, m.count, m.month.slice(5))).join('')}</div>
      <h4 class="sub">Categories (30 days)</h4>${a.categories.length ? a.categories.map(c => `<div class="hbar"><span>${esc(c.category)}</span><div class="meter"><i style="width:${c.rate}%"></i></div><b>${c.rate}%</b></div>`).join('') : '<p class="muted">–</p>'}
      <h4 class="sub">Mood trend (weekly)</h4><div class="week-chart">${a.moodTrend.map(m => col(m.avg ? m.avg / 5 * 100 : 0, m.avg === null ? '–' : m.avg, m.end.slice(5))).join('')}</div>
      <h4 class="sub">Insights</h4><ul class="insights">${a.insights.map(i => `<li>${esc(HF.insight(i))}</li>`).join('')}</ul></div>`;
  }
  const i = base.lastIndexOf('</div>'); return base.slice(0, i) + html + base.slice(i);
};

/* ----- profile: language, notifications, backup, services ----- */
const _viewProfile = viewProfile;
viewProfile = async function () {
  const base = await _viewProfile(), p = state.push || {}, svc = state.svc;
  const row = (label, ok, extra) => `<div class="svc-row"><span>${label}</span><span class="pill ${ok ? 'ok' : ''}">${ok ? 'Configured' : 'Not configured'}${extra || ''}</span></div>`;
  const html = `<div class="two-col">
    <div class="card"><div class="card-head"><h3>Language</h3></div><div class="segmented"><button type="button" class="seg ${HF.lang === 'en' ? 'active' : ''}" data-action="set-lang" data-lang="en">English</button><button type="button" class="seg ${HF.lang === 'ta' ? 'active' : ''}" data-action="set-lang" data-lang="ta">தமிழ்</button></div></div>
    <div class="card"><div class="card-head"><h3>Push notifications</h3></div>${p.active
      ? `<div class="btn-row"><button class="btn block" data-action="push-test">Send test</button><button class="btn block" data-action="push-off">Turn off on this device</button></div>`
      : `<button class="btn primary block" data-action="push-on">Enable on this device</button>`}</div></div>
    <div class="two-col"><div class="card"><div class="card-head"><h3>Backup & restore</h3></div><div class="btn-row"><a class="btn block" href="/api/backup/export.json" download>${ic('download')} Download my backup (JSON)</a>
      <label class="btn block file-btn">Restore from backup file<input type="file" id="restoreFile" accept="application/json,.json" hidden></label></div></div>
    <div class="card"><div class="card-head"><h3>Services on this server</h3></div>${svc ? row('Email', svc.email.configured, svc.email.mode === 'dev-console' ? ' · dev' : '') + row('AI recommendations', svc.ai.configured) + row('Push notifications', svc.push.configured) : '<p class="muted">…</p>'}</div></div>`;
  const i = base.lastIndexOf('</div>'); return base.slice(0, i) + html + base.slice(i);
};

async function downloadReport(period) {
  try {
    const res = await fetch(`/api/reports/pdf?period=${period}&lang=${HF.lang}&today=${state.today}`, { credentials: 'same-origin' });
    if (!res.ok) { let d = {}; try { d = await res.json(); } catch (_) { /* ignore */ } throw new Error(HF.tr(d.message || 'Request failed')); }
    const blob = await res.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `habitflow-${period}-report-${state.today}.pdf`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Report downloaded'); if (res.headers.get('X-Report-Language-Fallback') === '1') toast('No Tamil font is installed on the server, so this report was created in English.');
  } catch (ex) { toast(ex.message, 'error'); }
}
const openResetModal = token => openModal('Choose a new password', `<form data-form="reset" data-token="${token}"><label class="field">New password<input id="rsPw" type="password" minlength="8" maxlength="128" autocomplete="new-password" required></label><p id="rsErr" class="form-error"></p><button class="btn primary block" type="submit">Set new password</button></form>`);

Object.assign(actions, {
  'lang-toggle': () => HF.setLang(HF.lang === 'ta' ? 'en' : 'ta'),
  'set-lang': el => HF.setLang(el.dataset.lang),
  forgot: () => openModal('Forgot your password?', `<form data-form="forgot"><p class="muted" style="margin-bottom:12px">Enter your email and we will send you a reset link.</p><label class="field">Email<input id="fpEmail" type="email" autocomplete="email" value="${esc($('authEmail').value)}" required></label><p id="fpMsg" class="form-error"></p><button class="btn primary block" type="submit">Send reset link</button></form>`),
  'resend-verify': async () => { try { const r = await send('POST', '/auth/resend-verification', {}); toast(r.message); } catch (ex) { toast(ex.message, 'error'); } },
  'resend-verify-login': async () => { try { const r = await send('POST', '/auth/resend-verification', { email: $('authEmail').value.trim() }); toast(r.message); } catch (ex) { toast(ex.message, 'error'); } },
  'push-on': () => enablePush().catch(ex => toast(ex.message, 'error')),
  'push-off': () => disablePush().catch(ex => toast(ex.message, 'error')),
  'push-test': async () => { try { const r = await send('POST', '/push/test'); toast(r.message); } catch (ex) { toast(ex.message, 'error'); } },
  report: el => downloadReport(el.dataset.period),
  'ai-ideas': async el => {
    const out = $('aiOut'); el.disabled = true; out.innerHTML = '<p class="muted">Thinking…</p>';
    try {
      const r = await api('/ai/recommendations?today=' + state.today); state.recs = r.recommendations;
      out.innerHTML = state.recs.map((x, i) => `<div class="rec"><span class="rec-ic">${esc(x.icon)}</span><div class="grow"><b>${esc(x.title)}</b><div class="muted">${esc(x.description)}</div><small class="muted">${esc(x.reason)}</small></div><button class="btn sm" data-action="ai-add" data-i="${i}">Add</button></div>`).join('');
    } catch (ex) {
      out.innerHTML = `<p class="muted">${esc(ex.message)}</p>` + (ex.code === 'AI_NOT_CONFIGURED' ? '<p class="muted">Ask the administrator to add an AI API key (see README).</p>' : '');
    } finally { el.disabled = false; }
  },
  'ai-add': async el => {
    const x = (state.recs || [])[Number(el.dataset.i)]; if (!x) return; el.disabled = true;
    try {
      await send('POST', '/habits', { title: x.title, description: x.description, category: x.category, icon: x.icon, color: '#8b7cf6', today: state.today });
      el.textContent = 'Added ✓'; toast('New habit added 🌱');
      const [h, s] = await Promise.all([api('/habits?today=' + state.today), api('/stats/summary?today=' + state.today)]); state.habits = h.habits; state.stats = s; // list stays visible
    } catch (ex) { el.disabled = false; toast(ex.message, 'error'); }
  }
});
Object.assign(forms, {
  async forgot() {
    const m = $('fpMsg'); m.textContent = '';
    try { const r = await send('POST', '/auth/forgot-password', { email: $('fpEmail').value.trim() }); closeModal(); toast(r.message); } catch (ex) { m.textContent = ex.message; }
  },
  async reset(f) {
    try { await send('POST', '/auth/reset-password', { token: f.dataset.token, password: $('rsPw').value }); closeModal(); toast('Password updated. You can log in now.'); } catch (ex) { $('rsErr').textContent = ex.message; }
  },
  async restore(f) {
    const mode = f.querySelector('input[name=rmode]:checked').value;
    try { const r = await send('POST', '/backup/restore', { backup: state.pendingBackup, mode, password: $('rbPw').value }); closeModal(); state.pendingBackup = null; toast(r.message); await refresh(); } catch (ex) { $('rbErr').textContent = ex.message; }
  }
});
document.addEventListener('change', e => {
  if (e.target.id !== 'restoreFile' || !e.target.files[0]) return;
  const file = e.target.files[0]; e.target.value = '';
  const rd = new FileReader();
  rd.onload = () => {
    try { state.pendingBackup = JSON.parse(rd.result); if (!state.pendingBackup || state.pendingBackup.app !== 'HabitFlow') throw new Error('x'); } catch (_) { return toast('That file could not be read as a HabitFlow backup.', 'error'); }
    openModal('Restore from backup file', `<form data-form="restore"><label class="field radio"><input type="radio" name="rmode" value="merge" checked> Merge (keep my current habits)</label><label class="field radio"><input type="radio" name="rmode" value="replace"> Replace everything</label>
      <p class="muted" style="margin:8px 0 12px">Replace deletes your current habits, notes and reminders after the backup is loaded. Enter your password to confirm.</p><label class="field">Password<input id="rbPw" type="password" autocomplete="current-password"></label><p id="rbErr" class="form-error"></p><button class="btn primary block" type="submit">Restore</button></form>`);
  };
  rd.readAsText(file);
});

/* ============ boot ============ */
(async function init() {
  HF.start(); registerSW(); initTheme(); $('authSubmit').textContent = 'Log in';
  document.querySelector('[data-action=toggle-password]').innerHTML = ic('eye');
  document.querySelectorAll('[data-action=lang-toggle]').forEach(b => { b.textContent = HF.lang === 'ta' ? 'English' : 'தமிழ்'; });
  await fetchCsrf();
  const link = takeLinkHash();
  if (link && link.kind === 'verify') { try { await send('POST', '/auth/verify-email', { token: link.token }); toast('Email verified. Thank you!'); } catch (ex) { toast(ex.message, 'error'); } }
  try { const { user } = await api('/auth/me'); await startApp(user); } catch (_) { showAuth(); }
  if (link && link.kind === 'reset') openResetModal(link.token);
})();
})();
