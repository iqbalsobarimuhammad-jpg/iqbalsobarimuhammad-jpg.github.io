"""Musik trailer TKP: Kota Baja, disusun sendiri dari alat musik alat/radio.py. 140 ketuk/menit, 34 birama."""
import sys; import os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); sys.dont_write_bytecode=True
import numpy as np, wave, radio as r
from radio import *
L=Lagu(140,34); b=L.b; D=50   # D minor
AK=[[0,3,7,10],[-4,0,3,7],[-7,-4,0,5],[-2,2,5,10]]   # Dm7 Bb Gm F/C
mel=[(0,7,1),(1,10,.5),(1.5,12,1.5),(3,10,.5),(3.5,7,.5),(4,5,1),(5,7,.5),(5.5,3,2.2)]
mel2=[(0,12,.75),(.75,15,.75),(1.5,14,.5),(2,12,.5),(2.5,10,.5),(3,12,1),(4,10,.5),(4.5,7,.5),(5,10,.5),(5.5,12,1.5),(7,14,.5),(7.5,15,.5)]
kk,sn,ht,sb=kik(),snar(.26),hat(.06,70),simbal(2.2)
B=dict(d=(dut(),1.),t=(tak(),.55),k=(tung(),.5))
def gendang(q,pola,v=1.):
    for i,c in enumerate(pola):
        if c in B: L.taruh(B[c][0],q+i/4+(.012 if i%2 else 0),B[c][1]*v*(.95 if i%4==0 else .75),-.15 if c=='t' else .12)
def boom(q,v=1.): t=T(2.6); L.taruh(np.sin(2*np.pi*np.cumsum(34+60*np.exp(-t*9))/SR)*np.exp(-t*1.7),q,v); L.taruh(lp(R.normal(size=len(t)),500)*np.exp(-t*4),q,v*.35)
def naik(q,k,v=.3): n=int(k*b*SR); t=np.linspace(0,1,n); x=hp(R.normal(size=n),900)*t**2.5; L.taruh(x,q,v)
def balik(q,k=2,v=.5): x=simbal(k*b)[::-1]; L.taruh(x,q-k,v)
# 0-8 pagi
for i in range(8):
    q=i*4; c=AK[i//2%4]
    if i%2==0:
        for j,m in enumerate(c): L.taruh(rodes(D+12+m,7*b),q+j*.06,.20,-.3+j*.2); L.taruh(senar(D+12+m,8*b),q,.030+.006*i,.3-j*.2)
        L.taruh(bas(D-12+c[0],3*b,320),q,.45)
    for j in range(8): L.taruh(petik(D+12+c[[0,2,3,2,1,2,3,2][j]]+(12 if j in(2,6) else 0),.5,.990,.45),q+j/2,.16,.45*(-1)**j)
    if i>=4:
        gendang(q,'d...t..kd...t.k.' if i%2 else 'd...t...d.k.t...',.55)
        for j in range(8): L.taruh(ht,q+j/2,.10 if j%2 else .05,.35)
nada(L,suling,[(k,D+24+m,l) for k,m,l in mel],8,.24,-.1,.95,True); nada(L,suling,[(k,D+24+m,l) for k,m,l in mel],24,.27,-.1,.95,True); boom(0,.5)
# 8-16 koplo
for i in range(8,16):
    q=i*4; c=AK[i//2%4]; isi=i in(11,15)
    gendang(q,'d.t.tktd.dktdtk.' if not isi else 'dktkdktkddttktkk')
    for j,(k,o) in enumerate(((0,0),(1.5,0),(2,7),(3,0),(3.5,12))): L.taruh(bas(D-12+c[0]+o,.4),q+k,.42)
    for k in (.5,1.5,2.5,3.5):
        for m in c[:3]: L.taruh(organ(D+12+m,.16),q+k,.085,.3)
    for j in range(8): L.taruh(ht,q+j/2,.16 if j%2 else .1,.35)
    for k in (0,2): L.taruh(kk,q+k,.4)
    if i>=12:
        for j in range(8): L.taruh(kasar([D-12+c[0],D-5+c[0]],.2,True),q+j/2,.13+.03*(i-12),.7*(-1)**j)
    if i in (8,12): L.taruh(sb,q,.45,-.3)
nada(L,suling,[(k,D+24+m,l) for k,m,l in mel2],32,.28,-.1,.95,True); nada(L,suling,[(k,D+24+m,l) for k,m,l in mel2],40,.28,-.1,.95,True)
for i in range(8): L.taruh(snar(.12,200+i*8,34),60+i/4,.25+.05*i,-.4+i*.1)
naik(56,7,.22); i0=int(63*b*SR)   # hening satu ketuk sebelum masuk
for a in (L.L,L.K): e=a[i0:int(64*b*SR)]; e*=np.linspace(1,0,len(e))**4; a[int(64*b*SR):]=0
# 16-28 polisi dan geng
E=38; RF=[0,0,-4,-2,0,0,3,-2,0,-4,5,7]
def gt(rr,d,mati): return [kasar([E+rr,E+rr+7]+([] if mati else [E+rr+12]),d,mati) for _ in(0,1)]
for n,i in enumerate(range(16,28)):
    q=i*4; rr=RF[n]; ref=n%4>=2
    if ref:
        for z,p in zip(gt(rr,4*b,False),(-.8,.8)): L.taruh(z,q,.24,p)
        for j in range(16): L.taruh(kk,q+j/4,.34 if j%2 else .5)
    else:
        for j,c in enumerate('x.x.o..xx.x.o.oo'):
            if c=='.': continue
            r2=rr if c=='x' else rr+(3 if j<12 else 5)
            for z,p in zip(gt(r2,(.24 if c=='x' else .45)*b*1.3,c=='x'),(-.8,.8)): L.taruh(z,q+j/4,.27,p)
            L.taruh(kk,q+j/4,.52)
    for j in range(8): L.taruh(bas(E-12+rr+12,.2,900),q+j/2,.34)
    for k in(1,3): L.taruh(sn,q+k,.62)
    gendang(q,'..t.tk.t..t.tktk' if n%4!=3 else 'dktkdktkddttktkk',.75)
    for j in range(8): L.taruh(ht,q+j/2,.2,.4)
    if n%4==0: L.taruh(sb,q,.6,-.3); boom(q,.55)
nada(L,lengking,[(k,D+12+m,l) for k,m,l in mel2],72,.15,.1); nada(L,suling,[(k,D+24+m,l) for k,m,l in mel2],72,.22,-.2,.95,True)
nada(L,lengking,[(k,D+12+m,l) for k,m,l in mel2],88,.15,.1); nada(L,suling,[(k,D+24+m,l) for k,m,l in mel2],104,.24,-.2,.95,True); nada(L,lengking,[(k,D+24+m,l) for k,m,l in mel2],104,.12,.2)
for a in (L.L,L.K): z=int(112*b*SR); a[z:z+SR]*=np.linspace(1,0,SR)**3; a[z+SR:]=0
# 28-30 sunyi: detak dan senar
boom(112,.9)
for k in (0,2,4,6): L.taruh(kik(42,.5,.1),112+k,.5); L.taruh(kik(40,.5,.1),112.55+k,.34)
for j,m in enumerate((0,3,7)): L.taruh(senar(D+12+m,8*b),112,.05,-.3+.3*j)
nada(L,suling,[(1,D+24+7,1.5),(2.5,D+24+10,.5),(3,D+24+12,3)],112,.24,0,.95,True); naik(114,6,.25); balik(120,3,.6)
# 30-34 logo
q=120; boom(q,1.); L.taruh(sb,q,.8,-.2); L.taruh(simbal(3),q,.5,.4)
for z,p in zip(gt(0,8*b,False),(-.8,.8)): L.taruh(z*np.exp(-np.arange(len(z))/SR*.5),q,.30,p)
L.taruh(kk,q,.8); L.taruh(sn,q,.6); nada(L,suling,[(0,D+36,3)],q,.16,0,.95)
for i in range(30,33):
    c=AK[[0,1,3][i-30]]; gendang(i*4,'d.t.tktd.dktdtk.' if i<32 else 'd.t.tktd',.6)
    for j,m in enumerate(c): L.taruh(rodes(D+12+m,3.6*b),i*4,.18,-.3+j*.2)
    L.taruh(bas(D-12+c[0],1.6*b,420),i*4,.4)
for j,m in enumerate((0,7,12,15)): L.taruh(rodes(D+12+m,3),132,.22,-.3+j*.2)
boom(132,.5); gendang(132,'d')
X=L.selesai(.14,1.0,4600,.7); Y=(np.clip(X.T,-1,1)*32000).astype('<i2')
with wave.open('musik.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(Y.tobytes())
m=np.abs(X).mean(0); S=int(4*b*SR); print(len(m)/SR, ' '.join('%.2f'%np.sqrt((X[:,i*S:(i+1)*S]**2).mean()) for i in range(34)))
