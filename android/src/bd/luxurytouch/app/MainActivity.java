package bd.luxurytouch.app;
import android.animation.ArgbEvaluator;
import android.app.Activity;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.widget.*;
import java.util.*;
import org.json.*;

public final class MainActivity extends Activity {
  static final int NIGHT = 0xFF17161A, CHAMP = 0xFFE9DCBC, WINE = 0xFF1D1B20, INK = 0xFF1D1B20, SOFT = 0xFF6A6570, LINE = 0xFFDDD9DC, PINK = 0xFF94690F, WHITE = 0xFFFFFFFF, PALE = 0xFFF4F2F4, DIM = 0xFF9B95A0;
  static final int M = -1, W = -2;
  Typeface display, body, strong; Shop shop; FrameLayout root, stage, over; LinearLayout nav; Art[] icons = new Art[4]; TextView[] labels = new TextView[4]; TextView badge;
  int tab, top, bottom, heroAt; String colour = ""; final ArrayList<View> stack = new ArrayList<View>(); float d; Toast toast; Looks looks; Typeface bangla;
  final int[] scroll = new int[4];

  protected void onCreate(Bundle b) {
    super.onCreate(b);
    d = getResources().getDisplayMetrics().density;
    L.bn = getSharedPreferences("shop", 0).getBoolean("bn", false); String k = L.bn ? "bn-" : "en-";
    display = Typeface.createFromAsset(getAssets(), "fonts/" + k + "display.ttf"); body = Typeface.createFromAsset(getAssets(), "fonts/" + k + "body.ttf"); strong = Typeface.createFromAsset(getAssets(), "fonts/" + k + "strong.ttf"); bangla = Typeface.createFromAsset(getAssets(), "fonts/bn-strong.ttf");
    shop = new Shop(this);
    try { Art.init(shop.asset("logo.txt")); } catch (java.io.IOException e) { }
    root = new FrameLayout(this); root.setBackgroundColor(WHITE);
    stage = new FrameLayout(this); root.addView(stage, new FrameLayout.LayoutParams(M, M));
    nav = row(); nav.setBackgroundColor(NIGHT); root.addView(nav, new FrameLayout.LayoutParams(M, W, Gravity.BOTTOM));
    over = new FrameLayout(this); root.addView(over, new FrameLayout.LayoutParams(M, M));
    buildNav(); setContentView(root);
    Window w = getWindow(); w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS); w.setStatusBarColor(0);
    root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() { public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
      int nt = i.getSystemWindowInsetTop(), nb = i.getSystemWindowInsetBottom();
      if (nt != top || nb != bottom) { boolean first = top == 0 && bottom == 0; boolean topChanged = nt != top; top = nt; bottom = nb; insets(first || topChanged); }
      return i.consumeSystemWindowInsets(); } });
    if (b != null) { tab = b.getInt("tab"); colour = b.getString("colour", ""); }
    show(tab);
    if (b == null) { final Intro in = new Intro(this); root.addView(in, new FrameLayout.LayoutParams(M, M)); in.open(); }
    if (Build.VERSION.SDK_INT >= 33) modernBack();
    shop.refresh(new Runnable() { public void run() { if (stack.isEmpty() && tab != 3) { quick = true; show(tab); quick = false; } badge(); if (want != null) link(want); } });
    if (b == null) link(getIntent());
  }
  private Intent want;
  protected void onNewIntent(Intent i) { super.onNewIntent(i); link(i); }
  /** Opens the design when a website link such as /design/lt-12-ivory-anarkali is opened with the app. */
  void link(Intent i) { want = null; Uri u = i == null ? null : i.getData(); if (u == null || u.getPath() == null) return; java.util.regex.Matcher m = java.util.regex.Pattern.compile("/design/(lt-\\d+)", 2).matcher(u.getPath()); if (!m.find()) return; for (Product p : shop.all) if (p.code.equalsIgnoreCase(m.group(1))) { while (!stack.isEmpty()) stage.removeView(stack.remove(stack.size() - 1)); product(p); return; } want = i; }
  protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); o.putInt("tab", tab); o.putString("colour", colour); }

  // ---- back ----
  private void modernBack() {
    try {
      Object disp = Activity.class.getMethod("getOnBackInvokedDispatcher").invoke(this); final Class<?> cb = Class.forName("android.window.OnBackInvokedCallback");
      Object px = java.lang.reflect.Proxy.newProxyInstance(cb.getClassLoader(), new Class<?>[]{cb}, new java.lang.reflect.InvocationHandler() { public Object invoke(Object p, java.lang.reflect.Method m, Object[] a) {
        if (m.getName().equals("onBackInvoked")) back(); else if (m.getName().equals("hashCode")) return System.identityHashCode(p); else if (m.getName().equals("equals")) return p == a[0]; else if (m.getName().equals("toString")) return "back"; return null; } });
      Class.forName("android.window.OnBackInvokedDispatcher").getMethod("registerOnBackInvokedCallback", int.class, cb).invoke(disp, 0, px);
    } catch (Exception e) { }
  }
  public void onBackPressed() { back(); }
  void back() {
    if (over.getChildCount() > 0) { closeSheet(); return; }
    if (!stack.isEmpty()) { pop(); return; }
    if (tab != 0) { show(0); return; }
    finish();
  }

  // ---- small builders ----
  int dp(float v) { return Math.round(v * d); }
  LinearLayout col() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
  LinearLayout row() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.HORIZONTAL); return l; }
  TextView text(String s, float sp, int color, Typeface f) { TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(color); t.setTypeface(f); if (f == display) t.setPadding(0, dp(sp * .13f), 0, dp(sp * .1f)); t.setLineSpacing(0, f == display ? 1f : 1.06f); return t; }
  LinearLayout.LayoutParams lp(int w, int h, float l, float t, float r, float b) { LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(w, h); p.setMargins(dp(l), dp(t), dp(r), dp(b)); return p; }
  LinearLayout.LayoutParams wt(int h, float l, float t, float r, float b) { LinearLayout.LayoutParams p = lp(0, h, l, t, r, b); p.weight = 1; return p; }
  Drawable box(int fill, int stroke) { GradientDrawable g = new GradientDrawable(); g.setColor(fill); if (stroke != 0) g.setStroke(dp(1.4f), stroke); return g; }
  Drawable press(int fill, int stroke, int ripple) { return new RippleDrawable(android.content.res.ColorStateList.valueOf(ripple), box(fill, stroke), box(WHITE, 0)); }
  TextView btn(String s, int fill, int ink, int stroke, Tap t) { TextView b = text(s, 17, ink, strong); b.setGravity(Gravity.CENTER); b.setMinHeight(dp(54)); b.setPadding(dp(18), dp(6), dp(18), dp(6)); b.setBackground(press(fill, stroke, 0x33D3A640)); b.setOnClickListener(t); return b; }
  Art icon(int kind, int color, int size, String label, Tap t) { Art a = new Art(this, kind, color); int p = dp((48 - size) / 2f); a.setPadding(p, p, p, p); a.setContentDescription(label); if (t != null) a.setOnClickListener(t); return a; }
  /** Near the end of a long list: ask for the next designs. */
  void more(ScrollView s) { View v = s.getChildAt(0); if (v == null || !(v.getTag() instanceof Runnable) || v.getHeight() - s.getHeight() - s.getScrollY() >= dp(1400)) return; Runnable r = (Runnable) v.getTag(); v.setTag(null); s.post(r); }
  ScrollView scroller(View v) { ScrollView s = new ScrollView(this) { protected void onScrollChanged(int l, int t, int ol, int ot) { super.onScrollChanged(l, t, ol, ot); if (looks != null && t < ot) looks.invalidate(); more(this); arrive(); } protected void onLayout(boolean c, int l, int t, int r, int b) { super.onLayout(c, l, t, r, b); more(this); } }; s.setVerticalScrollBarEnabled(false); s.setBackgroundColor(WHITE); s.addView(v, new FrameLayout.LayoutParams(M, W)); return s; }
  // ---- motion ----
  private final ArrayList<View> coming = new ArrayList<View>(); private boolean quick;
  /** The view waits a little lower and unseen, then settles into place the first time it is on screen. */
  void rise(final View v) { if (quick || !moving()) return; v.setAlpha(0); v.setTranslationY(dp(46)); coming.add(v); v.post(new Runnable() { public void run() { arrive(); } }); }
  boolean moving() { return android.provider.Settings.Global.getFloat(getContentResolver(), android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f) > 0; }
  void arrive() { int n = 0; for (Iterator<View> i = coming.iterator(); i.hasNext();) { View v = i.next(); if (v.getWidth() == 0 || !inside(v)) continue; i.remove(); v.animate().alpha(1).translationY(0).setStartDelay(70 * n++).setDuration(620).setInterpolator(new android.view.animation.DecelerateInterpolator(2.4f)).start(); } }
  private boolean inside(View v) { int[] p = new int[2]; v.getLocationInWindow(p); return p[1] < root.getHeight() && p[1] + v.getHeight() > 0 && p[0] < root.getWidth(); }
  /** The tapped photo grows into the first photo of the design's page. */
  void grow(final Img from, final Product p) {
    if (!moving() || from.getWidth() == 0) { product(p); return; } final int[] a = new int[2], r = new int[2]; from.getLocationInWindow(a); root.getLocationInWindow(r); final float x = a[0] - r[0], y = a[1] - r[1]; final int w = from.getWidth(), h = from.getHeight(), ww = root.getWidth(), hh = photoHeight();
    final Img v = new Img(this, p.images.get(0)); final FrameLayout.LayoutParams q = new FrameLayout.LayoutParams(w, h); v.setTranslationX(x); v.setTranslationY(y); final View veil = new View(this); veil.setBackgroundColor(WHITE); veil.setAlpha(0); veil.setClickable(true); root.addView(veil, new FrameLayout.LayoutParams(M, M)); root.addView(v, q);
    android.animation.ValueAnimator an = android.animation.ValueAnimator.ofFloat(0, 1); an.setDuration(430); an.setInterpolator(new android.view.animation.PathInterpolator(.5f, 0, .1f, 1));
    an.addUpdateListener(new android.animation.ValueAnimator.AnimatorUpdateListener() { public void onAnimationUpdate(android.animation.ValueAnimator m) { float t = (Float) m.getAnimatedValue(); q.width = Math.round(w + (ww - w) * t); q.height = Math.round(h + (hh - h) * t); v.setTranslationX(x * (1 - t)); v.setTranslationY(y * (1 - t)); v.requestLayout(); veil.setAlpha(Math.min(1, t * 1.5f)); } });
    an.addListener(new android.animation.AnimatorListenerAdapter() { public void onAnimationEnd(android.animation.Animator z) { still = true; product(p); still = false; root.post(new Runnable() { public void run() { v.animate().alpha(0).setDuration(160).withEndAction(new Runnable() { public void run() { root.removeView(v); } }).start(); veil.animate().alpha(0).setDuration(260).withEndAction(new Runnable() { public void run() { root.removeView(veil); } }).start(); } }); } }); an.start();
  }
  private boolean still;
  int photoHeight() { return Math.min(getResources().getDisplayMetrics().widthPixels * 5 / 4, getResources().getDisplayMetrics().heightPixels * 6 / 10); }
  void say(String s) { if (toast != null) toast.cancel(); toast = Toast.makeText(this, s, Toast.LENGTH_SHORT); toast.show(); }
  void lightBar(boolean darkIcons) {
    int f = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN; if (darkIcons && Build.VERSION.SDK_INT >= 23) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
    boolean page = !stack.isEmpty() && darkIcons; if (Build.VERSION.SDK_INT >= 26 && page) { f |= 0x10; getWindow().setNavigationBarColor(WHITE); } else getWindow().setNavigationBarColor(NIGHT);
    if (Build.VERSION.SDK_INT < 23 && darkIcons) getWindow().setStatusBarColor(0x66000000); else getWindow().setStatusBarColor(0);
    root.setSystemUiVisibility(f);
  }

  // ---- navigation ----
  void buildNav() {
    String[] n = {L.t("Home", "হোম"), L.t("Collection", "কালেকশন"), L.t("Saved", "পছন্দ"), L.t("Bag", "ব্যাগ")}; int[] k = {Art.HOME, Art.GRID, Art.HEART, Art.BAG};
    for (int i = 0; i < 4; i++) {
      final int at = i; FrameLayout f = new FrameLayout(this); LinearLayout c = col(); c.setGravity(Gravity.CENTER_HORIZONTAL); c.setPadding(0, dp(9), 0, dp(7));
      icons[i] = new Art(this, k[i], DIM); c.addView(icons[i], new LinearLayout.LayoutParams(dp(25), dp(25))); labels[i] = text(n[i], 13, DIM, strong); labels[i].setGravity(Gravity.CENTER); c.addView(labels[i], new LinearLayout.LayoutParams(W, W));
      f.addView(c, new FrameLayout.LayoutParams(M, W)); f.setContentDescription(n[i]);
      if (i == 3) { badge = text("", 14, NIGHT, strong); badge.setGravity(Gravity.CENTER); badge.setBackgroundColor(CHAMP); FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(dp(22), dp(22), Gravity.CENTER_HORIZONTAL | Gravity.TOP); p.setMargins(dp(30), dp(4), 0, 0); f.addView(badge, p); }
      f.setOnClickListener(new Tap() { void go() { if (tab == at && stack.isEmpty()) { View s = stage.getChildAt(0); if (s instanceof ScrollView) ((ScrollView) s).smoothScrollTo(0, 0); } else show(at); } });
      LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, dp(62)); p.weight = 1; nav.addView(f, p);
    }
    badge();
  }
  void badge() { int n = shop.count(); badge.setText(shop.n(n)); badge.setVisibility(n > 0 ? View.VISIBLE : View.GONE); }
  void insets(boolean rebuild) { nav.setPadding(0, 0, 0, Math.min(bottom, dp(60))); boolean typing = bottom > dp(120); nav.setVisibility(typing || !stack.isEmpty() ? View.GONE : View.VISIBLE); if (rebuild && stack.isEmpty()) show(tab); else for (int i = 0; i < stage.getChildCount(); i++) stage.getChildAt(i).setPadding(0, 0, 0, bottomPad(typing)); }
  int bottomPad(boolean typing) { return !stack.isEmpty() ? bottom : typing ? bottom : dp(62) + bottom; }
  void show(int t) {
    hideKeys(); View old = stage.getChildAt(0); if (old instanceof ScrollView && stack.isEmpty()) scroll[tab] = old.getScrollY();
    boolean same = t == tab; Looks.still = false; coming.clear(); stack.clear(); stage.removeAllViews(); tab = t; nav.setVisibility(View.VISIBLE);
    final View v = t == 0 ? home() : t == 1 ? collection() : t == 2 ? saved() : bag();
    v.setPadding(0, 0, 0, bottomPad(false)); stage.addView(v, new FrameLayout.LayoutParams(M, M));
    final int y = scroll[t]; if (y > 0 && t < 3) v.post(new Runnable() { public void run() { v.scrollTo(0, y); } });
    if (!same) { v.setAlpha(0); v.animate().alpha(1).setDuration(180).start(); }
    for (int i = 0; i < 4; i++) { icons[i].set(i == t ? CHAMP : DIM, i == t); labels[i].setTextColor(i == t ? CHAMP : DIM); }
    lightBar(t != 0); badge();
  }
  void push(View v, boolean darkIcons) {
    hideKeys(); View s = stage.getChildAt(0); if (stack.isEmpty() && s instanceof ScrollView) scroll[tab] = s.getScrollY();
    Looks.still = true; stack.add(v); v.setPadding(0, 0, 0, bottom); stage.addView(v, new FrameLayout.LayoutParams(M, M)); nav.setVisibility(View.GONE); lightBar(darkIcons);
    if (still) return; v.setTranslationX(getResources().getDisplayMetrics().widthPixels); v.animate().translationX(0).setDuration(320).setInterpolator(new android.view.animation.DecelerateInterpolator(2.2f)).start();
  }
  void pop() {
    final View v = stack.remove(stack.size() - 1);
    if (stack.isEmpty()) { Looks.still = false; stage.getChildAt(0).invalidate(); if (looks != null) looks.invalidate(); nav.setVisibility(View.VISIBLE); lightBar(tab != 0); if (tab == 2) { stage.removeAllViews(); show(2); return; } }
    v.animate().translationX(v.getWidth()).setDuration(240).withEndAction(new Runnable() { public void run() { stage.removeView(v); } }).start();
  }
  void hideKeys() { View f = getCurrentFocus(); if (f != null) { ((InputMethodManager) getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(f.getWindowToken(), 0); f.clearFocus(); } }

  // ---- home ----
  List<Product> ordered() { return shop.all; }
  void head(LinearLayout c, String s, int color) { c.addView(text(s, 36, color, display), lp(M, W, 22, 56, 22, 18)); }
  View home() {
    LinearLayout c = col(); final List<Product> hs = new ArrayList<Product>(); List<Product> lk = shop.looks(); hs.addAll(lk.subList(0, Math.min(4, lk.size())));
    int sh = getResources().getDisplayMetrics().heightPixels; FrameLayout hero = new FrameLayout(this); hero.setBackgroundColor(NIGHT);
    final TextView name = text(hs.get(0).name, 23, CHAMP, display); final LinearLayout dots = row();
    for (int i = 0; i < hs.size(); i++) { View v = new View(this); v.setBackgroundColor(CHAMP); v.setAlpha(i == 0 ? 1 : .3f); dots.addView(v, lp(dp(26), dp(2), 0, 0, 6, 0)); }
    final Looks looks = this.looks = new Looks(this, hs, top + dp(66), dp(300), new Looks.Turn() {
      public void at(int a, int b, float t) { name.setAlpha(Math.abs(1 - 2 * t)); name.setText(hs.get(t > .5f ? b : a).name); }
      public void settled(int i) { for (int k = 0; k < dots.getChildCount(); k++) dots.getChildAt(k).setAlpha(k == i ? 1 : .3f); } });
    looks.setOnClickListener(new Tap() { void go() { product(hs.get(looks.index())); } }); hero.addView(looks, new FrameLayout.LayoutParams(M, M));
    FrameLayout bar = new FrameLayout(this); TextView lang = text(L.bn ? "English" : "বাংলা", 16, CHAMP, L.bn ? strong : bangla); lang.setGravity(Gravity.CENTER); lang.setMinHeight(dp(48)); lang.setPadding(0, 0, dp(16), 0); lang.setOnClickListener(new Tap() { void go() { shop.sp.edit().putBoolean("bn", !L.bn).apply(); recreate(); } }); bar.addView(lang, new FrameLayout.LayoutParams(W, W, Gravity.LEFT | Gravity.CENTER_VERTICAL));
    Art lg = new Art(this, Art.LOGO, WHITE); lg.setContentDescription("Luxury Touch"); bar.addView(lg, new FrameLayout.LayoutParams(dp(60), dp(60), Gravity.CENTER));
    TextView call = text(L.t("Message", "মেসেজ"), 16, CHAMP, strong); call.setGravity(Gravity.CENTER); call.setMinHeight(dp(48)); call.setPadding(dp(16), 0, 0, 0); call.setOnClickListener(new Tap() { void go() { open("https://m.me/" + shop.messenger); } }); bar.addView(call, new FrameLayout.LayoutParams(W, W, Gravity.RIGHT | Gravity.CENTER_VERTICAL));
    FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(M, dp(66), Gravity.TOP); bp.setMargins(dp(22), top + dp(4), dp(22), 0); hero.addView(bar, bp);
    LinearLayout t = col(); t.addView(text(L.t("A style\nfor every story", "প্রতিটি গল্পের\nজন্য একটি পোশাক"), L.bn ? 38 : 45, 0xFFF3EEE4, display), lp(M, W, 0, 0, 0, 8));
    LinearLayout nr = row(); nr.setGravity(Gravity.CENTER_VERTICAL); nr.addView(name, wt(W, 0, 0, 10, 0)); nr.addView(dots, new LinearLayout.LayoutParams(W, W)); t.addView(nr, lp(M, W, 0, 0, 0, 14));
    LinearLayout act = row(); act.addView(btn(L.t("View this look", "ডিজাইনটা দেখুন"), CHAMP, NIGHT, 0, new Tap() { void go() { product(hs.get(looks.index())); } }), wt(W, 0, 0, 10, 0)); act.addView(btn(L.t("Next look", "পরেরটা দেখুন"), 0, CHAMP, 0x80E9DCBC, new Tap() { void go() { looks.go((looks.index() + 1) % hs.size()); } }), wt(W, 0, 0, 0, 0)); t.addView(act);
    FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(M, W, Gravity.BOTTOM); tp.setMargins(dp(22), 0, dp(22), dp(26)); hero.addView(t, tp);
    c.addView(hero, new LinearLayout.LayoutParams(M, Math.max(dp(600), sh - dp(62) - (Build.VERSION.SDK_INT >= 35 ? bottom : 0))));

    final Product td = shop.today(); head(c, L.t("Today's look", "আজকের লুক"), INK); FrameLayout tf = new FrameLayout(this); Img ti = new Img(this, td.look()); tf.addView(ti, new FrameLayout.LayoutParams(M, M)); LinearLayout tc = col(); tc.setBackgroundColor(WHITE); tc.setPadding(dp(20), dp(12), dp(20), dp(12));
    tc.addView(text(new java.text.SimpleDateFormat("EEEE, d MMMM", L.bn ? new Locale("bn", "BD") : Locale.UK).format(new Date()), 15.5f, PINK, strong)); tc.addView(text(td.name, 29, INK, display)); tc.addView(text(L.t("We choose a new one every day.", "প্রতিদিন নতুন একটা বেছে রাখি।"), 15.5f, SOFT, body));
    FrameLayout.LayoutParams tq = new FrameLayout.LayoutParams(M, W, Gravity.BOTTOM); tq.setMargins(0, 0, dp(48), 0); tf.addView(tc, tq); tf.setOnClickListener(new Tap() { void go() { product(td); } }); rise(tf); c.addView(tf, new LinearLayout.LayoutParams(M, dp(470)));

    LinearLayout rm = col(); rm.setBackgroundColor(NIGHT); rm.setPadding(0, 0, 0, dp(26)); head(rm, L.t("The 3D showroom", "থ্রিডি শোরুম"), 0xFFF3EEE4); rm.addView(text(L.t("Drag to walk around the models. Tap a set to open it.", "আঙুল দিয়ে ঘুরিয়ে দেখুন। পছন্দ হলে চাপ দিয়ে খুলুন।"), 17, 0xFFC9C3CB, body), lp(M, W, 22, 0, 22, 18));
    float rw = Math.min(getResources().getDisplayMetrics().widthPixels * .56f, dp(270)); rm.addView(new Ring(this, shop.looks(), display, new Ring.Pick() { public void go(Product p) { product(p); } }), new LinearLayout.LayoutParams(M, (int) (rw * 1.46f) + dp(66)));
    c.addView(rm, lp(M, W, 0, 44, 0, 0));

    head(c, L.t("The collection", "কালেকশন"), INK); List<Product> some = ordered(); grid(c, some.subList(0, Math.min(6, some.size())));
    c.addView(btn(L.t("View all ", "সব দেখুন, ") + shop.n(shop.all.size()) + L.t(" designs", "টি ডিজাইন"), INK, WHITE, 0, new Tap() { void go() { colour = ""; scroll[1] = 0; show(1); } }), lp(M, W, 22, 10, 22, 0));

    final Product set = shop.get("j"); if (set != null && set.pieces.size() == 3) { LinearLayout dk = col(); dk.setBackgroundColor(NIGHT); dk.setPadding(0, 0, 0, dp(52)); head(dk, L.t("Three pieces, made to be worn together", "তিনটা পিস, একসঙ্গে পরার জন্য"), 0xFFF3EEE4);
      dk.addView(btn(L.t("Touch the fabric in 3D", "কাপড়টা থ্রিডিতে ছুঁয়ে দেখুন"), CHAMP, NIGHT, 0, new Tap() { void go() { List<String> f = new ArrayList<String>(); for (Product p : ordered()) if (p.pieces.size() > 1 && f.size() < 7) f.add(p.pieces.get(1)[2]); fabric(f, 0); } }), lp(M, W, 22, 0, 22, 24));
      HorizontalScrollView sv = new HorizontalScrollView(this); sv.setHorizontalScrollBarEnabled(false); sv.setClipToPadding(false); sv.setPadding(dp(22), 0, dp(10), 0); LinearLayout sr = row();
      for (final String[] x : set.pieces) { LinearLayout b = col(); Img im = new Img(this, x[2]); b.addView(im, new LinearLayout.LayoutParams(dp(236), dp(290))); b.addView(text(x[0], 27, CHAMP, display), lp(M, W, 0, 10, 0, 0)); b.addView(text(x[1], 15.5f, 0xFFC9C3CB, body), lp(M, W, 0, 2, 0, 0)); b.setOnClickListener(new Tap() { void go() { product(set); } }); sr.addView(b, lp(dp(236), W, 0, 0, 14, 0)); }
      sv.addView(sr); dk.addView(sv); c.addView(dk, lp(M, W, 0, 60, 0, 0)); }

    head(c, L.t("Find it by colour", "রং ধরে খুঁজুন"), INK); LinearLayout r = null; int k = 0;
    for (final String x : colours()) { if (x.length() == 0) continue; if (k % 2 == 0) { r = row(); c.addView(r); } Product p = null; for (Product q : shop.all) if (q.colour.equals(x)) { p = q; break; }
      FrameLayout f = new FrameLayout(this); f.addView(new Img(this, p.images.get(Math.min(1, p.images.size() - 1))), new FrameLayout.LayoutParams(M, M)); TextView n = text(x, 21, NIGHT, display); n.setBackgroundColor(WHITE); n.setPadding(dp(16), dp(7), dp(18), dp(6)); f.addView(n, new FrameLayout.LayoutParams(W, W, Gravity.LEFT | Gravity.BOTTOM));
      f.setContentDescription(x); f.setOnClickListener(new Tap() { void go() { colour = x; scroll[1] = 0; built = 20; show(1); } }); r.addView(f, wt(dp(158), k % 2 == 0 ? 0 : 3, 0, k % 2 == 0 ? 3 : 0, 6)); k++; }
    if (k % 2 == 1) r.addView(new View(this), wt(dp(158), 3, 0, 0, 6));

    LinearLayout ft = col(); ft.setBackgroundColor(NIGHT); ft.setPadding(dp(22), dp(50), dp(22), dp(44)); ft.addView(new Art(this, Art.LOGO, WHITE), new LinearLayout.LayoutParams(dp(130), dp(127)));
    ft.addView(text(L.t("Three-piece sets for women, from East Baridhara, Dhaka.", "মেয়েদের থ্রি-পিস, পূর্ব বারিধারা, ঢাকা থেকে।"), 16.5f, 0xFFC9C3CB, body), lp(M, W, 0, 18, 0, 18));
    LinearLayout fr = row(); fr.addView(btn(L.t("Call us", "কল করুন"), 0, CHAMP, 0x80E9DCBC, new Tap() { void go() { open("tel:" + shop.phone); } }), wt(W, 0, 0, 10, 0)); fr.addView(btn("Facebook", 0, CHAMP, 0x80E9DCBC, new Tap() { void go() { open("https://www.facebook.com/luxurytouchdress"); } }), wt(W, 0, 0, 0, 0)); ft.addView(fr);
    TextView pv = text(L.t("Privacy", "প্রাইভেসি"), 15.5f, 0xFFC9C3CB, strong); pv.setGravity(Gravity.CENTER_VERTICAL); pv.setMinHeight(dp(48)); pv.setOnClickListener(new Tap() { void go() { open(Shop.SITE + (L.bn ? "bn/privacy" : "privacy")); } }); ft.addView(pv, lp(W, W, 0, 12, 0, 0));
    c.addView(ft, lp(M, W, 0, 54, 0, 0)); return scroller(c);
  }
  View card(final Product p, String im, int w, int h, float size) {
    LinearLayout c = col(); FrameLayout f = new FrameLayout(this); f.addView(new Img(this, im), new FrameLayout.LayoutParams(M, M));
    final Art ht = icon(Art.HEART, WHITE, 22, L.t("Save", "পছন্দে রাখুন"), null); heart(ht, p, true); ht.setOnClickListener(new Tap() { void go() { flip(p); heart(ht, p, true); if (tab == 2 && stack.isEmpty()) show(2); } }); f.addView(ht, new FrameLayout.LayoutParams(dp(48), dp(48), Gravity.RIGHT | Gravity.TOP));
    c.addView(f, new LinearLayout.LayoutParams(w, h)); c.addView(text(p.name, size, INK, display), lp(M, W, w == M ? 22 : 0, 8, 4, 0)); c.addView(text(Shop.price(p), 15.5f, SOFT, body), lp(M, W, w == M ? 22 : 0, 0, 4, 26));
    final Img ph = (Img) f.getChildAt(0); c.setOnClickListener(new Tap() { void go() { grow(ph, p); } }); rise(c); return c;
  }
  void flip(Product p) { if (!shop.fav.remove(p.id)) { shop.fav.add(p.id); say(L.t("Added to your saved list", "পছন্দের তালিকায় রাখা হলো")); } shop.save(); }
  void heart(Art a, Product p, boolean chip) { boolean on = shop.fav.contains(p.id); a.set(on ? PINK : INK, on); a.setBackgroundColor(chip ? 0xE6FFFFFF : 0); a.setContentDescription(on ? L.t("Remove from saved", "পছন্দ থেকে সরান") : L.t("Save", "পছন্দে রাখুন")); }
  List<String> colours() { LinkedHashSet<String> s = new LinkedHashSet<String>(); s.add(""); for (Product p : ordered()) s.add(p.colour); return new ArrayList<String>(s); }
  /** Two in a row. A long list is built as the customer scrolls, so thousands of designs open as fast as ten. */
  int built = 20;
  void grid(LinearLayout c, List<Product> l) { fill(c, l, 0, built); }
  void fill(final LinearLayout c, final List<Product> l, int from, int to) {
    int half = (getResources().getDisplayMetrics().widthPixels - dp(44) - dp(14)) / 2; final int end = Math.min(to, l.size());
    for (int i = from; i < end; i += 2) { LinearLayout r = row(); r.addView(card(l.get(i), l.get(i).images.get(0), half, half * 4 / 3, 21), new LinearLayout.LayoutParams(half, W)); if (i + 1 < l.size()) r.addView(card(l.get(i + 1), l.get(i + 1).images.get(0), half, half * 4 / 3, 21), lp(half, W, 14, 0, 0, 0)); c.addView(r, lp(M, W, 22, 0, 22, 0)); }
    c.setTag(end >= l.size() ? null : new Runnable() { public void run() { built = end + 20; fill(c, l, end, built); } });
  }

  // ---- collection / saved ----
  View collection() {
    LinearLayout c = col(); c.setPadding(0, top, 0, 0); c.addView(text(L.t("Collection", "কালেকশন"), 44, INK, display), lp(M, W, 22, 14, 22, 2));
    HorizontalScrollView hs = new HorizontalScrollView(this); hs.setHorizontalScrollBarEnabled(false); hs.setClipToPadding(false); hs.setPadding(dp(12), 0, dp(12), 0); LinearLayout r = row(); if (!colours().contains(colour)) colour = "";
    for (final String x : colours()) { boolean on = x.equals(colour); LinearLayout b = col(); TextView t = text(x.length() == 0 ? L.t("All", "সব") : x, 17, on ? INK : SOFT, strong); t.setGravity(Gravity.CENTER); t.setMinHeight(dp(44)); b.addView(t, new LinearLayout.LayoutParams(W, W)); View u = new View(this); u.setBackgroundColor(on ? PINK : 0); b.addView(u, new LinearLayout.LayoutParams(M, dp(3))); b.setOnClickListener(new Tap() { void go() { colour = x; scroll[1] = 0; built = 20; stage.removeAllViews(); show(1); } }); r.addView(b, lp(W, W, 10, 0, 10, 0)); }
    hs.addView(r); c.addView(hs, lp(M, W, 0, 0, 0, 14));
    List<Product> l = new ArrayList<Product>(); for (Product p : ordered()) if (colour.length() == 0 || p.colour.equals(colour)) l.add(p);
    grid(c, l); return scroller(c);
  }
  View saved() {
    LinearLayout c = col(); c.setPadding(0, top, 0, 0); c.addView(text(L.t("Saved for you", "আপনার পছন্দ"), 44, INK, display), lp(M, W, 22, 14, 22, 14)); List<Product> l = new ArrayList<Product>(); for (String id : shop.fav) l.add(0, shop.get(id));
    if (l.isEmpty()) empty(c, L.t("Tap the heart on any design and it will be kept here.", "কোনো ডিজাইনের হার্টে চাপ দিলে সেটা এখানে থাকবে।")); else grid(c, l); return scroller(c);
  }
  void empty(LinearLayout c, String s) { c.addView(text(s, 18, SOFT, body), lp(M, W, 22, 0, 22, 22)); c.addView(btn(L.t("View the collection", "কালেকশন দেখুন"), WINE, WHITE, 0, new Tap() { void go() { show(1); } }), lp(M, W, 22, 0, 22, 0)); c.addView(new Img(this, "m_white2"), lp(M, dp(360), 0, 36, 0, 0)); }

  // ---- product ----
  void product(final Product p) {
    LinearLayout page = col(); page.setBackgroundColor(WHITE); LinearLayout c = col(); FrameLayout ph = new FrameLayout(this); final Pager pg = new Pager(this); final int n = p.images.size(); final LinearLayout dots = row();
    for (int i = 0; i < n; i++) { final String im = p.images.get(i); Img v = new Img(this, im); v.setContentDescription(p.name + L.t(", photo ", ", ছবি ") + shop.n(i + 1)); v.setOnClickListener(new Tap() { void go() { zoom(im); } }); pg.row.addView(v, new LinearLayout.LayoutParams(M, M)); View o = new View(this); o.setBackgroundColor(i == 0 ? PINK : LINE); dots.addView(o, wt(dp(3), 0, 0, 0, 0)); }
    pg.page = new Pager.Page() { public void at(int i) { for (int k = 0; k < n; k++) dots.getChildAt(k).setBackgroundColor(k == i ? PINK : LINE); } };
    ph.addView(pg, new FrameLayout.LayoutParams(M, M));
    Art bk = icon(Art.BACK, INK, 22, L.t("Go back", "ফিরে যান"), new Tap() { void go() { back(); } }); bk.setBackgroundColor(0xE6FFFFFF); FrameLayout.LayoutParams q = new FrameLayout.LayoutParams(dp(48), dp(48), Gravity.LEFT | Gravity.TOP); q.setMargins(dp(14), top + dp(10), 0, 0); ph.addView(bk, q);
    final Art ht = icon(Art.HEART, INK, 22, "", null); heart(ht, p, true); ht.setOnClickListener(new Tap() { void go() { flip(p); heart(ht, p, true); } }); q = new FrameLayout.LayoutParams(dp(48), dp(48), Gravity.RIGHT | Gravity.TOP); q.setMargins(0, top + dp(10), dp(14), 0); ph.addView(ht, q);
    Art sh = icon(Art.SHARE, INK, 22, L.t("Share", "শেয়ার করুন"), new Tap() { void go() { Intent s = new Intent(Intent.ACTION_SEND); s.setType("text/plain"); s.putExtra(Intent.EXTRA_TEXT, p.name + " (" + p.code + "), Luxury Touch\n" + Shop.SITE + (L.bn ? "bn/" : "") + p.path()); startActivity(Intent.createChooser(s, L.t("Share", "শেয়ার করুন"))); } }); sh.setBackgroundColor(0xE6FFFFFF); q = new FrameLayout.LayoutParams(dp(48), dp(48), Gravity.RIGHT | Gravity.TOP); q.setMargins(0, top + dp(10), dp(66), 0); ph.addView(sh, q);
    c.addView(ph, new LinearLayout.LayoutParams(M, photoHeight())); c.addView(dots, new LinearLayout.LayoutParams(M, dp(3)));
    LinearLayout zr = row(); zr.addView(btn(L.t("Zoom", "জুম"), WHITE, INK, LINE, new Tap() { void go() { zoom(p.images.get(0)); } }), new LinearLayout.LayoutParams(0, W, 1)); LinearLayout.LayoutParams zq = new LinearLayout.LayoutParams(0, W, 1.7f); zq.leftMargin = dp(10);
    zr.addView(btn(L.t("See the fabric in 3D", "কাপড় থ্রিডিতে দেখুন"), NIGHT, WHITE, 0, new Tap() { void go() { fabric(p.images, p.pieces.size() > 1 ? Math.max(0, p.images.indexOf(p.pieces.get(1)[2])) : 0); } }), zq); c.addView(zr, lp(M, W, 22, 16, 22, 0));
    c.addView(text(p.name, 46, INK, display), lp(M, W, 22, 20, 22, 0));
    LinearLayout pr = row(); pr.addView(text(Shop.price(p), 20, p.price > 0 ? PINK : INK, strong), new LinearLayout.LayoutParams(W, W)); if (p.price > 0 && p.oldPrice > p.price) { TextView o = text(Shop.taka(p.oldPrice), 17, SOFT, body); o.setPaintFlags(o.getPaintFlags() | Paint.STRIKE_THRU_TEXT_FLAG); pr.addView(o, lp(W, W, 10, 2, 0, 0)); } c.addView(pr, lp(M, W, 22, 4, 22, 0));
    c.addView(text(p.desc, 17.5f, 0xFF49444F, body), lp(M, W, 22, 12, 22, 20));
    for (String[] x : p.pieces) { LinearLayout r = row(); r.setGravity(Gravity.CENTER_VERTICAL); r.setBackgroundColor(PALE); final String im = x[2]; Img v = new Img(this, im); v.setOnClickListener(new Tap() { void go() { zoom(im); } }); r.addView(v, new LinearLayout.LayoutParams(dp(128), dp(138))); LinearLayout t = col(); t.addView(text(x[0], 26, INK, display)); t.addView(text(x[1], 16, SOFT, body)); r.addView(t, wt(W, 18, 0, 16, 0)); c.addView(r, lp(M, W, 0, 0, 0, 3)); }
    c.addView(text(L.t("Code ", "কোড ") + p.code + (p.stitch.length() > 0 ? "\n" + p.stitch : ""), 16, SOFT, body), lp(M, W, 22, 16, 22, 4));
    c.addView(btn(L.t("Ask about this design", "এই ডিজাইন নিয়ে মেসেজ দিন"), WHITE, WINE, WINE, new Tap() { void go() { open("https://m.me/" + shop.messenger + "?text=" + Uri.encode(p.code + " " + p.name + L.t(": I have a question about this design.", " ডিজাইনটার ব্যাপারে জানতে চাই।"))); } }), lp(M, W, 22, 14, 22, 26));
    ScrollView s = scroller(c); LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(M, 0); sp.weight = 1; page.addView(s, sp);
    LinearLayout bar = row(); bar.setBackgroundColor(WHITE); bar.setPadding(dp(16), dp(10), dp(16), dp(10));
    if (p.inStock) { bar.addView(btn(L.t("Add to bag", "ব্যাগে রাখুন"), WHITE, WINE, WINE, new Tap() { void go() { shop.add(p, 1); badge(); say(L.t("Added to your bag", "ব্যাগে রাখা হয়েছে")); } }), wt(W, 0, 0, 10, 0)); bar.addView(btn(L.t("Order now", "অর্ডার করুন"), WINE, WHITE, 0, new Tap() { void go() { if (!shop.bag.containsKey(p.id)) shop.add(p, 1); show(3); } }), wt(W, 0, 0, 0, 0)); }
    else bar.addView(btn(L.t("Ask when it is back", "স্টকে এলে জানতে মেসেজ দিন"), WINE, WHITE, 0, new Tap() { void go() { open("https://m.me/" + shop.messenger + "?text=" + Uri.encode(p.code + " " + p.name + L.t(": please tell me when this is back in stock.", " স্টকে এলে জানাবেন।"))); } }), wt(W, 0, 0, 0, 0));
    page.addView(bar, new LinearLayout.LayoutParams(M, W)); push(page, true);
  }
  void zoom(String im) { FrameLayout f = new FrameLayout(this); f.setBackgroundColor(NIGHT); f.addView(new Zoom(this, im), new FrameLayout.LayoutParams(M, M)); Art x = icon(Art.CLOSE, INK, 20, L.t("Close", "বন্ধ করুন"), new Tap() { void go() { back(); } }); x.setBackgroundColor(WHITE); FrameLayout.LayoutParams q = new FrameLayout.LayoutParams(dp(48), dp(48), Gravity.RIGHT | Gravity.TOP); q.setMargins(0, top + dp(10), dp(14), 0); f.addView(x, q); push(f, false); }

  private Cloth cloth;
  /** The real print on a cloth that can be turned by hand, with the other photos below it. */
  void fabric(final List<String> pics, int first) {
    if (pics.isEmpty()) return; LinearLayout c = col(); c.setBackgroundColor(NIGHT); c.addView(new View(this), new LinearLayout.LayoutParams(M, top)); TextView h = text(L.t("Drag to turn the cloth", "আঙুল দিয়ে কাপড়টা ঘোরান"), 17, 0xFFC9C3CB, body); h.setGravity(Gravity.CENTER); c.addView(h, lp(M, W, 20, 16, 20, 6));
    cloth = new Cloth(this, pics.get(first)); final Cloth cl = cloth; c.addView(cl, new LinearLayout.LayoutParams(M, 0, 1)); HorizontalScrollView sv = new HorizontalScrollView(this); sv.setHorizontalScrollBarEnabled(false); sv.setFillViewport(true); LinearLayout r = row(); r.setGravity(Gravity.CENTER); r.setPadding(dp(16), dp(10), dp(6), dp(12));
    for (int i = 0; i < pics.size(); i++) { final String n = pics.get(i); Img v = new Img(this, n); v.setContentDescription(L.t("Photo ", "ছবি ") + shop.n(i + 1)); v.setOnClickListener(new Tap() { void go() { cl.show(n); } }); r.addView(v, lp(dp(58), dp(76), 0, 0, 10, 0)); } sv.addView(r); c.addView(sv);
    c.addView(btn(L.t("Close", "বন্ধ করুন"), CHAMP, NIGHT, 0, new Tap() { void go() { back(); } }), lp(M, W, 22, 0, 22, 18)); still = true; push(c, false); still = false;
  }
  protected void onPause() { super.onPause(); if (cloth != null) cloth.onPause(); }
  protected void onResume() { super.onResume(); if (cloth != null) cloth.onResume(); }

  // ---- bag ----
  View bag() {
    final LinearLayout c = col(); c.setPadding(0, top, 0, dp(30)); c.addView(text(shop.bag.isEmpty() ? L.t("Your bag is empty", "ব্যাগ খালি") : L.t("Your bag", "আপনার ব্যাগ"), 44, INK, display), lp(M, W, 22, 14, 22, 14));
    if (shop.bag.isEmpty()) { empty(c, L.t("Add a design you like and order it from here.", "পছন্দের ডিজাইন ব্যাগে রাখলে এখান থেকেই অর্ডার করতে পারবেন।")); history(c); return scroller(c); }
    final boolean[] out = {shop.sp.getBoolean("out", false)}; final TextView sum = text(shop.totalLine(out[0]), 17, INK, body);
    for (final String id : new ArrayList<String>(shop.bag.keySet())) {
      final Product p = shop.get(id); LinearLayout r = row(); Img im = new Img(this, p.images.get(0)); im.setOnClickListener(new Tap() { void go() { product(p); } }); r.addView(im, new LinearLayout.LayoutParams(dp(112), dp(138))); LinearLayout t = col(); t.addView(text(p.name, 25, INK, display)); t.addView(text(Shop.price(p), 15, SOFT, body));
      LinearLayout q = row(); q.setGravity(Gravity.CENTER_VERTICAL); q.setBackground(box(WHITE, 0xFFA9A2AC)); final TextView num = text(shop.n(shop.bag.get(id)), L.bn ? 27 : 20, INK, L.bn ? display : strong); num.setGravity(Gravity.CENTER);
      q.addView(step("–", L.t("Fewer", "কমান"), id, -1, num, sum, out), new LinearLayout.LayoutParams(dp(46), dp(46))); q.addView(num, new LinearLayout.LayoutParams(dp(42), W)); q.addView(step("+", L.t("More", "বাড়ান"), id, 1, num, sum, out), new LinearLayout.LayoutParams(dp(46), dp(46)));
      LinearLayout a = row(); a.setGravity(Gravity.CENTER_VERTICAL); a.addView(q, new LinearLayout.LayoutParams(W, W)); TextView rm = text(L.t("Remove", "সরান"), 16, SOFT, strong); rm.setGravity(Gravity.CENTER); rm.setMinHeight(dp(46)); rm.setOnClickListener(new Tap() { void go() { shop.bag.remove(id); shop.save(); show(3); } }); a.addView(rm, lp(W, W, 18, 0, 0, 0)); t.addView(a, lp(W, W, 0, 10, 0, 0)); r.addView(t, wt(W, 16, 2, 12, 0)); c.addView(r, lp(M, W, 0, 0, 0, 4)); }
    c.addView(sum, lp(M, W, 22, 14, 22, 0));
    c.addView(text(L.t("Where should we send it?", "কোথায় পাঠাব?"), 34, INK, display), lp(M, W, 22, 34, 22, 8));
    final EditText name = field(c, L.t("Your name", "আপনার নাম"), "name", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PERSON_NAME | InputType.TYPE_TEXT_FLAG_CAP_WORDS), ph = field(c, L.t("Mobile number", "মোবাইল নম্বর"), "phone", InputType.TYPE_CLASS_PHONE);
    final LinearLayout ar = row(); final TextView[] ab = new TextView[2];
    for (int i = 0; i < 2; i++) { final boolean o = i == 1; ab[i] = btn(o ? L.t("Outside Dhaka", "ঢাকার বাইরে") : L.t("Inside Dhaka", "ঢাকার ভেতরে"), 0, INK, 0, null); ab[i].setOnClickListener(new Tap() { void go() { out[0] = o; shop.sp.edit().putBoolean("out", o).apply(); area(ab, o); sum.setText(shop.totalLine(o)); } }); ar.addView(ab[i], wt(W, 0, 0, 0, 0)); } area(ab, out[0]); c.addView(ar, lp(M, W, 22, 16, 22, 0));
    final EditText addr = field(c, L.t("Full address (house, road, area, district)", "পুরো ঠিকানা (বাসা, রোড, এলাকা, জেলা)"), "addr", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_VARIATION_POSTAL_ADDRESS), note = field(c, L.t("Note (optional)", "কিছু বলার থাকলে"), "", InputType.TYPE_CLASS_TEXT); addr.setMinLines(2); addr.setGravity(Gravity.TOP);
    c.addView(btn(L.t("Order now", "অর্ডার করুন"), WINE, WHITE, 0, new Tap() { void go() {
      String n = name.getText().toString().trim(), t = Shop.en(ph.getText().toString()).replaceAll("[\\s-]", "").replaceAll("^\\+?88", ""), a = addr.getText().toString().trim();
      if (n.isEmpty()) { bad(name, L.t("Enter your name", "নাম লিখুন")); return; } if (!t.matches("01[3-9]\\d{8}")) { bad(ph, L.t("Enter an 11-digit mobile number", "১১ সংখ্যার মোবাইল নম্বর লিখুন")); return; } if (a.length() < 8) { bad(addr, L.t("Enter the house, road and area", "বাসা, রোড ও এলাকা সহ ঠিকানা লিখুন")); return; }
      shop.sp.edit().putString("me-name", n).putString("me-phone", t).putString("me-addr", a).apply(); hideKeys(); send(n, t, out[0], a, note.getText().toString().trim()); } }), lp(M, W, 22, 24, 22, 0));
    history(c); return scroller(c);
  }
  TextView step(String s, String label, final String id, final int by, final TextView num, final TextView sum, final boolean[] out) { TextView b = text(s, 22, INK, body); b.setGravity(Gravity.CENTER); b.setContentDescription(label); b.setOnClickListener(new Tap() { void go() { int n = Math.max(1, Math.min(9, shop.bag.get(id) + by)); shop.bag.put(id, n); shop.save(); num.setText(shop.n(n)); sum.setText(shop.totalLine(out[0])); badge(); } }); return b; }
  void area(TextView[] b, boolean out) { for (int i = 0; i < 2; i++) { boolean on = out == (i == 1); b[i].setBackground(press(on ? WINE : WHITE, on ? WINE : 0xFFA9A2AC, 0x33D3A640)); b[i].setTextColor(on ? WHITE : INK); b[i].setSelected(on); } }
  EditText field(LinearLayout c, String label, String key, int type) { TextView l = text(label, 16, INK, strong); c.addView(l, lp(M, W, 22, 14, 22, 4)); EditText e = new EditText(this); e.setId(View.generateViewId()); l.setLabelFor(e.getId()); e.setTypeface(body); e.setTextSize(17); e.setTextColor(INK); e.setInputType(type); e.setTypeface(body); e.setBackground(box(WHITE, 0xFFA9A2AC)); e.setPadding(dp(14), dp(12), dp(14), dp(12)); e.setMinHeight(dp(54)); if (key.length() > 0) e.setText(shop.sp.getString("me-" + key, "")); c.addView(e, lp(M, W, 22, 0, 22, 0)); return e; }
  void bad(EditText e, String s) { e.requestFocus(); e.setError(s); say(s); }
  void history(LinearLayout c) {
    JSONArray o = shop.orders(); if (o.length() == 0) return; c.addView(text(L.t("Earlier order messages", "আগের অর্ডার মেসেজ"), 30, INK, display), lp(M, W, 22, 44, 22, 8));
    for (int i = 0; i < o.length(); i++) { JSONObject x = o.optJSONObject(i); if (x == null) continue; final String m = x.optString("m"); String when = shop.n(new java.text.SimpleDateFormat("dd/MM/yyyy", Locale.US).format(new Date(x.optLong("t")))); String[] ln = m.split("\n"); TextView t = text(when + "\n" + (ln.length > 2 ? ln[2] : ""), 16, INK, body); t.setPadding(dp(18), dp(14), dp(18), dp(14)); t.setBackground(press(PALE, 0, 0x22D3A640)); t.setOnClickListener(new Tap() { void go() { sheet(m, false); } }); c.addView(t, lp(M, W, 22, 0, 22, 6)); }
  }

  // ---- send ----
  private boolean busy;
  void send(final String n, final String ph, final boolean out, final String a, final String note) {
    if (busy) return; busy = true; say(L.t("Saving your order", "অর্ডার জমা হচ্ছে"));
    shop.place(n, ph, out, a, note, new Shop.Placed() { public void done(int no, boolean gone) { busy = false; if (isFinishing()) return; if (toast != null) toast.cancel();
      if (gone) { say(L.t("One of these designs has just sold out. Remove it and try again.", "একটা ডিজাইনের স্টক এইমাত্র শেষ হয়েছে। সেটা সরিয়ে আবার চেষ্টা করুন।")); shop.refresh(new Runnable() { public void run() { show(tab); } }); return; }
      String m = shop.message(no, n, ph, out, a, note); if (no > 0) { shop.remember(m); shop.bag.clear(); shop.save(); badge(); saved = no; } sheet(m, no == 0); saved = 0; } });
  }
  private int saved;
  void sheet(final String msg, final boolean fresh) {
    over.removeAllViews(); final View dim = new View(this); dim.setBackgroundColor(0xCC17161A); dim.setOnClickListener(new Tap() { void go() { closeSheet(); } }); over.addView(dim, new FrameLayout.LayoutParams(M, M));
    LinearLayout c = col(); c.setPadding(dp(22), dp(24), dp(22), dp(18) + bottom); c.setBackgroundColor(WHITE); c.setClickable(true);
    c.addView(text(saved > 0 ? L.t("Order " + saved + " is saved. Send it to confirm", "অর্ডার " + Shop.bn(saved) + " জমা হয়েছে। পাঠিয়ে নিশ্চিত করুন") : fresh ? L.t("One last step: send your order", "শেষ ধাপ: মেসেজটা পাঠান") : L.t("Send this message again", "এই মেসেজটা আবার পাঠান"), 32, INK, display)); c.addView(text(L.t("Your message is written. Send it, and we will reply to confirm.", "মেসেজ তৈরি আছে, আপনি শুধু পাঠাবেন। আমরা উত্তর দিয়ে নিশ্চিত করব।"), 16.5f, SOFT, body), lp(M, W, 0, 4, 0, 14));
    TextView t = text(msg, 15.5f, INK, body); t.setTextIsSelectable(true); t.setPadding(dp(14), dp(12), dp(14), dp(12)); ScrollView s = scroller(t); s.setBackgroundColor(PALE); c.addView(s, new LinearLayout.LayoutParams(M, dp(196)));
    if (shop.whatsapp.length() > 0) c.addView(btn(L.t("Send on WhatsApp", "WhatsApp-এ পাঠান"), WINE, WHITE, 0, new Tap() { void go() { sent(msg, fresh); open("https://wa.me/" + shop.whatsapp + "?text=" + Uri.encode(msg)); } }), lp(M, W, 0, 14, 0, 0));
    c.addView(btn(L.t("Send on Messenger", "Messenger-এ পাঠান"), WHITE, WINE, WINE, new Tap() { void go() { sent(msg, fresh); copy(msg); say(L.t("Message copied. Paste it if the chat opens empty.", "মেসেজ কপি হয়েছে। চ্যাটে না দেখালে পেস্ট করুন।")); open("https://m.me/" + shop.messenger + "?text=" + Uri.encode(msg)); } }), lp(M, W, 0, 10, 0, 0));
    LinearLayout r = row(); r.addView(btn(L.t("Send SMS", "SMS করুন"), WHITE, WINE, WINE, new Tap() { void go() { sent(msg, fresh); Intent i = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + shop.phone)); i.putExtra("sms_body", msg); launch(i); } }), wt(W, 0, 0, 10, 0)); r.addView(btn(L.t("Copy", "কপি করুন"), WHITE, WINE, WINE, new Tap() { void go() { copy(msg); say(L.t("Copied", "কপি হয়েছে")); } }), wt(W, 0, 0, 0, 0)); c.addView(r, lp(M, W, 0, 10, 0, 0));
    if (fresh) { TextView done = text(L.t("I have sent it, empty my bag", "পাঠানো হয়ে গেছে, ব্যাগ খালি করুন"), 16, SOFT, strong); done.setGravity(Gravity.CENTER); done.setMinHeight(dp(50)); done.setOnClickListener(new Tap() { void go() { sent(msg, true); shop.bag.clear(); shop.save(); closeSheet(); } }); c.addView(done, lp(M, W, 0, 6, 0, 0)); }
    over.addView(c, new FrameLayout.LayoutParams(M, W, Gravity.BOTTOM)); dim.setAlpha(0); dim.animate().alpha(1).setDuration(200).start(); c.setTranslationY(dp(500)); c.animate().translationY(0).setDuration(320).setInterpolator(new android.view.animation.DecelerateInterpolator(2)).start();
  }
  /** Keeps a copy on the phone. The bag stays until the customer clears it, because only they know if it was really sent. */
  void sent(String msg, boolean fresh) { JSONObject last = shop.orders().optJSONObject(0); if (fresh && (last == null || !msg.equals(last.optString("m")))) shop.remember(msg); }
  void closeSheet() { over.removeAllViews(); if (tab == 3 && stack.isEmpty()) show(3); }
  void copy(String s) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("order", s)); }
  void open(String u) { launch(new Intent(u.startsWith("tel:") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, Uri.parse(u))); }
  void launch(Intent i) { try { startActivity(i); } catch (ActivityNotFoundException e) { say(L.t("Could not open it on this phone. Call ", "এই ফোনে খোলা গেল না। কল করুন ") + shop.phone); } }
}
