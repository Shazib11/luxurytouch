package bd.luxurytouch.app;
import android.content.Context;
import android.graphics.*;
import android.opengl.*;
import android.view.*;
import java.nio.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;
/** The real print on a 3D cloth, drawn by the phone's graphics chip. Drag to turn it, press to push it. */
final class Cloth extends GLSurfaceView implements GLSurfaceView.Renderer {
  private static final String FOLD = "float fold(vec2 p,float t){return sin(p.x*3.1+sin(p.y*1.7+t*.7)*1.3+t*.5)*.5+sin(p.x*7.3-p.y*2.1+t*.8)*.22+sin(p.y*4.3+p.x*1.9-t*.6)*.2;}";
  private static final String V = "precision highp float;attribute vec2 a;uniform float t,as,rod,yaw,pit,zm;uniform vec2 rs;uniform vec4 pk;varying vec3 N;varying vec2 A;" + FOLD
    + "vec3 P(vec2 q){vec2 p=vec2((q.x*2.-1.)*as,1.-q.y*2.);if(rod>.5){float h=q.y*6.2832;return vec3((q.x*2.-1.)*(as+.1),1.02+sin(h)*.026,cos(h)*.026);}"
    + "float g=q.y,l=.35+.65*g;float z=(sin(p.x*13.+sin(g*2.+t*.5)*.6+t*.35)*.045*(1.-g*.35)+sin(p.x*5.2-t*.8+g*2.2)*.075*l+fold(p*1.2,t)*.05*l);vec2 d=p-pk.xy;float e=exp(-dot(d,d)*7.)*pk.z;z-=e*.42;p+=normalize(d+.0001)*e*.05;p.x*=1.-.05*g+.02*sin(t*.6+g*3.);p.y+=.015*sin(p.x*13.+t*.35)*g;return vec3(p,z);}"
    + "void main(){vec3 p=P(a),d=P(a+vec2(.006,0.))-p,b=P(a+vec2(0.,.006))-p;vec3 n=normalize(cross(b,d));float c=cos(yaw),s=sin(yaw),k=cos(pit),j=sin(pit);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c),Q=mat3(1.,0.,0.,0.,k,j,0.,-j,k);p=Q*R*p;N=Q*R*n;A=a;float w=(3.6-p.z);gl_Position=vec4(p.xy*rs*zm*3.6,(w-3.6)*.3*w/3.6,w);}";
  private static final String F = "precision highp float;uniform sampler2D k;uniform float rod,on;varying vec3 N;varying vec2 A;const vec3 G=vec3(.0902,.0863,.102);void main(){vec3 n=normalize(N);bool bk=n.z<0.;if(bk)n=-n;vec3 l=normalize(vec3(-.55,.55,.8));float d=max(dot(n,l),0.),s=pow(max(reflect(-l,n).z,0.),rod>.5?22.:9.);if(rod>.5){gl_FragColor=vec4(mix(G,mix(vec3(.3,.19,.05),vec3(.93,.74,.36),d)+s*.7,on),1.);return;}"
    + "vec3 c=texture2D(k,A).rgb;c*=c;c*=.2+1.02*d;c+=s*vec3(.13,.115,.09);if(bk)c*=.55;gl_FragColor=vec4(mix(G,sqrt(c),on),1.);}";
  private static final int NX = 130, NY = 96; private final String[] U = {"t", "as", "rod", "yaw", "pit", "zm", "rs", "pk", "on"}; private final int[] u = new int[U.length], tex = new int[1]; private int count, W, H; private long born, last;
  private volatile Bitmap next; private float as = .86f, on, yaw = -.5f, pit, vy, push, ax, ay; private boolean ready; private volatile float dragX, dragY, px, py; private volatile boolean down; private float lx, ly;
  Cloth(Context c, String name) { super(c); setEGLContextClientVersion(2); setEGLConfigChooser(8, 8, 8, 0, 16, 0); setPreserveEGLContextOnPause(true); setRenderer(this); show(name); }
  void show(String name) { Img.load(getContext(), name, false, new Img.Got() { public void got(Bitmap b) { if (b != null) next = b; } }); }
  private static int shader(int k, String s) { int o = GLES20.glCreateShader(k); GLES20.glShaderSource(o, s); GLES20.glCompileShader(o); int[] ok = new int[1]; GLES20.glGetShaderiv(o, GLES20.GL_COMPILE_STATUS, ok, 0); if (ok[0] == 0) android.util.Log.e("LuxuryTouch", "3D: " + GLES20.glGetShaderInfoLog(o)); return o; }
  public void onSurfaceCreated(GL10 g, EGLConfig e) {
    int p = GLES20.glCreateProgram(); GLES20.glAttachShader(p, shader(GLES20.GL_VERTEX_SHADER, V)); GLES20.glAttachShader(p, shader(GLES20.GL_FRAGMENT_SHADER, F)); GLES20.glBindAttribLocation(p, 0, "a"); GLES20.glLinkProgram(p); int[] ok = new int[1]; GLES20.glGetProgramiv(p, GLES20.GL_LINK_STATUS, ok, 0); if (ok[0] == 0) { android.util.Log.e("LuxuryTouch", "3D link: " + GLES20.glGetProgramInfoLog(p)); broken = true; return; } GLES20.glUseProgram(p); for (int i = 0; i < U.length; i++) u[i] = GLES20.glGetUniformLocation(p, U[i]);
    FloatBuffer v = ByteBuffer.allocateDirect((NX + 1) * (NY + 1) * 8).order(ByteOrder.nativeOrder()).asFloatBuffer(); for (int y = 0; y <= NY; y++) for (int x = 0; x <= NX; x++) v.put(x / (float) NX).put(y / (float) NY); v.position(0);
    ShortBuffer s = ByteBuffer.allocateDirect(NX * NY * 12).order(ByteOrder.nativeOrder()).asShortBuffer(); for (int y = 0; y < NY; y++) for (int x = 0; x < NX; x++) { int a = y * (NX + 1) + x, b = a + NX + 1; s.put((short) a).put((short) b).put((short) (a + 1)).put((short) (a + 1)).put((short) b).put((short) (b + 1)); } s.position(0); count = NX * NY * 6;
    int[] b = new int[2]; GLES20.glGenBuffers(2, b, 0); GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, b[0]); GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, v.capacity() * 4, v, GLES20.GL_STATIC_DRAW); GLES20.glEnableVertexAttribArray(0); GLES20.glVertexAttribPointer(0, 2, GLES20.GL_FLOAT, false, 0, 0); GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER, b[1]); GLES20.glBufferData(GLES20.GL_ELEMENT_ARRAY_BUFFER, count * 2, s, GLES20.GL_STATIC_DRAW);
    GLES20.glGenTextures(1, tex, 0); GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, tex[0]); GLES20.glEnable(GLES20.GL_DEPTH_TEST); ready = false; born = last = System.nanoTime(); if (kept != null && next == null) next = kept;
  }
  private Bitmap kept; private boolean broken;
  public void onSurfaceChanged(GL10 g, int w, int h) { W = w; H = h; GLES20.glViewport(0, 0, w, h); }
  public void onDrawFrame(GL10 g) {
    long n = System.nanoTime(); float dt = Math.min(.05f, (n - last) / 1e9f), t = (n - born) / 1e9f; last = n; GLES20.glClearColor(.0902f, .0863f, .102f, 1); GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT | GLES20.GL_DEPTH_BUFFER_BIT);
    Bitmap b = next; if (b != null && !broken) { next = null; kept = b; as = Math.max(.62f, Math.min(1.15f, b.getWidth() / (float) b.getHeight())); Bitmap q = Bitmap.createBitmap(1024, 1024, Bitmap.Config.ARGB_8888); new Canvas(q).drawBitmap(b, null, new Rect(0, 0, 1024, 1024), new Paint(Paint.FILTER_BITMAP_FLAG)); GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, q, 0); q.recycle(); GLES20.glGenerateMipmap(GLES20.GL_TEXTURE_2D); GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR_MIPMAP_LINEAR); GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR); on = 0; vy = 1.6f; ready = true; }
    if (!ready || broken) return; on += (1 - on) * .07f; float mx = dragX, my = dragY; dragX = 0; dragY = 0;
    if (down) { yaw += mx * 3.4f; pit = Math.max(-.45f, Math.min(.45f, pit + my * 1.5f)); vy = vy * .5f + mx * 3.4f / Math.max(dt, .008f) * .5f; } else { yaw += vy * dt; vy *= .95f; if (Math.abs(vy) < .4f) { float r = Math.round(yaw / 6.2832f) * 6.2832f; yaw += (r + (float) Math.sin(t * .45f) * .3f - yaw) * .025f; } pit += (.02f - pit) * .03f; }
    push += ((down ? 1 : 0) - push) * .09f; ax += (px - ax) * .3f; ay += (py - ay) * .3f; float z = Math.min(1, W / (float) H * .95f / as) * .84f, asp = W / (float) H;
    GLES20.glUniform1f(u[0], t); GLES20.glUniform1f(u[1], as); GLES20.glUniform1f(u[3], yaw); GLES20.glUniform1f(u[4], pit); GLES20.glUniform1f(u[5], z); GLES20.glUniform2f(u[6], H / (float) W, 1); GLES20.glUniform4f(u[7], ax * asp / z, ay / z, push, 0); GLES20.glUniform1f(u[8], on);
    for (int r = 0; r < 2; r++) { GLES20.glUniform1f(u[2], r); GLES20.glDrawElements(GLES20.GL_TRIANGLES, count, GLES20.GL_UNSIGNED_SHORT, 0); }
  }
  public boolean onTouchEvent(MotionEvent e) {
    float x = e.getX(), y = e.getY(); px = x / getWidth() * 2 - 1; py = 1 - y / getHeight() * 2;
    switch (e.getActionMasked()) { case MotionEvent.ACTION_DOWN: down = true; break; case MotionEvent.ACTION_MOVE: dragX += (x - lx) / getWidth(); dragY += (y - ly) / getHeight(); break; case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: down = false; } lx = x; ly = y; return true;
  }
}
