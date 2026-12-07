package com.naif.homescreen;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

/** Same-origin, fixed-destination prayer feed. No generic proxy or WebView permission changes. */
public final class PrayerProxy {
    private static final String PUBLIC_URL = "https://mawaqit.net/de/m/arrahma-mulheim";
    private static final String CANONICAL_URL = "https://mawaqit.net/de/arrahma-mulheim";
    private PrayerProxy() {}

    public static WebResourceResponse intercept(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (!"https".equals(uri.getScheme()) ||
                !"appassets.androidplatform.net".equals(uri.getHost()) ||
                uri.getPort() != -1 || uri.getUserInfo() != null ||
                !"/mawaqit-arrahma.json".equals(uri.getPath()) ||
                uri.getQuery() != null || uri.getFragment() != null) return null;
        if (!"GET".equals(request.getMethod())) return response(405, "{}");
        try {
            long deadline = System.nanoTime() + 12_000_000_000L;
            String url = PUBLIC_URL;
            JSONObject config = null;
            for (int hop = 0; hop < 2; hop++) {
                HttpsURLConnection conn = (HttpsURLConnection) new URL(url).openConnection();
                conn.setConnectTimeout(3500);
                conn.setReadTimeout(3500);
                conn.setInstanceFollowRedirects(false);
                conn.setUseCaches(false);
                conn.setRequestProperty("User-Agent", "GZ-TV/1.2.3 (prayer-times)");
                conn.setRequestProperty("Cache-Control", "no-cache");
                try {
                    int status = conn.getResponseCode();
                    if ((status == 301 || status == 302 || status == 307 || status == 308) && hop == 0) {
                        String next = new URL(new URL(url), conn.getHeaderField("Location")).toString();
                        if (!CANONICAL_URL.equals(next)) throw new IllegalArgumentException("Redirect");
                        url = next;
                        continue;
                    }
                    if (status != 200) throw new IllegalArgumentException("HTTP");
                    try (InputStream input = conn.getInputStream();
                         ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                        byte[] buffer = new byte[8192];
                        int count;
                        while ((count = input.read(buffer)) != -1) {
                            if (System.nanoTime() > deadline || output.size() + count > 500_000)
                                throw new IllegalArgumentException("Response limit");
                            output.write(buffer, 0, count);
                        }
                        config = extract(new String(output.toByteArray(), StandardCharsets.UTF_8));
                    }
                    break;
                } finally { conn.disconnect(); }
            }
            if (config == null || !"Europe/Berlin".equals(config.optString("timezone")))
                throw new IllegalArgumentException("Configuration");
            // Keep the whole calendar for offline use; never execute remote page scripts.
            JSONObject selected = new JSONObject();
            selected.put("calendar", config.optJSONArray("calendar"));
            selected.put("times", config.optJSONArray("times"));
            selected.put("timezone", "Europe/Berlin");
            SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            format.setTimeZone(TimeZone.getTimeZone("Europe/Berlin"));
            JSONObject result = new JSONObject();
            result.put("config", selected);
            result.put("date", format.format(new Date()));
            android.util.Log.i("Mawaqit", "Calendar fetched " + result.getString("date"));
            return response(200, result.toString());
        } catch (Exception unavailable) {
            // A failed read must not replace the JS last-known-good calendar.
            return response(503, "{}");
        }
    }

    public static JSONObject extract(String html) throws Exception {
        java.util.regex.Matcher match =
            java.util.regex.Pattern.compile("\\bconfData\\s*=\\s*").matcher(html);
        if (!match.find()) throw new IllegalArgumentException("No configuration");
        int start = html.indexOf('{', match.end());
        if (start < 0) throw new IllegalArgumentException("No object");
        int depth = 0;
        boolean quoted = false, escaped = false;
        for (int i = start; i < html.length(); i++) {
            char c = html.charAt(i);
            if (quoted) {
                if (escaped) escaped = false;
                else if (c == '\\') escaped = true;
                else if (c == '"') quoted = false;
            } else if (c == '"') quoted = true;
            else if (c == '{') { if (++depth > 64) throw new IllegalArgumentException("Depth limit"); }
            else if (c == '}' && --depth == 0) {
                String json = html.substring(start, i + 1);
                try (android.util.JsonReader reader = new android.util.JsonReader(new java.io.StringReader(json))) {
                    reader.setLenient(false);
                    reader.skipValue();
                    if (reader.peek() != android.util.JsonToken.END_DOCUMENT)
                        throw new IllegalArgumentException("Trailing content");
                }
                return new JSONObject(json);
            }
        }
        throw new IllegalArgumentException("Incomplete configuration");
    }

    private static WebResourceResponse response(int status, String body) {
        WebResourceResponse response = new WebResourceResponse("application/json", "UTF-8",
            new ByteArrayInputStream(body.getBytes(StandardCharsets.UTF_8)));
        response.setStatusCodeAndReasonPhrase(status, status == 200 ? "OK" : "Unavailable");
        response.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-store"));
        return response;
    }
}
