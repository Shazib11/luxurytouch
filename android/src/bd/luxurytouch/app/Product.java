package bd.luxurytouch.app;
import java.util.*;
import org.json.*;
/** One design. Read from products.json (bundled) or products.js (website). */
final class Product {
  String model = ""; String id, code, name, colour, desc, stitch; int tone; long price, oldPrice; boolean inStock;
  final List<String> images = new ArrayList<String>(); final List<String[]> pieces = new ArrayList<String[]>();
  static List<Product> parse(String s) throws JSONException {
    int a = s.indexOf('['), b = s.lastIndexOf(']');
    if (a < 0 || b < a) throw new JSONException("no list");
    JSONArray l = new JSONArray(s.substring(a, b + 1)); List<Product> out = new ArrayList<Product>();
    for (int i = 0; i < l.length(); i++) {
      JSONObject o = l.getJSONObject(i); Product p = new Product();
      p.id = o.getString("id"); p.code = o.getString("code"); p.name = o.getString("name"); p.colour = o.optString("colour", "");
      p.desc = o.optString("desc", ""); p.stitch = o.optString("stitch", ""); p.tone = android.graphics.Color.parseColor(o.optString("tone", "#17161A"));
      p.price = o.optLong("price", 0); p.oldPrice = o.optLong("oldPrice", 0); p.inStock = o.optBoolean("inStock", true);
      JSONArray im = o.getJSONArray("images"); for (int k = 0; k < im.length(); k++) p.images.add(clean(im.getString(k)));
      p.model = clean(o.optString("model", "")); if (!p.images.contains(p.model)) { p.model = ""; for (String x : p.images) if (x.startsWith("m_")) { p.model = x; break; } }
      JSONArray pc = o.optJSONArray("pieces");
      if (pc != null) for (int k = 0; k < pc.length(); k++) { JSONObject q = pc.getJSONObject(k); p.pieces.add(new String[]{q.optString("t"), q.optString("d"), clean(q.optString("img"))}); }
      JSONObject en = L.bn ? null : o.optJSONObject("en");
      if (en != null) { p.name = en.optString("name", p.name); p.colour = en.optString("colour", p.colour); p.desc = en.optString("desc", p.desc); p.stitch = en.optString("stitch", ""); JSONArray ep = en.optJSONArray("pieces"); if (ep != null) for (int k = 0; k < ep.length() && k < p.pieces.size(); k++) { p.pieces.get(k)[0] = ep.getJSONArray(k).optString(0); p.pieces.get(k)[1] = ep.getJSONArray(k).optString(1); } }
      if (p.images.isEmpty()) throw new JSONException("no image"); out.add(p);
    }
    if (out.isEmpty()) throw new JSONException("empty"); return out;
  }
  String look() { return model.length() > 0 ? model : images.get(0); }
  String path() { return "design/" + code.toLowerCase(Locale.US); }
  private static String clean(String n) { return n.replaceAll("[^A-Za-z0-9_-]", ""); }
}
