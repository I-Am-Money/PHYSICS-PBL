import math, sys
out=[]
W=lambda s: out.append(s)
D=math.radians
TH=38.0
c,s=math.cos(D(TH)),math.sin(D(TH))
PX=200.0  # px per meter on rail
F=(620.0,330.0)  # rail front point (at collar)
L=2.05
def along(m):  # point along rail going back-down m meters from front
    return (F[0]-m*PX*c, F[1]+m*PX*s)
nx,ny=s,c  # perpendicular downward (forward-down)
ux,uy=-s,-c # perpendicular upward
def f(v): return f"{v:.1f}"
W('<svg viewBox="0 0 1200 780" role="img" aria-labelledby="bp-title bp-desc" id="bp-svg">')
W('<title id="bp-title">Blueprint: angle guide and pullback stop modification</title>')
W('<desc id="bp-desc">Side view of the launcher with a 2 meter launch rail set at 38 degrees, a quadrant angle guide with plumb bob, a pullback scale with a pinned stop block, and a pouch carriage with release clip. Detail A enlarges the quadrant, detail B enlarges the stop block. A small front view shows the two holder poles and bands.</desc>')
W('''<defs>
<pattern id="bpgrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="oklch(0.85 0.05 185 / 0.07)" stroke-width="1"/></pattern>
<pattern id="bpgrid2" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="oklch(0.85 0.05 185 / 0.12)" stroke-width="1"/></pattern>
<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="oklch(0.93 0.02 185)"/></marker>
<marker id="arrY" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="oklch(0.87 0.17 95)"/></marker>
<style>
#bp-svg .ln{stroke:oklch(0.93 0.02 185);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
#bp-svg .lnb{stroke:oklch(0.93 0.02 185);stroke-width:3;fill:none;stroke-linecap:round}
#bp-svg .thin{stroke:oklch(0.93 0.02 185 / 0.7);stroke-width:1;fill:none}
#bp-svg .dim{stroke:oklch(0.85 0.05 185 / 0.75);stroke-width:1;fill:none}
#bp-svg .hid{stroke:oklch(0.85 0.05 185 / 0.6);stroke-width:1.2;fill:none;stroke-dasharray:6 5}
#bp-svg .fillp{fill:oklch(0.93 0.02 185 / 0.08);stroke:oklch(0.93 0.02 185);stroke-width:2}
#bp-svg .hv{stroke:oklch(0.87 0.17 95);stroke-width:2.2;fill:none;stroke-linecap:round}
#bp-svg .hvf{fill:oklch(0.87 0.17 95 / 0.16);stroke:oklch(0.87 0.17 95);stroke-width:2}
#bp-svg .bal{fill:oklch(0.62 0.21 27);stroke:oklch(0.93 0.02 185);stroke-width:1.5}
#bp-svg .band{stroke:oklch(0.72 0.09 180);stroke-width:4;fill:none;stroke-linecap:round}
#bp-svg text{fill:oklch(0.93 0.02 185);font-family:Archivo, Arial, sans-serif;font-size:12px}
#bp-svg .t-s{font-size:10.5px;fill:oklch(0.85 0.04 185)}
#bp-svg .t-h{font-size:15px;font-weight:800;letter-spacing:0.02em}
#bp-svg .t-y{fill:oklch(0.87 0.17 95);font-weight:700}
#bp-svg .bp-callout circle{fill:oklch(0.25 0.05 186);stroke:oklch(0.87 0.17 95);stroke-width:2}
#bp-svg .bp-callout text{fill:oklch(0.87 0.17 95);font-weight:800;font-size:13px;text-anchor:middle;dominant-baseline:central}
#bp-svg .lead{stroke:oklch(0.87 0.17 95 / 0.8);stroke-width:1.2;fill:none}
</style></defs>''')
W('<rect x="0" y="0" width="1200" height="780" fill="oklch(0.20 0.04 188)"/>')
W('<rect x="0" y="0" width="1200" height="780" fill="url(#bpgrid)"/><rect x="0" y="0" width="1200" height="780" fill="url(#bpgrid2)"/>')
W('<rect x="14" y="14" width="1172" height="752" class="thin"/><rect x="20" y="20" width="1160" height="740" class="ln" stroke-width="1.5"/>')

# ---------------- SIDE VIEW ----------------
G=640.0
W('<g id="side-view">')
W(f'<text x="40" y="700" class="t-h">SIDE VIEW</text><text x="40" y="718" class="t-s">Launch direction to the right. Rail set to θ = 38°. Scale: 1 m = {int(PX)} px (approx.)</text>')
# ground
W(f'<line x1="40" y1="{G}" x2="770" y2="{G}" class="lnb"/>')
for x in range(48,770,16): W(f'<line x1="{x}" y1="{G}" x2="{x-10}" y2="{G+10}" class="thin"/>')
# launch direction arrow
W(f'<g opacity="0.9"><path d="M{F[0]+30} {F[1]-10} L{F[0]+30+120*c} {F[1]-10-120*s}" class="hv" stroke-dasharray="7 6" marker-end="url(#arrY)"/><text x="{F[0]+40+120*c}" y="{F[1]-14-120*s}" class="t-y">launch direction, v<tspan baseline-shift="sub" font-size="9">0</tspan> at θ</text></g>')
# 1 holder pole
W('<g class="bp-part" data-part="1">')
W(f'<rect x="{F[0]-7}" y="{F[1]-90}" width="14" height="{G-(F[1]-90)}" class="fillp"/>')
W(f'<path d="M{F[0]-7} {G} l-6 26 M{F[0]+7} {G} l6 26 M{F[0]-13} {G+26} h26" class="ln"/>')  # stake
W(f'<line x1="{F[0]}" y1="{G}" x2="{F[0]}" y2="{G+30}" class="hid"/>')
W('</g>')
# 3 height collar with pin holes on pole
W('<g class="bp-part" data-part="3">')
for i in range(7):
    y=F[1]-60+i*20
    W(f'<circle cx="{F[0]}" cy="{y}" r="3" class="thin"/>')
W(f'<rect x="{F[0]-14}" y="{F[1]-12}" width="28" height="24" rx="3" class="hvf"/>')
W(f'<line x1="{F[0]-22}" y1="{F[1]}" x2="{F[0]+22}" y2="{F[1]}" class="hv"/>')
W('</g>')
# 4 rail
RB=along(L)
W('<g class="bp-part" data-part="4">')
t=7
p1=(F[0]+ux*t,F[1]+uy*t); p2=(RB[0]+ux*t,RB[1]+uy*t); p3=(RB[0]+nx*t,RB[1]+ny*t); p4=(F[0]+nx*t,F[1]+ny*t)
W(f'<path d="M{f(p1[0])} {f(p1[1])} L{f(p2[0])} {f(p2[1])} L{f(p3[0])} {f(p3[1])} L{f(p4[0])} {f(p4[1])} Z" class="fillp"/>')
# back foot
W(f'<path d="M{f(RB[0])} {f(RB[1])} L{f(RB[0])} {G} M{f(RB[0]-14)} {G} h28" class="ln"/>')
W('</g>')
# 8 pullback scale ticks on rail (upper face)
W('<g class="bp-part" data-part="8">')
for cm in range(0,201,5):
    m=cm/100; p=along(m)
    ln=9 if cm%50==0 else (6 if cm%10==0 else 3.5)
    a=(p[0]+ux*7,p[1]+uy*7); b=(a[0]+ux*ln,a[1]+uy*ln)
    W(f'<line x1="{f(a[0])}" y1="{f(a[1])}" x2="{f(b[0])}" y2="{f(b[1])}" class="thin" stroke-width="{1.4 if cm%50==0 else 1}"/>')
    if cm%50==0:
        tpos=(a[0]+ux*22,a[1]+uy*22)
        W(f'<text x="{f(tpos[0])}" y="{f(tpos[1])}" class="t-s" text-anchor="middle" transform="rotate({-TH:.1f} {f(tpos[0])} {f(tpos[1])})">{cm} cm</text>')
W('</g>')
# 5 quadrant on rail at 0.30 m
QP=along(0.30)
R=62
W('<g class="bp-part" data-part="5">')
def dirang(deg):  # rotate n toward d by deg
    a=D(deg)
    dx,dy=-c,s
    return (nx*math.cos(a)+dx*math.sin(a), ny*math.cos(a)+dy*math.sin(a))
pts=[QP]+[(QP[0]+R*dirang(a)[0],QP[1]+R*dirang(a)[1]) for a in range(0,91,3)]
W('<path d="M'+' L'.join(f'{f(x)} {f(y)}' for x,y in pts)+' Z" class="hvf"/>')
for a in range(0,91,10):
    v=dirang(a); W(f'<line x1="{f(QP[0]+v[0]*(R-8))}" y1="{f(QP[1]+v[1]*(R-8))}" x2="{f(QP[0]+v[0]*R)}" y2="{f(QP[1]+v[1]*R)}" class="hv" stroke-width="1"/>')
W('</g>')
# 6 plumb bob
W('<g class="bp-part" data-part="6">')
W(f'<line x1="{f(QP[0])}" y1="{f(QP[1])}" x2="{f(QP[0])}" y2="{f(QP[1]+R+16)}" class="ln" stroke-width="1.3"/>')
W(f'<circle cx="{f(QP[0])}" cy="{f(QP[1]+R+22)}" r="6" class="fillp"/>')
W('</g>')
# 7 wing nut lock at pivot
W('<g class="bp-part" data-part="7">')
W(f'<circle cx="{f(QP[0])}" cy="{f(QP[1])}" r="5" class="hvf"/><path d="M{f(QP[0]-11)} {f(QP[1]-3)} l6 3 l-6 3 z M{f(QP[0]+11)} {f(QP[1]-3)} l-6 3 l6 3 z" class="hvf"/>')
W('</g>')
# angle arc theta at back foot
W(f'<line x1="{f(RB[0])}" y1="{f(RB[1])}" x2="{f(RB[0]+150)}" y2="{f(RB[1])}" class="dim" stroke-dasharray="4 4"/>')
ra=105
W(f'<path d="M{f(RB[0]+ra)} {f(RB[1])} A{ra} {ra} 0 0 0 {f(RB[0]+ra*c)} {f(RB[1]-ra*s)}" class="hv" stroke-width="1.6"/>')
W(f'<text x="{f(RB[0]+ra+8)}" y="{f(RB[1]-30)}" class="t-y">θ = 38°</text>')
# 9 stop block at 1.60 m
SP=along(1.62)
W('<g class="bp-part" data-part="9">')
bw,bh=22,26
corners=[(-bw/2,-7-bh),(bw/2,-7-bh),(bw/2,-7),(-bw/2,-7)]
def railpt(alongpx,perp,origin):
    # alongpx positive = back-down along rail, perp positive = upward perpendicular
    return (origin[0]+alongpx*(-c)+perp*ux*-1*-1, origin[1]+alongpx*s+perp*uy*-1*-1)
def rp(a,p,o):
    return (o[0]-a*c+(-p)*ux*-1, o[1]+a*s+(-p)*uy*-1)
def P(a,p,o=SP):
    # a along rail (px, +back), p perpendicular (+up)
    return (o[0]-a*c+p*ux, o[1]+a*s+p*uy)
blk=[P(-bw/2,7),P(bw/2,7),P(bw/2,7+bh),P(-bw/2,7+bh)]
W('<path d="M'+' L'.join(f'{f(x)} {f(y)}' for x,y in blk)+' Z" class="hvf"/>')
pin=P(0,7+bh+10); pin0=P(0,-10)
W(f'<line x1="{f(pin0[0])}" y1="{f(pin0[1])}" x2="{f(pin[0])}" y2="{f(pin[1])}" class="hv" stroke-width="3"/>')
W('</g>')
# 10 carriage + pouch + balloon at 1.60 m (just in front of block)
CP=along(1.60-0.0)
W('<g class="bp-part" data-part="10">')
car=[P(-bw/2-26,7,SP),P(-bw/2-2,7,SP),P(-bw/2-2,7+14,SP),P(-bw/2-26,7+14,SP)]
W('<path d="M'+' L'.join(f'{f(x)} {f(y)}' for x,y in car)+' Z" class="fillp"/>')
bc=P(-bw/2-14,7+14+18,SP)
W(f'<circle cx="{f(bc[0])}" cy="{f(bc[1])}" r="16" class="bal"/>')
hook=P(-bw/2-14,7+14,SP)
W(f'<path d="M{f(hook[0])} {f(hook[1])} q -10 -4 -12 -14" class="hv" stroke-width="1.6"/>')
W('</g>')
# 2 bands from collar top to carriage
W('<g class="bp-part" data-part="2">')
top=(F[0],F[1]-88)
W(f'<path d="M{f(top[0])} {f(top[1])} Q {f((top[0]+bc[0])/2+10)} {f((top[1]+bc[1])/2-20)} {f(bc[0]+10)} {f(bc[1]-12)}" class="band"/>')
W(f'<path d="M{f(top[0])} {f(top[1])} Q {f((top[0]+bc[0])/2+30)} {f((top[1]+bc[1])/2-4)} {f(bc[0]+14)} {f(bc[1]-4)}" class="band" opacity="0.55"/>')
W(f'<circle cx="{f(top[0])}" cy="{f(top[1])}" r="5" class="fillp"/>')
W('</g>')
# pullback dimension line parallel to rail (below)
off=48
d0=along(0); d1=along(1.60)
a0=(d0[0]+nx*off,d0[1]+ny*off); a1=(d1[0]+nx*off,d1[1]+ny*off)
W(f'<line x1="{f(d0[0]+nx*9)}" y1="{f(d0[1]+ny*9)}" x2="{f(a0[0]+nx*6)}" y2="{f(a0[1]+ny*6)}" class="dim"/>')
W(f'<line x1="{f(d1[0]+nx*9)}" y1="{f(d1[1]+ny*9)}" x2="{f(a1[0]+nx*6)}" y2="{f(a1[1]+ny*6)}" class="dim"/>')
W(f'<line x1="{f(a0[0])}" y1="{f(a0[1])}" x2="{f(a1[0])}" y2="{f(a1[1])}" class="dim" marker-start="url(#arr)" marker-end="url(#arr)"/>')
mid=((a0[0]+a1[0])/2+nx*14,(a0[1]+a1[1])/2+ny*14)
W(f'<text x="{f(mid[0])}" y="{f(mid[1])}" text-anchor="middle" transform="rotate({-TH:.1f} {f(mid[0])} {f(mid[1])})">x = 160 cm pullback (stop pin)</text>')
# collar height dimension
W(f'<line x1="{F[0]+40}" y1="{F[1]}" x2="{F[0]+40}" y2="{f(RB[1])}" class="dim" marker-start="url(#arr)" marker-end="url(#arr)"/>')
W(f'<line x1="{F[0]+16}" y1="{F[1]}" x2="{F[0]+46}" y2="{F[1]}" class="dim"/>')
W(f'<line x1="{F[0]+16}" y1="{f(RB[1])}" x2="{F[0]+46}" y2="{f(RB[1])}" class="dim"/>')
W(f'<text x="{F[0]+48}" y="{(F[1]+RB[1])/2}" >rise h = L·sin θ</text><text x="{F[0]+48}" y="{(F[1]+RB[1])/2+15}" class="t-s">L = 205 cm, h ≈ 126 cm at 38°</text>')
W('</g>')

# ---------------- FRONT VIEW (top-left) ----------------
W('<g id="front-view">')
fx,fy=60,60
W(f'<text x="{fx}" y="{fy}" class="t-h">FRONT VIEW</text><text x="{fx}" y="{fy+18}" class="t-s">Looking down the launch line</text>')
gy=300
W(f'<line x1="{fx}" y1="{gy}" x2="{fx+330}" y2="{gy}" class="lnb"/>')
lp,rpx=fx+50,fx+280
W(f'<g class="bp-part" data-part="1"><rect x="{lp-6}" y="110" width="12" height="{gy-110}" class="fillp"/><rect x="{rpx-6}" y="110" width="12" height="{gy-110}" class="fillp"/></g>')
cx_=(lp+rpx)/2
W(f'<g class="bp-part" data-part="2"><path d="M{lp} 118 Q {lp+60} 175 {cx_-14} 212" class="band"/><path d="M{rpx} 118 Q {rpx-60} 175 {cx_+14} 212" class="band"/></g>')
W(f'<g class="bp-part" data-part="10"><ellipse cx="{cx_}" cy="218" rx="24" ry="14" class="fillp"/><circle cx="{cx_}" cy="214" r="11" class="bal"/></g>')
W(f'<g class="bp-part" data-part="4"><rect x="{cx_-9}" y="236" width="18" height="14" class="fillp"/><line x1="{cx_}" y1="250" x2="{cx_}" y2="{gy}" class="hid"/></g>')
W(f'<g class="bp-part" data-part="5"><path d="M{lp+6} 250 a 40 40 0 0 1 40 -40 v40 z" class="hvf"/></g>')
W(f'<line x1="{lp}" y1="{gy+18}" x2="{rpx}" y2="{gy+18}" class="dim" marker-start="url(#arr)" marker-end="url(#arr)"/><text x="{cx_}" y="{gy+34}" text-anchor="middle" class="t-s">poles 120 cm apart</text>')
W('</g>')

# ---------------- DETAIL A ----------------
ax0,ay0,aw,ah=800,40,360,330
W(f'<rect x="{ax0}" y="{ay0}" width="{aw}" height="{ah}" class="thin"/>')
W(f'<text x="{ax0+14}" y="{ay0+24}" class="t-h">DETAIL A</text><text x="{ax0+14}" y="{ay0+40}" class="t-s">Angle guide quadrant, 3x, drawn in the plate frame.</text><text x="{ax0+14}" y="{ay0+54}" class="t-s">Plumb line hangs along F<tspan baseline-shift="sub" font-size="8">g</tspan>, so it reads the rail angle: 38°</text>')
pv=(ax0+60,ay0+86); RR=222
W('<g class="bp-part" data-part="5">')
W(f'<line x1="{pv[0]-20}" y1="{pv[1]}" x2="{ax0+aw-14}" y2="{pv[1]}" class="lnb"/>')
W(f'<text x="{ax0+aw-18}" y="{pv[1]-8}" text-anchor="end" class="t-s">rail edge (mounting face)</text>')
arcp=[pv]+[(pv[0]+RR*math.sin(D(a)),pv[1]+RR*math.cos(D(a))) for a in range(0,91,2)]
W('<path d="M'+' L'.join(f'{f(x)} {f(y)}' for x,y in arcp)+' Z" class="hvf"/>')
for a in range(0,91):
    L1=RR-(18 if a%10==0 else (12 if a%5==0 else 6))
    sx,sy=math.sin(D(a)),math.cos(D(a))
    W(f'<line x1="{f(pv[0]+sx*L1)}" y1="{f(pv[1]+sy*L1)}" x2="{f(pv[0]+sx*RR)}" y2="{f(pv[1]+sy*RR)}" class="hv" stroke-width="{1.4 if a%10==0 else 0.8}"/>')
    if a%10==0 and 0<a<90:
        tx,ty=pv[0]+sx*(RR-32),pv[1]+sy*(RR-32)
        W(f'<text x="{f(tx)}" y="{f(ty)}" text-anchor="middle" dominant-baseline="central" class="t-y" font-size="11">{a}</text>')
W('</g>')
W('<g class="bp-part" data-part="6">')
pa=38; sx,sy=math.sin(D(pa)),math.cos(D(pa))
W(f'<line x1="{pv[0]}" y1="{pv[1]}" x2="{f(pv[0]+sx*(RR+14))}" y2="{f(pv[1]+sy*(RR+14))}" class="ln" stroke-width="1.5"/>')
W(f'<circle cx="{f(pv[0]+sx*(RR+24))}" cy="{f(pv[1]+sy*(RR+24))}" r="9" class="fillp"/><circle cx="{f(pv[0]+sx*(RR+24))}" cy="{f(pv[1]+sy*(RR+24))}" r="3" class="thin"/>')
W(f'<text x="{f(pv[0]+sx*(RR+24)+16)}" y="{f(pv[1]+sy*(RR+24)+4)}" class="t-s">steel washer, 20 g</text>')
W('</g>')
W(f'<g class="bp-part" data-part="7"><circle cx="{pv[0]}" cy="{pv[1]}" r="9" class="hvf"/><path d="M{pv[0]-22} {pv[1]-7} l13 7 l-13 7z M{pv[0]+22} {pv[1]-7} l-13 7 l13 7z" class="hvf"/></g>')

# ---------------- DETAIL B ----------------
bx0,by0,bw_,bh_=800,390,360,240
W(f'<rect x="{bx0}" y="{by0}" width="{bw_}" height="{bh_}" class="thin"/>')
W(f'<text x="{bx0+14}" y="{by0+24}" class="t-h">DETAIL B</text><text x="{bx0+14}" y="{by0+40}" class="t-s">Pullback stop, 2x, rail drawn level</text>')
ry=by0+146
W('<g class="bp-part" data-part="4">')
W(f'<rect x="{bx0+20}" y="{ry}" width="{bw_-40}" height="26" class="fillp"/>')
W('</g>')
W('<g class="bp-part" data-part="8">')
step=30
for i,cm in enumerate(range(150,176,5)):
    x=bx0+60+i*step*1.6
    W(f'<circle cx="{f(x)}" cy="{ry+13}" r="4.5" class="thin"/>')
    W(f'<line x1="{f(x)}" y1="{ry}" x2="{f(x)}" y2="{ry-10}" class="thin"/>')
    W(f'<text x="{f(x)}" y="{ry-14}" text-anchor="middle" class="t-s">{cm}</text>')
W('</g>')
pinx=bx0+60+2*step*1.6
W('<g class="bp-part" data-part="9">')
W(f'<rect x="{f(pinx-16)}" y="{ry-44}" width="32" height="30" rx="2" class="hvf"/>')
W(f'<line x1="{f(pinx)}" y1="{ry-56}" x2="{f(pinx)}" y2="{ry+34}" class="hv" stroke-width="4"/>')
W(f'<circle cx="{f(pinx)}" cy="{ry-60}" r="5" class="hvf"/>')
W(f'<text x="{f(pinx+22)}" y="{ry-48}" class="t-y" font-size="11">pin in 160 cm hole</text>')
W('</g>')
W('<g class="bp-part" data-part="10">')
W(f'<rect x="{f(pinx-74)}" y="{ry-34}" width="56" height="20" rx="2" class="fillp"/>')
W(f'<circle cx="{f(pinx-46)}" cy="{ry-62}" r="20" class="bal"/>')
W(f'<path d="M{f(pinx-74)} {ry-24} h-30 M{f(pinx-104)} {ry-30} v12" class="ln"/>')
W(f'<text x="{f(pinx-108)}" y="{ry+44}" class="t-s">release clip: squeeze to fire</text>')
W('</g>')
W(f'<path d="M{bx0+190} {ry+60} h150" class="hv" marker-end="url(#arrY)"/><text x="{bx0+190}" y="{ry+78}" class="t-s">pull direction (carriage stops at pin)</text>')

# ---------------- TITLE BLOCK ----------------
tx,ty,tw,th=800,650,360,96
W(f'<rect x="{tx}" y="{ty}" width="{tw}" height="{th}" class="ln" stroke-width="1.5"/>')
W(f'<line x1="{tx}" y1="{ty+36}" x2="{tx+tw}" y2="{ty+36}" class="thin"/><line x1="{tx+180}" y1="{ty+36}" x2="{tx+180}" y2="{ty+th}" class="thin"/><line x1="{tx}" y1="{ty+66}" x2="{tx+tw}" y2="{ty+66}" class="thin"/>')
W(f'<text x="{tx+12}" y="{ty+24}" class="t-h">DIAL IT IN · Angle guide + pullback stop</text>')
W(f'<text x="{tx+12}" y="{ty+56}" class="t-s">Drawn by: S. Chhatbar, S. Konreddy</text><text x="{tx+192}" y="{ty+56}" class="t-s">Units: cm unless noted</text>')
W(f'<text x="{tx+12}" y="{ty+86}" class="t-s">Scale: not to scale (NTS)</text><text x="{tx+192}" y="{ty+86}" class="t-s">Due 12/17 · Sheet 1 of 1</text>')

# ---------------- CALLOUTS ----------------
def callout(n,cx,cy,tx_,ty_):
    W(f'<g class="bp-callout" data-part="{n}" tabindex="-1"><line x1="{f(tx_)}" y1="{f(ty_)}" x2="{f(cx)}" y2="{f(cy)}" class="lead"/><circle cx="{f(cx)}" cy="{f(cy)}" r="13"/><text x="{f(cx)}" y="{f(cy)}">{n}</text></g>')
callout(1,F[0]+90,F[1]+190,F[0]+8,F[1]+170)
callout(2,(top[0]+bc[0])/2+20,(top[1]+bc[1])/2-70,(top[0]+bc[0])/2+18,(top[1]+bc[1])/2-22)
callout(3,F[0]+80,F[1]-60,F[0]+16,F[1]-4)
mid4=along(1.38); callout(4,mid4[0]+nx*100,mid4[1]+ny*100,mid4[0]+nx*8,mid4[1]+ny*8)
callout(5,QP[0]+120,QP[1]+40,QP[0]+40,QP[1]+40)
callout(6,QP[0]+70,QP[1]+120,QP[0]+6,QP[1]+R+22)
callout(7,QP[0]-10,QP[1]-70,QP[0]-2,QP[1]-8)
p8=along(0.55); callout(8,p8[0]+ux*60-30,p8[1]+uy*60,p8[0]+ux*14,p8[1]+uy*14)
callout(9,SP[0]+ux*80+40,SP[1]+uy*80,SP[0]+ux*36,SP[1]+uy*36)
callout(10,bc[0]-70,bc[1]-60,bc[0]-12,bc[1]-10)
# detail callouts
callout(5,ax0+aw-40,ay0+240,pv[0]+RR*math.sin(D(70))-10,pv[1]+RR*math.cos(D(70)))
callout(6,pv[0]+sx*(RR+24)-44,pv[1]+sy*(RR+24)+16,pv[0]+sx*(RR+24)-9,pv[1]+sy*(RR+24)+4)
callout(7,pv[0]-30,pv[1]+50,pv[0]-6,pv[1]+8)
callout(9,pinx+96,ry-80,pinx+16,ry-40)
callout(10,pinx-120,ry-80,pinx-66,ry-62)
callout(8,bx0+bw_-40,ry-30,bx0+60+4*step*1.6+6,ry-18)
W('</svg>')
sys.stdout.write('\n'.join(out))
