/* مواقيت الصلاة بدون إنترنت لأي مدينة (places.js):
   - الحساب بمكتبة adhan (adhan.js، رخصة MIT)، وطريقة الحساب حسب دولة المدينة:
     أم القرى للسعودية (العشاء بعد المغرب بـ 90 دقيقة، و120 في رمضان)، والإمارات والكويت وقطر ومصر… بطرقها.
   - الأوقات بتوقيت المدينة نفسها وليس منطقة التلفزيون الزمنية، لأن تلفزيونات كثيرة منطقتها غلط
     (ساعة الإنترنت صحيحة لكن المنطقة GMT). خيار «ساعة التلفزيون» في الإعدادات يرجع للطريقة القديمة. */
'use strict';

const METHODS = {
  umm: ['أم القرى', () => adhan.CalculationMethod.UmmAlQura()],
  dubai: ['الإمارات', () => adhan.CalculationMethod.Dubai()],
  kuwait: ['الكويت', () => adhan.CalculationMethod.Kuwait()],
  qatar: ['قطر', () => adhan.CalculationMethod.Qatar()],
  egypt: ['الهيئة المصرية', () => adhan.CalculationMethod.Egyptian()],
  mwl: ['رابطة العالم الإسلامي', () => adhan.CalculationMethod.MuslimWorldLeague()],
  karachi: ['18° للفجر والعشاء', () => adhan.CalculationMethod.Karachi()],
  turkey: ['تركيا', () => adhan.CalculationMethod.Turkey()],
  morocco: ['المغرب', () => new adhan.CalculationParameters('Other', 19, 17)],
  singapore: ['ماليزيا وإندونيسيا', () => adhan.CalculationMethod.Singapore()],
  isna: ['أمريكا الشمالية ISNA', () => adhan.CalculationMethod.NorthAmerica()],
  moon: ['Moonsighting Committee', () => adhan.CalculationMethod.MoonsightingCommittee()],
  uoif: ['فرنسا 12°', () => new adhan.CalculationParameters('Other', 12, 12)],
};

const PRAYERS = [
  ['fajr', 'الفجر', 'sunrise'], ['dhuhr', 'الظهر', 'sun'], ['asr', 'العصر', 'sun'], ['maghrib', 'المغرب', 'sunset'], ['isha', 'العشاء', 'moon-star'],
];

/* المناطق الزمنية: نحسب فرق المدينة عن UTC من المتصفح (Intl)، والتلفزيونات القديمة اللي ما تعرف
   المناطق نرجع فيها لساعة التلفزيون. format() بدل formatToParts لأنها أقدم وتشتغل على webOS 4. */
const Zone = (function () {
  const fmts = {};
  const re = /(\d+)\/(\d+)\/(\d+),?\s+(\d+):(\d+)/;
  function offset(tz, d) {
    if (!tz) return null;
    try {
      const f = fmts[tz] || (fmts[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
      const m = re.exec(f.format(d).replace(/[^\d/,: ]/g, ''));
      if (!m) return null;
      const u = Date.UTC(+m[3], +m[1] - 1, +m[2], +m[4] % 24, +m[5]);
      return Math.round((u - (d.getTime() - d.getTime() % 60000)) / 60000);
    } catch (e) { return null; }
  }
  const ok = offset('Asia/Riyadh', new Date(Date.UTC(2026, 0, 1, 12))) === 180 && offset('America/New_York', new Date(Date.UTC(2026, 6, 1, 12))) === -240;
  function device() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } }
  /** كم دقيقة نضيف على ساعة التلفزيون عشان تصير بتوقيت المدينة (0 لو الوضع «ساعة التلفزيون») */
  function shift(place, d, mode) {
    if (mode === 'device' || !ok || !place) return 0;
    const off = offset(place.tz, d);
    return off == null ? 0 : off + d.getTimezoneOffset();
  }
  return { ok, offset, device, shift };
})();

/** الوقت الحالي بتوقيت المدينة (كائن Date ساعاته وتاريخه هي ساعة المدينة). */
function cityNow(place, mode) {
  const d = new Date();
  return new Date(d.getTime() + Zone.shift(place, d, mode) * 60000);
}
const toCity = (d, place, mode) => new Date(d.getTime() + Zone.shift(place, d, mode) * 60000);

/** opt: {method, madhab, mode}. يرجع أوقات اليوم بتوقيت المدينة. */
const ptCache = {};
let ptCacheN = 0;
function prayerTimes(day, place, opt) {
  const mosque = Mawaqit.times(day, place);
  if (mosque) return mosque;
  const ramadan = isRamadan(day);
  const key = place.id + '|' + place.lat + ',' + place.lng + '|' + day.getFullYear() + '-' + day.getMonth() + '-' + day.getDate() + '|' + opt.method + opt.madhab + opt.mode + ramadan;
  if (ptCache[key]) return ptCache[key];
  const coords = new adhan.Coordinates(place.lat, place.lng);
  const params = (METHODS[opt.method] || METHODS.mwl)[1]();
  params.madhab = opt.madhab === 'hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
  params.highLatitudeRule = adhan.HighLatitudeRule.recommended(coords);
  params.polarCircleResolution = adhan.PolarCircleResolution.AqrabYaum;
  if (opt.method === 'umm' && ramadan) params.ishaInterval = 120;
  const t = new adhan.PrayerTimes(coords, new Date(day.getFullYear(), day.getMonth(), day.getDate()), params);
  const out = {};
  ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach((k) => { out[k] = toCity(t[k], place, opt.mode); });
  if (++ptCacheN > 40) { Object.keys(ptCache).forEach((k) => delete ptCache[k]); ptCacheN = 0; }
  ptCache[key] = out;
  return out;
}

/* التاريخ الهجري: تقويم أم القرى من المتصفح إن توفر، وإلا حساب جدولي تقريبي (فرق يوم أحيانًا)
   لأن بعض التلفزيونات القديمة لا تعرف تقويم أم القرى. يرجع {d, m, y}. */
const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
let hijriIntl = null;
try {
  hijriIntl = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
  const t = hijriIntl.formatToParts(new Date(2026, 11, 5)).find((p) => p.type === 'year');
  if (!t || parseInt(t.value, 10) !== 1448) hijriIntl = null;
} catch (e) { hijriIntl = null; }

function hijri(date) {
  if (hijriIntl) {
    const parts = hijriIntl.formatToParts(date);
    const get = (k) => parseInt((parts.find((p) => p.type === k) || {}).value, 10);
    return { d: get('day'), m: get('month'), y: get('year') };
  }
  // الحساب الجدولي (الخوارزمية الكويتية)
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000) + 2440588;
  let l = day - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const m = Math.floor((24 * l) / 709);
  return { d: l - Math.floor((709 * m) / 24), m, y: 30 * n + j - 30 };
}

const isRamadan = (date) => hijri(date).m === 9;

/** الصلاة القادمة: {key, name, icon, time, minutes}. now بتوقيت المدينة (cityNow). */
function nextPrayer(place, now, opt) {
  for (let dayOff = 0; dayOff < 2; dayOff++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOff);
    const pt = prayerTimes(day, place, opt);
    for (const [key, name, ic] of PRAYERS) {
      if (pt[key] > now) {
        const label = key === 'dhuhr' && pt[key].getDay() === 5 ? 'الجمعة' : name;
        return { key, name: label, icon: ic, time: pt[key], minutes: Math.ceil((pt[key] - now) / 60000) };
      }
    }
  }
  return null;
}
