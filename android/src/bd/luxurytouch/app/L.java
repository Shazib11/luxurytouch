package bd.luxurytouch.app;
/** Two languages: English by default, Bangla on request. */
final class L { static boolean bn; static String t(String en, String b) { return bn ? b : en; } }
