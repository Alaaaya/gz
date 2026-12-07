// موقع gzaii.com: يشتغل قبل الملفات الثابتة على مسارات التنزيل و/api بس.
// ١) عدّاد التنزيلات: ما يحفظ أي شي عن الزائر (لا IP ولا جهاز)، رقم واحد لكل تطبيق.
//    الملف نفسه يوصل للزائر حتى لو العدّاد تعطّل (العدّ يصير بعد الرد، وأي خطأ فيه ينبلع).
// ٢) تفعيل «وضع السيارة» (/api/activate): الكود يرتبط بأول جهاز يفعّله، وأي جهاز ثاني ينرفض.
//    ما ينحفظ الكود نفسه: بس بصمته (نفس البصمة اللي داخل التطبيق) وبصمة الجهاز (SHA-256، مو رقمه الحقيقي).
import { DurableObject } from "cloudflare:workers";
import CARMODE from "./carmode-codes.json";

// المسار ← اسم التطبيق في العدّاد
const FILES = {
  "/tv.apk": "tv",
  "/downloads/HomeScreen-AndroidTV.apk": "tv",
  "/downloads/HomeScreen-LG.ipk": "lg",
};
// زواحف ومعاينات روابط وأدوات فحص: ما تنحسب
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|curl|wget|python|httpclient|go-http|headless|lighthouse|monitor|uptime|scan/i;

export class Counter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS hits (app TEXT PRIMARY KEY, n INTEGER NOT NULL, since TEXT NOT NULL)",
    );
  }
  hit(app) {
    this.ctx.storage.sql.exec(
      "INSERT INTO hits (app, n, since) VALUES (?, 1, ?) ON CONFLICT(app) DO UPDATE SET n = n + 1",
      app,
      new Date().toISOString().slice(0, 10),
    );
  }
  counts() {
    const out = {};
    let since = null;
    for (const r of this.ctx.storage.sql.exec("SELECT app, n, since FROM hits")) {
      out[r.app] = r.n;
      if (!since || r.since < since) since = r.since;
    }
    return { apps: out, since };
  }
}

// الأكواد: الصالحة (ok) والمسموح لها بأكثر من جهاز (multi، كود صاحب التطبيق)
const LIC = {
  carmode: { salt: "gz.carmode.v1", ok: new Set(CARMODE.ok), multi: new Set(CARMODE.multi || []), maxMulti: 5 },
};
const ALPHA = /^[0-9A-HJKMNP-TV-Z]{16}$/;
const DEV = /^[0-9a-f]{64}$/;
const APP_ORIGIN = "https://appassets.androidplatform.net";

export class Licenses extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS binds (app TEXT NOT NULL, h TEXT NOT NULL, dev TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (app, h, dev))",
    );
  }
  // يرجع: "new" أول تفعيل، "again" نفس الجهاز (بعد إعادة تثبيت)، "used" مفعّل على جهاز ثاني
  bind(app, h, dev, max) {
    const devs = [...this.ctx.storage.sql.exec("SELECT dev FROM binds WHERE app = ? AND h = ?", app, h)].map((r) => r.dev);
    if (devs.includes(dev)) return "again";
    if (devs.length >= max) return "used";
    this.ctx.storage.sql.exec("INSERT INTO binds (app, h, dev, at) VALUES (?, ?, ?, ?)", app, h, dev, new Date().toISOString());
    return "new";
  }
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const cors = (req) => {
  const o = req.headers.get("origin");
  return o === APP_ORIGIN
    ? { "access-control-allow-origin": o, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" }
    : {};
};

async function activate(req, env) {
  const h0 = { ...cors(req), "cache-control": "no-store", "x-content-type-options": "nosniff" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h0 });
  if (req.method !== "POST") return new Response(null, { status: 405, headers: h0 });
  const out = (status, body) => Response.json(body, { status, headers: h0 });
  let b;
  try {
    const txt = await req.text();
    if (txt.length > 512) return out(400, { ok: false, error: "bad" });
    b = JSON.parse(txt);
  } catch {
    return out(400, { ok: false, error: "bad" });
  }
  const L = LIC[b && b.app];
  const code = String((b && b.code) || "");
  const dev = String((b && b.device) || "");
  if (!L || !ALPHA.test(code) || !DEV.test(dev)) return out(400, { ok: false, error: "bad" });
  const h = (await sha256hex(L.salt + ":" + code)).slice(0, 16);
  if (!L.ok.has(h)) return out(404, { ok: false, error: "invalid" });
  try {
    const r = await env.LICENSES.get(env.LICENSES.idFromName(b.app)).bind(b.app, h, dev, L.multi.has(h) ? L.maxMulti : 1);
    if (r === "used") return out(409, { ok: false, error: "used" });
    return out(200, { ok: true, status: r });
  } catch {
    return out(503, { ok: false, error: "unavailable" });
  }
}

const counter = (env) => env.COUNTER.get(env.COUNTER.idFromName("global"));

// تنزيل حقيقي: GET، مو زاحف، ومو جزء ثاني من تنزيل مقطّع (Range يبدأ من غير الصفر)
function countable(req) {
  if (req.method !== "GET") return false;
  if (BOT.test(req.headers.get("user-agent") || "")) return false;
  const range = req.headers.get("range");
  if (range && !/^bytes=0-/.test(range.trim())) return false;
  return true;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);

    if (url.pathname === "/api/activate") return activate(req, env);

    if (url.pathname === "/api/downloads") {
      if (req.method !== "GET" && req.method !== "HEAD") return new Response(null, { status: 405 });
      const headers = { "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" };
      try {
        const { apps, since } = await counter(env).counts();
        const tv = apps.tv || 0, lg = apps.lg || 0;
        return Response.json({ tv, lg, total: tv + lg, since }, { headers });
      } catch {
        return Response.json({ error: "unavailable" }, { status: 503, headers: { ...headers, "cache-control": "no-store" } });
      }
    }

    // links.gzaii.com: الصفحة الرئيسية هي صفحة روابط البايو (links.html)، وباقي المسارات نفس الموقع
    if (url.hostname === "links.gzaii.com" && url.pathname === "/") {
      return env.ASSETS.fetch(new Request(new URL("/links", url), req));
    }

    const res = await env.ASSETS.fetch(req);
    const app = FILES[url.pathname];
    if (app && (res.status === 200 || res.status === 206) && countable(req)) {
      ctx.waitUntil(counter(env).hit(app).catch(() => {}));
    }
    return res;
  },
};
