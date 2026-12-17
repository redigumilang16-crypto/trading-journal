/* Jurnal Trading — app.js
   Data lokal di IndexedDB, tanpa server. */

const DB_NAME = 'jurnal-trading';
const DB_VER = 1;
const STORE = 'trades';
const SETTINGS_KEY = 'jurnal-settings';

/* ---------------- state ---------------- */
const state = {
  trades: [],
  settings: { market: 'crypto', currency: 'USD', lotValue: 100000 },
  filter: { period: '30', pair: 'all', strategy: 'all' },
  search: '',
  editingId: null,
  formDir: 'long',
  formShot: null,
  detailId: null,
  eqPoints: []
};

/* ---------------- storage: IndexedDB ---------------- */
let dbPromise = null;
function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}
function tx(mode) {
  return openDB().then(db => db.transaction(STORE, mode).objectStore(STORE));
}
async function dbAll() {
  const store = await tx('readonly');
  return new Promise((resolve, reject) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}
async function dbPut(rec) {
  const store = await tx('readwrite');
  return new Promise((resolve, reject) => {
    const req = store.put(rec);
    req.onsuccess = () => resolve(rec);
    req.onerror = () => reject(req.error);
  });
}
async function dbDel(id) {
  const store = await tx('readwrite');
  return new Promise((resolve, reject) => {
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
async function dbClear() {
  const store = await tx('readwrite');
  return new Promise((resolve, reject) => {
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) Object.assign(state.settings, JSON.parse(raw));
  } catch (e) { /* ignore */ }
}
function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}

/* ---------------- helpers ---------------- */
const $ = (id) => document.getElementById(id);
const num = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

function el(tag, opts = {}, kids = []) {
  const node = document.createElement(tag);
  if (opts.class) node.className = opts.class;
  if (opts.text !== undefined) node.textContent = opts.text;
  if (opts.attrs) for (const [k, v] of Object.entries(opts.attrs)) node.setAttribute(k, v);
  for (const kid of kids) if (kid) node.appendChild(kid);
  return node;
}

function money(n, withSign = false) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const cur = state.settings.currency;
  const sign = n < 0 ? '-' : (withSign && n > 0 ? '+' : '');
  const abs = Math.abs(n);
  if (cur === 'IDR') {
    return sign + 'Rp ' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(abs);
  }
  return sign + '$' + new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs);
}
function pct(n, withSign = false) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  const sign = n > 0 && withSign ? '+' : '';
  return sign + n.toFixed(2) + '%';
}
function numFmt(n, digits = 2) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(n);
}
function duration(mins) {
  if (mins === null || !Number.isFinite(mins) || mins < 0) return null;
  if (mins < 60) return Math.round(mins) + ' mnt';
  const h = Math.floor(mins / 60), m = Math.round(mins % 60);
  if (h < 24) return h + 'j' + (m ? ' ' + m + 'm' : '');
  const d = Math.floor(h / 24), rh = h % 24;
  return d + 'h' + (rh ? ' ' + rh + 'j' : '');
}
function dateLabel(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: '2-digit' }) +
    ' · ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}
function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fromLocalInput(v) {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d) ? null : d.toISOString();
}

/* ---------------- hitungan ---------------- */
function calc(t) {
  const s = state.settings;
  const market = t.market || s.market;
  const mult = market === 'forex' ? (Number(s.lotValue) || 100000) : 1;
  const dir = t.dir === 'short' ? -1 : 1;
  const size = num(t.size) || 0;
  const fee = num(t.fee) || 0;
  const entry = num(t.entry), exit = num(t.exit);

  let gross;
  if (market === 'manual') {
    gross = num(t.manual) || 0;
  } else {
    gross = ((exit || 0) - (entry || 0)) * size * mult * dir;
  }
  const pl = gross - fee;
  const cost = Math.abs((entry || 0) * size * mult);
  const plPct = cost > 0 ? (pl / cost) * 100 : null;

  const sl = num(t.sl), tp = num(t.tp);
  const risk = (sl !== null && entry !== null && size)
    ? Math.abs(entry - sl) * size * mult : null;
  const rMult = risk && risk > 0 ? gross / risk : null;
  const plannedRR = (sl !== null && tp !== null && entry !== null && entry !== sl)
    ? Math.abs(tp - entry) / Math.abs(entry - sl) : null;

  const dur = (t.ts && t.outTs)
    ? (new Date(t.outTs) - new Date(t.ts)) / 60000 : null;

  return { pl, plPct, gross, rMult, plannedRR, dur, risk, market, mult };
}

/* ---------------- filter ---------------- */
function sanitizeFilters() {
  const pairs = new Set(state.trades.map(t => t.pair).filter(Boolean));
  const strategies = new Set(state.trades.map(t => t.strategy).filter(Boolean));
  if (state.filter.pair !== 'all' && !pairs.has(state.filter.pair)) state.filter.pair = 'all';
  if (state.filter.strategy !== 'all' && !strategies.has(state.filter.strategy)) state.filter.strategy = 'all';
}

function visibleTrades() {
  const f = state.filter;
  let list = state.trades.slice();
  if (f.period !== 'all') {
    const days = Number(f.period);
    const cut = Date.now() - days * 86400000;
    list = list.filter(t => t.ts && new Date(t.ts).getTime() >= cut);
  }
  if (f.pair !== 'all') list = list.filter(t => t.pair === f.pair);
  if (f.strategy !== 'all') list = list.filter(t => (t.strategy || '') === f.strategy);
  return list.sort((a, b) => new Date(b.ts || 0) - new Date(a.ts || 0));
}

function statsOf(list) {
  const rows = list.map(t => ({ t, c: calc(t) }));
  const total = rows.reduce((s, r) => s + r.c.pl, 0);
  const wins = rows.filter(r => r.c.pl > 0);
  const losses = rows.filter(r => r.c.pl < 0);
  const sumWin = wins.reduce((s, r) => s + r.c.pl, 0);
  const sumLoss = Math.abs(losses.reduce((s, r) => s + r.c.pl, 0));
  const decided = wins.length + losses.length;
  return {
    rows, total, count: rows.length, wins: wins.length, losses: losses.length,
    winRate: decided ? (wins.length / decided) * 100 : null,
    pf: sumLoss > 0 ? sumWin / sumLoss : (sumWin > 0 ? Infinity : null),
    avgWin: wins.length ? sumWin / wins.length : null,
    avgLoss: losses.length ? -sumLoss / losses.length : null,
    expectancy: rows.length ? total / rows.length : null
  };
}

/* ---------------- render ---------------- */
function cls(n) { return n > 0 ? 'pos' : (n < 0 ? 'neg' : ''); }

function renderAll() {
  sanitizeFilters();
  const list = visibleTrades();
  const st = statsOf(list);
  renderHero(st);
  renderStats(st);
  renderChart(list);
  renderRecent(list);
  renderTrades();
  renderLessons();
  renderFilterOptions();
  $('data-count').textContent = state.trades.length + ' trade tersimpan di perangkat ini.';
}

function renderHero(st) {
  const totalEl = $('s-total');
  totalEl.textContent = money(st.total);
  totalEl.className = 'hero-value ' + cls(st.total);
  const f = state.filter.period;
  const periodText = f === 'all' ? 'semua waktu' : `${f} hari terakhir`;
  $('s-sub').textContent = st.count
    ? `${periodText} · ${st.count} trade · ${st.wins} menang / ${st.losses} kalah`
    : `${periodText} · belum ada trade`;
}

function renderStats(st) {
  $('s-winrate').textContent = st.winRate === null ? '—' : st.winRate.toFixed(0) + '%';
  $('s-pf').textContent = st.pf === null ? '—' : (st.pf === Infinity ? '∞' : st.pf.toFixed(2));
  const aw = $('s-avgwin'), al = $('s-avgloss'), ex = $('s-exp');
  aw.textContent = st.avgWin === null ? '—' : money(st.avgWin);
  aw.className = 'stat-v ' + (st.avgWin === null ? '' : 'pos');
  al.textContent = st.avgLoss === null ? '—' : money(st.avgLoss);
  al.className = 'stat-v ' + (st.avgLoss === null ? '' : 'neg');
  ex.textContent = st.expectancy === null ? '—' : money(st.expectancy, true);
  ex.className = 'stat-v ' + (st.expectancy === null ? '' : cls(st.expectancy));
  $('s-count').textContent = st.count;
}

function renderChart(list) {
  const canvas = $('equity');
  const empty = $('eq-empty');
  const asc = list.slice().sort((a, b) => new Date(a.ts || 0) - new Date(b.ts || 0));
  let run = 0;
  const points = asc.map(t => { run += calc(t).pl; return run; });

  if (points.length < 2) {
    state.eqPoints = [];
    canvas.hidden = true;
    empty.hidden = false;
    empty.textContent = points.length === 1 ? 'Butuh minimal 2 trade untuk menggambar kurva.' : 'Belum ada data untuk digambar.';
    return;
  }
  state.eqPoints = points;
  canvas.hidden = false;
  empty.hidden = true;
  $('s-eq-note').textContent = money(points[points.length - 1], true) + ' kumulatif';
  drawLine(canvas, points);
}

function drawLine(canvas, points) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 320;
  const h = 180;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const css = getComputedStyle(document.documentElement);
  const posC = css.getPropertyValue('--pos').trim() || '#1F5F4E';
  const negC = css.getPropertyValue('--neg').trim() || '#B4322A';
  const lineC = css.getPropertyValue('--line').trim() || '#DDE1E6';

  const padL = 4, padR = 4, padT = 10, padB = 10;
  const min = Math.min(0, ...points), max = Math.max(0, ...points);
  const span = (max - min) || 1;
  const x = (i) => padL + (i / (points.length - 1)) * (w - padL - padR);
  const y = (v) => padT + (1 - (v - min) / span) * (h - padT - padB);

  // zero line
  ctx.strokeStyle = lineC;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, y(0));
  ctx.lineTo(w - padR, y(0));
  ctx.stroke();

  const last = points[points.length - 1];
  const color = last >= 0 ? posC : negC;

  // area
  const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
  grad.addColorStop(0, hexA(color, 0.22));
  grad.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x(0), y(0));
  points.forEach((p, i) => ctx.lineTo(x(i), y(p)));
  ctx.lineTo(x(points.length - 1), y(0));
  ctx.closePath();
  ctx.fill();

  // line
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(x(i), y(p)) : ctx.moveTo(x(i), y(p)));
  ctx.stroke();

  // last dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x(points.length - 1), y(last), 3, 0, Math.PI * 2);
  ctx.fill();
}

function hexA(hex, a) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const r = parseInt(full.slice(0, 2), 16), g = parseInt(full.slice(2, 4), 16), b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function tradeRow(t) {
  const c = calc(t);
  const dirBadge = el('span', { class: 'badge ' + (t.dir === 'short' ? 'short' : 'long'), text: t.dir === 'short' ? 'Short' : 'Long' });
  const top = el('div', { class: 'trade-top' }, [
    el('span', { class: 'trade-pair', text: t.pair || '—' }),
    dirBadge
  ]);
  const metaBits = [];
  if (t.strategy) metaBits.push(t.strategy);
  metaBits.push(dateLabel(t.ts));
  const meta = el('div', { class: 'trade-meta', text: metaBits.join(' · ') });
  const right = el('div', { class: 'trade-right' }, [
    el('div', { class: 't-pl ' + cls(c.pl), text: money(c.pl, true) }),
    el('div', { class: 't-pl-sub', text: c.plPct === null ? '' : pct(c.plPct, true) })
  ]);
  const btn = el('button', { class: 'trade', attrs: { type: 'button' } }, [
    el('div', { class: 'trade-main' }, [top, meta]), right
  ]);
  btn.addEventListener('click', () => openDetail(t.id));
  return btn;
}

function renderRecent(list) {
  const box = $('s-recent');
  box.innerHTML = '';
  if (!list.length) {
    box.appendChild(el('p', { class: 'empty', text: 'Belum ada trade di periode ini. Tekan “Catat trade” untuk mulai.' }));
    return;
  }
  list.slice(0, 5).forEach(t => box.appendChild(tradeRow(t)));
}

function renderTrades() {
  const box = $('t-list');
  box.innerHTML = '';
  let list = visibleTrades();
  const q = state.search.trim().toLowerCase();
  if (q) {
    list = list.filter(t => [t.pair, t.strategy, t.notes, t.lesson].join(' ').toLowerCase().includes(q));
  }
  $('t-count').textContent = list.length + ' trade';
  if (!list.length) {
    box.appendChild(el('p', { class: 'empty', text: q ? 'Tidak ada yang cocok dengan pencarian.' : 'Belum ada trade.' }));
    return;
  }
  list.forEach(t => box.appendChild(tradeRow(t)));
}

function renderLessons() {
  const box = $('l-list');
  box.innerHTML = '';
  const list = visibleTrades().filter(t => (t.lesson || '').trim());
  if (!list.length) {
    box.appendChild(el('p', { class: 'empty', text: 'Belum ada pelajaran tercatat. Isi bagian “Pelajaran” saat mencatat trade.' }));
    return;
  }
  list.forEach(t => {
    const c = calc(t);
    const card = el('div', { class: 'lesson' }, [
      el('p', { text: t.lesson.trim() }),
      el('div', { class: 'trade-meta', text: `${t.pair || '—'} · ${dateLabel(t.ts)} · ${money(c.pl, true)}` })
    ]);
    card.querySelector('.trade-meta').classList.add(cls(c.pl));
    box.appendChild(card);
  });
}

function renderFilterOptions() {
  const pairs = [...new Set(state.trades.map(t => t.pair).filter(Boolean))].sort();
  const strategies = [...new Set(state.trades.map(t => t.strategy).filter(Boolean))].sort();

  const fill = (sel, firstLabel, items, current) => {
    sel.innerHTML = '';
    sel.appendChild(el('option', { text: firstLabel, attrs: { value: 'all' } }));
    items.forEach(v => sel.appendChild(el('option', { text: v, attrs: { value: v } })));
    sel.value = items.includes(current) ? current : 'all';
  };
  fill($('filter-pair'), 'Semua pair', pairs, state.filter.pair);
  fill($('filter-strategy'), 'Semua strategi', strategies, state.filter.strategy);

  const dl = $('pair-list');
  dl.innerHTML = '';
  pairs.forEach(v => dl.appendChild(el('option', { attrs: { value: v } })));
  const dl2 = $('strategy-list');
  dl2.innerHTML = '';
  strategies.forEach(v => dl2.appendChild(el('option', { attrs: { value: v } })));
}

/* ---------------- form ---------------- */
function openForm(trade) {
  state.editingId = trade ? trade.id : null;
  state.formDir = trade ? (trade.dir || 'long') : 'long';
  state.formShot = trade ? (trade.shot || null) : null;

  $('form-title').textContent = trade ? 'Edit trade' : 'Trade baru';
  $('btn-delete').hidden = !trade;
  $('btn-save').textContent = trade ? 'Simpan perubahan' : 'Simpan trade';

  $('f-pair').value = trade ? (trade.pair || '') : '';
  $('f-market').value = trade ? (trade.market || state.settings.market) : state.settings.market;
  $('f-entry').value = trade && trade.entry != null ? trade.entry : '';
  $('f-exit').value = trade && trade.exit != null ? trade.exit : '';
  $('f-sl').value = trade && trade.sl != null ? trade.sl : '';
  $('f-tp').value = trade && trade.tp != null ? trade.tp : '';
  $('f-size').value = trade && trade.size != null ? trade.size : '';
  $('f-fee').value = trade && trade.fee != null ? trade.fee : '';
  $('f-manual').value = trade && trade.manual != null ? trade.manual : '';
  $('f-strategy').value = trade ? (trade.strategy || '') : '';
  $('f-emo-before').value = trade ? (trade.emoBefore || '') : '';
  $('f-emo-after').value = trade ? (trade.emoAfter || '') : '';
  $('f-notes').value = trade ? (trade.notes || '') : '';
  $('f-lesson').value = trade ? (trade.lesson || '') : '';
  $('f-in').value = trade && trade.ts ? toLocalInput(trade.ts) : toLocalInput(new Date().toISOString());
  $('f-out').value = trade && trade.outTs ? toLocalInput(trade.outTs) : '';

  setDir(state.formDir);
  syncMarketFields();
  renderShotPreview();
  updatePreview();
  showSheet('sheet-form');
}

function setDir(dir) {
  state.formDir = dir;
  [...$('f-dir').children].forEach(b => b.classList.toggle('is-active', b.dataset.dir === dir));
}

function syncMarketFields() {
  const m = $('f-market').value;
  const isManual = m === 'manual';
  $('row-manual').hidden = !isManual;
  $('f-entry').disabled = isManual;
  $('f-exit').disabled = isManual;
  $('label-size').textContent = m === 'forex' ? 'Ukuran (lot)' : (m === 'saham' ? 'Ukuran (lembar)' : 'Ukuran posisi');
}

function formValue() {
  return {
    id: state.editingId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7)),
    pair: $('f-pair').value.trim().toUpperCase(),
    market: $('f-market').value,
    dir: state.formDir,
    entry: num($('f-entry').value),
    exit: num($('f-exit').value),
    sl: num($('f-sl').value),
    tp: num($('f-tp').value),
    size: num($('f-size').value),
    fee: num($('f-fee').value),
    manual: num($('f-manual').value),
    strategy: $('f-strategy').value.trim(),
    emoBefore: $('f-emo-before').value,
    emoAfter: $('f-emo-after').value,
    notes: $('f-notes').value.trim(),
    lesson: $('f-lesson').value.trim(),
    ts: fromLocalInput($('f-in').value),
    outTs: fromLocalInput($('f-out').value),
    shot: state.formShot
  };
}

function updatePreview() {
  const draft = formValue();
  const box = $('pl-preview');
  const ok = draft.market === 'manual' ? draft.manual !== null : (draft.entry !== null && draft.exit !== null && draft.size);
  if (!ok) { box.hidden = true; return; }
  const c = calc(draft);
  box.hidden = false;
  const v = $('pl-preview-v');
  v.textContent = money(c.pl, true) + (c.plPct === null ? '' : '  ·  ' + pct(c.plPct, true));
  v.className = cls(c.pl);
  v.style.color = c.pl > 0 ? 'var(--pos)' : (c.pl < 0 ? 'var(--neg)' : 'inherit');
}

function validate(d) {
  if (!d.pair) return 'Isi pair / simbol dulu.';
  if (d.market === 'manual') {
    if (d.manual === null) return 'Isi P/L manual (mis. -12.5).';
    return null;
  }
  if (d.entry === null) return 'Entry belum diisi.';
  if (d.exit === null) return 'Exit belum diisi.';
  if (!d.size) return 'Ukuran posisi belum diisi.';
  return null;
}

async function saveTrade(e) {
  e.preventDefault();
  const d = formValue();
  const err = validate(d);
  if (err) { toast(err); return; }
  if (!d.ts) d.ts = new Date().toISOString();
  await dbPut(d);
  state.trades = await dbAll();
  toast(state.editingId ? 'Perubahan disimpan' : 'Trade tersimpan');
  hideSheet('sheet-form');
  renderAll();
}

function deleteTrade(id) {
  const t = state.trades.find(x => x.id === id);
  if (!t) return;
  if (!confirm(`Hapus trade ${t.pair || ''} ini? Tidak bisa dibatalkan.`)) return;
  dbDel(id).then(async () => {
    state.trades = await dbAll();
    hideSheet('sheet-form');
    hideSheet('sheet-detail');
    toast('Trade dihapus');
    renderAll();
  });
}

/* ---------------- screenshot ---------------- */
function renderShotPreview() {
  const box = $('shot-preview');
  if (state.formShot) {
    $('shot-img').src = state.formShot;
    box.hidden = false;
  } else {
    box.hidden = true;
    $('shot-img').removeAttribute('src');
  }
}

async function handleShot(file) {
  if (!file) return;
  try {
    state.formShot = await compressImage(file, 1280, 0.72);
    renderShotPreview();
    toast('Gambar dilampirkan');
  } catch (e) {
    toast('Gagal membaca gambar');
  }
}

function compressImage(file, maxDim, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------------- detail ---------------- */
function openDetail(id) {
  const t = state.trades.find(x => x.id === id);
  if (!t) return;
  state.detailId = id;
  const c = calc(t);
  const body = $('detail-body');
  body.innerHTML = '';

  $('detail-title').textContent = t.pair || 'Detail trade';
  body.appendChild(el('p', { class: 'hero-value ' + cls(c.pl), text: money(c.pl, true) }));
  body.appendChild(el('p', { class: 'hero-sub', text: `${t.dir === 'short' ? 'Short' : 'Long'} · ${t.strategy || 'tanpa strategi'} · ${dateLabel(t.ts)}` }));

  const rows = [
    ['P/L', money(c.pl, true) + (c.plPct === null ? '' : ' · ' + pct(c.plPct, true))],
    ['Entry → Exit', `${t.market === 'manual' ? '—' : numFmt(t.entry, 8)} → ${t.market === 'manual' ? '—' : numFmt(t.exit, 8)}`],
    ['SL / TP', `${t.sl == null ? '—' : numFmt(t.sl, 8)} / ${t.tp == null ? '—' : numFmt(t.tp, 8)}`],
    ['Ukuran', t.size == null ? '—' : numFmt(t.size, 8) + (t.market === 'forex' ? ' lot' : '')],
    ['Fee', t.fee == null ? '—' : money(t.fee)],
    ['R tercapai', c.rMult === null ? '—' : c.rMult.toFixed(2) + ' R'],
    ['Rencana R:R', c.plannedRR === null ? '—' : '1 : ' + c.plannedRR.toFixed(2)],
    ['Durasi', duration(c.dur) || '—'],
    ['Emosi', [t.emoBefore, t.emoAfter].filter(Boolean).join(' → ') || '—']
  ];
  const dl = el('dl', { class: 'dl' });
  rows.forEach(([k, v]) => {
    dl.appendChild(el('dt', { text: k }));
    dl.appendChild(el('dd', { text: v }));
  });
  body.appendChild(dl);

  if (t.shot) {
    const img = el('img', { class: 'detail-shot', attrs: { alt: 'Screenshot chart', src: t.shot } });
    body.appendChild(img);
  }
  if (t.notes) body.appendChild(noteBlock('Alasan masuk / catatan', t.notes));
  if (t.lesson) body.appendChild(noteBlock('Pelajaran', t.lesson));

  showSheet('sheet-detail');
}

function noteBlock(title, text) {
  const box = el('div', { class: 'detail-note' });
  box.appendChild(el('h3', { text: title }));
  box.appendChild(el('span', { text }));
  return box;
}

/* ---------------- sheets ---------------- */
function showSheet(id) {
  $(id).hidden = false;
  document.body.style.overflow = 'hidden';
}
function hideSheet(id) {
  $(id).hidden = true;
  const anyOpen = [...document.querySelectorAll('.sheet')].some(s => !s.hidden);
  if (!anyOpen) document.body.style.overflow = '';
}
function closeAllSheets() {
  document.querySelectorAll('.sheet').forEach(s => { s.hidden = true; });
  document.body.style.overflow = '';
}

/* ---------------- toast ---------------- */
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
}

/* ---------------- export / import ---------------- */
function exportData() {
  const payload = {
    app: 'jurnal-trading', version: 1, exportedAt: new Date().toISOString(),
    settings: state.settings, trades: state.trades
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `jurnal-trading-${d.toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('File export diunduh');
}

async function importData(file) {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const incoming = Array.isArray(data) ? data : data.trades;
    if (!Array.isArray(incoming)) throw new Error('format');
    let added = 0, skipped = 0;
    const existing = new Set(state.trades.map(t => t.id));
    for (const rec of incoming) {
      if (!rec || typeof rec !== 'object') continue;
      if (!rec.id || existing.has(rec.id)) { skipped++; continue; }
      await dbPut(rec);
      added++;
    }
    if (data && data.settings) {
      Object.assign(state.settings, data.settings);
      saveSettings();
    }
    state.trades = await dbAll();
    renderAll();
    toast(`Import selesai: ${added} ditambah${skipped ? `, ${skipped} dilewati` : ''}`);
  } catch (e) {
    toast('File tidak dikenali. Pilih file JSON hasil export app ini.');
  }
}

/* ---------------- settings ---------------- */
function openSettings() {
  $('set-market').value = state.settings.market;
  $('set-currency').value = state.settings.currency;
  $('set-lotvalue').value = state.settings.lotValue;
  $('data-count').textContent = state.trades.length + ' trade tersimpan di perangkat ini.';
  showSheet('sheet-settings');
}

/* ---------------- nav ---------------- */
function switchView(name, btn) {
  document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== 'view-' + name; });
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('is-active', b.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ---------------- wire up ---------------- */
function initEvents() {
  $('btn-new').addEventListener('click', () => openForm(null));
  $('btn-cancel').addEventListener('click', () => hideSheet('sheet-form'));
  $('trade-form').addEventListener('submit', saveTrade);
  $('btn-delete').addEventListener('click', () => deleteTrade(state.editingId));

  $('f-market').addEventListener('change', () => { syncMarketFields(); updatePreview(); });
  $('f-dir').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-dir]');
    if (!b) return;
    setDir(b.dataset.dir);
    updatePreview();
  });
  ['f-pair', 'f-entry', 'f-exit', 'f-size', 'f-fee', 'f-manual', 'f-sl', 'f-tp']
    .forEach(id => $(id).addEventListener('input', updatePreview));

  $('f-shot').addEventListener('change', (e) => handleShot(e.target.files[0]));
  $('shot-clear').addEventListener('click', () => {
    state.formShot = null;
    $('f-shot').value = '';
    renderShotPreview();
  });

  $('btn-detail-close').addEventListener('click', () => hideSheet('sheet-detail'));
  $('btn-edit').addEventListener('click', () => {
    const t = state.trades.find(x => x.id === state.detailId);
    hideSheet('sheet-detail');
    if (t) openForm(t);
  });

  $('btn-settings').addEventListener('click', openSettings);
  $('btn-settings-close').addEventListener('click', () => hideSheet('sheet-settings'));
  $('set-market').addEventListener('change', () => {
    state.settings.market = $('set-market').value; saveSettings(); renderAll();
  });
  $('set-currency').addEventListener('change', () => {
    state.settings.currency = $('set-currency').value; saveSettings(); renderAll();
  });
  $('set-lotvalue').addEventListener('change', () => {
    const v = num($('set-lotvalue').value);
    if (v && v > 0) { state.settings.lotValue = v; saveSettings(); renderAll(); }
  });
  $('btn-export').addEventListener('click', exportData);
  $('btn-import').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', (e) => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });
  $('btn-clear').addEventListener('click', async () => {
    if (!state.trades.length) { toast('Belum ada data'); return; }
    if (!confirm(`Hapus SEMUA ${state.trades.length} trade? Sebaiknya export dulu.`)) return;
    await dbClear();
    state.trades = await dbAll();
    renderAll();
    toast('Semua data dihapus');
  });

  document.querySelectorAll('.tab').forEach(b => {
    b.addEventListener('click', () => switchView(b.dataset.view, b));
  });

  $('filter-period').addEventListener('change', (e) => { state.filter.period = e.target.value; renderAll(); });
  $('filter-pair').addEventListener('change', (e) => { state.filter.pair = e.target.value; renderAll(); });
  $('filter-strategy').addEventListener('change', (e) => { state.filter.strategy = e.target.value; renderAll(); });
  $('t-search').addEventListener('input', (e) => { state.search = e.target.value; renderTrades(); });

  document.querySelectorAll('.sheet').forEach(sh => {
    sh.addEventListener('click', (e) => { if (e.target === sh) hideSheet(sh.id); });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAllSheets(); });

  let rt = null;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (state.eqPoints.length > 1) drawLine($('equity'), state.eqPoints); }, 140);
  });
}

/* ---------------- boot ---------------- */
async function boot() {
  loadSettings();
  try {
    state.trades = await dbAll();
  } catch (e) {
    toast('Penyimpanan tidak bisa dibuka (mode privat?)');
    state.trades = [];
  }
  initEvents();
  renderAll();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
