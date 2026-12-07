/* جامع الرحمة في مولهايم، تقويم MAWAQIT مع نسخة محلية وآخر تحديث تلقائي. */
'use strict';
const Mawaqit = (function () {
  const placeId = 'de-arrahma-mulheim';
  const label = 'جامع الرحمة - مولهايم';
  const storageKey = 'homescreen.mawaqit.arrahma.v1';
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  let cached = null, inFlight = null, lastAttempt = 0, activeDay = '';
  const stamp = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function valid(values) {
    return Array.isArray(values) && values.length === 5 &&
      values.every((v, i) => typeof v === 'string' && timePattern.test(v) && (!i || values[i - 1] < v));
  }
  // Dated calendar rows win over the public page's sometimes stale "times".
  function values(entry, day) {
    if (!entry || !entry.config || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date || '') ||
        day.getFullYear() !== +entry.date.slice(0, 4)) return null;
    const config = entry.config;
    const month = Array.isArray(config.calendar) && config.calendar[day.getMonth()];
    const row = month && month[String(day.getDate())];
    const list = Array.isArray(row) && row.length >= 6 ? [row[0], row[2], row[3], row[4], row[5]] :
      (stamp(day) === entry.date ? config.times : null);
    return valid(list) ? list : null;
  }
  function accepted(entry, day) {
    return entry && entry.config && entry.config.timezone === 'Europe/Berlin' &&
      entry.date === stamp(day) && values(entry, day);
  }
  try { cached = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch (e) { /* الحساب المحلي متاح */ }
  function times(day, place) {
    if (!place || place.id !== placeId) return null;
    const list = values(cached, day);
    if (!list) return null;
    const out = {};
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach((key, index) => {
      const hm = list[index].split(':');
      out[key] = new Date(day.getFullYear(), day.getMonth(), day.getDate(), +hm[0], +hm[1]);
    });
    return out;
  }
  function refresh(force) {
    if (inFlight) return inFlight;
    if (!force && Date.now() - lastAttempt < 60000) return Promise.resolve(false);
    lastAttempt = Date.now();
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 15000) : null;
    inFlight = fetch('/mawaqit-arrahma.json', Object.assign({ cache: 'no-store' }, controller ? { signal: controller.signal } : {}))
      .then((r) => { if (!r.ok) throw new Error('Unavailable'); return r.json(); })
      .then((entry) => {
        const today = cityNow(findPlace(placeId), 'city');
        if (!accepted(entry, today)) throw new Error('Invalid calendar');
        cached = entry;
        try { localStorage.setItem(storageKey, JSON.stringify(entry)); } catch (e) { /* النسخة الحالية تبقى في الذاكرة */ }
        window.dispatchEvent(new Event('mawaqit:updated'));
        return true;
      }).catch(() => false)
      .then((result) => { if (timeout) clearTimeout(timeout); inFlight = null; return result; });
    return inFlight;
  }
  function checkDay() {
    const today = stamp(cityNow(findPlace(placeId), 'city'));
    if (today !== activeDay) { activeDay = today; refresh(false); }
  }
  function start() {
    activeDay = stamp(cityNow(findPlace(placeId), 'city'));
    refresh(true); // كل تشغيل، حتى لو كانت نسخة اليوم محفوظة.
    setInterval(() => refresh(false), 15 * 60000); // يشمل تعديلات المسجد خلال اليوم.
    setInterval(checkDay, 60000); // أول دقيقة بعد منتصف الليل بتوقيت مولهايم.
    window.addEventListener('online', () => refresh(true));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkDay(); refresh(true); } });
  }
  return { placeId, label, times, refresh, start, values };
})();
