package com.naif.homescreen;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;

/** Local, allowlisted audio only. The WebView never supplies a URL or filesystem path. */
public final class AdhanAudio implements MediaPlayer.OnPreparedListener,
        MediaPlayer.OnCompletionListener, MediaPlayer.OnErrorListener,
        AudioManager.OnAudioFocusChangeListener {
    private static AdhanAudio instance;
    private static final String[] FILES = {"adhan.mp3", "adhan_2.mp3", "adhan_3.mp3",
        "adhan_4.mp3", "adhan_5.mp3", "adhan_6.mp3", "adhan_7.mp3", "adhan_8.mp3",
        "adhan_9.mp3", "adhan_10.mp3", "adhan_11.mp3"};
    private final Context context;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AudioManager audio;
    private MediaPlayer player;
    private boolean preview;
    private final Runnable previewEnd = new Runnable() {
        @Override public void run() { release(); }
    };

    public AdhanAudio(Context context) {
        this.context = context.getApplicationContext();
        audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        instance = this;
    }

    @JavascriptInterface public void play(final int voice, final boolean isPreview) {
        if (voice < 0 || voice >= FILES.length) return;
        main.post(new Runnable() {
            @Override public void run() { begin(voice, isPreview); }
        });
    }
    @JavascriptInterface public void stop() {
        main.post(new Runnable() { @Override public void run() { release(); } });
    }
    public static void stopAll() { if (instance != null) instance.stop(); }

    private void begin(int voice, boolean isPreview) {
        release();
        if (audio.requestAudioFocus(this, AudioManager.STREAM_ALARM,
                AudioManager.AUDIOFOCUS_GAIN_TRANSIENT) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) {
            Log.w("MawaqitAudio", "Audio focus unavailable");
            return;
        }
        preview = isPreview;
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            try (AssetFileDescriptor fd = context.getAssets().openFd("adhan/" + FILES[voice])) {
                player.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
            }
            player.setOnPreparedListener(this);
            player.setOnCompletionListener(this);
            player.setOnErrorListener(this);
            player.prepareAsync();
            Log.i("MawaqitAudio", "Preparing voice " + voice + (preview ? " preview" : " prayer"));
        } catch (Exception failure) {
            Log.e("MawaqitAudio", "Local audio unavailable", failure);
            release();
        }
    }
    @Override public void onPrepared(MediaPlayer ready) {
        if (ready != player) return;
        ready.start();
        Log.i("MawaqitAudio", "Playing offline audio, durationMs=" + ready.getDuration());
        if (preview) main.postDelayed(previewEnd, 15000);
    }
    @Override public void onCompletion(MediaPlayer finished) { if (finished == player) release(); }
    @Override public boolean onError(MediaPlayer failed, int what, int extra) {
        if (failed == player) release();
        Log.w("MawaqitAudio", "Playback error " + what + "/" + extra);
        return true;
    }
    @Override public void onAudioFocusChange(int focus) {
        if (focus == AudioManager.AUDIOFOCUS_LOSS || focus == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT)
            stop();
    }
    private void release() {
        main.removeCallbacks(previewEnd);
        if (player != null) {
            player.setOnPreparedListener(null);
            player.setOnCompletionListener(null);
            player.setOnErrorListener(null);
            player.release();
            player = null;
        }
        audio.abandonAudioFocus(this);
    }
}
