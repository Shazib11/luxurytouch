package bd.luxurytouch.app;
import android.content.Context;
import android.graphics.*;
import android.view.*;
/** Full-screen fabric: pinch, drag, double-tap. */
final class Zoom extends View {
  private Bitmap b; private float z = 1, x, y; private final Paint p = new Paint(Paint.FILTER_BITMAP_FLAG); private final Matrix m = new Matrix(); private final ScaleGestureDetector sc; private final GestureDetector ge;
  Zoom(Context c, String name) {
    super(c); Img.load(c, name, new Img.Got() { public void got(Bitmap r) { if (b == null) b = r; invalidate(); } }); Img.full(c, name, new Img.Got() { public void got(Bitmap r) { b = r; fix(); } });
    sc = new ScaleGestureDetector(c, new ScaleGestureDetector.SimpleOnScaleGestureListener() { public boolean onScale(ScaleGestureDetector d) { zoom(z * d.getScaleFactor(), d.getFocusX(), d.getFocusY()); return true; } });
    ge = new GestureDetector(c, new GestureDetector.SimpleOnGestureListener() {
      public boolean onDown(MotionEvent e) { return true; }
      public boolean onScroll(MotionEvent a, MotionEvent e, float dx, float dy) { x -= dx; y -= dy; fix(); return true; }
      public boolean onDoubleTap(MotionEvent e) { zoom(z > 1.4f ? 1 : 2.8f, e.getX(), e.getY()); return true; } });
  }
  private void zoom(float n, float fx, float fy) { n = Math.max(1, Math.min(7, n)); float cx = fx - getWidth() / 2f, cy = fy - getHeight() / 2f; x = cx - (cx - x) * n / z; y = cy - (cy - y) * n / z; z = n; fix(); }
  private float base() { return Math.max(getWidth() / (float) b.getWidth(), getHeight() / (float) b.getHeight()); }
  private void fix() { if (b == null) return; float s = base() * z, mx = Math.max(0, (b.getWidth() * s - getWidth()) / 2), my = Math.max(0, (b.getHeight() * s - getHeight()) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); invalidate(); }
  protected void onDraw(Canvas c) { if (b == null) return; float s = base() * z; m.setScale(s, s); m.postTranslate((getWidth() - b.getWidth() * s) / 2 + x, (getHeight() - b.getHeight() * s) / 2 + y); c.drawBitmap(b, m, p); }
  public boolean onTouchEvent(MotionEvent e) { sc.onTouchEvent(e); if (!sc.isInProgress()) ge.onTouchEvent(e); return true; }
}
