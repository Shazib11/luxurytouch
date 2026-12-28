"""Motifs from Pakistani dress: a Mughal floral jaal, an ambi (paisley) border and a gota edge."""
import math,sys
O=sys.argv[1] if len(sys.argv)>1 else 'website/img/'
Z='#E3B75A';A='#0D4435';B='#7A1230'
def petal(l,w):return f'M0 0C{-w} {-l*.35:.1f} {-w*.8:.1f} {-l*.75:.1f} 0 {-l}C{w*.8:.1f} {-l*.75:.1f} {w} {-l*.35:.1f} 0 0z'
def lotus(x,y,s,c,line=None,rot=0):
    o=f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">'
    for a,l,w in((-78,13,4.2),(78,13,4.2),(-48,17,5),(48,17,5),(-22,20,5.4),(22,20,5.4),(0,23,6)):o+=f'<path transform="rotate({a})" d="{petal(l,w)}" fill="{c}" stroke="{line or "none"}" stroke-width="1.1"/>'
    return o+f'<circle r="3" cy="1" fill="{line or c}"/></g>'
def sprig(x,y,s,c,line):
    """a jaal flower on its stem with two leaves"""
    return f'<g transform="translate({x} {y}) scale({s})"><path d="M0 2C1 10 1 18 0 27" fill="none" stroke="{c}" stroke-width="1.5"/><path d="M0 20C-6 19 -13 13 -14 5C-7 6 -1 12 0 20zM0 20C6 19 13 13 14 5C7 6 1 12 0 20z" fill="{c}"/></g>'+lotus(x,y,s,c,line)
AMBI='M0 19C-13 19 -16 5 -9 -5C-4 -12 2 -14 0 -24C10 -20 15 -8 12 5C10 14 7 19 0 19z'
def ambi(x,y,s,c,inn,flip=1):
    return f'<g transform="translate({x} {y}) scale({s*flip} {s})"><path d="{AMBI}" fill="{c}"/><path d="M0 13C-8 13 -10 4 -5 -2C-1 -7 3 -9 4 -13C9 -7 10 0 8 5C6 10 5 13 0 13z" fill="none" stroke="{inn}" stroke-width="1.6"/><circle r="2.7" cx="0" cy="5" fill="{inn}"/></g>'
def out(n,w,h,b,bg=''):open(O+n+'.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{f"<path fill={chr(34)}{bg}{chr(34)} d={chr(34)}M0 0h{w}v{h}H0z{chr(34)}/>" if bg else ""}{b}</svg>')
def jaal(n,line,fl,cut):
    w,h=112,150
    # ogee lattice: two crossing vines
    v=f'<g fill="none" stroke="{line}" stroke-width="1.6">'
    for m in(1,-1):
        for dx in(-w,0,w):
            x=w/2+dx;v+=f'<path d="M{x} 0C{x} {h*.17:.1f} {x+m*w/2} {h*.2:.1f} {x+m*w/2} {h/2}C{x+m*w/2} {h*.8:.1f} {x} {h*.83:.1f} {x} {h}"/>'
    v+='</g>'
    b=v+sprig(w/2,h/2-4,.95,fl,cut)
    for x in(0,w):
        for y in(0,h):b+=sprig(x,y-4,.95,fl,cut)
    for x,y in((w/2,0),(w/2,h),(0,h/2),(w,h/2)):b+=f'<circle cx="{x}" cy="{y}" r="3.4" fill="{line}"/>'
    out(n,w,h,b)
jaal('jaal-a','#1C5C49','#1F6350',A);jaal('jaal-b','#8F2242','#972A4A',B)
def gota():
    w=96;H=84;b=f'<path fill="{A}" d="M0 0h{w}v56H0z"/>'
    for y,t in((1.5,3),(6.5,1),(49.5,1),(54.5,3)):b+=f'<path stroke="{Z}" stroke-width="{t}" d="M0 {y}h{w}"/>'
    b+=ambi(24,30,.82,Z,A)+ambi(72,30,.82,Z,A,-1)+lotus(48,38,.86,Z,A)+lotus(0,38,.86,Z,A)+lotus(96,38,.86,Z,A)
    # gota: folded gold leaves hanging from the hem
    for i in range(4):
        x=12+24*i;b+=f'<path d="M{x-12} 56A12 12 0 0 0 {x+12} 56z" fill="{A}"/><path d="M{x-12} 56A12 12 0 0 0 {x+12} 56" fill="none" stroke="{Z}" stroke-width="2"/><path d="M{x} 58L{x+4} 63L{x} 68L{x-4} 63z" fill="{Z}"/><path d="M{x} 69v5" stroke="{Z}" stroke-width="1.4"/><circle cx="{x}" cy="77" r="3" fill="{Z}"/>'
    out('gota',w,H,b)
gota()
b=''.join(f'<path d="M{x} 9L{x+7} 3.8L{x+14} 9L{x+7} 14.2z" fill="{Z}"/><path d="M{x+7} 6.4L{x+10.4} 9L{x+7} 11.6L{x+3.6} 9z" fill="{A}"/>' for x in(0,20))+''.join(f'<circle cx="{x}" cy="9" r="1.7" fill="{Z}"/>' for x in(17,37))
out('gota-thin',40,18,f'<path stroke="{Z}" stroke-width="2" d="M0 1h40M0 17h40"/>'+b,A)
out('boota',64,60,f'<g transform="translate(32 32)">{"".join(f"<g transform={chr(34)}rotate({k*45}){chr(34)}><path d={chr(34)}{petal(24 if k%2==0 else 17,5.4)}{chr(34)} fill={chr(34)}{Z}{chr(34)}/></g>" for k in range(8))}<circle r="5" fill="#fff"/><circle r="3" fill="{Z}"/></g>')
