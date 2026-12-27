package bd.luxurytouch.app;
import android.animation.*;
import android.content.Context;
import android.graphics.*;
import android.view.*;
import android.view.animation.*;
/** Opening: the logo's frame is drawn in gold, the name appears, then the dark sheet lifts off the shop. */
final class Intro extends View {
  float t; private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
  private static final float[][] F = {{121.2f, 188}, {121.2f, 203.2f}, {255.2f, 218}, {255.2f, -30}, {121.2f, -14.8f}, {121.2f, 2}};
  Intro(Context c) { super(c); setClickable(true); }
  void open() {
    ValueAnimator a = ValueAnimator.ofFloat(0, 1); a.setDuration(2300); a.setInterpolator(new LinearInterpolator());
    a.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() { public void onAnimationUpdate(ValueAnimator v) { t = (Float) v.getAnimatedValue(); invalidate(); } });
    a.addListener(new AnimatorListenerAdapter() { public void onAnimationEnd(Animator x) { ViewGroup g = (ViewGroup) getParent(); if (g != null) g.removeView(Intro.this); } }); a.start();
  }
  private static float ease(float x) { x = Math.max(0, Math.min(1, x)); return x < .5f ? 4 * x * x * x : 1 - (float) Math.pow(-2 * x + 2, 3) / 2; }
  protected void onDraw(Canvas c) {
    float w = getWidth(), h = getHeight(), up = ease((t - .62f) / .38f), box = w * .46f, z = box / 262f; c.save(); c.translate(0, -h * up);
    p.setStyle(Paint.Style.FILL); p.setColor(0xFF17161A); c.drawRect(0, 0, w, h, p); c.translate((w - box) / 2, h / 2 - 96 * z); c.scale(z, z);
    Art.word(c, ((int) (255 * Math.max(0, Math.min(1, (t - .12f) / .3f)))) << 24 | 0xF3EEE4, p);
    float all = 0; for (int i = 1; i < F.length; i++) all += len(i); float left = all * ease(t / .5f); Path q = new Path(); q.moveTo(F[0][0], F[0][1]);
    for (int i = 1; i < F.length && left > 0; i++) { float l = len(i), k = Math.min(1, left / l); q.lineTo(F[i - 1][0] + (F[i][0] - F[i - 1][0]) * k, F[i - 1][1] + (F[i][1] - F[i - 1][1]) * k); left -= l; }
    p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(4); p.setColor(0xFFD3A640); c.drawPath(q, p); c.restore();
  }
  private static float len(int i) { return (float) Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]); }
}
