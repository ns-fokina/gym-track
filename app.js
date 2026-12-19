/* Gym Track — a small offline-first workout tracker (PWA). No build step. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const fmtD = (s, o={day:'numeric',month:'short'}) => parseD(s).toLocaleDateString('en-GB', o);
const fmtLong = s => parseD(s).toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short', year:'numeric'});
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
const filled = s => s.r != null || s.w != null || s.t != null || !!s.x;
const fmtT = t => t == null ? '–' : `${Math.floor(t / 60)}:${pad(Math.round(t % 60))}`;
const parseT = v => { v = String(v).trim(); if (!v) return null; const m = v.match(/^(\d+)(?::(\d{1,2}))?$/); if (!m) return null; return m[2] != null ? +m[1] * 60 + +m[2] : +m[1]; };
const kg = n => n == null ? '–' : (Math.round(n * 100) / 100).toString();

/* ---------- reference data ---------- */
const TYPES = {
  upper: {name: 'Upper body', short: 'Upper', color: 'var(--upper)'},
  glutes: {name: 'Glutes', short: 'Glutes', color: 'var(--glutes)'},
  legs: {name: 'Legs', short: 'Legs', color: 'var(--legs)'},
};
const EQUIP = ['none', 'barbell', 'dumbbell', 'kettlebell', 'machine', 'plate', 'resistance band'];
const EQNAME = {none: 'None', barbell: 'Barbell', dumbbell: 'Dumbbell', kettlebell: 'Kettlebell', machine: 'Machine', plate: 'Plate', 'resistance band': 'Resistance band'};
const TNAME = {upper: 'Upper Body', glutes: 'Glutes', legs: 'Legs'};
const nextTitle = type => `${TNAME[type]} #${S.workouts.filter(w => w.type === type).length + 1}`;
const wTitle = w => w.title || TNAME[w.type];
const MUSCLES = [
  ['Upper body', [['abdominals','Abdominals'],['biceps','Biceps'],['chest','Chest'],['forearms','Forearms'],['lats','Lats'],['lower_back','Lower Back'],['neck','Neck'],['shoulders','Shoulders'],['traps','Traps'],['triceps','Triceps'],['upper_back','Upper Back']]],
  ['Lower body', [['abductors','Abductors'],['adductors','Adductors'],['calves','Calves'],['glutes','Glutes'],['hamstrings','Hamstrings'],['quadriceps','Quadriceps']]],
  ['Other', [['cardio','Cardio'],['full_body','Full Body'],['other','Other']]],
];
const MCOL = {
  abdominals:'#ffc8d2', biceps:'#f4e4d0', chest:'#f0b2ad', forearms:'#f5f5dc', lats:'#856873', lower_back:'#363131',
  neck:'#aaaaaa', shoulders:'#f1c3b9', traps:'#eabec2', triceps:'#f2d3c5', upper_back:'#560e0e',
  abductors:'#b25b6e', adductors:'#dad4f2', calves:'#827d97', glutes:'#e27589', hamstrings:'#595162', quadriceps:'#a8a7c8',
  cardio:'#aaaaaa', full_body:'#856873', other:'#eabec2',
};
/* dark or light text on a colour */
const onCol = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1d1d1d' : '#ffffff'; };
const MNAME = {}; MUSCLES.forEach(([, l]) => l.forEach(([k, n]) => MNAME[k] = n));
// Body regions used for the balance charts
const REGIONS = {
  upper: [['Push', ['chest','shoulders','triceps'], '#f0b2ad'], ['Pull', ['lats','upper_back','biceps','traps','forearms'], '#856873'], ['Core', ['abdominals','lower_back','neck'], '#ffc8d2']],
  lower: [['Front of leg', ['quadriceps'], '#a8a7c8'], ['Back of leg', ['hamstrings'], '#595162'], ['Glutes', ['glutes'], '#e27589'], ['Inner thigh', ['adductors'], '#dad4f2'], ['Outer hip', ['abductors'], '#b25b6e'], ['Calves', ['calves'], '#827d97']],
};

/* ---------- library ---------- */
const LIBMAP = {};
(window.LIB || []).forEach(([id, name, equipment, muscles, secondary, images]) => {
  LIBMAP[id] = {id, name, equipment, muscles, secondary, frames: images.map(p => window.LIB_BASE + p), lib: true};
});

/* ---------- storage (IndexedDB with localStorage fallback) ---------- */
const store = {
  db: null,
  async open() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('gymtrack', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
    } catch (e) { this.db = null; }
  },
  req(mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction('kv', mode), s = t.objectStore('kv'), r = fn(s);
      t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
    });
  },
  async get(k) { if (!this.db) { try { return JSON.parse(localStorage.getItem('gt:' + k)); } catch { return null; } } return this.req('readonly', s => s.get(k)); },
  async set(k, v) { if (!this.db) { try { localStorage.setItem('gt:' + k, JSON.stringify(v)); } catch {} return; } return this.req('readwrite', s => s.put(v, k)); },
  async del(k) { if (!this.db) { localStorage.removeItem('gt:' + k); return; } return this.req('readwrite', s => s.delete(k)); },
};

let S = {v: 1, exercises: {}, workouts: []};
let saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => store.set('state', S), 250); };
const saveNow = () => { clearTimeout(saveT); return store.set('state', S); };

/* custom images live in IDB as blobs; ex.image = 'idb:<key>' */
const imgURL = {};
async function loadImg(key) {
  if (imgURL[key]) return imgURL[key];
  const b = await store.get('img:' + key);
  if (b) imgURL[key] = typeof b === 'string' ? b : URL.createObjectURL(b);
  return imgURL[key];
}

/* ---------- exercise helpers ---------- */
const ICON_NOTE = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h5"/></svg>`;
const ICON_EXNOTE = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h9l4 4v5"/><path d="M14 3v4h4M5 3v18h6M8 10h6"/><path d="M13 18h8M14.5 15.5v5M19.5 15.5v5M12.5 17v2M21.5 17v2"/></svg>`;
const MPIC = new Set(['abdominals','biceps','chest','forearms','lats','lower_back','neck','shoulders','traps','triceps','upper_back','abductors','adductors','calves','glutes','hamstrings','quadriceps']);
const SV = (p, sw = 2.2) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const EQICON = {
  none: SV('<circle cx="24" cy="9" r="4"/><path d="M24 14v15M14 20l10 3 10-3M24 29l-7 12M24 29l7 12"/>'),
  barbell: SV('<path d="M4 24h40"/><rect x="9" y="14" width="5" height="20" rx="1.5"/><rect x="34" y="14" width="5" height="20" rx="1.5"/><rect x="5" y="18" width="4" height="12" rx="1"/><rect x="39" y="18" width="4" height="12" rx="1"/>'),
  dumbbell: SV('<path d="M16 24h16"/><rect x="8" y="15" width="8" height="18" rx="2.5"/><rect x="32" y="15" width="8" height="18" rx="2.5"/>'),
  kettlebell: SV('<path d="M17 18a7 7 0 0 1 14 0"/><path d="M15 18h18"/><circle cx="24" cy="30" r="11"/>'),
  machine: SV('<path d="M8 42V6h26v36M8 42h32M34 10h6v8"/><rect x="13" y="22" width="10" height="16" rx="1"/><path d="M13 26h10M13 30h10M13 34h10M18 6v16"/>'),
  plate: SV('<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="4"/><circle cx="24" cy="24" r="11" stroke-dasharray="3 4"/>'),
  'resistance band': SV('<path d="M10 14c0-5 6-6 8-2l6 12 6 12c2 4 8 3 8-2"/><path d="M10 14c0 5 4 8 8 10l12 0c4 2 8 5 8 10"/>'),
};
const ATT = [['rope', 'Triceps rope'], ['single_rope', 'Single rope'], ['double_d', 'Double D handle'], ['pair_d', 'Pair of D handles'], ['stirrup', 'Stirrup handle'], ['close_grip', 'Close grip (V-bar)'], ['curl_bar', 'Revolving curl bar'], ['pushdown_bar', 'Triceps pushdown bar']];
const ATTNAME = Object.fromEntries(ATT);
const ATTICON = {
  rope: SV('<circle cx="24" cy="6" r="3"/><path d="M24 9v6M24 15c-4 6-7 14-8 24M24 15c4 6 7 14 8 24"/><circle cx="16" cy="41" r="3" fill="currentColor"/><circle cx="32" cy="41" r="3" fill="currentColor"/>'),
  single_rope: SV('<circle cx="24" cy="6" r="3"/><path d="M24 9v6M24 15c-1 8 0 16 0 24" stroke-width="3"/><circle cx="24" cy="41" r="3.5" fill="currentColor"/>'),
  double_d: SV('<circle cx="24" cy="6" r="3"/><path d="M24 9v5M24 14L13 22M24 14l11 8"/><path d="M8 22h10v4a5 5 0 0 1-10 0z"/><path d="M30 22h10v4a5 5 0 0 1-10 0z"/>'),
  stirrup: SV('<circle cx="24" cy="6" r="3"/><path d="M24 9v6M14 38L24 15l10 23z"/><path d="M12 38h24" stroke-width="4"/>'),
  close_grip: SV('<circle cx="24" cy="6" r="3"/><path d="M24 9v6M24 15l-8 20M24 15l8 20"/><path d="M14 35l2 7M34 35l-2 7" stroke-width="4"/>'),
  curl_bar: SV('<circle cx="24" cy="10" r="3"/><path d="M24 13v8"/><path d="M4 26h6l3-4 4 8 4-8h6l4 8 4-8 3 4h6" stroke-width="3"/>'),
  pushdown_bar: SV('<circle cx="24" cy="8" r="3"/><path d="M24 11v9"/><path d="M5 34l19-14 19 14" stroke-width="3.5"/>'),
};
const attImg = a => `<img src="img/att/${a}.jpg" alt="${ATTNAME[a]}">`;
const MFRONT = new Set(['abdominals', 'biceps', 'chest', 'forearms', 'shoulders', 'neck', 'quadriceps', 'adductors']);
/* body figures built from Kirill's picture: main muscles red, secondary light red */
function bodyPics(main = [], sec = [], h = 220) {
  const side = sd => { const has = m => MPIC.has(m) && (sd === 'f') === MFRONT.has(m);
    return `<div class="bfig" style="height:${h}px"><img src="img/body/base_${sd}.png" alt="">${sec.filter(m => has(m) && !main.includes(m)).map(m => `<img class="sec" src="img/body/o_${m}.png" alt="">`).join('')}${main.filter(has).map(m => `<img src="img/body/o_${m}.png" alt="">`).join('')}</div>`; };
  return `<div class="bfigs">${side('f')}${side('b')}</div>`;
}
const MICON = {
  cardio: SV('<path d="M24 40S7 30 7 18a8.5 8.5 0 0 1 17-3 8.5 8.5 0 0 1 17 3c0 12-17 22-17 22z"/><path d="M11 24h8l3-5 4 9 3-4h8"/>'),
  full_body: SV('<circle cx="24" cy="8" r="4"/><path d="M24 13v15M12 16l12 4 12-4M24 28l-6 14M24 28l6 14"/>'),
  other: SV('<circle cx="12" cy="24" r="3" fill="currentColor"/><circle cx="24" cy="24" r="3" fill="currentColor"/><circle cx="36" cy="24" r="3" fill="currentColor"/>'),
};
const mTile = (m, n, on, act, extra = '') => `<button class="ptile${on ? ' on' : ''}" data-a="${act}" data-m="${m}" ${extra}>${MPIC.has(m) ? `<img src="img/muscles/${m}.png" alt="">` : `<span class="eqi">${MICON[m] || MICON.other}</span>`}<b>${n}</b></button>`;
function setExNote(id, val) {
  if (!S.exercises[id]) { const b = getEx(id); S.exercises[id] = {...b, custom: false, libRef: LIBMAP[id] ? id : b.libRef}; }
  S.exercises[id].note = val; S.exercises[id].noteEdited = true;
}
const getEx = id => S.exercises[id] || LIBMAP[id] || {id, name: 'Unknown exercise', equipment: 'none', muscles: ['other'], secondary: []};
function frames(ex) {
  if (ex.image) {
    if (ex.image.startsWith('idb:')) { const k = ex.image.slice(4); return imgURL[k] ? [imgURL[k]] : []; }
    return [ex.image];
  }
  if (ex.frames && ex.frames.length) return ex.frames;
  if (ex.libRef && LIBMAP[ex.libRef]) return LIBMAP[ex.libRef].frames;
  return [];
}
// the app's own picture for an exercise: same id, otherwise same name
const normName = n => String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
function seedPic(ex) {
  const all = window.SEED?.exercises || {};
  const m = all[ex.id]?.image ? all[ex.id] : Object.values(all).find(e => e.image && normName(e.name) === normName(ex.name));
  return m ? m.image : null;
}
function thumb(ex, cls = 'thumb') {
  const f = frames(ex);
  if (!f.length) return `<div class="${cls} ph">${window.BODYMAP ? bodySVG(ex.muscles || [], [], 48) : esc((ex.name || '?').slice(0, 1))}</div>`;
  return `<img class="${cls}${f.length > 1 ? ' anim' : ''}" src="${esc(f[0])}" ${f.length > 1 ? `data-f="${esc(f.join('|'))}"` : ''} alt="" loading="lazy">`;
}
// a picture that fails to load is retried once, bypassing caches
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || i.dataset.retry || !i.getAttribute('src') || i.src.startsWith('blob:')) return; i.dataset.retry = 1; setTimeout(() => { i.src = i.getAttribute('src').split('?')[0] + '?r=' + Date.now(); }, 400); }, true);
// Two-frame library images are flipped like a GIF
let flip = 0;
setInterval(() => { flip ^= 1; document.querySelectorAll('img.anim').forEach(i => { const f = i.dataset.f.split('|'); i.src = f[flip % f.length]; }); }, 900);

function allExercises() {
  const own = Object.values(S.exercises);
  const ids = new Set(own.map(e => e.id));
  return [...own, ...Object.values(LIBMAP).filter(e => !ids.has(e.id))];
}
const listEx = () => Object.values(S.exercises).filter(e => !e.hidden); // deleted exercises that past workouts still use are hidden
const usedCount = () => { const c = {}; S.workouts.forEach(w => w.exercises.forEach(e => c[e.ex] = (c[e.ex] || 0) + 1)); return c; };
const done = () => S.workouts.filter(w => w.done).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.created || 0) - (b.created || 0));

/* last time an exercise was done, before a given workout */
function lastPerf(exId, beforeW) {
  const ws = done().filter(w => w.id !== beforeW.id && (w.date < beforeW.date || (w.date === beforeW.date && (w.created||0) < (beforeW.created||0))));
  for (let i = ws.length - 1; i >= 0; i--) {
    const e = ws[i].exercises.find(x => x.ex === exId && x.sets.some(s => filled(s)));
    if (e) return {w: ws[i], e};
  }
  return null;
}
const setTxt = s => s.t != null ? (s.w ? `${kg(s.w)} kg × ${fmtT(s.t)}` : fmtT(s.t)) : (!s.w && s.r == null) ? "done" : s.w ? `${kg(s.w)} kg × ${s.r ?? '–'}` : `${s.r ?? '–'} reps`;
function best(sets) {
  let b = null;
  sets.forEach(s => { if (s.r == null && s.w == null && s.t == null) return; if (!b || (s.w ?? -1) > (b.w ?? -1) || ((s.w ?? -1) === (b.w ?? -1) && ((s.r ?? 0) > (b.r ?? 0) || ((s.r ?? 0) === (b.r ?? 0) && (s.t ?? 0) > (b.t ?? 0))))) b = s; });
  return b;
}
const merged = w => { const m = new Map(); w.exercises.forEach(e => { const x = m.get(e.ex); if (x) { x.sets = x.sets.concat(e.sets); if (e.note) x.note = [x.note, e.note].filter(Boolean).join('\n'); } else m.set(e.ex, {ex: e.ex, note: e.note, sets: [...e.sets]}); }); return [...m.values()]; };
const volume = w => w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + (s.w || 0) * (s.r || 0), 0), 0);
const nSets = w => w.exercises.reduce((a, e) => a + e.sets.filter(s => filled(s)).length, 0);

/* front/back muscle map: main muscles red, secondary light red */
function bodySVG(main = [], sec = [], h = 150, sides = ['front', 'back'], viewBox) {
  const B = window.BODYMAP; if (!B) return '';
  const fig = (side, ox) => `<ellipse cx="${50 + ox}" cy="14" rx="9" ry="10.5" fill="#dcdcdc" stroke="#444" stroke-width=".7"/>` + B.base.map(p => `<polygon points="${p.map(([x, y]) => `${x + ox},${y}`).join(' ')}" fill="#e4e4e4" stroke="#444" stroke-width=".7"/>`).join('')
    + B[side].map(([m, p]) => `<polygon points="${p.map(([x, y]) => `${x + ox},${y}`).join(' ')}" fill="${main.includes(m) ? '#e53935' : sec.includes(m) ? '#f5a3a1' : '#cfcfcf'}" stroke="#444" stroke-width=".7"/>`).join('');
  return `<svg class="bodymap" viewBox="${viewBox || `0 0 ${100 * sides.length} 205`}" height="${h}" role="img" aria-label="Muscles worked">${sides.map((sd, i) => fig(sd, i * 100)).join('')}</svg>`;
}
/* round icon zoomed on one muscle, like a muscle-group badge */
function muscleIcon(m, size = 52) {
  if (MPIC.has(m)) return `<span class="mpimg"><img src="img/muscles/${m}.png" alt=""></span>`;
  const B = window.BODYMAP; if (!B) return '';
  const side = B.front.some(([k]) => k === m) && !['glutes', 'hamstrings', 'lats', 'upper_back', 'lower_back', 'triceps', 'traps'].includes(m) ? 'front' : 'back';
  const pts = B[side].filter(([k]) => k === m).flatMap(([, p]) => p);
  if (!pts.length) return `<span class="micon">${bodySVG([], [], size, ['front'])}</span>`;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const r = Math.max(30, (Math.max(...xs) - Math.min(...xs)) * .75, (Math.max(...ys) - Math.min(...ys)) * .75);
  return `<span class="micon">${bodySVG([m], [], size, [side], `${cx - r} ${cy - r} ${2 * r} ${2 * r}`)}</span>`;
}

/* ---------- UI plumbing ---------- */
const view = $('#view');
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2200); }
function setTop(title, {back = null, act = ''} = {}) {
  $('#title').textContent = title;
  const b = $('#back'); b.hidden = !back; b.dataset.href = back || '';
  $('#topact').innerHTML = act;
}
$('#back').onclick = () => { location.hash = $('#back').dataset.href || '#home'; };
function openSheet(html, cls = '') { $('#sheetbox').className = cls; $('#sheetbox').innerHTML = html; $('#sheet').hidden = false; $('#sheetbox').scrollTop = 0; document.body.style.overflow = 'hidden'; document.documentElement.style.overflow = 'hidden'; }
function closeSheet() { $('#sheet').hidden = true; $('#sheetbox').innerHTML = ''; document.body.style.overflow = ''; document.documentElement.style.overflow = ''; sheetCtx = null; }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
let sheetCtx = null;

function route() {
  const [name, ...args] = (location.hash.slice(1) || 'home').split('-');
  return {name, id: args.join('-')};
}
function render() {
  const r = route();
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on',
    a.dataset.tab === r.name || (a.dataset.tab === 'home' && ['workout','summary'].includes(r.name)) || (a.dataset.tab === 'library' && ['exercise'].includes(r.name))));
  const fn = {home: vHome, workout: vWorkout, summary: vSummary, insights: vInsights, library: vLibrary, exercise: vExercise}[r.name] || vHome;
  fn(r.id);
}
let prevHash = '#home';
addEventListener('hashchange', ev => { prevHash = '#' + (ev.oldURL.split('#')[1] || 'home'); closeSheet(); render(); scrollTo(0, 0); });

/* ---------- Home ---------- */
const TYPE_MUSCLES = {upper: ['chest', 'shoulders', 'lats', 'upper_back', 'biceps', 'triceps'], glutes: ['glutes', 'abductors'], legs: ['quadriceps', 'hamstrings', 'adductors', 'calves']};
let calMonth = null; // 'YYYY-MM'
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
function vHome() {
  setTop('Workouts', {act: `<button class="link" data-a="settings">Backup</button>`});
  const all = S.workouts.slice().sort((a, b) => a.date < b.date ? -1 : 1);
  const lastOf = t => done().reverse().find(w => w.type === t);
  let h = `<div class="start">` + Object.entries(TYPES).map(([k, t]) => {
    return `<button class="t-${k}" data-a="new" data-t="${k}"><div class="mpic"><img src="img/muscles/${{upper: 'lats', glutes: 'glutes', legs: 'hamstrings'}[k]}.png" alt=""></div><div class="plus">+</div><div>${t.name} Workout</div></button>`;
  }).join('') + `</div>`;
  // calendar
  const t = today();
  if (!calMonth) calMonth = t.slice(0, 7);
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;
  const byDay = {}; all.forEach(w => (byDay[w.date] = byDay[w.date] || []).push(w));
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const ds = ymd(y, m, d), ws = byDay[ds] || [];
    const fill = ws.filter(w => w.done).map(w => `var(--${w.type})`), ring = ws.filter(w => !w.done).map(w => `var(--${w.type})`);
    const bg = fill.length === 1 ? fill[0] : fill.length > 1 ? `linear-gradient(135deg,${fill.map((c, i) => `${c} ${i / fill.length * 100}%,${c} ${(i + 1) / fill.length * 100}%`).join(',')})` : '';
    cells += `<button class="day${ds === t ? ' today' : ''}${fill.length ? ' has' : ''}" data-a="day" data-d="${ds}" style="${bg ? `background:${bg};` : ''}${ring.length ? `box-shadow:inset 0 0 0 2.5px ${ring[0]};` : ''}" aria-label="${fmtLong(ds)}${ws.length ? ': ' + ws.map(w => TYPES[w.type].name).join(', ') : ''}">${d}</button>`;
  }
  const monthName = first.toLocaleDateString('en-GB', {month: 'long', year: 'numeric'});
  const inMonth = all.filter(w => w.date.startsWith(calMonth) && w.done);
  h += `<div class="cal"><div class="calhead"><button class="icon" data-a="calm" data-d="-1" aria-label="Previous month">‹</button><b>${monthName}</b><button class="icon" data-a="calm" data-d="1" aria-label="Next month">›</button></div>
    <div class="calgrid">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => `<i>${d}</i>`).join('')}${cells}</div>
    <div class="legend">${Object.entries(TYPES).map(([k, tt]) => `<span><i style="background:var(--${k})"></i>${tt.name} (${inMonth.filter(w => w.type === k).length})</span>`).join('')}<span><i style="box-shadow:inset 0 0 0 2px var(--mute)"></i>Planned</span></div>
    </div>`;
  const open = S.workouts.filter(w => !w.done).sort((a, b) => a.date < b.date ? -1 : 1);
  if (open.length) h += `<h2>Planned and in progress</h2><div class="list">` + open.map(w => `<div class="swipe"><button class="swdel" data-a="delopen" data-id="${esc(w.id)}">Delete</button>${wCard(w, '#workout-' + w.id, w.date > today() ? 'Planned' : 'Continue').replace('class="card"', 'class="card swc"')}</div>`).join('') + `</div>`;
  view.innerHTML = h;
}
function openDay(ds) {
  const ws = S.workouts.filter(w => w.date === ds);
  sheetCtx = {kind: 'day', ds};
  openSheet(`<div class="sheethead"><span></span><b>${fmtLong(ds)}</b><button class="link" data-a="close">Close</button></div>
    ${ws.length ? `<div class="list">${ws.map(w => wCard(w, (w.done ? '#summary-' : '#workout-') + w.id, w.done ? '' : (ds > today() ? 'Planned' : 'Continue'))).join('')}</div>` : `<p class="mute">No workout on this day.</p>`}
    <div class="sec-title">${ds > today() ? 'Plan a workout' : 'Add a workout'}</div>
    <div class="start">${Object.entries(TYPES).map(([k, t]) => `<button class="t-${k}" data-a="new" data-t="${k}" data-d="${ds}"><div class="plus">+</div><div>${t.name} Workout</div></button>`).join('')}</div>`);
}
function wCard(w, href, extra) {
  return `<a class="card" href="${href}"><span class="dot t-${w.type}"></span><div class="wk"><b>${esc(w.title || TYPES[w.type].name)}</b><span class="mute small">${fmtLong(w.date)} · ${w.exercises.length} exercises · ${nSets(w)} sets</span></div>${extra ? `<span class="tag">${extra}</span>` : '<span class="chev">›</span>'}</a>`;
}

/* ---------- Workout editor ---------- */
const getW = id => S.workouts.find(w => w.id === id);
function vWorkout(id) {
  const w = getW(id);
  if (!w) { location.hash = '#home'; return; }
  setTop(wTitle(w), {back: w.done ? '#summary-' + w.id : '#home', act: `<button class="link" data-a="savew">Save</button>`});
  let h = `<div class="wmeta"><input id="wtitle" data-in="wtitle" value="${esc(w.title)}" aria-label="Workout name"><input id="wdate" type="date" data-in="wdate" value="${esc(w.date)}" aria-label="Date"></div>`;
  h += w.exercises.map((e, i) => exBlock(w, e, i)).join('');
  h += `<button class="btn" data-a="pick">+ Add exercise</button>`;
  h += `<button class="btn sec" data-a="savew">Save workout</button>`;
  h += `<button class="btn danger" data-a="delw">Delete workout</button>`;
  view.innerHTML = h;
  view.querySelectorAll('textarea.note').forEach(grow);
}
function exBlock(w, e, i) {
  const ex = getEx(e.ex);
  const lp = lastPerf(e.ex, w);
  const ph = lp ? lp.e.sets.filter(s => filled(s)) : [];
  const atts = ex.attachments || [];
  return `<div class="swipe exsw"><button class="swdel" data-a="rmexi" data-i="${i}">Delete</button><section class="ex swc" data-i="${i}">
    <div class="exhead">${thumb(ex)}<a class="name" href="#exercise-${esc(ex.id)}">${esc(ex.name)}</a><button class="more" data-a="exmenu" data-i="${i}" aria-label="Exercise options">•••</button></div>
    <div class="nrow"><span class="nic" title="Exercise note, shown every time">${ICON_EXNOTE}</span><textarea class="note" rows="1" data-in="exnote" data-id="${esc(ex.id)}" placeholder="Exercise note">${esc(ex.note || '')}</textarea></div>
    <div class="nrow"><span class="nic" title="Note for this workout only">${ICON_NOTE}</span><textarea class="note" rows="1" data-in="note" data-i="${i}" placeholder="Workout note">${esc(e.note || '')}</textarea></div>
    ${atts.length ? `<div class="atts">${atts.map(a => `<button class="att${e.att === a ? ' on' : ''}" data-a="att" data-i="${i}" data-v="${a}" title="${ATTNAME[a]}" aria-label="${ATTNAME[a]}">${attImg(a)}</button>`).join('')}</div>` : ''}
    ${lp ? `<div class="last">Last time, ${esc(fmtD(lp.w.date))}: ${esc(ph.map(setTxt).join(' · '))}</div>` : ''}
    <div class="sets"><div class="sethead"><span>SET</span><span>KG</span><span>${ex.track === 'time' ? 'TIME' : 'REPS'}</span></div>
    ${e.sets.map((s, j) => `<div class="swipe setsw"><button class="swdel" data-a="delset" data-i="${i}" data-j="${j}">Delete</button><div class="setrow swc"><span class="n">${j + 1}</span>
      <input inputmode="decimal" data-in="w" data-i="${i}" data-j="${j}" value="${s.w ?? ''}" placeholder="${ph[j]?.w != null ? kg(ph[j].w) : '–'}" aria-label="Set ${j+1} weight">
      ${ex.track === 'time' ? `<input inputmode="numeric" data-in="t" data-i="${i}" data-j="${j}" value="${s.t != null ? fmtT(s.t) : ''}" placeholder="${ph[j]?.t != null ? fmtT(ph[j].t) : 'm:ss'}" aria-label="Set ${j+1} time">` : `<input inputmode="numeric" data-in="r" data-i="${i}" data-j="${j}" value="${s.r ?? ''}" placeholder="${ph[j]?.r ?? '–'}" aria-label="Set ${j+1} reps">`}</div></div>`).join('')}
    </div>
    <button class="addset" data-a="addset" data-i="${i}">+ Add set</button>
  </section></div>`;
}
addEventListener('resize', () => view.querySelectorAll('textarea.note').forEach(grow));
document.fonts?.ready.then(() => view.querySelectorAll('textarea.note').forEach(grow));
function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + t.offsetHeight - t.clientHeight) + 'px'; }
function newWorkout(type, date) {
  const w = {id: uid(), type, date: date || today(), title: nextTitle(type), exercises: [], done: false, created: Date.now()};
  S.workouts.push(w); save();
  location.hash = '#workout-' + w.id;
}
function addExercises(w, ids) {
  ids.forEach(id => {
    const lp = lastPerf(id, w);
    const sets = lp ? lp.e.sets.filter(s => filled(s)).map(() => ({w: null, r: null})) : [{w: null, r: null}, {w: null, r: null}, {w: null, r: null}];
    w.exercises.push({ex: id, note: '', sets: sets.length ? sets : [{w: null, r: null}]});
  });
  save();
}
async function saveWorkout(w) {
  w.exercises.forEach(e => {
    if (!e.sets.some(s => filled(s)) && e.sets.length) { // nothing typed: use the values shown as hints (last time), or mark the sets done
      const lp = lastPerf(e.ex, w), ph = lp ? lp.e.sets.filter(s => filled(s)) : [];
      e.sets = e.sets.map((s, j) => ph[j] ? {w: ph[j].w ?? null, r: ph[j].r ?? null, ...(ph[j].t != null ? {t: ph[j].t} : {}), ...(ph[j].x ? {x: true} : {})} : {w: null, r: null, x: true});
    }
    e.sets = e.sets.filter(s => filled(s));
  });
  w.exercises = w.exercises.filter(e => e.sets.length || e.note);
  if (!w.exercises.length) { toast('Add at least one set first'); w.exercises.length || render(); return; }
  w.done = true; w.saved = Date.now();
  await saveNow();
  location.hash = '#summary-' + w.id;
}

/* ---------- Exercise picker ---------- */
function openPicker(w) {
  sheetCtx = {kind: 'pick', w, q: '', m: '', eq: '', sel: [], f: ''};
  openSheet(`<div class="pickhead"><div class="sheethead"><button class="link" data-a="close">Cancel</button><b>Add exercise</b><button class="link" data-a="createex">Create</button></div>
    <input class="search" id="pq" data-in="pq" type="search" placeholder="Search exercise" autocomplete="off">
    <div class="filters" id="pfilters">${pFilters()}</div></div><div id="pfpanel"></div>
    <div id="plist"></div>
    <div class="addbar" id="addbar" hidden><button class="btn" data-a="addsel" id="addsel">Add</button></div>`, 'tall');
  pickList();
}
function pFilters(c = sheetCtx, p = 'p') {
  return `<button class="fbtn${c.eq ? ' set' : ''}${c.f === 'eq' ? ' open' : ''}" data-a="${p}f" data-f="eq">${c.eq ? EQNAME[c.eq] : 'Equipment'} ${c.f === 'eq' ? '▴' : '▾'}</button><button class="fbtn${c.m ? ' set' : ''}${c.f === 'm' ? ' open' : ''}" data-a="${p}f" data-f="m">${c.m ? MNAME[c.m] : 'Muscles'} ${c.f === 'm' ? '▴' : '▾'}</button>`;
}
function pPanel(c = sheetCtx, p = 'p') {
  if (c.f === 'eq') return `<div class="panel"><div class="ptiles">${EQUIP.map(q => `<button class="ptile${c.eq === q ? ' on' : ''}" data-a="${p}eq" data-q="${q}"><span class="eqi">${EQICON[q]}</span><b>${EQNAME[q]}</b></button>`).join('')}</div></div>`;
  const has = new Set(listEx().flatMap(e => e.muscles)); // filters list only muscles that have an exercise
  if (c.f === 'm') return `<div class="panel">${MUSCLES.map(([g, l]) => [g, l.filter(([k]) => has.has(k) || c.m === k)]).filter(([, l]) => l.length).map(([g, l]) => `<div class="sec-title">${g}</div><div class="ptiles">${l.map(([k, n]) => mTile(k, n, c.m === k, p + 'm')).join('')}</div>`).join('')}</div>`;
  return '';
}
function chips(sel) {
  return `<button class="${!sel ? 'on' : ''}" data-a="pm" data-m="">All muscles</button>` +
    MUSCLES.flatMap(([, l]) => l).map(([k, n]) => `<button class="${sel === k ? 'on' : ''}" data-a="pm" data-m="${k}">${n}</button>`).join('');
}
function filterEx(list, q, m, eq) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(e => (!m || e.muscles.includes(m)) && (!eq || e.equipment === eq) && words.every(wd => e.name.toLowerCase().includes(wd) || (EQNAME[e.equipment] || '').toLowerCase().includes(wd)));
}
function exRow(e, sel, act = 'tog') {
  const muscles = e.muscles.map(m => MNAME[m]).join(', ');
  return `<button class="pick${sel ? ' sel' : ''}" data-a="${act}" data-id="${esc(e.id)}">${thumb(e)}<span style="flex:1"><span class="nm">${esc(e.name)}</span><span class="mute small">${esc(muscles)} · ${esc(EQNAME[e.equipment] || e.equipment)}</span></span>${sel ? '<b style="color:var(--acc)">✓</b>' : ''}</button>`;
}
function pickList() {
  const c = sheetCtx, used = usedCount();
  const mine = filterEx(listEx(), c.q, c.m, c.eq).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0) || a.name.localeCompare(b.name));
  const mineIds = new Set(mine.map(e => e.id));
  const lib = []; // the big library is hidden: Kirill adds his own exercises
  const cap = c.q || c.m || c.eq ? 120 : 40;
  let h = '';
  if (mine.length) h += `<div class="sec-title">Your exercises</div>` + mine.map(e => exRow(e, c.sel.includes(e.id))).join('');
  if (!mine.length && !lib.length) h += `<div class="empty">Nothing found. Tap Create to add “${esc(c.q)}”.</div>`;
  $('#plist').innerHTML = h;
  const b = $('#addsel'); $('#addbar').hidden = !c.sel.length; b.textContent = `Add ${c.sel.length} exercise${c.sel.length > 1 ? 's' : ''}`;
}

/* ---------- Exercise create / edit ---------- */
function openExForm(id, from) {
  const ex = id ? getEx(id) : {name: from?.q || '', equipment: 'none', muscles: [], secondary: []};
  sheetCtx = {kind: 'exform', id, from, d: {name: ex.name, equipment: ex.equipment, muscles: [...ex.muscles], secondary: [...(ex.secondary || [])], image: ex.image || null, frames: ex.frames || null, libRef: ex.libRef || null, track: ex.track || 'reps', note: ex.note || '', attachments: [...(ex.attachments || [])], newBlob: null}};
  drawExForm();
}
function attBox(d) {
  if (d.equipment !== 'machine') return '';
  return `<label class="f">Attachments (choose all that fit)</label><div class="ptiles">${ATT.map(([a, n]) => `<button class="ptile${d.attachments.includes(a) ? ' on' : ''}" data-a="attf" data-v="${a}">${attImg(a)}<b>${n}</b></button>`).join('')}</div>`;
}
function drawExForm() {
  const d = sheetCtx.d, prev = d.newBlob ? URL.createObjectURL(d.newBlob) : frames(d)[0];
  const grid = key => MUSCLES.map(([g, l]) => `<div class="sec-title">${g}</div><div class="ptiles">` + l.map(([k, n]) => mTile(k, n, d[key].includes(k), 'mus', `data-k="${key}"`)).join('') + `</div>`).join('');
  openSheet(`<div class="sheethead"><button class="link" data-a="${sheetCtx.from ? 'backpick' : 'close'}">Cancel</button><b>${sheetCtx.id ? 'Edit exercise' : 'New exercise'}</b><button class="link" data-a="saveex">Save</button></div>
    <div class="imgpick">${prev ? `<img src="${esc(prev)}" alt="">` : `<div class="ph">No image</div>`}
      <div><label class="btn sec" style="width:auto">Choose image<input type="file" accept="image/*" data-in="img" hidden></label>
      <p class="small mute" style="margin:6px 0 0">PNG, JPG or GIF. GIFs stay animated.</p>${prev ? `<button class="link" data-a="noimg" style="padding-left:0">Remove image</button>` : ''}</div></div>
    <label class="f" for="exname">Title</label><input class="inp" id="exname" data-in="exname" value="${esc(d.name)}" placeholder="e.g. Hip Thrust (Smith Machine)">
    <label class="f" for="exnotef">Exercise note</label><textarea class="inp" id="exnotef" rows="3" data-in="exnoteform" placeholder="Shown every time you do this exercise">${esc(d.note)}</textarea>
    <label class="f">Track</label><div class="eqs">${[['reps', 'Weight & reps'], ['time', 'Weight & time']].map(([v, n]) => `<button class="${d.track === v ? 'on' : ''}" data-a="track" data-v="${v}">${n}</button>`).join('')}</div>
    <label class="f">Equipment</label><div class="ptiles">${EQUIP.map(q => `<button class="ptile${d.equipment === q ? ' on' : ''}" data-a="eq" data-q="${q}"><span class="eqi">${EQICON[q]}</span><b>${EQNAME[q]}</b></button>`).join('')}</div>
    <div id="attbox">${attBox(d)}</div>
    <label class="f">Main muscles</label>${grid('muscles')}
    <details class="more2"><summary class="mute" style="font-weight:600">Secondary muscles (optional)</summary>${grid('secondary')}</details>
    ${sheetCtx.id && S.exercises[sheetCtx.id] && !usedCount()[sheetCtx.id] ? `<button class="btn danger" data-a="delex">Delete exercise</button>` : ''}`);
}
async function shrink(file) {
  if (file.type === 'image/gif' || file.size < 350000) return file; // keep GIF animation
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, 720 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || file), 'image/jpeg', .85));
  } catch { return file; }
}
async function saveExForm() {
  const c = sheetCtx, d = c.d;
  d.name = d.name.trim();
  if (!d.name) { toast('Give the exercise a title'); return; }
  if (!d.muscles.length) { toast('Pick at least one main muscle'); return; }
  const id = c.id || 'c_' + uid();
  const base = S.exercises[id] || LIBMAP[id] || {};
  const ex = {id, name: d.name, equipment: d.equipment, muscles: d.muscles, secondary: d.secondary.filter(m => !d.muscles.includes(m)), custom: base.custom ?? !LIBMAP[id]};
  if (d.track === 'time') ex.track = 'time';
  if (d.equipment === 'machine' && d.attachments.length) ex.attachments = d.attachments;
  ex.note = d.note.replace(/\s+$/, '');
  if (ex.note !== (base.note || '') || base.noteEdited) ex.noteEdited = true;
  if (d.newBlob) { await store.set('img:' + id, d.newBlob); delete imgURL[id]; await loadImg(id); ex.image = 'idb:' + id; }
  else if (d.image) ex.image = d.image;
  else if (d.frames) ex.frames = d.frames;
  if (d.libRef) ex.libRef = d.libRef;
  if (!ex.image && !ex.frames && !ex.libRef && base.frames && d.frames !== null) ex.frames = base.frames;
  if (!ex.image && !ex.frames && !ex.libRef && !base.id) { const pic = seedPic(ex); if (pic) ex.image = pic; } // new exercise named like one the app has a picture for
  S.exercises[id] = ex; await saveNow();
  if (c.from) { const w = c.from.w; addExercises(w, [id]); closeSheet(); render(); toast('Exercise created and added'); }
  else { closeSheet(); render(); toast('Saved'); }
}

/* ---------- Summary ---------- */
function vSummary(id) {
  const w = getW(id);
  if (!w) { location.hash = '#home'; return; }
  setTop(w.title || TYPES[w.type].name, {back: '#home', act: `<button class="link more" data-a="wmenu" aria-label="Workout options">•••</button>`});
  const groups = {};
  w.exercises.forEach(e => {
    const ex = getEx(e.ex), sets = e.sets.filter(s => filled(s));
    ex.muscles.forEach(m => { (groups[m] = groups[m] || {sets: 0, items: []}); groups[m].sets += sets.length; groups[m].items.push({ex, e, sets}); });
  });
  const order = Object.entries(groups); // in the order the muscles were first trained
  let h = `<p class="mute meta"><span class="tag t-${w.type}">${TYPES[w.type].name}</span> ${fmtLong(w.date)}</p>`;
  h += `<h2>Muscles trained</h2><div class="mtiles">` + order.map(([m, g], k) => `<button class="mtile${k ? '' : ' on'}" data-a="msel" data-m="${m}">${MPIC.has(m) ? `<img src="img/muscles/${m}.png" alt="">` : muscleIcon(m, 90)}<b>${MNAME[m]}</b><span>${g.items.length} exercise${g.items.length > 1 ? 's' : ''}</span></button>`).join('') + `</div>`;
  h += order.map(([m, g], k) => `<div class="mus mpanel" data-m="${m}"${k ? ' hidden' : ''}><h4>${MNAME[m]}<span class="cnt">${g.items.length} exercise${g.items.length > 1 ? 's' : ''} · ${g.sets} sets</span></h4><ul>` +
    g.items.map(({ex, sets}) => { const b = best(sets); return `<li class="exli"><a href="#exercise-${esc(ex.id)}">${thumb(ex)}</a><a href="#exercise-${esc(ex.id)}">${esc(ex.name)}</a><span>${sets.length} × ${b ? esc(setTxt(b)) : '–'}</span></li>`; }).join('') + `</ul></div>`).join('');
  // compared with last time: best weight only
  const seen = new Set();
  const cmp = w.exercises.map(e => {
    if (seen.has(e.ex)) return null; seen.add(e.ex);
    const cur = Math.max(0, ...w.exercises.filter(x => x.ex === e.ex).flatMap(x => x.sets).map(s => s.w || 0));
    if (!cur) return null;
    const lp = lastWeighted(e.ex, w); if (!lp) return null;
    const hist = done().filter(x => x.date <= w.date && x.id !== w.id).map(x => Math.max(0, ...x.exercises.filter(y => y.ex === e.ex).flatMap(y => y.sets).map(s => s.w || 0))).filter(Boolean);
    return {ex: getEx(e.ex), a: lp.wt, b: cur, d: cur - lp.wt, when: lp.w.date, vals: hist.concat(cur)};
  }).filter(Boolean);
  if (cmp.length) {
    h += `<h2>Compared with last time</h2><div class="ins">` + cmp.map(c => `<div class="cmp"><a href="#exercise-${esc(c.ex.id)}">${thumb(c.ex)}</a><div><a class="nm" href="#exercise-${esc(c.ex.id)}">${esc(c.ex.name)}</a><div class="sub">${kg(c.a)} kg → ${kg(c.b)} kg</div></div><div class="cmpr">${spark(c.vals, c.d > 0 ? 'var(--good)' : c.d < 0 ? 'var(--bad)' : 'var(--same)')}<span class="delta ${c.d > 0 ? 'up' : c.d < 0 ? 'down' : 'flat'}">${c.d > 0 ? '+' : ''}${c.d ? kg(c.d) + ' kg' : 'same'} in ${period(c.when, w.date)}</span></div></div>`).join('') + `</div>`;
  }
  h += `<button class="btn sec" data-a="editw">Edit workout</button><a class="btn ghost" href="#insights-${w.type}">See ${TYPES[w.type].name.toLowerCase()} insights</a>`;
  view.innerHTML = h;
}
function lastWeighted(exId, beforeW) {
  const ws = done().filter(x => x.id !== beforeW.id && (x.date < beforeW.date || (x.date === beforeW.date && (x.created || 0) < (beforeW.created || 0))));
  for (let i = ws.length - 1; i >= 0; i--) {
    const wt = Math.max(0, ...ws[i].exercises.filter(x => x.ex === exId).flatMap(x => x.sets).map(s => s.w || 0));
    if (wt) return {w: ws[i], wt};
  }
  return null;
}
function period(from, to) {
  const d = Math.max(1, Math.round((new Date(to) - new Date(from)) / 864e5));
  if (d < 7) return d === 1 ? '1 day' : d + ' days';
  if (d < 45) { const k = Math.round(d / 7); return k === 1 ? '1 week' : k + ' weeks'; }
  if (d < 365) { const k = Math.round(d / 30.4); return k === 1 ? '1 month' : k + ' months'; }
  const y = Math.round(d / 365); return y === 1 ? '1 year' : y + ' years';
}
function deltaTag(d, dr = 0, unit = 'kg') {
  if (d > 0) return `<span class="delta up">+${kg(d)} ${unit}</span>`;
  if (d < 0) return `<span class="delta down">${kg(d)} ${unit}</span>`;
  if (dr > 0) return `<span class="delta up">+${dr} reps</span>`;
  if (dr < 0) return `<span class="delta down">${dr} reps</span>`;
  return `<span class="delta flat">same</span>`;
}

/* ---------- Insights ---------- */
function spark(vals, color) {
  const v = vals.filter(x => x != null); if (v.length < 2) return '';
  const mn = Math.min(...v), mx = Math.max(...v), W = 96, H = 34, r = mx - mn || 1;
  const pts = vals.map((x, i) => [i / (vals.length - 1) * W, H - 3 - ((x - mn) / r) * (H - 6)]);
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 3.2 : 2}" fill="${color}"/>`).join('')}</svg>`;
}
function vInsights(type) {
  type = TYPES[type] ? type : (vInsights.last || 'glutes');
  vInsights.last = type;
  setTop('Insights');
  const ws = done().filter(w => w.type === type);
  const col = TYPES[type].color;
  let h = `<div class="seg">${Object.entries(TYPES).map(([k, t]) => `<button class="${k === type ? 'on' : ''}" data-a="seg" data-t="${k}">${t.short}</button>`).join('')}</div>`;
  if (!ws.length) { view.innerHTML = h + `<div class="empty">No ${TYPES[type].name.toLowerCase()} workouts saved yet.</div>`; return; }
  h += `<p class="mute">${ws.length} workouts · ${fmtD(ws[0].date)} – ${fmtD(ws[ws.length - 1].date)}</p>`;

  // per-exercise series
  const series = {};
  ws.forEach((w, wi) => merged(w).forEach(e => {
    const b = best(e.sets); if (!b) return;
    (series[e.ex] = series[e.ex] || []).push({wi, date: w.date, w: b.w, r: b.r ?? b.t, tm: b.r == null && b.t != null, vol: e.sets.reduce((a, s) => a + (s.w || 0) * (s.r || 0), 0)});
  }));
  const prog = Object.entries(series).filter(([, s]) => s.length >= 2).map(([id, s0]) => {
    const sw = s0.filter(p => p.w);
    const weighted = sw.length >= 2, s = weighted ? sw : s0;
    const vals = s.map(p => weighted ? p.w : p.r);
    const timed = !weighted && s.every(p => p.tm);
    const first = vals[0], last = vals[vals.length - 1];
    const days = (parseD(s[s.length - 1].date) - parseD(s[0].date)) / 864e5;
    const perWk = days > 0 ? (last - first) / (days / 7) : 0;
    let stall = 1; for (let i = vals.length - 2; i >= 0 && vals[i] === last; i--) stall++;
    return {id, ex: getEx(id), s, vals, weighted, timed, first, last, d: last - first, perWk, stall, max: Math.max(...vals)};
  }).sort((a, b) => b.d - a.d || b.s.length - a.s.length);

  // muscles per workout (exercise counts)
  const mPer = ws.map(w => { const c = {}; w.exercises.forEach(e => { if (!best(e.sets) && !e.sets.length) return; getEx(e.ex).muscles.forEach(m => c[m] = (c[m] || 0) + 1); }); return c; });
  const mSets = ws.map(w => { const c = {}; w.exercises.forEach(e => { const n = e.sets.filter(s => filled(s)).length; getEx(e.ex).muscles.forEach(m => c[m] = (c[m] || 0) + n); }); return c; });

  // ---- written insights
  const notes = [];
  const growing = prog.filter(p => p.weighted && p.d > 0);
  growing.slice(0, 3).forEach(p => notes.push([`var(--good)`, `<b>${esc(p.ex.name)}</b>: ${kg(p.first)} → ${kg(p.last)} kg over ${p.s.length} sessions${p.perWk >= .5 ? `, about <b>+${kg(Math.round(p.perWk * 2) / 2)} kg a week</b>` : ''}.`, p.ex]));
  prog.filter(p => p.weighted && p.stall >= 3 && p.last > 0).slice(0, 2).forEach(p => notes.push([`var(--warn)`, `<b>${esc(p.ex.name)}</b> has stayed at ${kg(p.last)} kg for ${p.stall} sessions. Try adding 2.5 kg or a rep per set next time.`, p.ex]));
  prog.filter(p => p.weighted && p.d < 0).slice(0, 2).forEach(p => notes.push([`var(--bad)`, `<b>${esc(p.ex.name)}</b> is down from ${kg(p.max)} to ${kg(p.last)} kg.`, p.ex]));
  if (ws.length >= 2) {
    const a = mPer[mPer.length - 2], b = mPer[mPer.length - 1];
    const ch = [...new Set([...Object.keys(a), ...Object.keys(b)])].map(m => [m, (b[m] || 0) - (a[m] || 0)]).filter(([, d]) => d !== 0).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
    const up = ch.filter(c => c[1] > 0).slice(0, 2), dn = ch.filter(c => c[1] < 0).slice(0, 2);
    if (up.length || dn.length) notes.push([`#aaaaaa`, `Last workout (${fmtD(ws[ws.length - 1].date)}) vs the one before: ` +
      [up.length ? 'more ' + up.map(([m]) => `<b>${MNAME[m]}</b> (${a[m] || 0} → ${b[m]} exercises)`).join(', ') : '', dn.length ? 'less ' + dn.map(([m]) => `<b>${MNAME[m]}</b> (${a[m]} → ${b[m] || 0})`).join(', ') : ''].filter(Boolean).join('; ') + '.']);
  }
  const regs = type === 'upper' ? REGIONS.upper : REGIONS.lower;
  const regPer = mSets.map(c => regs.map(([n, ms]) => ms.reduce((a, m) => a + (c[m] || 0), 0)));
  if (type !== 'upper' && ws.length >= 2) {
    const fi = 0, bi = 1;
    const frontWeeks = regPer.filter(r => r[fi] > r[bi]).length, backWeeks = regPer.filter(r => r[bi] > r[fi]).length;
    const tf = regPer.reduce((a, r) => a + r[fi], 0), tb = regPer.reduce((a, r) => a + r[bi], 0);
    notes.push([`var(--legs)`, `Front of leg (quads) led in <b>${frontWeeks}</b> of ${ws.length} workouts, back of leg (hamstrings) in <b>${backWeeks}</b>. In total ${tf} vs ${tb} sets${tf && tb && Math.max(tf, tb) / Math.min(tf, tb) >= 1.5 ? ` — ${tf > tb ? 'hamstrings' : 'quads'} are getting noticeably less work` : ''}.`]);
  }
  if (type === 'upper' && ws.length >= 1) {
    const tp = regPer.reduce((a, r) => a + r[0], 0), tl = regPer.reduce((a, r) => a + r[1], 0);
    notes.push([`var(--upper)`, `Push vs pull: ${tp} vs ${tl} sets in total${tp && tl && Math.max(tp, tl) / Math.min(tp, tl) >= 1.4 ? ` — ${tp > tl ? 'pull (back, biceps)' : 'push (chest, shoulders, triceps)'} is behind` : ', fairly balanced'}.`]);
  }
  const allM = [...new Set(mPer.flatMap(c => Object.keys(c)))];
  const lastIdx = m => { for (let i = mPer.length - 1; i >= 0; i--) if (mPer[i][m]) return i; return -1; };
  allM.filter(m => !['cardio', 'other', 'full_body'].includes(m) && mPer.length - 1 - lastIdx(m) >= 2).slice(0, 2)
    .forEach(m => notes.push([`var(--warn)`, `<b>${MNAME[m]}</b> hasn't been trained on this day since ${fmtD(ws[lastIdx(m)].date)}.`, null, m]));
  h += `<h2>Highlights</h2><div class="ins">${notes.length ? notes.map(([c, t, ex, m]) => `<div class="insight"><i style="background:${c}"></i>${ex ? `<a href="#exercise-${esc(ex.id)}">${thumb(ex)}</a>` : m && MPIC.has(m) ? `<img class="thumb" src="img/muscles/${m}.png" alt="">` : ''}<p>${t}</p></div>`).join('') : '<p class="mute">Log a couple more workouts to see trends.</p>'}</div>`;

  // ---- progress list
  h += `<h2>Progress by exercise</h2><p class=\"lead\">Best set each session: weight if logged, otherwise reps.</p><div class="ins">${prog.length ? prog.map(p => `<a class="prog pimg" href="#exercise-${esc(p.id)}" style="color:inherit">${thumb(p.ex)}<div><div class="nm">${esc(p.ex.name)}</div><div class="sub">${p.weighted ? `${kg(p.first)} → ${kg(p.last)} kg` : p.timed ? `${fmtT(p.first)} → ${fmtT(p.last)}` : `${p.first} → ${p.last} reps`} · ${p.s.length} sessions</div></div>${spark(p.vals, p.d > 0 ? 'var(--good)' : p.d < 0 ? 'var(--bad)' : 'var(--same)')}${(p.timed ? deltaTag(0, 0) : deltaTag(p.weighted ? p.d : 0, p.weighted ? 0 : p.d))}</a>`).join('') : '<p class="mute">No exercise repeated yet.</p>'}</div>`;

  // ---- heatmap muscles x workouts
  const rows = allM.sort((a, b) => mPer.reduce((s, c) => s + (c[b] || 0), 0) - mPer.reduce((s, c) => s + (c[a] || 0), 0));
  const mxc = Math.max(1, ...mPer.flatMap(c => Object.values(c)));
  h += `<h2>Muscles per workout</h2><p class="lead">Number of exercises that target each muscle.</p><div class="ins heat"><table><thead><tr><th></th>${ws.map(w => `<th>${fmtD(w.date)}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(m => `<tr><td class="m">${MPIC.has(m) ? `<img class="hpic" src="img/muscles/${m}.png" alt="">` : ''}<span class="dot" style="background:${MCOL[m]};display:inline-block;margin-right:6px"></span>${MNAME[m]}</td>${mPer.map((c, ci) => { const v = c[m] || 0; return `<td ${v ? `data-a="openw" data-id="${esc(ws[ci].id)}"` : ''} style="background:${v ? `color-mix(in srgb,${MCOL[m]} ${25 + 75 * v / mxc}%,transparent)` : 'var(--empty)'};color:${v / mxc > .5 ? onCol(MCOL[m]) : 'var(--ink)'}">${v || ''}</td>`; }).join('')}</tr>`).join('') + `</tbody></table></div>`;

  // ---- region balance
  if (type !== 'glutes') h += `<h2>${type === 'upper' ? 'Push, pull and core' : 'Front vs back of leg'}</h2><p class="lead">Working sets per area in each workout.</p><div class="ins bars"><div class="regs">${regs.filter((_, k) => regPer.some(r => r[k])).map(([n, ms, c]) => `<div class="reg"><div class="rpics">${ms.filter(m => MPIC.has(m)).map(m => `<img src="img/muscles/${m}.png" alt="" title="${MNAME[m]}">`).join('')}</div><span><i style="background:${c}"></i>${n}</span></div>`).join('')}</div>` +
    regPer.map((r, i) => { const t = r.reduce((a, b) => a + b, 0) || 1; return `<div class="b"><span>${fmtD(ws[i].date)}</span><div class="track">${r.map((v, k) => v ? `<span style="width:${v / t * 100}%;background:${regs[k][2]};color:${onCol(regs[k][2])}">${v}</span>` : '').join('')}</div></div>`; }).join('') +
    `<div class="legend">${regs.filter((_, k) => regPer.some(r => r[k])).map(([n, , c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div></div>`;

  view.innerHTML = h;
}

/* ---------- Library ---------- */
let libQ = '';
const LIBF = {m: '', eq: '', f: ''};
function vLibrary() {
  setTop('Exercises', {act: `<button class="link" data-a="newex">New</button>`});
  view.innerHTML = `<input class="search" id="lq" data-in="lq" type="search" placeholder="Search ${listEx().length} exercises" value="${esc(libQ)}" autocomplete="off">
    <div class="filters" id="lfilters">${pFilters(LIBF, 'l')}</div><div id="lfpanel">${pPanel(LIBF, 'l')}</div><div id="llist"></div>`;
  libList();
}
function libList() {
  const used = usedCount();
  const mine = filterEx(listEx(), libQ, LIBF.m, LIBF.eq).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0) || a.name.localeCompare(b.name));
  const lib = [];
  const cap = libQ || LIBF.m || LIBF.eq ? 150 : 40;
  $('#llist').innerHTML = (mine.length ? `<div class="sec-title">Your exercises (${mine.length})</div>` + mine.map(e => exRow(e, false, 'openex')).join('') : '')  + (mine.length ? '' : `<div class="empty">No exercises found.</div>`);
}
function vExercise(id) {
  const ex = getEx(id);
  setTop(ex.name, {back: /^#(summary|workout|insights)-/.test(prevHash) ? prevHash : '#library', act: `<button class="link" data-a="editex" data-id="${esc(id)}">Edit</button>`});
  const f = frames(ex);
  const hist = done().map(w => ({w, e: merged(w).find(e => e.ex === id)})).filter(x => x.e && best(x.e.sets));
  const weighted = hist.filter(x => best(x.e.sets).w).length >= 2 || (hist.length === 1 && best(hist[0].e.sets).w);
  const ch = weighted ? hist.filter(x => best(x.e.sets).w) : hist;
  const vals = ch.map(x => weighted ? best(x.e.sets).w : (best(x.e.sets).r ?? best(x.e.sets).t ?? 0));
  let h = f.length ? `<img class="hero${f.length > 1 ? ' anim' : ''}" src="${esc(f[0])}" ${f.length > 1 ? `data-f="${esc(f.join('|'))}"` : ''} alt="">` : '';
  h += `<div class="kv"><span class="tag">${esc(EQNAME[ex.equipment] || ex.equipment)}</span>${ex.muscles.map(m => `<span class="tag" style="background:${MCOL[m]};color:${onCol(MCOL[m])}">${MNAME[m]}</span>`).join('')}${(ex.secondary || []).map(m => `<span class="tag">${MNAME[m]}</span>`).join('')}${S.exercises[id]?.custom ? '<span class="tag">Custom</span>' : ''}</div>`;
  if (ex.note) h += `<div class="exnote">${ICON_EXNOTE}<p>${esc(ex.note)}</p></div>`;
  h += `<div class="ins" style="text-align:center;background:#fff;color:#333">${bodyPics(ex.muscles, ex.secondary || [], 230)}<div class="legend" style="justify-content:center"><span><i style="background:#e53935"></i>Main</span><span><i style="background:#f5a3a1"></i>Secondary</span></div></div>`;
  if (hist.length) {
    const b = Math.max(...vals);
    h += `<div class="big"><div><b>${hist.length}</b><span>sessions</span></div><div><b>${weighted ? kg(b) : b}</b><span>${weighted ? 'best kg' : 'best reps'}</span></div><div><b>${deltaNum(vals[vals.length - 1] - vals[0])}</b><span>since first</span></div></div>`;
    if (vals.length > 1) h += `<div class="ins">${bigChart(ch.map(x => x.w.date), vals, weighted ? 'kg' : 'reps')}</div>`;
    h += `<h2>History</h2>` + hist.slice().reverse().map(({w, e}) => `<div class="mus hist"><a class="hhead" href="#summary-${esc(w.id)}"><span class="dot t-${w.type}"></span><span class="ht"><b>${esc(wTitle(w))}</b><small>${fmtLong(w.date)}</small></span><span class="chev">›</span></a>${e.note ? `<p class="small mute" style="margin:0 0 6px;white-space:pre-wrap">${esc(e.note)}</p>` : ''}<table class="htab"><colgroup><col><col><col></colgroup><thead><tr><th>Set</th><th>Weight</th><th>${ex.track === 'time' || e.sets.some(s => s.t != null) ? 'Time' : 'Reps'}</th></tr></thead><tbody>${e.sets.filter(s => filled(s)).map((s, j) => `<tr><td>${j + 1}</td><td>${s.w ? kg(s.w) + ' kg' : '–'}</td><td>${s.t != null ? fmtT(s.t) : s.r ?? (s.x ? 'done' : '–')}</td></tr>`).join('')}</tbody></table></div>`).join('');
  } else h += `<div class="empty">Not done yet.</div>`;
  if (S.exercises[id] && !ex.hidden) h += `<button class="btn danger" data-a="delexc" data-id="${esc(id)}" style="margin-top:var(--s5)">Delete exercise</button>${hist.length ? `<p class="small mute" style="text-align:center;margin:0">Your past workouts keep it.</p>` : ''}`;
  view.innerHTML = h;
}
const deltaNum = d => (d > 0 ? '+' : '') + kg(d);
function bigChart(dates, vals, unit) {
  const W = Math.min(680, view.clientWidth - 60), H = 176, mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1, L = 34;
  const x = i => L + 6 + i / (vals.length - 1) * (W - L - 34), y = v => H - 24 - (v - mn) / r * (H - 70); // room above the top point for the value bubble
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="overflow:visible" role="img" aria-label="Best ${unit} per session">
    <text x="0" y="${y(mx) + 4}" font-size="11" fill="var(--mute)">${kg(mx)}</text><text x="0" y="${y(mn) + 4}" font-size="11" fill="var(--mute)">${kg(mn)}</text>
    <polyline points="${vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="2.5"/>
    ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="var(--acc)"/><circle class="hit" data-a="dot" data-x="${x(i)}" data-y="${y(v)}" data-t="${esc(fmtD(dates[i]))}: ${kg(v)} ${unit}" cx="${x(i)}" cy="${y(v)}" r="14" fill="transparent"/>`).join('')}
    <g class="tip" style="display:none"><rect rx="6" height="22" fill="#fff" stroke="#111" stroke-width="1"/><text font-size="12" font-weight="700" fill="#111"></text></g>
    ${dates.map((d, i) => (vals.length <= 8 || i % Math.ceil(vals.length / 6) === 0 || i === vals.length - 1) ? `<text x="${x(i)}" y="${H - 4}" font-size="11" text-anchor="middle" fill="var(--mute)">${fmtD(d)}</text>` : '').join('')}</svg>`;
}

/* ---------- Backup ---------- */
function openSettings() {
  sheetCtx = {kind: 'settings'};
  openSheet(`<div class="sheethead"><span></span><b>Backup</b><button class="link" data-a="close">Done</button></div>
    <p>Your workouts are stored only on this phone. Export a backup now and then (e.g. to Files or iCloud Drive) so nothing is lost if Safari data is cleared.</p>
    <button class="btn" data-a="export">Export backup</button>
    <label class="btn sec">Import backup<input type="file" accept="application/json,.json" data-in="import" hidden></label>
    <p class="small mute foot">${S.workouts.length} workouts · ${Object.keys(S.exercises).length} of your exercises · ${Object.keys(LIBMAP).length} library exercises.<br>Library photos: free-exercise-db (public domain). Drawings: Everkinetic (CC BY-SA 4.0).</p>`);
}
async function exportData() {
  const imgs = {};
  for (const [id, ex] of Object.entries(S.exercises)) if (ex.image?.startsWith('idb:')) {
    const b = await store.get('img:' + ex.image.slice(4));
    if (b) imgs[ex.image.slice(4)] = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  }
  const blob = new Blob([JSON.stringify({app: 'gymtrack', exported: new Date().toISOString(), state: S, images: imgs})], {type: 'application/json'});
  const file = new File([blob], `gymtrack-backup-${today()}.json`, {type: 'application/json'});
  if (navigator.canShare?.({files: [file]})) { try { await navigator.share({files: [file], title: 'Gym Track backup'}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove();
}
async function importData(file) {
  try {
    const d = JSON.parse(await file.text());
    if (d.app !== 'gymtrack' || !d.state) throw 0;
    for (const [k, v] of Object.entries(d.images || {})) { const b = await (await fetch(v)).blob(); await store.set('img:' + k, b); delete imgURL[k]; await loadImg(k); }
    S = d.state; await saveNow(); closeSheet(); render(); toast('Backup restored');
  } catch { toast('That file is not a Gym Track backup'); }
}

/* ---------- events ---------- */
document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-a]'); if (!el) return;
  const a = el.dataset.a, r = route(), w = r.name === 'workout' ? getW(r.id) : null;
  const c = sheetCtx;
  switch (a) {
    case 'new': newWorkout(el.dataset.t, el.dataset.d); break;
    case 'day': openDay(el.dataset.d); break;
    case 'calm': { const [cy, cm] = calMonth.split('-').map(Number), dt = new Date(cy, cm - 1 + +el.dataset.d, 1); calMonth = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}`; render(); break; }
    case 'settings': openSettings(); break;
    case 'export': exportData(); break;
    case 'close': closeSheet(); break;
    case 'savew': saveWorkout(w); break;
    case 'editw': { closeSheet(); const ww = getW(r.id); location.hash = '#workout-' + ww.id; break; }
    case 'delw': if (el.dataset.sure) { S.workouts = S.workouts.filter(x => x !== w); await saveNow(); location.hash = '#home'; } else { el.dataset.sure = 1; el.textContent = 'Tap again to delete'; } break;
    case 'copyprev': {
      const prev = done().filter(x => x.type === w.type && x.id !== w.id).pop();
      w.exercises = prev.exercises.map(e => ({ex: e.ex, note: '', sets: e.sets.map(s => ({w: s.w, r: s.r, ...(s.t != null ? {t: s.t} : {})}))}));
      save(); render(); toast('Copied. Change the weights as you go.'); break;
    }
    case 'pick': openPicker(w); break;
    case 'addset': { const e = w.exercises[+el.dataset.i], l = e.sets[e.sets.length - 1]; e.sets.push({w: l?.w ?? null, r: l?.r ?? null, ...(l?.t != null ? {t: l.t} : {})}); save(); const y = scrollY; render(); scrollTo(0, y); break; }
    case 'delset': { const e = w.exercises[+el.dataset.i]; e.sets.splice(+el.dataset.j, 1); save(); const y = scrollY; render(); scrollTo(0, y); break; }
    case 'delopen': S.workouts = S.workouts.filter(x => x.id !== el.dataset.id); await saveNow(); render(); toast('Workout deleted'); break;
    case 'wmenu': {
      const ww = getW(r.id);
      sheetCtx = {kind: 'wmenu', id: ww.id};
      openSheet(`<div class="sheethead"><span></span><b>${esc(ww.title || TYPES[ww.type].name)}</b><button class="link" data-a="close">Close</button></div>
        <button class="btn sec" data-a="dupw">Duplicate</button>
        <button class="btn sec" data-a="editw">Edit</button>`);
      break;
    }
    case 'dupw': {
      const ww = getW(sheetCtx.id);
      openSheet(`<div class="sheethead"><button class="link" data-a="wmenu">Back</button><b>Duplicate workout</b><span style="min-width:40px"></span></div>
        <label class="f" for="dupdate">Date for the copy</label><input class="inp" id="dupdate" type="date" value="${today()}">
        <button class="btn" data-a="dupgo">Duplicate ${esc(fmtD(ww.date))} workout</button>`);
      break;
    }
    case 'dupgo': {
      const src = getW(sheetCtx.id), d = $('#dupdate').value || today();
      const nw = {id: uid(), type: src.type, date: d, title: nextTitle(src.type), done: false, created: Date.now(),
        exercises: src.exercises.map(e => ({ex: e.ex, note: e.note || '', sets: e.sets.map(s => ({w: s.w ?? null, r: s.r ?? null, ...(s.t != null ? {t: s.t} : {}), ...(s.x ? {x: true} : {})}))}))};
      S.workouts.push(nw); await saveNow(); closeSheet();
      location.hash = '#workout-' + nw.id; toast('Copy created. Change anything, then Save.');
      break;
    }
    case 'exmenu': {
      const i = +el.dataset.i;
      sheetCtx = {kind: 'exmenu', i};
      openSheet(`<div class="sheethead"><span></span><b>${esc(getEx(w.exercises[i].ex).name)}</b><button class="link" data-a="close">Close</button></div>
        <button class="btn sec" data-a="mv" data-d="-1" ${i ? '' : 'disabled'}>Move up</button>
        <button class="btn sec" data-a="mv" data-d="1" ${i < w.exercises.length - 1 ? '' : 'disabled'}>Move down</button>
        <button class="btn sec" data-a="dupex">Duplicate</button>
        <button class="btn danger" data-a="rmex">Remove from workout</button>`);
      break;
    }
    case 'mv': { const i = c.i, j = i + +el.dataset.d; [w.exercises[i], w.exercises[j]] = [w.exercises[j], w.exercises[i]]; save(); closeSheet(); render(); break; }
    case 'rmex': w.exercises.splice(c.i, 1); save(); closeSheet(); render(); break;
    case 'pm': c.m = c.m === el.dataset.m ? '' : el.dataset.m; c.f = ''; $('#pfilters').innerHTML = pFilters(); $('#pfpanel').innerHTML = ''; pickList(); break;
    case 'peq': c.eq = c.eq === el.dataset.q ? '' : el.dataset.q; c.f = ''; $('#pfilters').innerHTML = pFilters(); $('#pfpanel').innerHTML = ''; pickList(); break;
    case 'pf': c.f = c.f === el.dataset.f ? '' : el.dataset.f; $('#pfilters').innerHTML = pFilters(); $('#pfpanel').innerHTML = pPanel(); $('#sheetbox').scrollTop = 0; break;
    case 'att': { const e = w.exercises[+el.dataset.i]; e.att = e.att === el.dataset.v ? undefined : el.dataset.v; save(); el.parentNode.querySelectorAll('.att').forEach(b => b.classList.toggle('on', b.dataset.v === e.att)); break; }
    case 'dupex': { const i = sheetCtx.i, e = w.exercises[i]; w.exercises.splice(i + 1, 0, JSON.parse(JSON.stringify(e))); save(); closeSheet(); const y = scrollY; render(); scrollTo(0, y); toast('Exercise duplicated'); break; }
    case 'rmexi': w.exercises.splice(+el.dataset.i, 1); save(); { const y = scrollY; render(); scrollTo(0, y); } toast('Exercise removed'); break;
    case 'openw': location.hash = '#summary-' + el.dataset.id; break;
    case 'dot': { const svg = el.ownerSVGElement, g = svg.querySelector('.tip'), t = g.querySelector('text'), rc = g.querySelector('rect');
      svg.querySelectorAll('.hit').forEach(h => h.setAttribute('fill', 'transparent')); el.setAttribute('fill', 'color-mix(in srgb,var(--acc) 25%,transparent)');
      t.textContent = el.dataset.t; g.style.display = ''; const bw = t.getComputedTextLength() + 14, W = svg.viewBox.baseVal.width;
      let x = +el.dataset.x - bw / 2; x = Math.max(30, Math.min(W - bw - 2, x)); const y = Math.max(2, +el.dataset.y - 40);
      rc.setAttribute('x', x); rc.setAttribute('y', y); rc.setAttribute('width', bw); t.setAttribute('x', x + 7); t.setAttribute('y', y + 15); break; }
    case 'msel': view.querySelectorAll('.mtile').forEach(t => t.classList.toggle('on', t === el)); view.querySelectorAll('.mpanel').forEach(p => p.hidden = p.dataset.m !== el.dataset.m); break;
    case 'tog': { const id = el.dataset.id, k = c.sel.indexOf(id); k < 0 ? c.sel.push(id) : c.sel.splice(k, 1); pickList(); break; }
    case 'addsel': { const ww = c.w; addExercises(ww, c.sel); closeSheet(); render(); setTimeout(() => scrollTo(0, document.body.scrollHeight), 50); break; }
    case 'createex': openExForm(null, {w: c.w, q: c.q}); break;
    case 'backpick': openPicker(c.from.w); break;
    case 'eq': c.d.equipment = el.dataset.q; el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); $('#attbox').innerHTML = attBox(c.d); break;
    case 'attf': { const a = c.d.attachments, v = el.dataset.v, k = a.indexOf(v); k < 0 ? a.push(v) : a.splice(k, 1); el.classList.toggle('on', k < 0); break; }
    case 'mus': { const arr = c.d[el.dataset.k], m = el.dataset.m, k = arr.indexOf(m); k < 0 ? arr.push(m) : arr.splice(k, 1); el.classList.toggle('on', k < 0); break; }
    case 'noimg': c.d.image = null; c.d.frames = null; c.d.libRef = null; c.d.newBlob = null; drawExForm(); break;
    case 'saveex': saveExForm(); break;
    case 'track': c.d.track = el.dataset.v; el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); break;
    case 'delexc': { const xid = el.dataset.id;
      if (!el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Tap again to delete'; break; }
      if (usedCount()[xid]) S.exercises[xid].hidden = true; // keep it for past workouts, hide it everywhere else
      else { delete S.exercises[xid]; await store.del('img:' + xid); }
      (S.removedEx = S.removedEx || []).includes(xid) || S.removedEx.push(xid);
      await saveNow(); toast('Exercise deleted'); location.hash = '#library'; break; }
    case 'delex': if (el.dataset.sure) { delete S.exercises[c.id]; await store.del('img:' + c.id); await saveNow(); closeSheet(); location.hash = '#library'; } else { el.dataset.sure = 1; el.textContent = 'Tap again to delete'; } break;
    case 'seg': location.hash = '#insights-' + el.dataset.t; break;
    case 'lm': case 'leq': if (el.dataset.a === 'lm') LIBF.m = LIBF.m === el.dataset.m ? '' : el.dataset.m; else LIBF.eq = LIBF.eq === el.dataset.q ? '' : el.dataset.q; LIBF.f = ''; $('#lfilters').innerHTML = pFilters(LIBF, 'l'); $('#lfpanel').innerHTML = ''; libList(); break;
    case 'lf': LIBF.f = LIBF.f === el.dataset.f ? '' : el.dataset.f; $('#lfilters').innerHTML = pFilters(LIBF, 'l'); $('#lfpanel').innerHTML = pPanel(LIBF, 'l'); break;
    case 'openex': location.hash = '#exercise-' + el.dataset.id; break;
    case 'newex': openExForm(null, null); break;
    case 'editex': openExForm(el.dataset.id, null); break;
  }
});
/* swipe left on an in-progress workout to show Delete */
let sw = null;
document.addEventListener('touchstart', ev => {
  if (ev.target.closest('.swdel')) { sw = null; return; } // tapping Delete must not close the row first
  const c = ev.target.closest('textarea,select,button') || (ev.target.closest('input') && !ev.target.closest('.setrow')) ? null : ev.target.closest('.swipe > .swc'); document.querySelectorAll('.swipe.open').forEach(o => { if (!c || o !== c.parentNode) { o.classList.remove('open', 'moving'); o.lastElementChild.style.transform = ''; } });
  if (!c) return; const t = ev.touches[0]; sw = {c, x: t.clientX, y: t.clientY, dx: 0, open: c.parentNode.classList.contains('open'), moved: false};
}, {passive: true});
document.addEventListener('touchmove', ev => {
  if (!sw) return; const t = ev.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
  if (!sw.moved && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
  if (Math.abs(dx) > 6) sw.moved = true;
  sw.dx = Math.min(0, Math.max(-110, dx + (sw.open ? -90 : 0)));
  sw.c.parentNode.classList.add('moving'); sw.c.style.transition = 'none'; sw.c.style.transform = `translateX(${sw.dx}px)`;
}, {passive: true});
document.addEventListener('touchend', () => {
  if (!sw) return; const {c, dx, moved} = sw; sw = null; c.style.transition = '';
  const open = dx < -45; c.parentNode.classList.toggle('open', open); if (!open) setTimeout(() => c.parentNode.classList.remove('moving'), 220); else c.parentNode.classList.remove('moving'); c.style.transform = open ? 'translateX(-90px)' : '';
  if (moved) { c.dataset.noclick = 1; setTimeout(() => delete c.dataset.noclick, 350); }
});
document.addEventListener('click', ev => { const c = ev.target.closest('.swipe > .swc'); if (c && (c.dataset.noclick || c.parentNode.classList.contains('open'))) { ev.preventDefault(); ev.stopImmediatePropagation(); if (!c.dataset.noclick) { c.parentNode.classList.remove('open'); c.style.transform = ''; } } }, true);
document.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset.in; if (!k) return;
  const r = route(), w = r.name === 'workout' ? getW(r.id) : null, c = sheetCtx;
  if (k === 'w' || k === 'r') { w.exercises[+el.dataset.i].sets[+el.dataset.j][k] = num(el.value); save(); }
  else if (k === 't') { w.exercises[+el.dataset.i].sets[+el.dataset.j].t = parseT(el.value); save(); }
  else if (k === 'exnote') { setExNote(el.dataset.id, el.value); grow(el); view.querySelectorAll('textarea[data-in="exnote"]').forEach(t => { if (t !== el && t.dataset.id === el.dataset.id) { t.value = el.value; grow(t); } }); save(); }
  else if (k === 'exnoteform') { c.d.note = el.value; grow(el); }
  else if (k === 'note') { w.exercises[+el.dataset.i].note = el.value; grow(el); save(); }
  else if (k === 'wtitle') { w.title = el.value; save(); }
  else if (k === 'wdate') { if (el.value) { w.date = el.value; save(); } }
  else if (k === 'pq') { c.q = el.value; pickList(); }
  else if (k === 'lq') { libQ = el.value; libList(); }
  else if (k === 'exname') c.d.name = el.value;
});
document.addEventListener('change', async ev => {
  const el = ev.target, k = el.dataset.in;
  if (k === 'img' && el.files[0]) { sheetCtx.d.newBlob = await shrink(el.files[0]); sheetCtx.d.name = $('#exname').value; drawExForm(); }
  if (k === 'import' && el.files[0]) importData(el.files[0]);
});

/* ---------- boot ---------- */
(async () => {
  await store.open();
  const saved = await store.get('state');
  const SEED = window.SEED;
  if (saved && saved.workouts) {
    S = saved;
    // newer seed (e.g. corrected history): replace imported workouts and seed exercises, keep everything the user added
    if (SEED && (S.seedRev || 1) < (SEED.seedRev || 1)) {
      const fresh = JSON.parse(JSON.stringify(SEED));
      S.workouts = S.workouts.filter(w => !w.imported).concat(fresh.workouts);
      const usedIds = new Set(S.workouts.flatMap(w => w.exercises.map(e => e.ex)));
      for (const [id, ex] of Object.entries(S.exercises)) if (!ex.custom && !fresh.exercises[id] && !usedIds.has(id) && /^[ugl]_/.test(id)) delete S.exercises[id];
      for (const [id, ex] of Object.entries(fresh.exercises)) if (S.exercises[id]?.noteEdited) { ex.note = S.exercises[id].note; ex.noteEdited = true; }
      Object.assign(S.exercises, fresh.exercises);
      S.seedRev = SEED.seedRev; await saveNow();
    }
  } else if (SEED) { S = JSON.parse(JSON.stringify(SEED)); await saveNow(); }
  // merge in any exercises added to the seed in later app versions
  if (window.SEED?.exercises) for (const [id, ex] of Object.entries(window.SEED.exercises)) if (!S.exercises[id] && !(S.removedEx || []).includes(id)) S.exercises[id] = ex;
  // a saved copy can point to a picture file that was later replaced (e.g. old .gif drawings): use the app's current picture
  { let fixed = 0; for (const ex of Object.values(S.exercises)) { const pic = seedPic(ex); if (pic && ex.image && !ex.image.startsWith('idb:') && ex.image !== pic) { ex.image = pic; delete ex.frames; delete ex.libRef; fixed++; } } if (fixed) await saveNow(); }
  if (!S.imgV1) { // give every exercise without a working picture the app's picture for it (same id or same name)
    for (const ex of Object.values(S.exercises)) { const f = frames(ex); if (!f.length || /^https?:/.test(f[0])) { const pic = seedPic(ex); if (pic) { ex.image = pic; delete ex.frames; delete ex.libRef; } } }
    S.imgV1 = true; await saveNow();
  }
  if (!S.pruneV1) { // remove exercises that no workout uses (Dec 2026)
    const used = new Set(S.workouts.flatMap(w => w.exercises.map(e => e.ex)));
    S.removedEx = Object.keys(S.exercises).filter(id => !used.has(id));
    S.removedEx.forEach(id => delete S.exercises[id]);
    S.pruneV1 = true; await saveNow();
  }
  if (!S.titlesV1) { // number every workout per type: "Upper Body #1", ...
    for (const t of Object.keys(TYPES)) S.workouts.filter(w => w.type === t).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.created || 0) - (b.created || 0)).forEach((w, i) => w.title = `${TNAME[t]} #${i + 1}`);
    S.titlesV1 = true; await saveNow();
  }
  if (!S.notesV2) { // notes moved from workouts to exercises (Dec 2026)
    for (const w of S.workouts) for (const e of w.exercises) if (e.note && e.note.trim()) {
      const n = e.note.trim(), cur = getEx(e.ex).note || '';
      if (!cur.includes(n)) setExNote(e.ex, cur ? cur + '\n' + n : n);
      e.note = '';
    }
    S.notesV2 = true; await saveNow();
  }
  for (const ex of Object.values(S.exercises)) if (ex.image?.startsWith('idb:')) await loadImg(ex.image.slice(4));
  navigator.storage?.persist?.();
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
})();
})();
