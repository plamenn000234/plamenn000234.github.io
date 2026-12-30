package app.chefsheet;

import android.app.Activity;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.util.ArrayDeque;
import java.util.Locale;

/**
 * Reads the cooking steps aloud with the voice the phone already has (cook mode, "Read the steps aloud"). The engine starts
 * with the first sentence, not with the app. Music goes quiet while it speaks. All calls come in on the main thread.
 */
class Speaker {
    private final Activity app;
    private final Runnable none;
    private final AudioManager audio;
    private final AudioFocusRequest focus;
    private final ArrayDeque<String[]> waiting = new ArrayDeque<>();
    private TextToSpeech tts;
    private boolean ready;
    private int last;

    /** none runs when the phone has no voice for the language. */
    Speaker(Activity app, Runnable none) {
        this.app = app;
        this.none = none;
        audio = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE);
        AudioAttributes speech = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(speech).setOnAudioFocusChangeListener(c -> { }).build();
    }

    void speak(String text, String lang) {
        waiting.add(new String[] { text, lang });
        if (tts == null) tts = new TextToSpeech(app, status -> app.runOnUiThread(() -> started(status)));
        else if (ready) flush();
    }

    void hush() {
        waiting.clear();
        if (tts != null && ready) tts.stop();
        audio.abandonAudioFocusRequest(focus);
    }

    void close() {
        hush();
        if (tts != null) tts.shutdown();
        tts = null;
        ready = false;
    }

    private void started(int status) {
        if (tts == null) return;
        if (status != TextToSpeech.SUCCESS) { close(); none.run(); return; }
        ready = true;
        tts.setSpeechRate(.95f);
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onError(String id) { onDone(id); }
            @Override public void onDone(String id) { app.runOnUiThread(() -> { if (id.equals("s" + last)) audio.abandonAudioFocusRequest(focus); }); }
        });
        flush();
    }

    private void flush() {
        if (!waiting.isEmpty()) audio.requestAudioFocus(focus);
        while (!waiting.isEmpty()) {
            String[] x = waiting.poll();
            int ok = tts.setLanguage("es".equals(x[1]) ? new Locale("es", "ES") : Locale.UK);
            if (ok < TextToSpeech.LANG_AVAILABLE) ok = tts.setLanguage(new Locale("es".equals(x[1]) ? "es" : "en"));
            if (ok < TextToSpeech.LANG_AVAILABLE) { hush(); none.run(); return; }
            tts.speak(x[0], TextToSpeech.QUEUE_ADD, null, "s" + ++last);
        }
    }
}
