package bd.luxurytouch.app;
import android.content.Context;
import android.graphics.*;
import android.os.*;
import android.util.LruCache;
import android.view.View;
import java.io.*;
import java.net.*;
import java.util.concurrent.*;
/** Photo view: decodes off the main thread, from the app itself, the phone's cache or the website. */
final class Img extends View {
  private Bitmap pic; private final Matrix m = new Matrix(); private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
  interface Got { void got(Bitmap b); }
  private static final ExecutorService POOL = Executors.newFixedThreadPool(3);
  private static final Handler MAIN = new Handler(Looper.getMainLooper());
  private static final LruCache<String, Bitmap> MEM = new LruCache<String, Bitmap>((int) Math.min(96L << 20, Runtime.getRuntime().maxMemory() / 4)) { protected int sizeOf(String k, Bitmap b) { return b.getByteCount(); } };
  private String want;
  Img(Context c, String name) { super(c); setBackgroundColor(0xFFE9E6EA); want = name; }
  protected void onSizeChanged(int w, int h, int ow, int oh) { if (w > 0 && pic == null) show(want); }
  /** Fills the box; photos with a person keep the face. */
  protected void onDraw(Canvas c) {
    if (pic == null) return; float w = getWidth(), h = getHeight(), z = Math.max(w / pic.getWidth(), h / pic.getHeight());
    m.setScale(z, z); m.postTranslate((w - pic.getWidth() * z) / 2, (h - pic.getHeight() * z) * (want.startsWith("m_") || want.startsWith("u_") ? .2f : .5f)); c.drawBitmap(pic, m, paint);
  }
  void show(final String name) {
    want = name; if (getWidth() == 0) { pic = null; return; } final boolean half = getWidth() < 460; Bitmap b = MEM.get(half ? name + "@" : name); if (b != null) { pic = b; invalidate(); return; }
    load(getContext(), name, half, new Got() { public void got(Bitmap r) { if (r != null && name.equals(want)) { pic = r; invalidate(); setAlpha(0f); animate().alpha(1f).setDuration(220).start(); } } });
  }
  static void load(Context c0, String name, Got g) { load(c0, name, false, g); }
  /** Small views ask for the half-size copy, which keeps scrolling light. */
  static void load(Context c0, final String name, final boolean half, final Got g) {
    final Context c = c0.getApplicationContext(); final String key = half ? name + "@" : name; Bitmap b = MEM.get(key); if (b != null) { g.got(b); return; }
    POOL.execute(new Runnable() { public void run() {
      Bitmap r = null;
      try { InputStream in = c.getAssets().open("img/" + name + ".webp"); try { r = BitmapFactory.decodeStream(in, null, half(half)); } finally { in.close(); } } catch (IOException e) { r = remote(c, name + "-960", half); } catch (OutOfMemoryError e) { }
      final Bitmap f = r; if (f != null) MEM.put(key, f);
      MAIN.post(new Runnable() { public void run() { g.got(f); } });
    } });
  }
  private static BitmapFactory.Options half(boolean on) { BitmapFactory.Options o = new BitmapFactory.Options(); o.inSampleSize = on ? 2 : 1; return o; }
  /** The full-size photo, only for zooming. */
  static void full(Context c0, final String name, final Got g) { final Context c = c0.getApplicationContext(); POOL.execute(new Runnable() { public void run() { Bitmap r = null; try { r = remote(c, name, false); } catch (OutOfMemoryError e) { } final Bitmap f = r; MAIN.post(new Runnable() { public void run() { if (f != null) g.got(f); } }); } }); }
  private static Bitmap remote(Context c, String name, boolean half) {
    boolean own = name.startsWith("u_"); File f = new File(c.getCacheDir(), "hd_" + name);
    try {
      if (!f.exists()) {
        HttpURLConnection u = (HttpURLConnection) new URL(Shop.SITE + (own ? "media/" : "p/") + name + (own || !name.endsWith("-960") ? ".jpg" : ".webp")).openConnection(); u.setConnectTimeout(8000); u.setReadTimeout(12000);
        File t = File.createTempFile("photo", null, c.getCacheDir()); InputStream in = u.getInputStream(); FileOutputStream o = new FileOutputStream(t);
        try { byte[] b = new byte[16384]; int n; long all = 0; while ((n = in.read(b)) > 0) { all += n; if (all > 8000000) throw new IOException("too big"); o.write(b, 0, n); } } finally { o.close(); in.close(); }
        if (!t.renameTo(f)) return null;
      }
      Bitmap b = BitmapFactory.decodeFile(f.getPath(), half(half)); if (b == null) f.delete(); return b;
    } catch (IOException e) { return null; }
  }
}
