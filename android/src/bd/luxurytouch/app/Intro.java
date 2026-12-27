package bd.luxurytouch.app;
import android.animation.*;
import android.content.Context;
import android.graphics.*;
import android.view.*;
import android.view.animation.*;
/** Opening: the whole screen is a closed door with the logo; it swings open onto the shop. */
final class Intro extends View {
  float t; private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); private final Camera cam = new Camera(); private final Matrix m = new Matrix();
  Intro(Context c) { super(c); setClickable(true); cam.setLocation(0, 0, -18 * getResources().getDisplayMetrics().density); }
  void open() {
    ValueAnimator a = ValueAnimator.ofFloat(0, 1); a.setStartDelay(550); a.setDuration(1050); a.setInterpolator(new AccelerateDecelerateInterpolator());
    a.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() { public void onAnimationUpdate(ValueAnimator v) { t = (Float) v.getAnimatedValue(); invalidate(); } });
    a.addListener(new AnimatorListenerAdapter() { public void onAnimationEnd(Animator x) { ViewGroup g = (ViewGroup) getParent(); if (g != null) g.removeView(Intro.this); } }); a.start();
  }
  protected void onDraw(Canvas c) {
    float w = getWidth(), h = getHeight(); c.drawColor(((int) (150 * (1 - t))) << 24 | 0x21091A);
    c.save(); cam.save(); cam.rotateY(-92 * t); cam.getMatrix(m); cam.restore(); m.preTranslate(-w, -h / 2); m.postTranslate(w, h / 2); c.concat(m);
    p.setStyle(Paint.Style.FILL); p.setColor(0xFF3A0B25); c.drawRect(0, 0, w, h, p); Art.draw(c, Art.LOGO, 0xFFFFFFFF, false, w * .5f, w * .5f, w * .25f, h / 2 - w * .27f, p); c.restore();
  }
}
