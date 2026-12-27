package bd.luxurytouch.app;
import android.content.Context;
import android.graphics.*;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.*;
import java.util.*;
/** The showroom: models stand in a circle that turns under the finger. */
final class Ring extends View {
  interface Pick { void go(Product p); }
  private final List<Product> items; private final Bitmap[] pics; private final Pick pick; private final Camera cam = new Camera(); private final Matrix m = new Matrix(); private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), shade = new Paint(), line = new Paint(Paint.ANTI_ALIAS_FLAG), text = new Paint(Paint.ANTI_ALIAS_FLAG); private final float d; private final int slop; private final boolean calm; private final Rect src = new Rect(), seen = new Rect(); private final RectF box = new RectF();
  private float a, v = -5, lx, sx, sy; private boolean drag, held; private long last; private VelocityTracker vt;
  Ring(Context c, List<Product> l, Typeface f, Pick pick) {
    super(c); items = l.subList(0, Math.min(10, l.size())); this.pick = pick; pics = new Bitmap[items.size()]; d = getResources().getDisplayMetrics().density; slop = ViewConfiguration.get(c).getScaledTouchSlop(); calm = Settings.Global.getFloat(c.getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
    line.setStyle(Paint.Style.STROKE); line.setStrokeWidth(d); line.setColor(0x66E9DCBC); text.setTypeface(f); text.setTextSize(23 * getResources().getDisplayMetrics().scaledDensity); text.setTextAlign(Paint.Align.CENTER); text.setColor(0xFFF3EEE4); setClickable(true); setFocusable(true); setContentDescription(L.t("3D showroom", "থ্রিডি শোরুম"));
    for (int i = 0; i < pics.length; i++) { final int k = i; Img.load(c, items.get(i).look(), true, new Img.Got() { public void got(Bitmap b) { pics[k] = b; invalidate(); } }); }
  }
  protected void onDraw(Canvas c) {
    int n = pics.length; if (n == 0) return; long now = SystemClock.uptimeMillis(); float dt = Math.min(50, now - last) / 1000f; last = now; if (!held && !calm) { a += v * dt; v += (-5 - v) * .03f; }
    float w = Math.min(getWidth() * .56f, 270 * d), h = w * 1.46f, cx = getWidth() / 2f, cy = h / 2 + 8 * d, r = (float) (w / 2 / Math.tan(Math.PI / Math.max(n, 5)) * 1.12f), st = 360f / n; Integer[] o = new Integer[n]; final float[] co = new float[n]; for (int i = 0; i < n; i++) { o[i] = i; co[i] = (float) Math.cos(Math.toRadians(a + i * st)); }
    Arrays.sort(o, new Comparator<Integer>() { public int compare(Integer x, Integer y) { return Float.compare(co[x], co[y]); } });
    for (int i : o) {
      float ang = a + i * st, q = (float) Math.toRadians(ang), x = (float) Math.sin(q) * r, z = r - co[i] * r; cam.save(); cam.setLocation(0, 0, -12.5f * d); cam.rotateY(ang); cam.getMatrix(m); cam.restore();
      float f = 900 * d / (900 * d + z); m.postScale(f, f); m.postTranslate(cx + x * f, cy); c.save(); c.concat(m); box.set(-w / 2, -h / 2, w / 2, h / 2); Bitmap b = pics[i];
      if (b != null) { float k = Math.max(w / b.getWidth(), h / b.getHeight()); int sw = Math.round(w / k), sh = Math.round(h / k), l = (b.getWidth() - sw) / 2, t = Math.round((b.getHeight() - sh) * .2f); src.set(l, t, l + sw, t + sh); c.drawBitmap(b, src, box, p); }
      float dim = co[i] > .97f ? 0 : .12f + (1 - co[i]) * .4f; shade.setColor((int) (255 * Math.min(.94f, dim)) << 24 | 0x17161A); c.drawRect(box, shade); c.drawRect(box, line); c.restore();
    }
    int fr = o[n - 1]; text.setAlpha((int) (255 * Math.max(0, Math.min(1, (co[fr] - .955f) / .03f)))); c.drawText(items.get(fr).name, cx, cy + h / 2 + 36 * d, text);
    if (!calm && !Looks.still && hasWindowFocus() && getGlobalVisibleRect(seen)) postInvalidateDelayed(16);
  }
  public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) invalidate(); }
  public boolean onTouchEvent(MotionEvent e) {
    if (vt == null) vt = VelocityTracker.obtain(); vt.addMovement(e);
    switch (e.getActionMasked()) {
      case MotionEvent.ACTION_DOWN: held = true; drag = false; lx = sx = e.getX(); sy = e.getY(); return true;
      case MotionEvent.ACTION_MOVE: float x = e.getX(); if (!drag && Math.abs(x - sx) > slop && Math.abs(x - sx) > Math.abs(e.getY() - sy)) { drag = true; lx = x; getParent().requestDisallowInterceptTouchEvent(true); } if (drag) { a += (x - lx) * 62 / getWidth(); lx = x; invalidate(); } return true;
      case MotionEvent.ACTION_UP: if (drag) { vt.computeCurrentVelocity(1000); v = Math.max(-260, Math.min(260, vt.getXVelocity() * 62 / getWidth())); } else performClick(); case MotionEvent.ACTION_CANCEL: held = false; if (vt != null) { vt.recycle(); vt = null; } invalidate(); return true;
    } return true;
  }
  public boolean performClick() { super.performClick(); int k = 0; float best = -2, st = 360f / pics.length; for (int i = 0; i < pics.length; i++) { float q = (float) Math.toRadians(a + i * st), c = (float) Math.cos(q), at = getWidth() / 2f + (float) Math.sin(q) * getWidth() * .6f, s = c - Math.abs(at - sx) / getWidth(); if (c > .3f && s > best) { best = s; k = i; } } pick.go(items.get(k)); return true; }
}
