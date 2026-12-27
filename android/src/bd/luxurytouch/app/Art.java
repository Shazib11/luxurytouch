package bd.luxurytouch.app;
import android.content.Context;
import android.graphics.*;
import android.view.View;
/** Logo and line icons, drawn as vectors. */
final class Art extends View {
  static final int LOGO = 0, HOME = 1, GRID = 2, HEART = 3, BAG = 4, BACK = 5, SHARE = 6, CLOSE = 7;
  private static Path word; private final int kind; int color; boolean solid; private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
  Art(Context c, int kind, int color) { super(c); this.kind = kind; this.color = color; }
  void set(int col, boolean s) { color = col; solid = s; invalidate(); }
  protected void onDraw(Canvas c) { draw(c, kind, color, solid, getWidth() - getPaddingLeft() - getPaddingRight(), getHeight() - getPaddingTop() - getPaddingBottom(), getPaddingLeft(), getPaddingTop(), p); }
  static void draw(Canvas c, int kind, int color, boolean solid, float w, float h, float x, float y, Paint p) {
    c.save(); c.translate(x, y); p.setColor(color); p.setStyle(Paint.Style.FILL);
    if (kind == LOGO) {
      float z = Math.min(w / 262f, h / 256f); c.translate((w - 262 * z) / 2, (h - 256 * z) / 2 + 34 * z); c.scale(z, z); if (word != null) c.drawPath(word, p);
      Path f = new Path(); f.moveTo(121.2f, 2); f.lineTo(121.2f, -14.8f); f.lineTo(255.2f, -30); f.lineTo(255.2f, 218); f.lineTo(121.2f, 203.2f); f.lineTo(121.2f, 188);
      p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(4); c.drawPath(f, p); c.restore(); return;
    }
    float z = Math.min(w, h) / 24f; c.translate((w - 24 * z) / 2, (h - 24 * z) / 2); c.scale(z, z); Path q = new Path();
    p.setStrokeWidth(1.7f); p.setStyle(solid ? Paint.Style.FILL_AND_STROKE : Paint.Style.STROKE); p.setStrokeJoin(Paint.Join.MITER);
    if (kind == HOME) { q.moveTo(6, 4.6f); q.lineTo(19, 2.6f); q.lineTo(19, 21.4f); q.lineTo(6, 19.4f); q.close(); c.drawPath(q, p); p.setStyle(Paint.Style.FILL); if (solid) p.setColor(0xFFFFFFFF); c.drawCircle(9.4f, 12, 1.3f, p); }
    else if (kind == GRID) { q.addRect(3.5f, 3.5f, 10.3f, 13, Path.Direction.CW); q.addRect(13.7f, 3.5f, 20.5f, 8.6f, Path.Direction.CW); q.addRect(3.5f, 16.4f, 10.3f, 20.5f, Path.Direction.CW); q.addRect(13.7f, 12, 20.5f, 20.5f, Path.Direction.CW); c.drawPath(q, p); }
    else if (kind == HEART) { q.moveTo(12, 20.4f); q.cubicTo(5, 15.4f, 2.6f, 12, 2.6f, 8.6f); q.cubicTo(2.6f, 5.6f, 4.8f, 3.8f, 7.2f, 3.8f); q.cubicTo(9.3f, 3.8f, 11.1f, 5, 12, 7); q.cubicTo(12.9f, 5, 14.7f, 3.8f, 16.8f, 3.8f); q.cubicTo(19.2f, 3.8f, 21.4f, 5.6f, 21.4f, 8.6f); q.cubicTo(21.4f, 12, 19, 15.4f, 12, 20.4f); q.close(); c.drawPath(q, p); }
    else if (kind == BAG) { q.moveTo(4.6f, 8); q.lineTo(19.4f, 8); q.lineTo(20.6f, 21); q.lineTo(3.4f, 21); q.close(); c.drawPath(q, p); q.reset(); q.moveTo(8.2f, 11); q.lineTo(8.2f, 6.6f); q.cubicTo(8.2f, 1.6f, 15.8f, 1.6f, 15.8f, 6.6f); q.lineTo(15.8f, 11); p.setStyle(Paint.Style.STROKE); c.drawPath(q, p); }
    else if (kind == BACK) { q.moveTo(15, 4); q.lineTo(7, 12); q.lineTo(15, 20); c.drawPath(q, p); }
    else if (kind == SHARE) { q.moveTo(12, 15); q.lineTo(12, 3); q.moveTo(7.4f, 7.4f); q.lineTo(12, 2.8f); q.lineTo(16.6f, 7.4f); q.moveTo(5, 12); q.lineTo(5, 21); q.lineTo(19, 21); q.lineTo(19, 12); c.drawPath(q, p); }
    else { q.moveTo(5, 5); q.lineTo(19, 19); q.moveTo(19, 5); q.lineTo(5, 19); c.drawPath(q, p); }
    c.restore();
  }
  static void word(Canvas c, int color, Paint p) { p.setStyle(Paint.Style.FILL); p.setColor(color); if (word != null) c.drawPath(word, p); }
  /** Reads the traced wordmark: M/m, l, c and z only. */
  static void init(String s) {
    Path q = new Path(); int i = 0, n = s.length(); char cmd = 'M'; float x = 0, y = 0, sx = 0, sy = 0; float[] v = new float[6];
    while (i < n) {
      char ch = s.charAt(i);
      if (Character.isLetter(ch)) { cmd = ch; i++; if (ch == 'z' || ch == 'Z') { q.close(); x = sx; y = sy; } continue; }
      if (ch == ' ' || ch == '\n') { i++; continue; }
      int need = cmd == 'c' ? 6 : 2;
      for (int k = 0; k < need; k++) { while (s.charAt(i) == ' ') i++; int j = i + 1; while (j < n && (Character.isDigit(s.charAt(j)) || s.charAt(j) == '.')) j++; v[k] = Float.parseFloat(s.substring(i, j)); i = j; }
      if (cmd == 'M') { x = v[0]; y = v[1]; sx = x; sy = y; q.moveTo(x, y); cmd = 'l'; }
      else if (cmd == 'm') { x += v[0]; y += v[1]; sx = x; sy = y; q.moveTo(x, y); cmd = 'l'; }
      else if (cmd == 'l') { x += v[0]; y += v[1]; q.lineTo(x, y); }
      else { q.cubicTo(x + v[0], y + v[1], x + v[2], y + v[3], x + v[4], y + v[5]); x += v[4]; y += v[5]; }
    }
    word = q;
  }
}
