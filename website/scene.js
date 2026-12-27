// The shop's own small 3D engine (no library): a zari ribbon that circles the model, and a cloth you can push and turn.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NOISE = `float fold(vec2 p,float t){return sin(p.x*3.1+sin(p.y*1.7+t*.7)*1.3+t*.5)*.5+sin(p.x*7.3-p.y*2.1+t*.8)*.22+sin(p.y*4.3+p.x*1.9-t*.6)*.2;}`;
function gl(cv, vs, fs) {
  const g = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!g) return null;
  const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const o = g.createShader(k); g.shaderSource(o, 'precision highp float;' + s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(o)); return null } g.attachShader(p, o) }
  g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  const u = {}; return { g, u: n => u[n] ??= g.getUniformLocation(p, n) };
}
function grid(g, nx, ny) {
  const v = [], ix = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) v.push(x / nx, y / ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW); return ix.length;
}
function photo(g, src, done) {
  const t = g.createTexture(), i = new Image(); i.decoding = 'async'; i.onload = () => {
    let s = i, w = i.naturalWidth, h = i.naturalHeight; const c = document.createElement('canvas'), P = Math.min(g.getParameter(g.MAX_TEXTURE_SIZE), 1024); c.width = c.height = P; c.getContext('2d').drawImage(i, 0, 0, P, P); s = c;
    g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    const a = g.getExtension('EXT_texture_filter_anisotropic'); if (a) g.texParameterf(g.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); done(t, w / h) }; i.src = src;
}
/** Draws only while on screen, about 60 times a second, and lowers its own sharpness if the phone is slow. If that does not help, something else is slow, so it goes back. */
function loop(cv, draw) {
  let on = false, raf = 0, last = 0, slow = 0, tries = 0, seen = 0; const full = Math.min(devicePixelRatio || 1, 1.6); let z = full;
  const fit = () => { const w = Math.max(2, Math.round(cv.clientWidth * z)), h = Math.max(2, Math.round(cv.clientHeight * z)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } };
  const go = ms => { raf = 0; if (!on || document.hidden) return; raf = requestAnimationFrame(go); const d = ms - last; last = ms; if (d > 0 && d < 300 && ++seen > 10) { slow = Math.max(0, slow + (d > 26 ? 1 : -.5)); if (slow > 30 && tries < 3) { tries++; z = tries < 3 ? z * .75 : full; slow = 0; seen = 0; fit() } } draw(ms / 1000, Math.min(d, 50) / 1000) };
  const kick = () => { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(go) } };
  new ResizeObserver(() => { fit(); if (!raf) draw(performance.now() / 1000, .016) }).observe(cv); fit(); if (calm) { draw(3, .016); return () => draw(3, .016) }
  new IntersectionObserver(e => { on = e[0].isIntersecting; kick() }, { rootMargin: '60px' }).observe(cv); document.addEventListener('visibilitychange', kick); return kick;
}

/** A sheer ribbon with gold borders that circles the figure, passing behind and in front of her. */
export function ribbon(cv, figure) {
  const x = gl(cv, `attribute vec2 a;uniform float t;uniform vec4 f;uniform vec2 m;varying vec3 N;varying vec2 A;varying float Z;${NOISE}
vec3 P(vec2 q){float v=q.y*2.-1.,th=q.x*10.4+t*.32,e=smoothstep(0.,.12,q.x)*smoothstep(1.,.9,q.x);vec3 r=vec3(cos(th),0.,sin(th));float R=.74+.12*sin(q.x*7.+t*.4);
vec3 c=vec3(r.x*R*1.12,mix(-1.02,.78,q.x)+sin(th*1.+t*.5)*.1,r.z*R*.8);vec3 w=normalize(vec3(.22*sin(th+t*.3),1.,0.)+r*(.55*sin(th*1.3+t*.5)));float W=(.1+.075*sin(q.x*9.+t*.35))*(.35+.65*e);
return c+w*v*W+r*(sin(v*4.+th*4.+t)*.022+fold(vec2(th*.7,v),t)*.035);}
void main(){vec3 p=P(a),d=P(a+vec2(.002,0.))-p,b=P(a+vec2(0.,.03))-p;N=normalize(cross(b,d));A=a;Z=p.z;float s=3.4/(3.4-p.z);gl_Position=vec4(f.x+(p.x+m.x*.05*p.z)*f.z*s,f.y+(p.y+m.y*.03*p.z)*f.w*s,-p.z*.4,1.);}`,
  `uniform sampler2D k;uniform vec4 q;uniform float side,on,ph;varying vec3 N;varying vec2 A;varying float Z;void main(){if(Z*side<0.)discard;float v=abs(A.y*2.-1.);vec3 n=normalize(N);if(n.z<0.)n=-n;
float d=max(dot(n,normalize(vec3(-.5,.6,.75))),0.),s=pow(max(reflect(-normalize(vec3(-.4,.7,.8)),n).z,0.),18.);float b=smoothstep(.74,.78,v);float w=A.x*230.;vec2 g=vec2(fract(w)-.5,(v-.88)*9.);float mo=smoothstep(.42,.3,length(g))*(1.-smoothstep(.2,.1,length(g)))+smoothstep(.035,.02,abs(v-.79))+smoothstep(.03,.015,abs(v-.985));
vec3 body=mix(vec3(.42,.34,.24),vec3(.98,.92,.8),d)+s*.35;float dot_=smoothstep(.2,.12,length(vec2(fract(w*.25)-.5,fract(v*2.6+.2)-.5)*vec2(1.,.8)));body=mix(body,vec3(.86,.66,.3)*(.5+d)+s*.5,dot_*(1.-b)*.8);vec3 au=mix(vec3(.45,.29,.09),vec3(.98,.8,.42),d)+s*.7;vec3 c=mix(body,mix(vec3(.5,.13,.24)*(.45+d*.8)+s*.2,au,clamp(mo,0.,1.)),b);
float o=mix(.56+.3*(1.-n.z)+s*.2,.96,b)*smoothstep(0.,.05,A.x)*smoothstep(1.,.95,A.x)*on;vec2 u=(gl_FragCoord.xy-q.xy)/q.zw;if(side<0.&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float h=ph>.5?smoothstep(0.,.36,u.x):texture2D(k,vec2(u.x,1.-u.y)).a;o*=1.-h;}if(side<0.)c*=.62;gl_FragColor=vec4(c*o,o);}`);
  if (!x) return cv.remove(); const { g, u } = x, n = grid(g, 420, 14); let mx = 0, my = 0, tx = 0, ty = 0, on = 0, tex = {}, cur = null;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2 }, { passive: true });
  loop(cv, t => {
    const f = figure(); if (!f) return; const c = cv.getBoundingClientRect(), r = f.getBoundingClientRect(), k = cv.width / c.width, ph = !f.dataset.cut;
    if (cur !== f) { cur = f; on = 0; if (!ph && !tex[f.src]) { tex[f.src] = 1; photo(g, f.src, (o) => tex[f.currentSrc || f.src] = o) } } const o = tex[f.currentSrc || f.src]; on += ((ph || o && o !== 1 ? 1 : 0) - on) * .035;
    mx += (tx - mx) * .05; my += (ty - my) * .05; g.viewport(0, 0, cv.width, cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); if (on < .01) return;
    const H = c.height, W = c.width, cx = (r.left - c.left + r.width * (ph ? .62 : .5)) / W * 2 - 1, cy = 1 - (r.top - c.top + r.height * .5) / H * 2, hh = Math.min(r.height, H * 1.05) / H;
    g.uniform1f(u('t'), t); g.uniform1f(u('on'), on); g.uniform1f(u('ph'), ph ? 1 : 0); g.uniform2f(u('m'), mx, my); g.uniform4f(u('f'), cx, cy, hh * H / W * .8, hh); g.uniform4f(u('q'), (r.left - c.left) * k, (H - (r.bottom - c.top)) * k, r.width * k, r.height * k); if (o && o !== 1) g.bindTexture(g.TEXTURE_2D, o);
    for (const s of [-1, 1]) { g.clear(g.DEPTH_BUFFER_BIT); g.uniform1f(u('side'), s); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, 0) }
  }); cv.classList.add('on');
}

/** Real fabric photo on a cloth that hangs, sways, can be pushed and turned round. Returns a function that changes the fabric. */
export function cloth(cv, first) {
  const x = gl(cv, `attribute vec2 a;uniform float t,as,rod,yaw,pit,zm;uniform vec2 rs;uniform vec4 pk;varying vec3 N;varying vec2 A;${NOISE}
vec3 P(vec2 q){vec2 p=vec2((q.x*2.-1.)*as,1.-q.y*2.);if(rod>.5){float h=q.y*6.2832;return vec3((q.x*2.-1.)*(as+.1),1.02+sin(h)*.026,cos(h)*.026);}
float g=q.y,l=.35+.65*g;float z=(sin(p.x*13.+sin(g*2.+t*.5)*.6+t*.35)*.045*(1.-g*.35)+sin(p.x*5.2-t*.8+g*2.2)*.075*l+fold(p*1.2,t)*.05*l);vec2 d=p-pk.xy;float e=exp(-dot(d,d)*7.)*pk.z;z-=e*.42;p+=normalize(d+.0001)*e*.05;p.x*=1.-.05*g+.02*sin(t*.6+g*3.);p.y+=.015*sin(p.x*13.+t*.35)*g;return vec3(p,z);}
void main(){vec3 p=P(a),d=P(a+vec2(.006,0.))-p,b=P(a+vec2(0.,.006))-p;vec3 n=normalize(cross(b,d));float c=cos(yaw),s=sin(yaw),k=cos(pit),j=sin(pit);mat3 R=mat3(c,0.,-s,0.,1.,0.,s,0.,c),Q=mat3(1.,0.,0.,0.,k,j,0.,-j,k);p=Q*R*p;N=Q*R*n;A=a;float w=(3.6-p.z);gl_Position=vec4(p.xy*rs*zm*3.6,(w-3.6)*.3*w/3.6,w);}`,
  `uniform sampler2D k;uniform float rod,on;varying vec3 N;varying vec2 A;void main(){vec3 n=normalize(N);bool bk=n.z<0.;if(bk)n=-n;vec3 l=normalize(vec3(-.55,.55,.8));float d=max(dot(n,l),0.),s=pow(max(reflect(-l,n).z,0.),rod>.5?22.:9.);if(rod>.5){gl_FragColor=vec4((mix(vec3(.3,.19,.05),vec3(.93,.74,.36),d)+s*.7)*on,on);return;}
vec3 c=texture2D(k,A).rgb;c*=c;c*=.2+1.02*d;c+=s*vec3(.13,.115,.09);if(bk)c*=.55;c=sqrt(c);float e=smoothstep(0.,.004,min(min(A.x,1.-A.x),1.-A.y));gl_FragColor=vec4(c,1.)*on*e;}`);
  if (!x) return null; const { g, u } = x, n = grid(g, 150, 110); let tex, as = .86, on = 0, yaw = -.5, pit = .02, vy = 0, want = 0, pk = [0, 0, 0], press = 0, px = 0, py = 0, free = 1, zm = 1; const memo = {};
  const set = src => { const put = (o, r) => { tex = o; as = Math.min(1.15, Math.max(.62, r)); on = 0; vy = 1.6; kick() }; memo[src] ? put(...memo[src]) : photo(g, src, (o, r) => { memo[src] = [o, r]; put(o, r) }) };
  const spot = e => { const r = cv.getBoundingClientRect(), s = Math.min(1, r.width / r.height * .95) * .84; return [((e.clientX - r.left) / r.width * 2 - 1) * (r.width / r.height) / s, (1 - (e.clientY - r.top) / r.height * 2) / s] };
  cv.addEventListener('pointerdown', e => { press = 1; free = 0; px = e.clientX; py = e.clientY; try { cv.setPointerCapture(e.pointerId) } catch {} [pk[0], pk[1]] = spot(e) });
  cv.addEventListener('pointermove', e => { if (press) { vy = (e.clientX - px) * .5; yaw += (e.clientX - px) * .007; pit = Math.max(-.45, Math.min(.45, pit + (e.clientY - py) * .003)); px = e.clientX; py = e.clientY; [pk[0], pk[1]] = spot(e) } else if (e.pointerType === 'mouse') { [pk[0], pk[1]] = spot(e); want = .75 } });
  const up = () => { press = 0; free = 1; want = 0 }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { want = 0 });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { vy = k * 14; e.preventDefault() } });
  const kick = loop(cv, (t, dt) => {
    g.viewport(0, 0, cv.width, cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); if (!tex) return; on = calm ? 1 : on + (1 - on) * .06;
    if (!press) { yaw += vy * dt; vy *= .94; if (Math.abs(vy) < .4) { const r = Math.round(yaw / 6.2832) * 6.2832; yaw += (r + Math.sin(t * .45) * .3 - yaw) * .025 } pit += (.02 - pit) * .03 } pk[2] += ((press ? 1 : want) - pk[2]) * .09;
    const W = cv.width, H = cv.height, s = Math.min(1, W / H * .95 / as) * .84; g.bindTexture(g.TEXTURE_2D, tex); g.uniform1f(u('t'), t); g.uniform1f(u('as'), as); g.uniform1f(u('yaw'), yaw); g.uniform1f(u('pit'), pit); g.uniform1f(u('zm'), s); g.uniform1f(u('on'), on); g.uniform2f(u('rs'), H / W, 1); g.uniform4f(u('pk'), pk[0], pk[1], pk[2], 0);
    for (const r of [0, 1]) { g.uniform1f(u('rod'), r); g.drawElements(g.TRIANGLES, n, g.UNSIGNED_SHORT, 0) }
  }); set(first); return set;
}
