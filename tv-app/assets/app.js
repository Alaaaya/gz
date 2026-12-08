/* شاشة البيت — واجهة تلفزيون هادئة: ساعة، مواقيت الصلاة، الطقس، تطبيقاتك، أذكار،
   ولوحة جدارية بملء الشاشة. تعمل بالريموت (الأسهم + OK + رجوع) وبمؤشر ريموت LG.
   كل البيانات محفوظة في التلفزيون نفسه فقط. */
'use strict';

// ===================== أدوات =====================
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => (n < 10 ? '0' : '') + n;
const DAY = 86400000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const G_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const PNAMES = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const CATS = ['الكل', 'إسلامية', 'صحراء وطبيعة', 'تراث سعودي', 'لوحات مرسومة', 'صوركم'];

// ===================== الإعدادات =====================
const DEF = {
  city: 'de-arrahma-mulheim', place: null, cityOk: true, method: 'auto', asr: 'auto', clock: 'city', h24: false, hijriAdj: 0,
  homeStyle: '1', prayerWidth: 'normal', prayerHeight: 'normal', interval: 15, source: 'الكل', plate: 'small', motion: true, nightDim: true,
  idle: 5, alert: 'both', sound: true, adhanSound: true, adhanVoice: 0, msg: '', favs: null, cur: null,
};
const S = (function () {
  let s = {};
  try { s = JSON.parse(localStorage.getItem('homescreen.v1') || '{}') || {}; } catch (e) { s = {}; }
  const o = {};
  Object.keys(DEF).forEach((k) => { o[k] = Object.prototype.hasOwnProperty.call(s, k) ? s[k] : DEF[k]; });
  return o;
})();
let mosqueDefaultApplied = false;
try { mosqueDefaultApplied = localStorage.getItem('homescreen.mawaqit.default.v1') === '1'; } catch (e) { /* بدون تخزين */ }
if (!mosqueDefaultApplied) {
  S.city = 'de-arrahma-mulheim'; S.place = null; S.cityOk = true; S.clock = 'city';
  try {
    localStorage.setItem('homescreen.v1', JSON.stringify(S));
    localStorage.setItem('homescreen.mawaqit.default.v1', '1');
  } catch (e) { /* متابعة بدون تخزين */ }
}
function save() { try { localStorage.setItem('homescreen.v1', JSON.stringify(S)); } catch (e) { /* التخزين ممتلئ */ } }

/** المدينة المختارة: من القائمة، أو مدينة من البحث (S.place) */
function city() {
  if (S.city === 'custom' && S.place) {
    const c = countryOf(S.place.cc);
    return { id: 'custom:' + S.place.lat + ',' + S.place.lng, name: S.place.name, lat: S.place.lat, lng: S.place.lng, tz: S.place.tz || (c ? c[2] : ''),
      cc: S.place.cc, country: S.place.country || (c ? c[1] : ''), method: c ? c[3] : 'mwl', madhab: c ? c[4] : 'shafi' };
  }
  return findPlace(S.city) || findPlace('de-arrahma-mulheim');
}
/** إعدادات الحساب: طريقة الدولة تلقائيًا إلا لو المستخدم اختار غيرها */
function popt(c) {
  c = c || city();
  return { method: S.method === 'auto' || !METHODS[S.method] ? c.method : S.method, madhab: S.asr === 'auto' ? c.madhab : S.asr, mode: c.id === Mawaqit.placeId ? 'city' : S.clock };
}
/** الوقت الحالي بتوقيت المدينة المختارة */
const nowC = () => cityNow(city(), popt().mode);
const todayPT = (now) => prayerTimes(startOfDay(now), city(), popt());
const hij = (d) => hijri(addDays(d, S.hijriAdj || 0));

function fmtTime(d, withAp) {
  if (!d || isNaN(d.getTime())) return '--:--';
  if (S.h24) return pad(d.getHours()) + ':' + pad(d.getMinutes());
  const h = d.getHours() % 12 || 12;
  return h + ':' + pad(d.getMinutes()) + (withAp ? ' ' + (d.getHours() < 12 ? 'ص' : 'م') : '');
}
function fmtLeft(min) {
  if (min < 1) return 'الآن';
  if (min < 60) return 'بعد ' + min + ' دقيقة';
  const h = Math.floor(min / 60), m = min % 60;
  const hs = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + ' ساعات';
  return 'بعد ' + hs + (m ? ' و' + m + ' دقيقة' : '');
}
function fmtDays(n) {
  if (n === 1) return 'بكرة';
  if (n === 2) return 'بعد يومين';
  if (n >= 3 && n <= 10) return 'بعد ' + n + ' أيام';
  return 'بعد ' + n + ' يوم';
}
const gregText = (d) => WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' ' + G_MONTHS[d.getMonth()];
const hijriText = (d) => { const h = hij(d); return h.d + ' ' + HIJRI_MONTHS[h.m - 1] + ' ' + h.y + 'هـ'; };

// ===================== ملاءمة الشاشة =====================
const stage = $('stage');
function fit() {
  const W = window.innerWidth, H = window.innerHeight;
  const compact = W < 900 && H > W * 0.75;
  stage.classList.toggle('compact', compact);
  const width = compact ? 600 : 1920;
  const s = compact ? W / width : Math.min(W / width, H / 1080);
  stage.style.width = width + 'px';
  stage.style.height = (compact ? H / s : 1080) + 'px';
  stage.style.transform = 'translate(' + ((W - width * s) / 2) + 'px,' + (compact ? 0 : (H - 1080 * s) / 2) + 'px) scale(' + s + ')';
  requestAnimationFrame(applyPrayerWidgetSize);
}
window.addEventListener('resize', fit);
fit();

// ===================== المعرض (صور + لوحات) =====================
let USER = []; // صور مضافة من الفلاش: {id, name, url}
function items() {
  const list = [];
  PHOTOS.forEach((p) => list.push({ id: 'p:' + p.file, type: 'photo', src: 'photos/' + p.file, pos: p.pos || '50% 50%', name: p.name, cat: p.cat, sub: p.cat }));
  Object.keys(ART).forEach((k) => list.push({ id: 'a:' + k, type: 'art', key: k, name: ART[k].name, cat: ART[k].cat, sub: ART[k].sub }));
  USER.forEach((u) => list.push({ id: u.id, type: 'photo', src: u.url, pos: '50% 50%', name: u.name, cat: 'صوركم', sub: 'من صوركم' }));
  return list;
}
const inCat = (it, cat) => cat === 'الكل' || it.cat === cat;
function itemSrc(it, W, H) {
  if (it.type === 'art') return artImage(it.key, W, H);
  return Promise.resolve(it.src);
}
function findItem(id) { return items().find((x) => x.id === id) || items()[0]; }

// ===================== التركيز والتنقل بالريموت =====================
let screen = 'home';
let modalOpen = null; // 'modal' | 'adhan' | null
let focused = null;
const lastFocus = {};
const lastFocusIdx = {}; // إذا أعيد رسم الشاشة نرجع لنفس الموضع

function scope() {
  if (modalOpen) return $(modalOpen);
  return $(screen);
}
function focusables() {
  return Array.prototype.filter.call(scope().querySelectorAll('[data-f]'), (el) => el.offsetParent !== null || el === document.activeElement);
}
function setFocus(el) {
  if (!el) return;
  if (focused && focused !== el) focused.classList.remove('f');
  focused = el;
  el.classList.add('f');
  if (!modalOpen) { lastFocus[screen] = el; lastFocusIdx[screen] = focusables().indexOf(el); }
  if (el.tagName === 'INPUT') { try { el.focus(); } catch (e) { /* لا شيء */ } }
  else if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
  keepVisible(el);
  if (el.onfocusin2) el.onfocusin2();
}
/** يحرّك القائمة الطويلة حتى يظهر العنصر المختار */
function keepVisible(el) {
  let box = el.parentElement;
  while (box && box !== stage) {
    if (box.classList.contains('scroll') || box.classList.contains('mscroll') ||
        box.classList.contains('mbox') || box.id === 'home') {
      const r = el.getBoundingClientRect(), v = box.getBoundingClientRect();
      const scale = v.height / box.offsetHeight || 1;
      const top = (r.top - v.top) / scale, bottom = (r.bottom - v.top) / scale;
      if (top < 14) box.scrollTop += top - 14;
      else if (bottom > box.clientHeight - 14) box.scrollTop += bottom - box.clientHeight + 14;
    }
    box = box.parentElement;
  }
}
function move(dir) {
  const list = focusables();
  if (!focused || list.indexOf(focused) < 0) { setFocus(list[0]); return; }
  const a = focused.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bestScore = Infinity;
  list.forEach((el) => {
    if (el === focused) return;
    const b = el.getBoundingClientRect();
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const dx = bx - ax, dy = by - ay;
    // العنصر لازم يكون كله في جهة السهم (مع سماحية صغيرة للتكبير عند التركيز)
    let main, side;
    if (dir === 'left') { if (b.right > a.left + 12) return; main = -dx; side = Math.abs(dy); }
    else if (dir === 'right') { if (b.left < a.right - 12) return; main = dx; side = Math.abs(dy); }
    else if (dir === 'up') { if (b.bottom > a.top + 12) return; main = -dy; side = Math.abs(dx); }
    else { if (b.top < a.bottom - 12) return; main = dy; side = Math.abs(dx); }
    if (main <= 0) return;
    const score = main + side * 2.2;
    if (score < bestScore) { bestScore = score; best = el; }
  });
  if (best) setFocus(best);
}
function activate(el) { if (el && el.onok) el.onok(); }

function show(id, focusEl) {
  const prev = screen;
  screen = id;
  document.querySelectorAll('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
  if (focused) focused.classList.remove('f');
  focused = null;
  if (id !== 'art') stopArt();
  if (SCREENS[id] && SCREENS[id].enter) SCREENS[id].enter(prev);
  restoreFocus(id, focusEl);
}
/** يرجع التركيز لآخر عنصر في الشاشة، حتى لو أعيد رسمها (بنفس المعرّف أو نفس الترتيب) */
function restoreFocus(id, focusEl) {
  const target = focusEl || lastFocus[id] || null;
  const list = focusables();
  let el = target && list.indexOf(target) >= 0 ? target : null;
  if (!el && target && target.id) el = list.find((x) => x.id === target.id) || null;
  if (!el && lastFocusIdx[id] >= 0) el = list[Math.min(lastFocusIdx[id], list.length - 1)];
  setFocus(el || list[0]);
}

// ===================== المفاتيح =====================
const KEY = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 461: 'back', 27: 'back', 8: 'back', 10009: 'back' };
let lastInput = Date.now();

document.addEventListener('keydown', (e) => {
  const k = KEY[e.keyCode];
  lastInput = Date.now();
  if (!k) return;
  const inInput = document.activeElement && document.activeElement.tagName === 'INPUT';
  if (inInput && (k === 'left' || k === 'right' || (k === 'back' && e.keyCode === 8))) return; // تحرير النص
  e.preventDefault();
  handleKey(k);
});

function handleKey(k) {
  if (modalOpen === 'adhan') { closeAdhan(); return; }
  if (k === 'back') { back(); return; }
  if (focused && focused.onkey && focused.onkey(k)) return;
  const scr = SCREENS[screen];
  if (!modalOpen && scr && scr.key && scr.key(k)) return;
  if (k === 'ok') activate(focused);
  else move(k);
}

/** زر الرجوع. يرجع 'exit' إن لم يبق شيء نرجع له (يستخدمه تطبيق الأندرويد). */
function back() {
  lastInput = Date.now();
  if (modalOpen === 'adhan') { closeAdhan(); return 'ok'; }
  if (modalOpen) { closeModal(); return 'ok'; }
  if (screen === 'home') { startArtScreen(); return 'ok'; }
  if (screen === 'allapps' && settingsFrom === 'settings') { settingsFrom = null; show('settings'); return 'ok'; }
  show('home');
  return 'ok';
}
window.TVApp = { back: back };

// مؤشر ريموت LG (Magic Remote) والفأرة
stage.addEventListener('mouseover', (e) => {
  if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
  const el = e.target.closest ? e.target.closest('[data-f]') : null;
  if (el && scope().contains(el) && el !== focused) setFocus(el);
});
stage.addEventListener('click', (e) => {
  lastInput = Date.now();
  if (modalOpen === 'adhan') { closeAdhan(); return; }
  if (screen === 'art' && !modalOpen) { show('home'); return; }
  const backLink = e.target.closest && e.target.closest('.back');
  if (backLink && scope().contains(backLink)) { back(); return; }
  const el = e.target.closest ? e.target.closest('[data-f]') : null;
  if (el && scope().contains(el)) { setFocus(el); if (el.tagName !== 'INPUT') activate(el); }
});
stage.addEventListener('touchstart', () => { lastInput = Date.now(); }, { passive: true });
stage.addEventListener('touchmove', () => { lastInput = Date.now(); }, { passive: true });
document.addEventListener('mousemove', () => { lastInput = Date.now(); });

// ===================== الرئيسية =====================
const ICONS = {
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z"/>',
  rain: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2M16 14v6M8 14v6M12 16v6"/>',
  storm: '<path d="M6 16.3A7 7 0 1 1 15.7 9h1.8a4.5 4.5 0 0 1 .5 9M13 11l-4 6h6l-4 6"/>',
  fog: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2M16 17H7M17 21H9"/>',
  wifi: '<path d="M12 20h.01M2 8.8a15 15 0 0 1 20 0M5 12.9a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0"/>',
  wifioff: '<path d="M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M2 2l20 20M5 12.9a10 10 0 0 1 4.2-2.6M19 12.9a10 10 0 0 0-2.3-1.6M2 8.8a15 15 0 0 1 4.2-2.8M22 8.8A15 15 0 0 0 10.7 5"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
};
const svg = (name, color, w) => '<svg viewBox="0 0 24 24" fill="none" stroke="' + (color || 'currentColor') + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round" style="color:' + (color || '#fff') + '">' + ICONS[name] + '</svg>';

// ألوان وأيقونات مرسومة للتطبيقات المعروفة: تُستخدم إذا التلفزيون ما سمح بقراءة أيقونة التطبيق
const GLYPH = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="#fff" stroke="none"/>',
  ytlogo: '<rect x="2" y="5" width="20" height="14" rx="4" fill="#fff" stroke="none"/><path d="M10 9v6l5-3z" fill="#e5231b" stroke="none"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.7 4 6 4 9.5s-1.4 6.8-4 9.5c-2.6-2.7-4-6-4-9.5s1.4-6.8 4-9.5z"/>',
  tv: '<rect x="2.5" y="5" width="19" height="13" rx="2"/><path d="M8 21h8M12 18v3M8 2l4 3 4-3"/>',
  hdmi: '<path d="M3 8h18v5l-2 3H5l-2-3z"/><path d="M8 11h8"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  quran: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  cast: '<path d="M2 16a5 5 0 0 1 5 5M2 12a9 9 0 0 1 9 9M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><path d="M2 20h.01"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
};
// [نمط البحث في المعرّف والاسم, الخلفية, أيقونة مرسومة أو null, حرف بديل بلون مختلف]
const BRANDS = [
  [/youtube/i, 'linear-gradient(135deg,#ff2b2b,#a50f0f)', 'play'],
  [/netflix|نتفليكس/i, '#0b0b0b', null, ['N', '#e50914']],
  [/shahid|شاهد/i, 'linear-gradient(135deg,#1fb58f,#0b5a48)', null, ['شاهد', '#fff']],
  [/disney/i, 'linear-gradient(135deg,#1b3f9e,#0a1a4a)', null, ['D+', '#fff']],
  [/amazon|prime/i, 'linear-gradient(135deg,#1aa3e8,#0a4a7a)', null, ['prime', '#fff']],
  [/spotify/i, 'linear-gradient(135deg,#1ed760,#0d6b2f)', 'music'],
  [/anghami|أنغامي/i, 'linear-gradient(135deg,#8e44ff,#3d1a80)', 'music'],
  [/osn/i, 'linear-gradient(135deg,#2a2a2a,#000)', null, ['OSN+', '#fff']],
  [/starz/i, 'linear-gradient(135deg,#222,#000)', null, ['STARZ', '#fff']],
  [/stc|jawwy/i, 'linear-gradient(135deg,#4f008c,#250040)', null, ['stc', '#fff']],
  [/\btod\b|beinconnect/i, 'linear-gradient(135deg,#6a1b9a,#2a0a40)', null, ['TOD', '#fff']],
  [/apple/i, 'linear-gradient(135deg,#333,#000)', 'tv'],
  [/quran|قرآن|القرآن/i, 'linear-gradient(135deg,#c8a04a,#6b4f17)', 'quran'],
  [/hdmi/i, 'linear-gradient(135deg,#3a63d8,#1a2f7a)', 'hdmi'],
  [/livetv|live tv|القنوات|البث|channel/i, 'linear-gradient(135deg,#3a63d8,#1a2f7a)', 'tv'],
  [/browser|متصفح|web browser/i, 'linear-gradient(135deg,#3a8dde,#144a8a)', 'globe'],
  [/photo|video|media|gallery|صور|الوسائط|music|موسيقى/i, 'linear-gradient(135deg,#7c5cff,#3b2a99)', 'img'],
  [/discovery|lgstore|store|apps|متجر|المتجر/i, 'linear-gradient(135deg,#e84c6a,#8a1c34)', 'grid'],
  [/setting|إعدادات/i, 'linear-gradient(135deg,#5b6478,#2a2f3c)', 'gear'],
  [/home|dashboard|المنزل/i, 'linear-gradient(135deg,#2bb0a6,#0f5a55)', 'home'],
  [/screenshare|miracast|cast|mirror|مشاركة/i, 'linear-gradient(135deg,#3a8dde,#144a8a)', 'cast'],
  [/phone|mobile|الهاتف/i, 'linear-gradient(135deg,#3a8dde,#144a8a)', 'phone'],
  [/search|بحث/i, 'linear-gradient(135deg,#5b6478,#2a2f3c)', 'search'],
];
const SOFT = ['#3b4763,#1a2133', '#2f5d62,#14302f', '#5b4a73,#2a2138', '#6b4f2f,#2e2114', '#2f4a6b,#142235', '#5a3b4b,#2a1822'];
function appStyle(app) {
  const key = app.id + ' ' + app.name;
  for (let i = 0; i < BRANDS.length; i++) if (BRANDS[i][0].test(key)) return { bg: BRANDS[i][1], icon: BRANDS[i][2], mark: BRANDS[i][3] || null };
  // لون التطبيق كما يعرّفه النظام (LG)، وإلا لون هادئ ثابت حسب الاسم
  if (app.color && /^#[0-9a-f]{6}$/i.test(app.color)) {
    const n = parseInt(app.color.slice(1), 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    if (lum < 0.72) return { bg: app.color, icon: null, mark: null }; // الألوان الفاتحة جدًا تخفي الحرف الأبيض
  }
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return { bg: 'linear-gradient(135deg,#' + SOFT[h % SOFT.length].replace(',', ',#') + ')', icon: null, mark: null };
}
function glyph(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + GLYPH[name] + '</svg>';
}
function tileFace(app, st) {
  if (st.icon) return glyph(st.icon);
  if (st.mark) {
    const t = st.mark[0];
    const size = t.length <= 1 ? 64 : t.length <= 3 ? 44 : 34;
    return '<span class="let" style="color:' + st.mark[1] + ';font-size:' + size + 'px">' + esc(t) + '</span>';
  }
  return '<span class="let">' + esc((app.name || '?').replace(/^ال/, '').charAt(0)) + '</span>';
}
function appTile(app, extra) {
  const st = appStyle(app);
  const d = document.createElement('div');
  d.className = 'app' + (extra || '');
  d.setAttribute('data-f', '');
  d.innerHTML = '<div class="tile" style="background:' + st.bg + '">' + tileFace(app, st) +
    '<span class="star">★</span></div><div class="nm">' + esc(app.name) + '</div>';
  if (app.id !== '__all') {
    Platform.appImage(app).then((im) => {
      if (!im) return;
      // نجرب كل مسارات الأيقونة بالترتيب؛ إن فشلت كلها تبقى الأيقونة المرسومة
      const urls = [im.data].concat(im.alts || []);
      const t = d.querySelector('.tile');
      const tryNext = (i) => {
        if (i >= urls.length) return;
        const img = new Image();
        img.className = im.kind === 'banner' ? 'ban' : 'ico';
        img.onload = () => {
          if (!img.naturalWidth) { tryNext(i + 1); return; }
          t.innerHTML = '';
          t.appendChild(img);
          t.insertAdjacentHTML('beforeend', '<span class="star">★</span>');
          if (im.kind === 'banner') t.style.background = '#000';
        };
        img.onerror = () => tryNext(i + 1);
        img.src = urls[i];
      };
      tryNext(0);
    });
  }
  return d;
}

let APPS = [];
function favApps() {
  let favs = S.favs;
  if (!favs) {
    // أول تشغيل: نختار المشهورة إن وُجدت، ثم نكمل من القائمة
    const pref = [/youtube\.tv$|youtube\.leanback|^youtube/i, /shahid/i, /netflix/i, /quran/i, /photos/i, /disney/i];
    favs = [];
    pref.forEach((re) => { const a = APPS.find((x) => re.test(x.id) && favs.indexOf(x.id) < 0); if (a) favs.push(a.id); });
    APPS.forEach((a) => { if (favs.length < 6 && favs.indexOf(a.id) < 0 && !/settings|vending|launcher/i.test(a.id)) favs.push(a.id); });
  }
  return favs.map((id) => APPS.find((a) => a.id === id)).filter(Boolean).slice(0, 6);
}
function launchApp(app) {
  if (!Platform.launch(app.id)) toast(Platform.kind === 'browser' ? 'معاينة: يفتح «' + app.name + '» على التلفزيون' : 'ما قدرت أفتح «' + app.name + '»');
}
function renderApps() {
  const box = $('apps');
  box.innerHTML = '';
  favApps().forEach((app) => {
    const t = appTile(app);
    t.onok = () => launchApp(app);
    box.appendChild(t);
  });
  const all = appTile({ id: '__all', name: 'كل التطبيقات' });
  all.querySelector('.tile').innerHTML = glyph('grid');
  all.querySelector('.tile').style.background = 'linear-gradient(135deg,#3b4763,#1a2133)';
  all.onok = () => { appsMode = 'run'; show('allapps'); };
  box.appendChild(all);
}

function greeting(now) {
  const h = now.getHours();
  const hi = h >= 4 && h < 12 ? 'صباح الخير' : 'مساء الخير';
  let sub;
  if (hij(now).m === 9) sub = 'رمضان كريم';
  else if (now.getDay() === 5 && h < 18) sub = 'جمعة مباركة';
  else if (h >= 4 && h < 12) sub = 'يومكم سعيد';
  else if (h < 17) sub = 'طاب يومكم';
  else if (h < 23) sub = 'كل شي جاهز لسهرة هادئة';
  else sub = 'تصبحون على خير';
  return hi + '<small>' + sub + '</small>';
}

function renderPray(now) {
  const c = city();
  const np = nextPrayer(c, now, popt(c));
  const pt = todayPT(now);
  const row = Object.keys(PNAMES).map((k) => '<div class="' + (np && k === np.key && (S.homeStyle === '2' || np.time.getDate() === now.getDate()) ? 'on' : '') + '">' + PNAMES[k] + '<b>' + fmtTime(pt[k]) + '</b></div>').join('');
  $('pray').innerHTML = '<div class="k">الصلاة القادمة · ' + esc(S.homeStyle === '2' && c.id === Mawaqit.placeId ? 'جامع الرحمة · مولهايم' : c.name) + (c.id === Mawaqit.placeId ? ' · ' + (Mawaqit.times(startOfDay(now), c) ? 'MAWAQIT' : 'حساب محلي') : '') + '</div>' +
    (np ? '<div class="n">' + np.name + ' ' + fmtTime(np.time) + '</div><div class="c">' + fmtLeft(np.minutes) + '</div>' : '') +
    '<div class="row">' + row + '</div>';
  applyPrayerWidgetSize();
  return np;
}

const WIDGET_SIZES = ['small', 'normal', 'large', 'xlarge'];
const WIDGET_LABELS = { small: 'صغير', normal: 'عادي', large: 'كبير', xlarge: 'كبير جداً' };
function widgetSize(value) { return WIDGET_SIZES.indexOf(value) < 0 ? 'normal' : value; }
function applyPrayerWidgetSize() {
  const home = $('home'), widget = $('pray');
  if (!widget || !home.classList.contains('on')) return;
  const wi = WIDGET_SIZES.indexOf(widgetSize(S.prayerWidth));
  const hi = WIDGET_SIZES.indexOf(widgetSize(S.prayerHeight));
  const compact = stage.classList.contains('compact');
  const wf = [0.75, 1, 1.15, 1.3][wi], hf = [0.8, 1, 1.25, 1.5][hi];
  const width = compact ? 544 * [0.8, 0.9, 0.95, 1][wi] : (S.homeStyle === '2' ? 900 : 520) * wf;
  const font = Math.max(0.8, Math.min(1.22, Math.sqrt(wf * hf)));
  widget.style.width = width + 'px';
  widget.style.minHeight = (compact ? 290 : 320) * hf + 'px';
  widget.style.padding = (compact ? 20 : 24) * font + 'px';
  widget.style.display = 'flex';
  widget.style.flexDirection = 'column';
  widget.style.justifyContent = 'center';
  widget.style.marginLeft = compact ? 'auto' : '';
  widget.style.marginRight = compact ? 'auto' : '';
  const sizes = { '.k': 22, '.n': compact ? 44 : 54, '.c': 26, '.row': 19, '.row b': 21 };
  Object.keys(sizes).forEach((selector) => {
    widget.querySelectorAll(selector).forEach((el) => { el.style.fontSize = sizes[selector] * font + 'px'; });
  });
  const heading = widget.querySelector('.k');
  if (heading) heading.style.whiteSpace = 'normal';
  const row = widget.querySelector('.row');
  if (row) { row.style.height = 'auto'; row.style.padding = '16px 0 0'; }
  const clock = home.querySelector('.clock');
  if (compact) {
    clock.style.width = '';
    clock.querySelector('.t').style.fontSize = '';
    clock.querySelector('.d').style.fontSize = '';
    return;
  }
  const freeWidth = 1728 - width - 48;
  clock.style.width = freeWidth + 'px';
  clock.querySelector('.t').style.fontSize = Math.min(168, freeWidth * 0.24) + 'px';
  clock.querySelector('.d').style.fontSize = Math.min(30, freeWidth * 0.045) + 'px';
  const apps = $('apps').parentElement, cards = $('cards').parentElement;
  apps.style.top = Math.max(590, widget.offsetTop + widget.offsetHeight + 42, clock.offsetTop + clock.offsetHeight + 42) + 'px';
  cards.style.top = Math.max(850, apps.offsetTop + apps.offsetHeight + 42) + 'px';
  const hint = home.querySelector('.hint');
  hint.style.top = Math.max(1020, cards.offsetTop + cards.offsetHeight + 30) + 'px';
  hint.style.bottom = 'auto';
}

// المناسبات القادمة (تُحسب مرة في اليوم)
let evCache = { day: -1, list: [] }, evIdx = 0;
function events(now) {
  const day = startOfDay(now).getTime();
  if (evCache.day === day) return evCache.list;
  const list = [];
  const seen = {};
  const saudi = city().cc === 'sa';
  for (let i = 0; i < 400 && list.length < 6; i++) {
    const d = addDays(now, i), h = hij(d);
    let name = null;
    if (h.m === 9 && h.d === 1) name = 'رمضان';
    else if (h.m === 10 && h.d === 1) name = 'عيد الفطر';
    else if (h.m === 12 && h.d === 9) name = 'يوم عرفة';
    else if (h.m === 12 && h.d === 10) name = 'عيد الأضحى';
    else if (saudi && d.getMonth() === 1 && d.getDate() === 22) name = 'يوم التأسيس';
    else if (saudi && d.getMonth() === 8 && d.getDate() === 23) name = 'اليوم الوطني';
    if (name && !seen[name]) { seen[name] = 1; list.push({ name, days: i }); }
  }
  evCache = { day, list };
  return list;
}
// One occasion state powers both home styles, including Ramadan greetings.
function eventState(now) {
  const h = hij(now), list = events(now);
  if (!list.length) return { name: '', days: null, text: ['المناسبات', ''] };
  if (evIdx === 0 && h.m === 9 && !(h.d === 1 && list[0].days === 0)) {
    return { name: 'رمضان', days: 0, ramadanDay: h.d, text: ['رمضان كريم', 'اليوم ' + h.d + ' رمضان'] };
  }
  const ev = list[evIdx % list.length];
  return { name: ev.name, days: ev.days, text: ev.days === 0 ?
    ['اليوم ' + ev.name, ev.name === 'رمضان' ? 'رمضان كريم' : 'كل عام وأنتم بخير'] :
    [ev.name + ' ' + fmtDays(ev.days), 'OK للمناسبة التالية'] };
}
function eventText(now) { return eventState(now).text; }

const EVENT_PHOTOS = {
  'رمضان': 'events/ramadan.jpg',
  'عيد الفطر': 'events/fitr.jpg',
  'يوم عرفة': 'arafat.jpg',
  'عيد الأضحى': 'events/adha.jpg',
  'يوم التأسيس': 'events/founding.jpg',
  'اليوم الوطني': 'events/national.jpg',
};
const EVENT_FALLBACK = 'home-style2/events/generic.jpg';
function eventPhoto(name) { return EVENT_PHOTOS[name] ? 'home-style2/' + EVENT_PHOTOS[name] : EVENT_FALLBACK; }
function eventProgress(ev) {
  if (ev.ramadanDay) return Math.max(0, Math.min(1, ev.ramadanDay / 30));
  if (ev.days === null) return 0;
  return Math.max(0, Math.min(1, (355 - ev.days) / 355));
}
function updateEventCard(now) {
  if (!$('evT')) return;
  const ev = eventState(now), card = $('cEv');
  $('evT').textContent = ev.text[0];
  $('evS').textContent = ev.text[1];
  if (S.homeStyle !== '2') return;
  const image = eventPhoto(ev.name);
  card.style.backgroundImage = 'url(' + JSON.stringify(image) + '), url(' + JSON.stringify(EVENT_FALLBACK) + ')';
  card.setAttribute('data-occasion', ev.name);
  const ring = $('eventRing');
  if (!ring) return;
  ring.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="track" cx="50" cy="50" r="44"/><circle class="progress" cx="50" cy="50" r="44" stroke-dasharray="' + (eventProgress(ev) * 276.46).toFixed(2) + ' 276.46"/></svg><strong>' +
    (ev.ramadanDay || (ev.days === null ? '—' : ev.days)) + '<small>' + (ev.ramadanDay ? 'رمضان' : 'يوم') + '</small></strong>';
}

function adhkarKind(now) {
  const pt = todayPT(now);
  return now >= pt.fajr && now < pt.asr ? 'morning' : 'evening';
}

function applyHomeStyle() {
  $('home').classList.toggle('style2', S.homeStyle === '2');
}
function renderCards() {
  const box = $('cards');
  const now = nowC();
  const cur = findItem(S.cur);
  const ev = eventText(now);
  const kind = adhkarKind(now);
  box.innerHTML =
    '<div class="card" data-f id="cDhikr"><div class="ic" style="background:rgba(255,214,138,.16)">' + svg(kind === 'morning' ? 'sun' : 'moon', '#ffd68a') + '</div><div class="tx"><b>' + (kind === 'morning' ? 'أذكار الصباح' : 'أذكار المساء') + '</b><span>دقيقتين مع الذكر</span></div></div>' +
    '<div class="card" data-f id="cArt"><div class="ic th" id="cArtImg"></div><div class="tx"><b>اللوحة الجدارية</b><span>' + esc(cur ? cur.name : '') + '</span></div></div>' +
    '<div class="card" data-f id="cEv"><div class="ic" style="background:rgba(52,211,153,.14)">' + svg('cal', '#34d399') + '</div><div class="tx"><b id="evT">' + esc(ev[0]) + '</b><span id="evS">' + esc(ev[1]) + '</span></div></div>' +
    '<div class="card" data-f id="cMsg"><div class="ic" style="background:rgba(143,176,255,.16)">' + svg('msg', '#8fb0ff') + '</div><div class="tx"><b>رسالة العائلة</b><span>' + (S.msg ? '«' + esc(S.msg) + '»' : 'اضغط OK لكتابة رسالة') + '</span></div></div>';
  if (S.homeStyle === '2') {
    Array.prototype.forEach.call(box.children, (card) => card.classList.add('photo-card'));
    const ring = document.createElement('div');
    ring.className = 'event-ring'; ring.id = 'eventRing';
    $('cEv').appendChild(ring);
    const mark = document.createElement('div');
    mark.className = 'message-mark'; mark.innerHTML = svg('msg', '#e9c98a');
    $('cMsg').appendChild(mark);
  }
  const artCard = $('cArt'), artThumb = $('cArtImg');
  if (cur) itemSrc(cur, S.homeStyle === '2' ? 800 : 320, S.homeStyle === '2' ? 450 : 180).then((src) => {
    // A late gallery render must not overwrite a newer selection.
    if ($('cArt') !== artCard || findItem(S.cur).id !== cur.id) return;
    const img = document.createElement('img');
    img.src = src; img.style.objectPosition = cur.pos || '50% 50%';
    artThumb.appendChild(img);
    if (S.homeStyle === '2') {
      artCard.style.backgroundImage = 'url(' + JSON.stringify(src) + '), url(' + JSON.stringify(EVENT_FALLBACK) + ')';
      artCard.style.backgroundPosition = cur.pos || '50% 50%';
    }
  });
  updateEventCard(now);
  $('cDhikr').onok = () => { dhikrKind = adhkarKind(nowC()); dhikrIdx = 0; dhikrLeft = null; show('adhkar'); };
  $('cArt').onok = () => show('pick');
  $('cEv').onok = () => { evIdx++; updateEventCard(nowC()); };
  $('cMsg').onok = editMessage;
  applyPrayerWidgetSize();
}

function renderHomeBg() {
  const cur = findItem(S.cur);
  if (!cur) return;
  itemSrc(cur, 480, 270).then((src) => { $('hbg').innerHTML = '<img src="' + src + '" style="object-position:' + (cur.pos || '50% 50%') + '">'; });
}

// الطقس من Open-Meteo (مجاني وبدون مفتاح)
const WX = (code, day) => {
  if (code === 0) return [day ? 'sun' : 'moon', 'صافي'];
  if (code <= 2) return ['cloud', 'غائم جزئيًا'];
  if (code === 3) return ['cloud', 'غائم'];
  if (code === 45 || code === 48) return ['fog', 'ضباب'];
  if (code >= 51 && code <= 57) return ['rain', 'رذاذ'];
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return ['rain', 'مطر'];
  if (code >= 71 && code <= 77) return ['cloud', 'ثلج'];
  if (code >= 95) return ['storm', 'عاصفة رعدية'];
  return ['cloud', ''];
};
let weather = null;
try { weather = JSON.parse(localStorage.getItem('homescreen.wx') || 'null'); } catch (e) { weather = null; }
function loadWeather() {
  const c = city();
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lng +
    '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,weather_code&forecast_days=2&timezone=auto';
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  if (ctl) setTimeout(() => ctl.abort(), 12000);
  fetch(url, ctl ? { signal: ctl.signal } : {}).then((r) => r.json()).then((j) => {
    if (!j || !j.current) return;
    weather = { city: c.id, t: Math.round(j.current.temperature_2m), code: j.current.weather_code, day: !!j.current.is_day,
      max: Math.round(j.daily.temperature_2m_max[0]), tmax: Math.round(j.daily.temperature_2m_max[1]), at: Date.now() };
    try { localStorage.setItem('homescreen.wx', JSON.stringify(weather)); } catch (e) { /* لا شيء */ }
    renderWeather();
  }).catch(() => { /* بدون إنترنت: نعرض آخر قراءة إن وجدت */ });
}
function renderWeather() {
  const el = $('wx');
  if (!weather || weather.city !== city().id || Date.now() - weather.at > 6 * 3600000) { el.style.display = 'none'; return; }
  el.style.display = '';
  const w = WX(weather.code, weather.day);
  const h = nowC().getHours();
  const extra = (h >= 17 || h < 4 ? 'بكرة ' : 'العظمى ') + '<span class="ltr">' + (h >= 17 || h < 4 ? weather.tmax : weather.max) + '°</span>';
  el.innerHTML = svg(w[0], '#ffd68a') + '<span><span class="ltr">' + weather.t + '°</span> ' + w[1] + ' · ' + extra + '</span>';
}
function renderNet() {
  const on = navigator.onLine !== false;
  $('net').className = 'chip' + (on ? '' : ' off');
  $('net').innerHTML = svg(on ? 'wifi' : 'wifioff', on ? '#8fb0ff' : '#fca5a5') + (on ? 'متصل' : 'بدون إنترنت');
}
window.addEventListener('online', () => { renderNet(); loadWeather(); });
window.addEventListener('offline', renderNet);

function tickHome() {
  const now = nowC();
  $('hello').innerHTML = greeting(now);
  const ap = S.h24 ? '' : '<small>' + (now.getHours() < 12 ? 'ص' : 'م') + '</small>';
  $('clk').innerHTML = fmtTime(now) + ap;
  $('dates').innerHTML = gregText(now) + ' · <span>' + hijriText(now) + '</span>';
  renderPray(now);
  updateEventCard(now);
  renderWeather();
  renderNet();
}

$('gear').onok = () => show('settings');

// ===================== اللوحة الجدارية =====================
let artList = [], artIdx = 0, artTimer = null, artLayer = 0, artToken = 0, infoTimer = null;

function startArtScreen(fromId) {
  const all = items();
  artList = all.filter((it) => inCat(it, S.source));
  if (!artList.length) artList = all;
  const id = fromId || S.cur;
  artIdx = Math.max(0, artList.findIndex((x) => x.id === id));
  show('art');
}
function stopArt() { clearTimeout(artTimer); artTimer = null; }
function showArt(i, instant) {
  if (!artList.length) return;
  artIdx = (i + artList.length) % artList.length;
  const it = artList[artIdx];
  S.cur = it.id; save();
  const token = ++artToken;
  itemSrc(it, 1920, 1080).then((src) => {
    if (token !== artToken || screen !== 'art') return;
    const img = new Image();
    img.onload = img.onerror = () => {
      if (token !== artToken || screen !== 'art') return;
      artLayer = 1 - artLayer;
      const on = $(artLayer ? 'layB' : 'layA'), off = $(artLayer ? 'layA' : 'layB');
      img.style.objectPosition = it.pos || '50% 50%';
      img.className = 'kb' + (artIdx % 2);
      img.style.setProperty('--dur', (S.interval * 60 + 10) + 's');
      on.innerHTML = '';
      on.appendChild(img);
      if (instant) { on.style.transition = 'none'; off.style.transition = 'none'; }
      on.classList.add('on'); off.classList.remove('on');
      if (instant) setTimeout(() => { on.style.transition = ''; off.style.transition = ''; }, 50);
      setTimeout(() => { if (token === artToken && !off.classList.contains('on')) off.innerHTML = ''; }, 2600);
      $('aname').innerHTML = esc(it.name) + '<small>' + esc(it.sub || it.cat) + ' · ' + (artIdx + 1) + ' من ' + artList.length + '</small>';
    };
    img.src = src;
  });
  clearTimeout(artTimer);
  artTimer = setTimeout(() => showArt(artIdx + 1), S.interval * 60000);
}
function tickArt() {
  const now = nowC();
  $('atm').textContent = fmtTime(now);
  const np = nextPrayer(city(), now, popt());
  $('apr').textContent = np ? np.name + ' ' + fmtLeft(np.minutes) : '';
  $('plate').className = 'plate' + (S.plate === 'big' ? ' big' : S.plate === 'hide' ? ' hide' : '');
  $('fshade').className = 'fshade fill' + (S.plate === 'hide' ? ' hide' : '');
  $('art').classList.toggle('still', !S.motion);
  // إضاءة خافتة بعد العشاء بنصف ساعة حتى قبل الفجر بنصف ساعة
  let dim = 0;
  if (S.nightDim) {
    const pt = todayPT(now);
    if (now.getTime() > pt.isha.getTime() + 30 * 60000 || now.getTime() < pt.fajr.getTime() - 30 * 60000) dim = 0.5;
  }
  $('dim').style.opacity = dim;
}
function flashArtInfo() {
  $('artinfo').classList.add('on');
  clearTimeout(infoTimer);
  infoTimer = setTimeout(() => $('artinfo').classList.remove('on'), 4000);
}

// ===================== اختيار اللوحة =====================
let pickCat = 'الكل';
function renderPick() {
  const tabs = $('ptabs');
  tabs.innerHTML = '';
  CATS.forEach((c) => {
    const t = document.createElement('span');
    t.setAttribute('data-f', '');
    t.textContent = c;
    if (c === pickCat) t.className = 'sel';
    t.onok = () => { pickCat = c; renderPick(); setFocus(Array.prototype.find.call($('ptabs').children, (x) => x.textContent === c)); };
    tabs.appendChild(t);
  });
  const grid = $('pgrid');
  grid.innerHTML = '';
  items().filter((it) => inCat(it, pickCat)).forEach((it) => {
    const d = document.createElement('div');
    d.className = 'th' + (it.id === S.cur ? ' cur' : '');
    d.setAttribute('data-f', '');
    d.innerHTML = '<div class="im"></div><div class="lb"><span>' + esc(it.name) + '</span><small>' + esc(it.sub || it.cat) + '</small></div>';
    itemSrc(it, 480, 270).then((src) => { d.querySelector('.im').innerHTML = '<img src="' + src + '" style="object-position:' + (it.pos || '50% 50%') + '">'; });
    d.onok = () => { S.source = pickCat; save(); startArtScreen(it.id); };
    grid.appendChild(d);
  });
  if (Platform.canPickFiles && (pickCat === 'الكل' || pickCat === 'صوركم')) {
    const d = document.createElement('div');
    d.className = 'th add';
    d.setAttribute('data-f', '');
    d.innerHTML = '<div class="im">' + svg('img', '#c7d0e6', 1.6) + '</div><div class="lb"><span>أضف صوركم</span><small>من فلاش USB</small></div>';
    d.onok = pickFiles;
    grid.appendChild(d);
  } else if (pickCat === 'صوركم' && !USER.length) {
    grid.innerHTML = '<div class="empty" style="grid-column:1/-1">صوركم تنضاف مع تحديث التطبيق: أرسلها وتظهر هنا.</div>';
  }
  renderPickOpts();
}
function renderPickOpts() {
  const box = $('popts');
  box.innerHTML = '';
  ['interval', 'motion', 'plate', 'nightDim'].forEach((k) => {
    const o = OPTS[k];
    const sp = document.createElement('span');
    sp.setAttribute('data-f', '');
    sp.innerHTML = o.short + ': <b>' + esc(optLabel(k)) + '</b>';
    sp.onok = () => { cycle(k, 1); sp.innerHTML = o.short + ': <b>' + esc(optLabel(k)) + '</b>'; };
    box.appendChild(sp);
  });
}

// ===================== كل التطبيقات =====================
let appsMode = 'run'; // run | edit
let settingsFrom = null;
function renderAllApps() {
  $('asub').textContent = appsMode === 'edit' ? 'اختر حتى 6 تطبيقات تظهر في الرئيسية (OK للإضافة أو الإزالة)' : 'OK لفتح التطبيق';
  const tabs = $('atabs');
  tabs.innerHTML = '';
  [['run', 'تشغيل'], ['edit', 'تعديل المفضلة']].forEach((m) => {
    const t = document.createElement('span');
    t.setAttribute('data-f', '');
    t.textContent = m[1];
    if (m[0] === appsMode) t.className = 'sel';
    t.onok = () => { appsMode = m[0]; renderAllApps(); setFocus(Array.prototype.find.call($('atabs').children, (x) => x.textContent === m[1])); };
    tabs.appendChild(t);
  });
  const grid = $('agrid');
  grid.innerHTML = '';
  const favs = favApps().map((a) => a.id);
  if (!APPS.length) { grid.innerHTML = '<div class="empty" style="grid-column:1/-1">ما قدرت أقرأ قائمة التطبيقات من التلفزيون.</div>'; return; }
  APPS.forEach((app) => {
    const t = appTile(app, favs.indexOf(app.id) >= 0 && appsMode === 'edit' ? ' fav' : '');
    t.onok = () => {
      if (appsMode === 'run') { launchApp(app); return; }
      let f = favApps().map((a) => a.id);
      const i = f.indexOf(app.id);
      if (i >= 0) f.splice(i, 1);
      else if (f.length >= 6) { toast('المفضلة 6 تطبيقات بالكثير، شيل واحد أول'); return; }
      else f.push(app.id);
      S.favs = f; save();
      t.classList.toggle('fav', f.indexOf(app.id) >= 0);
      renderApps();
    };
    grid.appendChild(t);
  });
}

// ===================== الأذكار =====================
let dhikrKind = 'morning', dhikrIdx = 0, dhikrLeft = null;
function renderDhikr() {
  const list = ADHKAR[dhikrKind];
  const it = list[dhikrIdx];
  if (dhikrLeft === null) dhikrLeft = it[1];
  $('dtitle').textContent = dhikrKind === 'morning' ? 'أذكار الصباح' : 'أذكار المساء';
  $('dtxt').textContent = it[0];
  $('dtxt').className = 'txt' + (it[0].length > 120 ? ' long' : '');
  $('dpos').textContent = (dhikrIdx + 1) + ' من ' + list.length;
  $('dring').textContent = dhikrLeft === 0 ? '✓' : dhikrLeft;
  $('dring').className = 'ring' + (dhikrLeft === 0 ? ' done' : '');
}
function dhikrGo(d) {
  const n = ADHKAR[dhikrKind].length;
  dhikrIdx = Math.min(n - 1, Math.max(0, dhikrIdx + d));
  dhikrLeft = null;
  renderDhikr();
}
$('dbox').onkey = (k) => {
  if (k === 'left') { dhikrGo(1); return true; }
  if (k === 'right') { dhikrGo(-1); return true; }
  return false;
};
$('dbox').onok = () => {
  if (dhikrLeft > 0) dhikrLeft--;
  renderDhikr();
  if (dhikrLeft === 0) {
    if (dhikrIdx < ADHKAR[dhikrKind].length - 1) setTimeout(() => { if (dhikrLeft === 0 && screen === 'adhkar') dhikrGo(1); }, 600);
    else toast('تقبّل الله منكم');
  }
};
function renderDhikrTabs() {
  const tabs = $('dtabs');
  tabs.innerHTML = '';
  [['morning', 'الصباح'], ['evening', 'المساء']].forEach((m) => {
    const t = document.createElement('span');
    t.setAttribute('data-f', '');
    t.textContent = m[1];
    if (m[0] === dhikrKind) t.className = 'sel';
    t.onok = () => { dhikrKind = m[0]; dhikrIdx = 0; dhikrLeft = null; renderDhikr(); renderDhikrTabs(); setFocus($('dbox')); };
    tabs.appendChild(t);
  });
}

// ===================== الإعدادات =====================
const OPTS = {
  homeStyle: { label: 'شكل الشاشة الرئيسية', hint: 'اختر مظهر الشاشة الرئيسية', values: () => ['1', '2'], text: (v) => v === '2' ? 'الستايل 2' : 'الستايل 1' },
  prayerWidth: { label: 'عرض ويدجت الصلاة', hint: 'يتكيف مع مساحة الشاشة', values: () => WIDGET_SIZES, text: (v) => WIDGET_LABELS[widgetSize(v)] },
  prayerHeight: { label: 'طول ويدجت الصلاة', hint: 'حجم النص والمساحة العمودية', values: () => WIDGET_SIZES, text: (v) => WIDGET_LABELS[widgetSize(v)] },
  city: { label: 'المدينة', hint: 'للصلاة والطقس', values: () => [S.city], text: () => { const c = city(); return c.name + '، ' + c.country; }, open: () => chooseCity() },
  method: { label: 'طريقة حساب الصلاة', short: 'طريقة الحساب', hint: 'التلقائي حسب دولة المدينة', values: () => ['auto'].concat(Object.keys(METHODS)),
    text: (v) => (v === 'auto' || !METHODS[v] ? 'تلقائي: ' + METHODS[city().method][0] : METHODS[v][0]) },
  asr: { label: 'حساب العصر', values: () => ['auto', 'shafi', 'hanafi'],
    text: (v) => { const m = v === 'auto' ? city().madhab : v; return (v === 'auto' ? 'تلقائي: ' : '') + (m === 'hanafi' ? 'الحنفي' : 'الجمهور'); } },
  clock: { label: 'الوقت المعروض', hint: () => (Zone.shift(city(), new Date(), 'city') ? 'منطقة التلفزيون الزمنية تختلف عن المدينة' : 'لو ساعة التطبيق تختلف عن ساعة التلفزيون'), values: () => ['city', 'device'],
    text: (v) => (v === 'device' ? 'ساعة التلفزيون كما هي' : 'بتوقيت المدينة') },
  h24: { label: 'شكل الساعة', values: () => [false, true], text: (v) => (v ? '24 ساعة' : '12 ساعة') },
  hijriAdj: { label: 'تعديل التاريخ الهجري', hint: 'إن اختلف يوم عن التقويم', values: () => [0, 1, -1], text: (v) => (v === 0 ? 'بدون تعديل' : v > 0 ? 'يوم زيادة' : 'يوم نقص') },
  interval: { label: 'تبديل اللوحة', short: 'التبديل', values: () => [1, 5, 15, 30, 60], text: (v) => (v === 1 ? 'كل دقيقة' : v === 60 ? 'كل ساعة' : 'كل ' + v + ' دقيقة') },
  source: { label: 'اللوحات المعروضة', values: () => CATS, text: (v) => v },
  motion: { label: 'حركة اللوحة', short: 'الحركة', values: () => [true, false], text: (v) => (v ? 'تقريب بطيء' : 'ثابتة') },
  plate: { label: 'الساعة على اللوحة', short: 'الساعة على اللوحة', values: () => ['small', 'big', 'hide'], text: (v) => ({ small: 'صغيرة', big: 'كبيرة', hide: 'مخفية' }[v]) },
  nightDim: { label: 'إضاءة خافتة بالليل', short: 'بعد العشاء', hint: 'بعد العشاء بنصف ساعة', values: () => [true, false], text: (v) => (v ? 'تشغيل' : 'إيقاف') },
  idle: { label: 'اللوحة تلقائيًا', hint: 'إذا ما أحد استخدم الريموت', values: () => [2, 5, 10, 15, 30, 0], text: (v) => (v === 0 ? 'أبدًا' : 'بعد ' + v + ' دقائق') },
  alert: { label: 'تنبيه الصلاة', values: () => ['both', 'adhan', 'off'], text: (v) => ({ both: 'قبلها بـ10 دقائق وعند الوقت', adhan: 'عند دخول الوقت', off: 'إيقاف' }[v]) },
  adhanSound: { label: 'صوت الأذان', hint: 'عند دخول وقت الصلاة، بدون إنترنت', values: () => [true, false], text: (v) => (v ? 'تشغيل' : 'إيقاف') },
  adhanVoice: { label: 'المؤذن', hint: 'OK للاختيار والاستماع لمدة 15 ثانية', values: () => [S.adhanVoice], text: () => AdhanSound.names[S.adhanVoice] || AdhanSound.names[0], open: chooseAdhanVoice },
  sound: { label: 'نغمة التذكير قبل الصلاة', values: () => [true, false], text: (v) => (v ? 'نغمة هادئة' : 'بدون صوت') },
};
function optLabel(k) { return OPTS[k].text(S[k]); }
function cycle(k, d) {
  const vals = OPTS[k].values();
  let i = vals.indexOf(S[k]);
  if (i < 0) i = 0;
  S[k] = vals[(i + d + vals.length) % vals.length];
  save();
  if (k === 'homeStyle') applyHomeStyle();
  if (k === 'prayerWidth' || k === 'prayerHeight' || k === 'homeStyle') applyPrayerWidgetSize();
  if (k === 'adhanSound' && !S.adhanSound) AdhanSound.stop();
  if (k === 'alert' && S.alert === 'off') AdhanSound.stop();
  if (k === 'city') { loadWeather(); }
  if (k === 'clock') evCache.day = -1;
  if (k === 'idle' || k === 'interval') lastInput = Date.now();
}
function renderSettings() {
  const grid = $('sgrid');
  grid.innerHTML = '';
  const row = (label, hint, value, ok, key) => {
    const d = document.createElement('div');
    d.className = 'row';
    d.setAttribute('data-f', '');
    d.innerHTML = '<div class="l">' + esc(label) + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</div><div class="v">' + (key ? '<i>‹</i>' : '') + '<span>' + esc(value) + '</span>' + (key ? '<i>›</i>' : '') + '</div>';
    d.onok = ok;
    if (key) {
      d.onkey = (k) => {
        if (k !== 'left' && k !== 'right') return false;
        cycle(key, k === 'left' ? 1 : -1);
        d.querySelector('.v span').textContent = optLabel(key);
        return true;
      };
    }
    grid.appendChild(d);
    return d;
  };
  Object.keys(OPTS).forEach((k) => {
    const o = OPTS[k];
    const r = row(o.label, typeof o.hint === 'function' ? o.hint() : o.hint, optLabel(k), () => {
      if (o.open) { o.open(); return; }
      cycle(k, 1);
      r.querySelector('.v span').textContent = optLabel(k);
    }, o.open ? null : k);
  });
  row('رسالة العائلة', 'تظهر في الرئيسية', S.msg || 'لا توجد', editMessage);
  row('التطبيقات المفضلة', 'اختر ما يظهر في الرئيسية', favApps().length + ' تطبيقات', () => { appsMode = 'edit'; settingsFrom = 'settings'; show('allapps'); });
  if (Platform.canPickFiles) row('صوركم', 'من فلاش USB أو ذاكرة التلفزيون', USER.length ? USER.length + ' صورة · OK للإضافة' : 'OK للإضافة', pickFiles);
  if (USER.length) row('حذف صوركم المضافة', '', USER.length + ' صورة', confirmDeletePhotos);
  row('عن التطبيق', 'شاشة البيت', 'الإصدار ' + (Platform.version() || '1.0') + ' · ' + Platform.name, () => {});
}
const SCREENS = {
  home: {
    enter() {
      applyHomeStyle(); tickHome(); renderApps(); renderCards(); renderHomeBg();
      if (!lastFocus.home) lastFocus.home = $('apps').firstChild; // أول مرة: على أول تطبيق
    },
  },
  art: {
    enter() {
      if (!artList.length) { const all = items(); artList = all.filter((it) => inCat(it, S.source)); if (!artList.length) artList = all; }
      tickArt(); showArt(artIdx, true); flashArtInfo();
    },
    key(k) {
      if (k === 'left') { showArt(artIdx + 1); flashArtInfo(); return true; }
      if (k === 'right') { showArt(artIdx - 1); flashArtInfo(); return true; }
      if (k === 'up') { pickCat = S.source; show('pick'); return true; }
      if (k === 'down') { flashArtInfo(); return true; }
      if (k === 'ok') { show('home'); return true; }
      return false;
    },
  },
  pick: { enter() { renderPick(); const cur = $('pgrid').querySelector('.cur'); if (cur) lastFocus.pick = cur; } },
  allapps: { enter() { renderAllApps(); } },
  adhkar: {
    enter() {
      renderDhikrTabs(); renderDhikr();
      artImage('zakhrafa', 480, 270).then((src) => { $('dbg').innerHTML = '<img src="' + src + '">'; });
      lastFocus.adhkar = $('dbox');
    },
  },
  settings: { enter() { renderSettings(); } },
};

// ===================== النوافذ =====================
function openModal(html, onReady) {
  $('mbox').innerHTML = html;
  $('modal').classList.add('on');
  modalOpen = 'modal';
  if (focused) focused.classList.remove('f');
  focused = null;
  if (onReady) onReady($('mbox'));
  const list = focusables();
  setFocus(list[0]);
}
function closeModal() {
  AdhanSound.stopPreview();
  $('modal').classList.remove('on');
  modalOpen = null;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  focused = null;
  if (SCREENS[screen] && (screen === 'settings' || screen === 'home')) SCREENS[screen].enter();
  restoreFocus(screen);
}
function btn(text, pri, fn) {
  const b = document.createElement('div');
  b.className = 'mbtn' + (pri ? ' pri' : '');
  b.setAttribute('data-f', '');
  b.textContent = text;
  b.onok = fn;
  return b;
}
function editMessage() {
  openModal('<h2>رسالة العائلة</h2><p>تظهر في الرئيسية للكل. اكتبها بلوحة المفاتيح اللي تطلع على الشاشة.</p><input data-f id="msgIn" maxlength="80"><div class="mbtns" id="mb"></div>', (box) => {
    const inp = box.querySelector('#msgIn');
    inp.value = S.msg || '';
    const done = () => { S.msg = inp.value.trim(); save(); closeModal(); };
    inp.onok = done;
    inp.onkey = (k) => { if (k === 'down') { setFocus(box.querySelector('.mbtn')); return true; } return false; };
    inp.addEventListener('keydown', (e) => { if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); done(); } });
    const mb = box.querySelector('#mb');
    mb.appendChild(btn('حفظ', true, done));
    mb.appendChild(btn('مسح الرسالة', false, () => { S.msg = ''; save(); closeModal(); }));
    mb.appendChild(btn('إلغاء', false, closeModal));
  });
}
/* اختيار المدينة: مدن الدولة (بدون إنترنت)، وتغيير الدولة، والبحث عن أي مدينة في العالم (يحتاج إنترنت).
   first: أول تشغيل (أو بعد التحديث) — نسأل لأن الافتراضي الرياض وأغلب الناس ما يغيّرونه. */
function setCity(id, place) {
  S.city = id; S.place = place || null; S.cityOk = true;
  save(); evCache.day = -1; weather = null; loadWeather(); closeModal();
  const c = city();
  if (c.id === Mawaqit.placeId) Mawaqit.refresh(true);
  toast('المواقيت الحين حسب ' + c.name + ' · ' + (c.id === Mawaqit.placeId ? 'MAWAQIT' : METHODS[popt(c).method][0]), 5000);
}
function guessCountry() {
  if (S.cityOk) return city().cc;
  const tz = Zone.device();
  const hit = COUNTRIES.find((c) => c[2] === tz || c[5].some((p) => p[4] === tz));
  return hit ? hit[0] : city().cc;
}
function chooseCity(first, cc) {
  const ctry = countryOf(cc || guessCountry()) || COUNTRIES[0];
  const cur = city();
  openModal('<h2>' + (first ? 'وش مدينتك؟' : 'اختر المدينة') + '</h2><p>' +
    (first ? 'مواقيت الصلاة تختلف من مدينة لمدينة، فاختر مدينتك أو أقرب مدينة لك.' : 'تُستخدم لمواقيت الصلاة والطقس. اختر أقرب مدينة لك.') + '</p>' +
    '<div class="mtop" id="ctop"></div><div class="mscroll"><div class="cgrid" id="cg"></div></div>', (box) => {
    const top = box.querySelector('#ctop');
    top.appendChild(btn('الدولة: ' + ctry[1], false, () => chooseCountry(first, ctry[0])));
    top.appendChild(btn('مدينتي مو موجودة؟ ابحث', false, () => searchCity(first)));
    const cg = box.querySelector('#cg');
    ctry[5].forEach((p) => {
      const s = document.createElement('span');
      s.setAttribute('data-f', '');
      s.textContent = p[1];
      if (p[0] === cur.id) s.className = 'sel';
      s.onok = () => setCity(p[0]);
      cg.appendChild(s);
    });
  });
  const sel = $('mbox').querySelector('.cgrid .sel') || $('mbox').querySelector('.cgrid span');
  if (sel) setFocus(sel);
}
function chooseCountry(first, cc) {
  openModal('<h2>اختر الدولة</h2><p>بعدها تختار المدينة.</p><div class="mscroll"><div class="cgrid" id="cg"></div></div>', (box) => {
    const cg = box.querySelector('#cg');
    COUNTRIES.forEach((c) => {
      const s = document.createElement('span');
      s.setAttribute('data-f', '');
      s.textContent = c[1];
      if (c[0] === cc) s.className = 'sel';
      s.onok = () => chooseCity(first, c[0]);
      cg.appendChild(s);
    });
    const s = document.createElement('span');
    s.setAttribute('data-f', '');
    s.className = 'more';
    s.textContent = 'دولة ثانية؟ ابحث';
    s.onok = () => searchCity(first);
    cg.appendChild(s);
  });
  const sel = $('mbox').querySelector('.cgrid .sel');
  if (sel) setFocus(sel);
}
function searchCity(first) {
  openModal('<h2>ابحث عن مدينتك</h2><p>اكتب اسم المدينة بالعربي أو الإنجليزي ثم «بحث». البحث يحتاج إنترنت، وبعدها المواقيت تشتغل بدونه.</p>' +
    '<input data-f id="cq" maxlength="40"><div class="mbtns" id="mb"></div><div class="mscroll short"><div class="rlist" id="rl"></div></div>', (box) => {
    const inp = box.querySelector('#cq');
    const rl = box.querySelector('#rl');
    const say = (t) => { rl.innerHTML = '<div class="rmsg">' + esc(t) + '</div>'; };
    const go = () => {
      const q = inp.value.trim();
      if (q.length < 2) { say('اكتب حرفين أو أكثر.'); return; }
      say('جاري البحث…');
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (ctl) setTimeout(() => ctl.abort(), 12000);
      fetch('https://geocoding-api.open-meteo.com/v1/search?count=12&language=ar&format=json&name=' + encodeURIComponent(q), ctl ? { signal: ctl.signal } : {})
        .then((r) => r.json()).then((j) => {
          const res = (j && j.results) || [];
          if (!res.length) { say('ما لقيت مدينة بهالاسم. جرّب اسم ثاني أو بالإنجليزي.'); return; }
          rl.innerHTML = '';
          res.forEach((r) => {
            const d = document.createElement('div');
            d.className = 'rrow';
            d.setAttribute('data-f', '');
            d.innerHTML = esc(r.name) + '<small>' + esc([r.admin1, r.country].filter(Boolean).join('، ')) + '</small>';
            d.onok = () => setCity('custom', { name: r.name, lat: +(+r.latitude).toFixed(4), lng: +(+r.longitude).toFixed(4), tz: r.timezone || '',
              cc: String(r.country_code || '').toLowerCase(), country: r.country || '' });
            rl.appendChild(d);
          });
          setFocus(rl.firstChild);
        }).catch(() => say(navigator.onLine === false ? 'التلفزيون مو متصل بالإنترنت.' : 'ما قدرت أبحث الحين. جرّب بعد شوي.'));
    };
    inp.onok = go;
    inp.onkey = (k) => { if (k === 'down') { setFocus(box.querySelector('.rrow') || box.querySelector('.mbtn')); return true; } return false; };
    inp.addEventListener('keydown', (e) => { if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); go(); } });
    const mb = box.querySelector('#mb');
    mb.appendChild(btn('بحث', true, go));
    mb.appendChild(btn('رجوع للقائمة', false, () => chooseCity(first)));
  });
}
function confirmDeletePhotos() {
  openModal('<h2>حذف صوركم المضافة؟</h2><p>تنحذف ' + USER.length + ' صورة من التلفزيون. الصور الأصلية في الفلاش ما تتأثر.</p><div class="mbtns" id="mb"></div>', (box) => {
    const mb = box.querySelector('#mb');
    mb.appendChild(btn('إلغاء', true, closeModal));
    mb.appendChild(btn('حذف', false, () => { PhotoDB.clear().then(loadUserPhotos).then(() => { if (S.cur && S.cur.indexOf('u:') === 0) S.cur = null; save(); closeModal(); toast('انحذفت الصور'); }); }));
  });
}

// ===================== تنبيه صغير =====================
let toastTimer = null;
function toast(text, ms) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').classList.remove('on'); toastTimer = null; }, ms || 3500);
}

// ===================== الأذان المحلي =====================
const AdhanSound = (function () {
  const names = ['الأذان 1', 'الأذان 2', 'الأذان 3', 'الأذان 4', 'الأذان 5',
    'القدس الشريف', 'مشاري العفاسي (فجر)', 'مكة (فجر)', 'المدينة المنورة', 'عبد الباسط', 'محمد جازي'];
  let audio = null, preview = false, timer = null;
  function stop() {
    clearTimeout(timer); timer = null; preview = false;
    if (window.PrayerAudio) { try { window.PrayerAudio.stop(); } catch (e) { /* الواجهة الأصلية */ } }
    if (audio) { audio.pause(); audio.src = ''; audio = null; }
  }
  function play(index, isPreview) {
    stop();
    index = Number.isInteger(index) && index >= 0 && index < names.length ? index : 0;
    preview = !!isPreview;
    if (window.PrayerAudio) {
      try { window.PrayerAudio.play(index, preview); return; } catch (e) { /* مسار المتصفح */ }
    }
    const file = index === 0 ? 'adhan.mp3' : 'adhan_' + (index + 1) + '.mp3';
    audio = new Audio('adhan/' + file);
    audio.play().catch(() => toast('تعذر تشغيل الصوت'));
    if (preview) timer = setTimeout(stop, 15000);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return { names, play, stop, stopPreview() { if (preview) stop(); } };
})();
function chooseAdhanVoice() {
  openModal('<h2>اختر المؤذن</h2><p>OK يحفظ الاختيار ويشغّل معاينة لمدة 15 ثانية. رجوع لإيقافها.</p>' +
    '<div class="mscroll"><div class="cgrid" id="voices"></div></div><div class="mbtns" id="voiceBtns"></div>', (box) => {
    AdhanSound.names.forEach((name, index) => {
      const row = document.createElement('span');
      row.setAttribute('data-f', '');
      row.textContent = name;
      if (index === S.adhanVoice) row.className = 'sel';
      row.onok = () => {
        S.adhanVoice = index; save();
        Array.prototype.forEach.call(box.querySelectorAll('#voices span'), (item) => item.classList.remove('sel'));
        row.classList.add('sel');
        AdhanSound.play(index, true);
      };
      box.querySelector('#voices').appendChild(row);
    });
    box.querySelector('#voiceBtns').appendChild(btn('إيقاف المعاينة', false, AdhanSound.stop));
    box.querySelector('#voiceBtns').appendChild(btn('تم', true, closeModal));
  });
  const selected = $('mbox').querySelector('#voices .sel');
  if (selected) setFocus(selected);
}

// ===================== تنبيه الصلاة =====================
const alerted = {};
let adhanTimer = null;
function chime() {
  if (!S.sound) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const notes = [[659.25, 0], [880, 0.55], [987.77, 1.1]];
    notes.forEach((n) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, ctx.currentTime + n[1]);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + n[1] + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n[1] + 2.2);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + n[1]); o.stop(ctx.currentTime + n[1] + 2.3);
    });
    setTimeout(() => { try { ctx.close(); } catch (e) { /* لا شيء */ } }, 4000);
  } catch (e) { /* بعض التلفزيونات تمنع الصوت */ }
}
function showAdhan(name) {
  $('adhanName').textContent = 'صلاة ' + name;
  $('adhanSub').textContent = city().name + ' · ' + fmtTime(nowC(), true);
  $('adhan').classList.add('on');
  if (modalOpen === 'modal') closeModal();
  modalOpen = 'adhan';
  if (S.adhanSound) AdhanSound.play(S.adhanVoice, false);
  clearTimeout(adhanTimer);
  adhanTimer = setTimeout(closeAdhan, 10 * 60000);
}
function closeAdhan() {
  AdhanSound.stop();
  $('adhan').classList.remove('on');
  modalOpen = null;
  clearTimeout(adhanTimer);
  lastInput = Date.now();
}
function checkPrayers() {
  if (S.alert === 'off') return;
  const now = nowC();
  const pt = todayPT(now);
  Object.keys(PNAMES).forEach((k) => {
    const t = pt[k].getTime();
    const name = k === 'dhuhr' && now.getDay() === 5 ? 'الجمعة' : PNAMES[k];
    const id = startOfDay(now).getTime() + k;
    const diff = t - now.getTime();
    if (S.alert === 'both' && diff > 9 * 60000 && diff <= 10 * 60000 && !alerted[id + 'pre']) {
      alerted[id + 'pre'] = 1;
      toast('صلاة ' + name + ' بعد 10 دقائق', 15000);
      chime();
    }
    if (diff <= 0 && diff > -2 * 60000 && !alerted[id]) {
      alerted[id] = 1;
      showAdhan(name);
    }
  });
}

// ===================== صوركم (أندرويد): تُحفظ داخل التلفزيون =====================
const PhotoDB = (function () {
  let dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        if (!window.indexedDB) { rej(new Error('no idb')); return; }
        const r = indexedDB.open('homescreen', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('photos', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbp;
  }
  const tx = (mode, fn) => db().then((d) => new Promise((res, rej) => {
    const t = d.transaction('photos', mode);
    const out = fn(t.objectStore('photos'));
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
    t.onerror = () => rej(t.error);
  }));
  return {
    all: () => tx('readonly', (s) => s.getAll()),
    put: (rec) => tx('readwrite', (s) => s.put(rec)),
    clear: () => tx('readwrite', (s) => s.clear()),
  };
})();
function loadUserPhotos() {
  USER.forEach((u) => { try { URL.revokeObjectURL(u.url); } catch (e) { /* لا شيء */ } });
  return PhotoDB.all().then((list) => {
    USER = (list || []).sort((a, b) => a.added - b.added).map((r) => ({ id: r.id, name: r.name, url: URL.createObjectURL(r.blob) }));
  }).catch(() => { USER = []; });
}
function shrink(file) {
  return new Promise((res) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1920 / img.naturalWidth, 1920 / img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => res(b), 'image/jpeg', 0.88);
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}
function pickFiles() { $('filepick').value = ''; $('filepick').click(); }
$('filepick').addEventListener('change', () => {
  const files = Array.prototype.slice.call($('filepick').files || []);
  if (!files.length) return;
  toast('جاري إضافة ' + files.length + ' صورة…', 60000);
  let n = 0;
  files.reduce((p, f, i) => p.then(() => shrink(f).then((b) => {
    if (!b) return null;
    n++;
    const name = (f.name || 'صورة').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').slice(0, 40);
    return PhotoDB.put({ id: 'u:' + Date.now() + '-' + i, name, blob: b, added: Date.now() + i });
  })), Promise.resolve()).then(loadUserPhotos).then(() => {
    toast(n ? 'أُضيفت ' + n + ' صورة إلى «صوركم»' : 'ما قدرت أقرأ الصور');
    if (screen === 'pick') { pickCat = 'صوركم'; renderPick(); setFocus(focusables()[0]); }
    if (screen === 'settings') { renderSettings(); restoreFocus('settings'); }
  }).catch(() => toast('ما قدرت أحفظ الصور'));
});

// ===================== التشغيل =====================
function everyTick() {
  const now = Date.now();
  if (screen === 'home' && !modalOpen) tickHome();
  if (screen === 'art') tickArt();
  checkPrayers();
  // الانتقال للوحة بعد عدم الاستخدام
  if (S.idle > 0 && screen !== 'art' && !modalOpen && now - lastInput > S.idle * 60000) startArtScreen();
}

function resumeHome() {
  // عند الرجوع من تطبيق آخر: نبدأ من الرئيسية
  lastInput = Date.now();
  if (modalOpen === 'modal') closeModal();
  if (modalOpen !== 'adhan') show('home');
  Platform.keepAwake(true);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) resumeHome(); });
document.addEventListener('webOSRelaunch', resumeHome); // LG: فتح التطبيق وهو يعمل في الخلفية

window.addEventListener('mawaqit:updated', () => { if (city().id === Mawaqit.placeId) renderPray(nowC()); });

Promise.all([Platform.listApps().catch(() => []), loadUserPhotos()]).then((r) => {
  APPS = (r[0] || []).filter((a) => a && a.id).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  if (!S.cur) { S.cur = items()[0].id; save(); }
  show('home');
  Platform.keepAwake(true);
  setTimeout(() => { $('boot').classList.add('gone'); setTimeout(() => { $('boot').style.display = 'none'; }, 700); }, 150);
  loadWeather();
  Mawaqit.start();
  if (!S.cityOk) setTimeout(() => { if (!modalOpen) chooseCity(true); }, 900);
  setInterval(everyTick, 10000);
  setInterval(() => { if (navigator.onLine !== false) loadWeather(); }, 30 * 60000);
});
