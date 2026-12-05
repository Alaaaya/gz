// عدّاد التنزيلات لموقع gzaii.com — يشتغل قبل الملفات الثابتة على مسارات التنزيل و/api بس.
// ما يحفظ أي شي عن الزائر (لا IP ولا جهاز): رقم واحد لكل تطبيق يزيد مع كل تنزيل.
// الملف نفسه يوصل للزائر حتى لو العدّاد تعطّل (العدّ يصير بعد الرد، وأي خطأ فيه ينبلع).
import { DurableObject } from "cloudflare:workers";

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

    const res = await env.ASSETS.fetch(req);
    const app = FILES[url.pathname];
    if (app && (res.status === 200 || res.status === 206) && countable(req)) {
      ctx.waitUntil(counter(env).hit(app).catch(() => {}));
    }
    return res;
  },
};
