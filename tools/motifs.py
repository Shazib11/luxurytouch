import math
R='#8E1023';D='#6E0A1A';Z='#E3B75A';G='#12463A';W='#fff'
def svg(name,w,h,layers,s=1,bg=None,extra=''):
    o=f'<svg xmlns="http://www.w3.org/2000/svg" width="{w*s}" height="{h*s}" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">'+(f'<path fill="{bg}" d="M0 0h{w}v{h}H0z"/>' if bg else '')
    for col,cells in layers:
        d='';by={}
        for x,y in cells: by.setdefault(y%h if h else y,set()).add(x%w)
        for y,xs in sorted(by.items()):
            xs=sorted(xs);i=0
            while i<len(xs):
                j=i
                while j+1<len(xs) and xs[j+1]==xs[j]+1:j+=1
                d+=f'M{xs[i]} {y}h{j-i+1}v1h-{j-i+1}z';i=j+1
        o+=f'<path fill="{col}" d="{d}"/>'
    open(f'/root/w/site2/img/{name}.svg','w').write(o+extra+'</svg>')
def sym(rows,cx,cy):
    """quarter drawing (from the centre outwards) mirrored four ways"""
    c=set()
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch=='#':
                for a in(-1,1):
                    for b in(-1,1):c.add((cx+a*x,cy+b*y))
    return c
# stepped jamdani flower
FL=['.##.###..#','####.#.##.','##.###.#..','.##.##....','####......','#.##......','##........','#.........','..........']
BUD=['.#..','##..','....','#...']
# field: flowers on a half-drop, small buds between
def field(name,a,b,s=2):
    w,h=44,44;c=set();e=set()
    for x,y in((11,11),(33,33)):c|=sym(FL,x,y)
    for x,y in((33,11),(11,33)):e|=sym(BUD,x,y)
    svg(name,w,h,[(a,c),(b,e)],s)
field('field-red','#A3192F','#A5402F');field('field-green','#1B5848','#3C6B50')
# the border: gold lines, a red band of flowers and lozenges, then temple steps running into the cloth
def paar(name,step,bg=R):
    w=40;c=set();t=set()
    for x in range(w):c|={(x,1),(x,2),(x,4),(x,25),(x,27),(x,28)}
    c|=sym(FL,20,15) if False else set()
    LZ=['..###.#','.#..##.','#..#.#.','..#.#..','.#.#...','###....','.#.....','#......'];ZN=['###.##','##.##.','#.##..','.##...','##....','#.....']
    for x,y in sym(LZ,20,15):c.add((x,y))
    for x,y in sym(ZN,0,15):c.add((x%w,y))
    for x in range(w):  # small beads
        if x%4==0:c.add((x,6));c.add((x,24-1))
    # temple steps, 20 wide
    for k in range(2):
        for y in range(10):
            half=9-y
            for x in range(-half,half+1):t.add(((10+20*k+x)%w,30+y))
    svg(name,w,41,[(bg,{(x,y) for x in range(w) for y in range(30)}|t),(Z,c)],2)
paar('paar',0)
def thin():
    w=20;c=set()
    for x in range(w):c|={(x,0),(x,8)}
    c|=sym(['.#.##','##.#.','.#...'],10,4);c|={(x%w,y) for x,y in sym(['##','#.'],0,4)}
    svg('paar-thin',w,9,[(R,{(x,y) for x in range(w) for y in range(9)}),(Z,c)],2)
thin()
svg('buti',21,19,[(Z,sym(FL,10,9))],2)
# cusped arch of an old Bengal house, 300 x 460
def arch(w=300,h=460,inset=0,n=9):
    cx=w/2;top=6+inset;sp=150;r=w/2-15-inset
    P=[]
    for i in range(n+1):
        a=math.pi*(1-i/n);x=cx+r*math.cos(a);y=sp-(sp-top-22)*math.sin(a)**.86
        P.append((x,y))
    d=f'M{6+inset} {h}V{sp}'
    d=f'M{P[0][0]:.1f} {h}V{P[0][1]:.1f}'
    mid=n//2
    for i in range(n):
        x0,y0=P[i];x1,y1=P[i+1];L=math.hypot(x1-x0,y1-y0)
        if i==mid: d+=f'C{x0+2:.1f} {y0-20:.1f} {cx-9:.1f} {top+8:.1f} {cx} {top}C{cx+9:.1f} {top+8:.1f} {x1-2:.1f} {y1-20:.1f} {x1:.1f} {y1:.1f}'
        else: d+=f'A{L*.56:.1f} {L*.56:.1f} 0 0 1 {x1:.1f} {y1:.1f}'
    return d+f'V{h}'
b='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 460" preserveAspectRatio="none">'
open('/root/w/site2/img/arch.svg','w').write(b+f'<path d="{arch()}z"/></svg>')
open('/root/w/site2/img/arch-line.svg','w').write(b+f'<g fill="none" stroke="{Z}"><path stroke-width="2.5" d="{arch()}"/><path stroke-width="1" opacity=".75" d="{arch(inset=8)}"/></g></svg>')
