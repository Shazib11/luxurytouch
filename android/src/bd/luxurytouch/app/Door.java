package bd.luxurytouch.app;
import android.animation.*;
import android.content.Context;
import android.graphics.*;
import android.view.*;
import android.view.animation.*;
import java.util.List;
/** The logo's open door. Drag sideways to swing it: the next fabric is waiting behind. */
final class Door extends View {
  interface Turn { void at(int from, int to, float t); void settled(int i); }
  private final List<Product> items; private final Turn turn; private final Bitmap[] pics; private final Path leaf = new Path(), frame = new Path();
  private final Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), line = new Paint(Paint.ANTI_ALIAS_FLAG);
  private final Camera cam = new Camera(); private final Matrix m = new Matrix(); private final float d;
  private int cur, next; private float t, downX, downY; private boolean drag; private ValueAnimator run; private final int slop;
  Door(Context c, List<Product> items, Turn turn) {
    super(c); this.items = items; this.turn = turn; pics = new Bitmap[items.size()]; d = getResources().getDisplayMetrics().density;
    line.setStyle(Paint.Style.STROKE); line.setStrokeWidth(2 * d); line.setColor(0xFFFFFFFF); slop = ViewConfiguration.get(c).getScaledTouchSlop();
    cam.setLocation(0, 0, -14 * d);
    setClickable(true); setFocusable(true); setContentDescription(items.get(0).name);
    for (int i = 0; i < pics.length; i++) { final int k = i; Img.load(c, items.get(i).images.get(0), new Img.Got() { public void got(Bitmap b) { pics[k] = b; invalidate(); } }); }
  }
  int index() { return cur; }
  protected void onSizeChanged(int w, int h, int ow, int oh) {
    float p = 13 * d, l = p, r = w - p, a = p, b = h - p, s = (b - a) * .061f;
    leaf.reset(); leaf.moveTo(l, a + s); leaf.lineTo(r, a); leaf.lineTo(r, b); leaf.lineTo(l, b - s); leaf.close();
    float q = 1.5f * d, s2 = (h - 2 * q) * .064f, g = h * .13f;
    frame.reset(); frame.moveTo(q, q + s2 + g); frame.lineTo(q, q + s2); frame.lineTo(w - q, q); frame.lineTo(w - q, h - q); frame.lineTo(q, h - q - s2); frame.lineTo(q, h - q - s2 - g);
  }
  private void paint(Canvas c, int i, int shade) {
    Bitmap b = pics[i]; if (b == null) { fill.setShader(null); fill.setColor(0x33FFFFFF); c.drawPath(leaf, fill); return; }
    float w = getWidth(), h = getHeight(), z = Math.max(w / b.getWidth(), h / b.getHeight());
    BitmapShader sh = new BitmapShader(b, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP); Matrix k = new Matrix(); k.setScale(z, z); k.postTranslate((w - b.getWidth() * z) / 2, (h - b.getHeight() * z) / 2); sh.setLocalMatrix(k);
    fill.setColor(0xFFFFFFFF); fill.setShader(sh); c.drawPath(leaf, fill); fill.setShader(null);
    if (shade > 0) { fill.setColor(shade << 24); c.drawPath(leaf, fill); }
  }
  protected void onDraw(Canvas c) {
    if (t > 0) {
      paint(c, next, (int) (90 * (1 - t)));
      c.save(); cam.save(); cam.rotateY(-94 * t); cam.getMatrix(m); cam.restore();
      m.preTranslate(-getWidth(), -getHeight() / 2f); m.postTranslate(getWidth(), getHeight() / 2f); c.concat(m); paint(c, cur, (int) (110 * t)); c.restore();
    } else paint(c, cur, 0);
    c.drawPath(frame, line);
  }
  void go(int i) { if (i == cur || t > 0) return; next = i; settle(1, 850); }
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
        float dx = e.getX() - downX; if (!drag && Math.abs(dx) > slop && Math.abs(dx) > Math.abs(e.getY() - downY)) { drag = true; next = (cur + (dx > 0 ? 1 : items.size() - 1)) % items.size(); getParent().requestDisallowInterceptTouchEvent(true); }
        if (drag) set((Math.abs(dx) - slop) / (getWidth() * .8f)); return true;
      case MotionEvent.ACTION_UP: if (drag) settle(t > .28f ? 1 : 0, 480); else performClick(); return true;
      case MotionEvent.ACTION_CANCEL: if (drag) settle(0, 300); return true;
    } return false;
  }
}
