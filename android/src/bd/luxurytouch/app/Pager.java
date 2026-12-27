package bd.luxurytouch.app;
import android.content.Context;
import android.view.*;
import android.widget.*;
/** Swipe one photo at a time. */
final class Pager extends HorizontalScrollView {
  interface Page { void at(int i); }
  final LinearLayout row; Page page; private int cur; private float down;
  Pager(Context c) { super(c); setHorizontalScrollBarEnabled(false); setOverScrollMode(OVER_SCROLL_NEVER); row = new LinearLayout(c); addView(row, new FrameLayout.LayoutParams(-2, -1)); }
  protected void onMeasure(int w, int h) { int pw = View.MeasureSpec.getSize(w); for (int i = 0; i < row.getChildCount(); i++) row.getChildAt(i).getLayoutParams().width = pw; super.onMeasure(w, h); }
  public boolean onInterceptTouchEvent(MotionEvent e) { if (e.getActionMasked() == MotionEvent.ACTION_DOWN) down = e.getX(); return super.onInterceptTouchEvent(e); }
  public boolean onTouchEvent(MotionEvent e) {
    int a = e.getActionMasked();
    if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) { float d = down - e.getX(); int n = Math.abs(d) > getWidth() * .14f ? cur + (d > 0 ? 1 : -1) : cur; MotionEvent x = MotionEvent.obtain(e); x.setAction(MotionEvent.ACTION_CANCEL); super.onTouchEvent(x); x.recycle(); to(n); return true; }
    return super.onTouchEvent(e);
  }
  void to(int n) { cur = Math.max(0, Math.min(row.getChildCount() - 1, n)); smoothScrollTo(cur * getWidth(), 0); if (page != null) page.at(cur); }
}
