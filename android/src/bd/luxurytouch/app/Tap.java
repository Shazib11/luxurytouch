package bd.luxurytouch.app;
import android.view.View;
abstract class Tap implements View.OnClickListener { abstract void go(); public final void onClick(View v) { go(); } }
