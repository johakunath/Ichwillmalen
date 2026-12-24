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
U=70;BH=76
def brick(cx,cy,n,h=1,ox=0,oy=0): # n studs wide, position in studs / rows from the bottom
    x=ox+cx*U;y=oy-(cy+h)*BH
    return ''.join(r(round(x+i*U+15),y-19,40,30,6) for i in range(n))+r(round(x),y,n*U,h*BH,5)
def svg(*a):
    b='\n    '.join(a)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024" viewBox="0 0 1536 1024">\n  <rect width="1536" height="1024" fill="white"/>\n  <g fill="white" stroke="black" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round">\n    {b}\n  </g>\n</svg>\n'
