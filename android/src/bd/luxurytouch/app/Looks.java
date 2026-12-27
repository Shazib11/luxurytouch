package bd.luxurytouch.app;
import android.animation.*;
import android.content.Context;
import android.graphics.*;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.*;
import android.view.animation.*;
import java.io.*;
import java.util.List;
/** The opening picture: one look at a time on a dark studio ground, with drifting gold dust. Drag sideways for the next. */
final class Looks extends View {
  interface Turn { void at(int from, int to, float t); void settled(int i); }
  /** True while another page covers this one, so it stops drawing. */
  static boolean still;
  private static final int NIGHT = 0xFF17161A;
  private final List<Product> items; private final Turn turn; private final Bitmap[] pics; private final boolean[] cut; private final int padTop, padBottom; private final float d; private final boolean calm; private final int slop;
  private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), dust = new Paint(Paint.ANTI_ALIAS_FLAG), fade = new Paint(), glow = new Paint(), gold = new Paint(); private final Matrix m = new Matrix(); private final Rect seen = new Rect();
  private final long born = SystemClock.uptimeMillis(); private final float[][] specks = new float[34][4];
  private int cur, next, dir = 1; private float t, downX, downY; private boolean drag; private ValueAnimator run;
  Looks(Context c, List<Product> items, int padTop, int padBottom, Turn turn) {
    super(c); this.items = items; this.turn = turn; this.padTop = padTop; this.padBottom = padBottom; pics = new Bitmap[items.size()]; cut = new boolean[pics.length]; d = getResources().getDisplayMetrics().density; slop = ViewConfiguration.get(c).getScaledTouchSlop();
    calm = Settings.Global.getFloat(c.getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f; gold.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_ATOP));
    java.util.Random r = new java.util.Random(7); for (float[] s : specks) { s[0] = r.nextFloat(); s[1] = r.nextFloat(); s[2] = .6f + r.nextFloat() * 1.3f; s[3] = r.nextFloat() * 6; }
    setClickable(true); setFocusable(true); setContentDescription(items.get(0).name);
    for (int i = 0; i < pics.length; i++) { final int k = i; Bitmap b = null; try { InputStream in = c.getAssets().open("cut/" + items.get(i).id + ".webp"); try { b = BitmapFactory.decodeStream(in); } finally { in.close(); } } catch (IOException e) { }
      if (b != null) { pics[i] = b; cut[i] = true; } else Img.load(c, items.get(i).images.get(0), new Img.Got() { public void got(Bitmap x) { pics[k] = x; invalidate(); } }); }
  }
  int index() { return cur; }
  protected void onSizeChanged(int w, int h, int ow, int oh) {
    glow.setShader(new RadialGradient(w * .55f, h * .36f, h * .5f, new int[]{0xFF4A434D, 0xFF29262D, NIGHT}, new float[]{0, .5f, 1}, Shader.TileMode.CLAMP));
  }
  private void look(Canvas c, int i, float a, float dx, float grow) {
    Bitmap b = pics[i]; if (b == null || a <= 0) return; float w = getWidth(), h = getHeight(), now = calm ? 0 : (SystemClock.uptimeMillis() - born) / 1000f; p.setAlpha((int) (255 * a));
    if (cut[i]) {
      float room = h - padTop - padBottom + 34 * d, z = Math.min((w - 20 * d) / b.getWidth(), room / b.getHeight()) * grow, x = (w - b.getWidth() * z) / 2 + dx, y = padTop + room - b.getHeight() * z + (float) Math.sin(now * .7f) * 2.5f * d;
      float s = (now % 7f) / 2.1f; boolean shine = !calm && s < 1 && now > 1.4f; if (shine) c.saveLayer(0, 0, w, h, null, Canvas.ALL_SAVE_FLAG);
      m.setScale(z, z); m.postTranslate(x, y); c.drawBitmap(b, m, p);
      if (shine) { float q = -w * .5f + s * w * 1.9f; gold.setShader(new LinearGradient(q, 0, q + w * .4f, w * .16f, new int[]{0x00FFE9B0, 0x73FFE9B0, 0x00FFE9B0}, null, Shader.TileMode.CLAMP)); c.drawRect(0, 0, w, h, gold); c.restore(); }
    } else {
      float hh = h - padBottom + 60 * d, z = Math.max(w * 1.05f / b.getWidth(), hh / b.getHeight()) * grow, x = (w - b.getWidth() * z) / 2 + dx + (float) Math.sin(now * .35f) * w * .012f, y = Math.min(0, (hh - b.getHeight() * z) * .12f);
      m.setScale(z, z); m.postTranslate(x, y); c.save(); c.clipRect(0, 0, w, hh); c.drawBitmap(b, m, p); c.restore();
      fade.setShader(new LinearGradient(0, hh - 190 * d, 0, hh, new int[]{0x0017161A, NIGHT}, null, Shader.TileMode.CLAMP)); fade.setAlpha((int) (255 * a)); c.drawRect(0, hh - 190 * d, w, hh + 1, fade);
      fade.setShader(new LinearGradient(0, 0, 0, padTop + 50 * d, new int[]{0xE017161A, 0x0017161A}, null, Shader.TileMode.CLAMP)); fade.setAlpha((int) (255 * a)); c.drawRect(0, 0, w, padTop + 50 * d, fade);
    }
  }
  protected void onDraw(Canvas c) {
    float w = getWidth(), h = getHeight(); c.drawRect(0, 0, w, h, glow);
    if (t > 0) { look(c, cur, 1 - t, dir * t * w * .22f, 1); look(c, next, t, -dir * (1 - t) * w * .22f, 1.06f - .06f * t); } else look(c, cur, 1, 0, 1);
    if (calm) return;
    float now = (SystemClock.uptimeMillis() - born) / 1000f;
    for (float[] s : specks) { float y = s[1] - now * .012f * s[2]; y -= (float) Math.floor(y); dust.setColor(((int) (185 * (.5f + .5f * Math.sin(now * 1.1f + s[3]))) << 24) | 0xE8C876); c.drawCircle((s[0] + (float) Math.sin(now * .25f + s[3]) * .015f) * w, y * h, s[2] * d, dust); }
    if (!still && hasWindowFocus() && getGlobalVisibleRect(seen)) postInvalidateDelayed(16);
  }
  public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) invalidate(); }
  void go(int i) { if (i == cur || t > 0) return; next = i; dir = -1; settle(1, 900); }
  private void set(float v) { t = Math.max(0, Math.min(1, v)); turn.at(cur, next, t); invalidate(); }
  private void settle(final float to, int ms) {
    if (run != null) run.cancel(); run = ValueAnimator.ofFloat(t, to); run.setDuration(ms); run.setInterpolator(new DecelerateInterpolator(1.8f));
    run.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() { public void onAnimationUpdate(ValueAnimator a) { set((Float) a.getAnimatedValue()); } });
    run.addListener(new AnimatorListenerAdapter() { boolean off; public void onAnimationCancel(Animator a) { off = true; } public void onAnimationEnd(Animator a) { if (off) return; if (to == 1) { cur = next; setContentDescription(items.get(cur).name); } t = 0; turn.at(cur, cur, 0); turn.settled(cur); invalidate(); } });
    run.start();
  }
  public boolean onTouchEvent(MotionEvent e) {
    switch (e.getActionMasked()) {
      case MotionEvent.ACTION_DOWN: if (t > 0) return false; downX = e.getX(); downY = e.getY(); drag = false; return true;
      case MotionEvent.ACTION_MOVE:
        float dx = e.getX() - downX; if (!drag && items.size() > 1 && Math.abs(dx) > slop && Math.abs(dx) > Math.abs(e.getY() - downY)) { drag = true; dir = dx > 0 ? 1 : -1; next = (cur + (dx < 0 ? 1 : items.size() - 1)) % items.size(); getParent().requestDisallowInterceptTouchEvent(true); }
        if (drag) set((dx * dir - slop) / (getWidth() * .75f)); return true;
      case MotionEvent.ACTION_UP: if (drag) settle(t > .25f ? 1 : 0, 480); else performClick(); return true;
      case MotionEvent.ACTION_CANCEL: if (drag) settle(0, 300); return true;
    } return false;
  }
}
