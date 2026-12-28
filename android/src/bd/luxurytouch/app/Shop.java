package bd.luxurytouch.app;
import android.content.*;
import android.os.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.regex.*;
import org.json.*;
/** Catalogue, bag, favourites and past orders. Everything the customer saves stays on the phone. */
final class Shop {
  /** The website folder. When products.js / config.js are there, prices and stock update in the app too. */
  static final String SITE = "https://luxurytouchdress.pages.dev/";
  String phone = "01600452096", whatsapp = "8801600452096", messenger = "luxurytouchdress"; long inside = -1, outside = -1; String looks = "l,n,o,m,p,j,d,c,e", pick = "";
  List<Product> all = new ArrayList<Product>();
  final LinkedHashMap<String, Integer> bag = new LinkedHashMap<String, Integer>();
  final LinkedHashSet<String> fav = new LinkedHashSet<String>();
  final Context c; final SharedPreferences sp;
  Shop(Context c) {
    this.c = c; sp = c.getSharedPreferences("shop", 0);
    try { all = Product.parse(asset("products.json")); } catch (Exception e) { throw new RuntimeException(e); }
    String saved = sp.getString("catalog", null);
    if (saved != null) try { all = Product.parse(saved); } catch (Exception e) { sp.edit().remove("catalog").apply(); }
    config(sp.getString("config", ""));
    try { JSONObject b = new JSONObject(sp.getString("bag", "{}")); for (Iterator<String> i = b.keys(); i.hasNext();) { String k = i.next(); if (get(k) != null) bag.put(k, b.getInt(k)); } } catch (JSONException e) { }
    for (String k : sp.getString("fav", "").split(",")) if (get(k) != null) fav.add(k);
  }
  String asset(String n) throws IOException { return read(c.getAssets().open(n)); }
  static String read(InputStream in) throws IOException {
    try { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n; while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > 3000000) throw new IOException("too big"); } return o.toString("UTF-8"); } finally { in.close(); }
  }
  Product get(String id) { for (Product p : all) if (p.id.equals(id)) return p; return null; }
  void add(Product p, int q) { Integer n = bag.get(p.id); bag.put(p.id, Math.min(9, (n == null ? 0 : n) + q)); save(); }
  void save() { sp.edit().putString("bag", new JSONObject(bag).toString()).putString("fav", join(fav)).apply(); }
  static String join(Collection<String> l) { StringBuilder s = new StringBuilder(); for (String x : l) s.append(s.length() > 0 ? "," : "").append(x); return s.toString(); }
  int count() { int n = 0; for (int q : bag.values()) n += q; return n; }
  long sub() { long s = 0; for (Map.Entry<String, Integer> e : bag.entrySet()) { Product p = get(e.getKey()); if (p.price <= 0) return -1; s += p.price * e.getValue(); } return s; }
  long fee(boolean out) { return out ? outside : inside; }
  static String bn(Object o) { StringBuilder s = new StringBuilder(); for (char ch : String.valueOf(o).toCharArray()) s.append(ch >= '0' && ch <= '9' ? (char) (ch - '0' + 0x9E6) : ch); return s.toString(); }
  static String en(String o) { StringBuilder s = new StringBuilder(); for (char ch : o.toCharArray()) s.append(ch >= 0x9E6 && ch <= 0x9EF ? (char) (ch - 0x9E6 + '0') : ch); return s.toString(); }
  static String taka(long n) { String r = String.valueOf(n); StringBuilder s = new StringBuilder(); for (int i = 0; i < r.length(); i++) { int left = r.length() - i; if (i > 0 && (left == 3 || (left > 3 && (left - 3) % 2 == 0))) s.append(','); s.append(r.charAt(i)); } return L.bn ? "৳" + bn(s) : "Tk " + s; }
  String n(Object o) { return L.bn ? bn(o) : String.valueOf(o); }
  static String price(Product p) { return !p.inStock ? L.t("Sold out", "স্টক শেষ") : p.price > 0 ? taka(p.price) : L.t("Message for price", "দাম মেসেজে জানুন"); }
  String totalLine(boolean out) {
    long s = sub(), f = fee(out);
    return s < 0 ? L.t("We confirm the price and delivery charge in our reply, before you commit.", "দাম আর ডেলিভারি চার্জ মেসেজের উত্তরে জানিয়ে দেব। পছন্দ হলে তবেই নেবেন।") : f < 0 ? L.t("Total ", "মোট ") + taka(s) + L.t(", delivery charged separately", ", ডেলিভারি চার্জ আলাদা") : L.t("Total ", "মোট ") + taka(s + f) + L.t(", delivery ", ", ডেলিভারি ") + taka(f) + L.t(" included", " সহ");
  }
  String message(int no, String name, String ph, boolean out, String addr, String note) {
    StringBuilder s = new StringBuilder(L.t("Hello Luxury Touch, I would like to order:\n\n", "আসসালামু আলাইকুম, Luxury Touch থেকে অর্ডার করতে চাই।\n\n")); if (no > 0) s.insert(s.length() - 1, L.t("Order number: ", "অর্ডার নম্বর: ") + no + "\n");
    for (Map.Entry<String, Integer> e : bag.entrySet()) { Product p = get(e.getKey()); s.append(p.code).append(' ').append(p.name).append(" x ").append(e.getValue()); if (p.price > 0) s.append(" = ").append(taka(p.price * e.getValue())); s.append('\n'); }
    long t = sub(), f = fee(out);
    s.append(t < 0 ? L.t("Please confirm the price and delivery charge.", "দাম ও ডেলিভারি চার্জ জানাবেন।") : f < 0 ? L.t("Total ", "মোট ") + taka(t) + L.t(" (please confirm the delivery charge)", " (ডেলিভারি চার্জ জানাবেন)") : L.t("Delivery ", "ডেলিভারি ") + taka(f) + L.t(", total ", ", মোট ") + taka(t + f));
    s.append(L.t("\n\nName: ", "\n\nনাম: ")).append(name).append(L.t("\nMobile: ", "\nমোবাইল: ")).append(ph).append(L.t("\nArea: ", "\nএলাকা: ")).append(out ? L.t("Outside Dhaka", "ঢাকার বাইরে") : L.t("Inside Dhaka", "ঢাকার ভেতরে")).append(L.t("\nAddress: ", "\nঠিকানা: ")).append(addr);
    if (note.length() > 0) s.append(L.t("\nNote: ", "\nনোট: ")).append(note); return s.toString();
  }
  JSONArray orders() { try { return new JSONArray(sp.getString("orders", "[]")); } catch (JSONException e) { return new JSONArray(); } }
  void remember(String msg) {
    try { JSONArray old = orders(), n = new JSONArray(); JSONObject o = new JSONObject(); o.put("t", System.currentTimeMillis()); o.put("m", msg); n.put(o); for (int i = 0; i < old.length() && i < 19; i++) n.put(old.get(i)); sp.edit().putString("orders", n.toString()).apply(); } catch (JSONException e) { }
  }
  private void config(String s) {
    inside = num(s, "deliveryInside", -1); outside = num(s, "deliveryOutside", -1);
    Matcher m = Pattern.compile("phone:\\s*'(\\d{11})'").matcher(s); if (m.find()) phone = m.group(1);
    m = Pattern.compile("whatsapp:\\s*'(\\d*)'").matcher(s); if (m.find()) whatsapp = m.group(1);
    m = Pattern.compile("looks:\\s*'([\\w,-]*)'").matcher(s); if (m.find()) looks = m.group(1);
    m = Pattern.compile("today:\\s*'([\\w-]*)'").matcher(s); if (m.find()) pick = m.group(1);
  }
  private static long num(String s, String k, long d) { Matcher m = Pattern.compile(k + ":\\s*(\\d{1,6})").matcher(s); return m.find() ? Long.parseLong(m.group(1)) : d; }
  /** Quietly looks for newer prices, stock and designs on the website. Any failure keeps what is on the phone. */
  void refresh(final Runnable changed) {
    final Handler h = new Handler(Looper.getMainLooper());
    Thread t = new Thread() { public void run() {
      try {
        final String js = http("products.js?n=800"); final List<Product> l = Product.parse(js); String cfg = ""; try { cfg = http("config.js"); } catch (IOException e) { }
        final String cf = cfg; if (cf.length() > 0) sp.edit().putLong("at", System.currentTimeMillis()).apply();
        if (js.equals(sp.getString("catalog", "")) && cf.equals(sp.getString("config", ""))) return;
        h.post(new Runnable() { public void run() {
          sp.edit().putString("catalog", js).putString("config", cf).apply(); all = l; config(cf);
          for (Iterator<String> i = bag.keySet().iterator(); i.hasNext();) if (get(i.next()) == null) i.remove();
          for (Iterator<String> i = fav.iterator(); i.hasNext();) if (get(i.next()) == null) i.remove();
          changed.run();
        } });
      } catch (Exception e) { }
    } }; t.setDaemon(true); t.start();
  }
  /** Designs with a photo on a model, in today's order: the website changes it every day. */
  List<Product> looks() { List<Product> l = new ArrayList<Product>(); for (String k : looks.split(",")) { Product p = get(k); if (p != null && p.inStock) l.add(p); } if (l.isEmpty()) l.add(all.get(0)); return l; }
  /** Today's choice. Without internet the phone's own date decides. */
  Product today() { Product q = get(pick); if (q != null && q.inStock && System.currentTimeMillis() - sp.getLong("at", 0) < 86400000L) return q; List<Product> l = looks(); return l.get((int) ((System.currentTimeMillis() + 21600000L) / 86400000L % l.size())); }
  interface Placed { void done(int no, boolean soldOut); }
  /** Saves the order in the shop's own list. Number 0 means it could not be saved, and the message still works. */
  void place(final String name, final String ph, final boolean out, final String addr, final String note, final Placed cb) {
    final Handler h = new Handler(Looper.getMainLooper()); final JSONObject o = new JSONObject();
    try { JSONArray l = new JSONArray(); for (Map.Entry<String, Integer> e : bag.entrySet()) { JSONObject i = new JSONObject(); i.put("id", e.getKey()); i.put("q", e.getValue().intValue()); l.put(i); } o.put("name", name); o.put("phone", ph); o.put("area", out ? "out" : "in"); o.put("addr", addr); o.put("note", note); o.put("source", "app"); o.put("items", l); } catch (JSONException e) { }
    Thread t = new Thread() { public void run() {
      int no = 0; boolean gone = false;
      try {
        HttpURLConnection u = (HttpURLConnection) new URL(SITE + "api/order").openConnection(); u.setConnectTimeout(8000); u.setReadTimeout(10000); u.setRequestMethod("POST"); u.setDoOutput(true); u.setRequestProperty("Content-Type", "application/json");
        try { OutputStream w = u.getOutputStream(); w.write(o.toString().getBytes("UTF-8")); w.close(); int c = u.getResponseCode(); if (c == 200) no = new JSONObject(read(u.getInputStream())).optInt("no"); else gone = c == 409; } finally { u.disconnect(); }
      } catch (Exception e) { }
      final int n = no; final boolean g = gone; h.post(new Runnable() { public void run() { cb.done(n, g); } });
    } }; t.setDaemon(true); t.start();
  }
  private static String http(String f) throws IOException {
    HttpURLConnection u = (HttpURLConnection) new URL(SITE + f).openConnection(); u.setConnectTimeout(8000); u.setReadTimeout(8000);
    try { if (u.getResponseCode() != 200) throw new IOException("" + u.getResponseCode()); return read(u.getInputStream()); } finally { u.disconnect(); }
  }
}
