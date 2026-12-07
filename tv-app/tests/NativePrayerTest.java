package com.naif.homescreen;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.util.Map;
import java.util.Collections;
import java.nio.charset.StandardCharsets;
import java.io.ByteArrayOutputStream;

public final class NativePrayerTest {
    private static int count;
    private static void check(boolean result, String name) {
        if (!result) throw new AssertionError(name);
        count++;
        System.out.println("PASS " + name);
    }
    private static final class Request implements WebResourceRequest {
        private final Uri uri;
        private final String method;
        Request(String value, String method) { uri = Uri.parse(value); this.method = method; }
        public Uri getUrl() { return uri; }
        public boolean isForMainFrame() { return false; }
        public boolean isRedirect() { return false; }
        public boolean hasGesture() { return false; }
        public String getMethod() { return method; }
        public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); }
    }
    public static void main(String[] args) throws Exception {
        check(PrayerProxy.extract("var confData = {\"s\":\"brace } and escaped \\\" quote\",\"nested\":{\"x\":1}}; evil();")
            .getJSONObject("nested").getInt("x") == 1, "strict balanced JSON extraction");
        for (String html : new String[] {"no configuration", "confData = {\"a\":1", "confData = {a:evil()}",
                "confData = {\"x\":function(){return 2;}}"}) {
            boolean rejected = false;
            try { PrayerProxy.extract(html); } catch (Exception expected) { rejected = true; }
            check(rejected, "invalid configuration rejected");
        }
        String origin = "https://appassets.androidplatform.net/mawaqit-arrahma.json";
        for (String url : new String[] {"http://appassets.androidplatform.net/mawaqit-arrahma.json",
                "https://evil.example/mawaqit-arrahma.json", origin+"?url=https://evil.example",
                "https://appassets.androidplatform.net:444/mawaqit-arrahma.json",
                "https://user@appassets.androidplatform.net/mawaqit-arrahma.json",
                origin+"#fragment", "https://appassets.androidplatform.net/other"}) {
            check(PrayerProxy.intercept(new Request(url,"GET")) == null, "proxy rejects alternate route");
        }
        check(PrayerProxy.intercept(new Request(origin,"POST")).getStatusCode() == 405, "non-GET rejected");
        WebResourceResponse response = PrayerProxy.intercept(new Request(origin,"GET"));
        check(response.getStatusCode() == 200, "live HTTPS fetch including allowlisted canonical redirect");
        check("no-store".equals(response.getResponseHeaders().get("Cache-Control")), "no stale HTTP cache");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[8192];int n;
        while ((n=response.getData().read(b)) != -1) out.write(b,0,n);
        org.json.JSONObject entry = new org.json.JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
        check(entry.getJSONObject("config").getJSONArray("calendar").length() == 12, "whole offline calendar returned");
        check("Europe/Berlin".equals(entry.getJSONObject("config").getString("timezone")), "mosque timezone");
        System.out.println(count + " tests passed");
    }
}
