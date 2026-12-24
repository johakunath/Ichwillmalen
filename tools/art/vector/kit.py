"""Drawing kit for line-art pages written as vectors: wheels, drivers, dino heads, toy bricks, clouds.
A page is svg(part, part, ...) on 1536x1024; later parts cover earlier ones. See docs/IMAGE_PIPELINE.md."""
import math
SW=11
def g(inner,t="",**k):
    a=''.join(f' {n.replace("_","-")}="{v}"' for n,v in k.items())
    return f'<g{" transform=%s"%chr(34)+t+chr(34) if t else ""}{a}>{inner}</g>'
def at(x,y,inner,s=1,r=0,flip=False):
    t=f'translate({x} {y})'+(f' rotate({r})' if r else '')+(f' scale({-s if flip else s} {s})' if s!=1 or flip else '')
    return g(inner,t,**({'stroke_width':round(SW/s,2)} if s!=1 else {}))
def p(d,open=False,w=None): return f'<path d="{d}"'+(' fill="none"' if open else '')+(f' stroke-width="{w}"' if w else '')+'/>'
def l(d,w=None): return p(d,True,w)
def c(x,y,r): return f'<circle cx="{x}" cy="{y}" r="{r}"/>'
def e(x,y,rx,ry): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}"/>'
def r(x,y,w,h,q=0): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}"'+(f' rx="{q}"' if q else '')+'/>'
def dot(x,y,q): return f'<circle cx="{x}" cy="{y}" r="{q}" fill="black" stroke="none"/>'
def shine(x,y,q): return f'<circle cx="{x}" cy="{y}" r="{q}" stroke="none"/>'
def bar(d,w): # an outlined arm along a path
    return f'<path d="{d}" fill="none" stroke-width="{w}"/><path d="{d}" fill="none" stroke="white" stroke-width="{w-2*SW}"/>'
_n=[0]
def clipped(d,inner): # stripes that end exactly on the outline
    _n[0]+=1; i=f'c{_n[0]}'
    return f'<clipPath id="{i}"><path d="{d}"/></clipPath>{p(d)}<g clip-path="url(#{i})">{inner}</g>{p(d,True)}'
def wheel(x,y,q,hub=.58,cap=.2): return c(x,y,q)+c(x,y,round(q*hub))+c(x,y,round(q*cap))
def cloud(x,y,s=1): return at(x,y,p('M-120 40C-170 40-170-25-115-25C-110-75-45-90-15-55C15-95 85-80 85-30C140-35 145 40 95 40Z'),s)
def sun(x,y,s=1):
    rays=''.join(l(f'M{82*math.cos(a):.0f} {82*math.sin(a):.0f}L{112*math.cos(a):.0f} {112*math.sin(a):.0f}') for a in [i*math.pi/5+.3 for i in range(10)])
    return at(x,y,c(0,0,60)+rays,s)
def ground(y,a=40,b=1496): return l(f'M{a} {y}H{b}')
def bush(x,y,s=1): return at(x,y,p('M-110 0C-150-50-100-95-70-80C-60-140 20-150 35-95C80-120 135-60 105 0Z'),s)
def cone(x,y,s=1): return at(x,y,clipped('M-48 0L-14-130H14L48 0Z',l('M-80-42H80M-80-88H80'))+r(-68,-6,136,26,8),s)
def face(happy=True): return dot(-15,-4,7)+dot(19,-4,7)+l('M-14 17Q4 34 22 17',8)
def driver(x,y,s=1,hat='cap',flip=False): # head and shoulders, looks right
    h={'cap':p('M-50-16C-50-72 46-72 48-16Z')+p('M10-40H66Q82-26 68-12H10Z'),
       'helm':p('M-50-14C-50-80 48-80 50-14Z')+l('M0-62V-40')+r(-62,-22,130,18,9),'none':p('M-48 0C-62-70 40-84 48-8C20-10 0-20-8-34C-14-14-30-4-48 0Z')}[hat]
    return at(x,y,p('M-78 150C-78 80-50 52 0 52C50 52 78 80 78 150Z')+c(0,0,48)+face()+h,s,flip=flip)
def eye(x,y,s=1): return at(x,y,e(0,0,27,33),s)+dot(x+7*s,y+3*s,18*s)+shine(x+13*s,y-6*s,6.5*s)
def rexhead(neck=200): return p(f'M-70 {neck}C-84 120-112 60-102-20C-95-112-20-152 50-142C108-134 130-104 172-94C236-80 266-40 254 10C244 54 200 70 150 74C112 77 84 84 78 112C73 142 80 170 92 {neck}')+eye(52,-56,1.08)+l('M22-112Q52-130 84-112')+e(212,-42,9,7)+l('M238 14C196 42 130 44 90 10M100-6Q80 6 84 24')
def longhead(neck=260): return p(f'M-48 {neck}C-50 150-72 90-72 10C-72-62-20-92 40-87C92-82 112-52 152-42C200-28 202 32 152 46C112 56 70 50 46 72C36 130 46 200 52 {neck}')+eye(42,-28,.95)+e(156,-12,8,6)+l('M172 20C140 34 100 34 76 12')
def trikehead():
    sc='M-60 118C-100 140-140 120-138 88C-176 80-190 36-166 14C-190-14-176-56-142-62C-138-100-94-118-66-98C-44-130 6-130 24-98C54-104 80-84 78-54L20 90Z'
    return p(sc)+p('M34-64C40-120 70-160 112-184C112-130 104-90 84-52Z')+p('M-60 96C-112 30-86-66 8-72C78-76 108-34 156-18C200-2 214 40 188 82C172 64 150 80 120 94C60 118-20 124-60 96Z')+p('M-34-56C-36-116-12-160 26-190C34-136 30-90 14-62Z')+p('M136-24C142-52 156-70 176-82C182-56 180-30 170-8Z')+eye(40,-6,.9)+e(172,22,7,6)+l('M176 66C140 84 90 84 62 58')
def brick(cx,cy,n,h=1,ox=0,oy=0,U=92,B=96): # n studs wide; cx in studs, cy in rows from the bottom
    x=ox+cx*U;y=oy-(cy+h)*B
    return ''.join(r(round(x+i*U+U*.2),round(y-B*.24),round(U*.6),40,8) for i in range(n))+r(round(x),round(y),n*U,round(h*B),7)
# ---- Surroundings: few, big shapes that can be coloured as well
def fit(inner,cx,gy,s,x=768,y=935): return g(inner,f'translate({x} {y}) scale({s}) translate({-cx} {-gy})') # cx on x, its ground gy on y
def bigsun(x,y,s=1): # rays are closed shapes too
    rays=''.join(g(p('M-24-92L0-148L24-92Z'),f'rotate({i*36+8})') for i in range(10))
    return g(rays+c(0,0,74),f'translate({x} {y}) scale({s})')
def hills(y=640,flip=False):
    d=f'M-20 {y+70}C180 {y-110} 470 {y-70} 690 {y+50}C840 {y+130} 960 {y+230} 1010 1044H-20Z',f'M-20 {y+110}C700 {y-20} 900 {y-130} 1200 {y-130}S1450 {y-40} 1556 {y+30}V1044H-20Z'
    return g(p(d[1])+p(d[0]),'translate(1536 0) scale(-1 1)' if flip else '')
def road(y=935): return r(-20,y,1576,130)+''.join(r(x,y+34,130,28,10) for x in range(60,1536,240))
def meadow(y=935): return p(f'M-20 {y}H1556V1044H-20Z')
def tree(x,y,s=1): return g(p('M-22 0L-16-150H16L22 0Z')+p('M-95-110C-160-120-160-215-100-225C-100-300-15-325 20-280C80-310 135-255 110-205C160-180 140-105 85-110Z'),f'translate({x} {y}) scale({s})')
def fir(x,y,s=1): return g(r(-20,-60,40,60)+p('M-120-50L-50-150H50L120-50Z')+p('M-98-130L-38-225H38L98-130Z')+p('M-74-205L0-320L74-205Z'),f'translate({x} {y}) scale({s})')
def house(x,y,s=1): return g(r(60,-330,44,90)+r(-130,-200,260,200)+p('M-165-195L0-345L165-195Z')+r(-95,-150,80,76,6)+l('M-55-150V-74M-95-112H-15')+p('M25 0V-110Q25-150 62-150Q100-150 100-110V0Z'),f'translate({x} {y}) scale({s})')
def palm(x,y,s=1):
    leaf='M0 0C40-70 130-80 190-10C130-22 90-10 70 14C50-6 25-8 0 0Z'
    return g(clipped('M-26 0C-10-120-14-220 0-300H34C22-220 26-120 34 0Z',l('M-40-75H60M-40-150H60M-40-225H60'))+''.join(g(p(leaf),f'translate(16 -300) {t}') for t in('rotate(35)','rotate(35) scale(-1 1) rotate(70)','rotate(-25)','scale(-1 1) rotate(-25)','rotate(-80) scale(.8)')),f'translate({x} {y}) scale({s})')
def volcano(x,y,s=1): return g(p('M-300 0C-200-60-130-220-90-320H90C130-220 200-60 300 0Z')+p('M-90-320H90C120-270 80-240 62-190C44-240 18-240 4-170C-14-240-44-250-60-215C-76-250-112-270-90-320Z')+g(p('M-70 40C-120 40-120-20-70-25C-70-75 5-85 25-50C70-70 115-25 85 15C80 40 60 40 40 40Z'),'translate(0 -390)'),f'translate({x} {y}) scale({s})')
def bird(x,y,s=1): return g(p('M-70 0C-60-50 10-60 30-20C50-50 95-35 90 0L120 12L88 22C70 60-20 60-70 0L-110-20L-104 22Z')+dot(64,-4,8)+p('M-20 6C-10-20 30-14 34 8C20 30-10 28-20 6Z'),f'translate({x} {y}) scale({s})')
def fish(x,y,s=1): return g(p('M-60 0L-125-48V48Z')+p('M-75 0C-40-70 50-70 95 0C50 70-40 70-75 0Z')+dot(52,-12,9)+l('M22-40Q0 0 22 40')+l('M72 18Q62 28 50 24',8),f'translate({x} {y}) scale({s})')
def svg(*a):
    b='\n    '.join(a)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">\n  <rect width="1536" height="1024" fill="white"/>\n  <g fill="white" stroke="black" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round">\n    {b}\n  </g>\n</svg>\n'
