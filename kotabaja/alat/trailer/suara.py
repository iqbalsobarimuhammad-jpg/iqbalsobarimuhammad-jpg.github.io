"""Campur musik dan efek suara game. Keluaran: m-biasa.wav dan m-vo.wav (musik turun di jendela suara orang)"""
import numpy as np,wave,subprocess,re,os
sr=48000; BAR=60/140*4; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','aset','suara','')
def ubah(f,ch): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','f32le','-ac',str(ch),'-ar',str(sr),'-'],capture_output=True,check=True).stdout,'<f4').reshape(-1,ch).astype(float)
m=ubah('musik.wav',2); n=int(34*BAR*sr); m=np.pad(m,((0,max(0,n-len(m))),(0,0)))[:n]; E=np.zeros_like(m); C={}
def s(f):
    if f not in C: C[f]=ubah(D+f+'.wav',1)[:,0]; C[f]/=max(1e-6,np.abs(C[f]).max())
    return C[f]
def laju(x,r): i=np.arange(0,len(x)-1,r); return np.interp(i,np.arange(len(x)),x)
def satu(f,t,v=.5,r=1.,pan=0.):
    x=laju(s(f),r); a=int(t*BAR*sr); x=x[:max(0,n-a)]; E[a:a+len(x),0]+=x*v*min(1,1-pan); E[a:a+len(x),1]+=x*v*min(1,1+pan)
def ulang(f,a,b,v=.3,r=1.,r2=None,masuk=.15):
    L=int((b-a)*BAR*sr); x=s(f); q=np.linspace(r,r2 or r,L); p=np.cumsum(q)%(len(x)-1); y=np.interp(p,np.arange(len(x)),x); k=int(masuk*sr); g=np.ones(L); g[:k]=np.linspace(0,1,k); g[-k:]*=np.linspace(1,0,k); i=int(a*BAR*sr); E[i:i+L]+=(y*g*v)[:L,None][:n-i]
ulang('kota',0,16,.20); ulang('mesin_motor',2,4,.20,1.0,1.25); ulang('mesin_motor',4,6,.14,.95); satu('klakson',5.3,.22,1.1,.4); ulang('mesin_diesel',6,8,.07,.5); ulang('mesin_mobil',8,10,.14,1.5); satu('cebur',8.05,.3,.8)
ulang('mesin_balap',12,14,.13,.7,.95); satu('pintu',12,.3); ulang('hujan',14,15.72,.5); satu('guntur',14.6,.75); satu('guntur',15.55,.55,1.1)
ulang('sirine',16,20,.20); ulang('sirine',21,22,.12,.92); ulang('mesin_mobil',16,19,.16,1.5,1.9); satu('ban',17.2,.25); satu('ban',19.3,.35,1.1); ulang('mesin_balap',20,21,.26,1.2,1.7); ulang('rotor',21,22,.45); satu('klakson',18.45,.2)
ulang('malam',22,23,.2)
for i,t in enumerate((23.35,23.6,23.8,24.1,24.3,24.45,24.7,24.85)): satu('pukulan',t,.5,.9+.07*(i%4),-.3+.2*(i%4)); satu('ayun',t-.06,.25)
ulang('sirine',25,26,.16,1.05); ulang('mesin_diesel',25,26,.2,1.2,1.5); h=25+12/FPS/BAR if (FPS:=30) else 0; satu('benturan',h,.95,.7); satu('benturan',h+.03,.6,1.1,.3); satu('ban',h+.02,.45)
for t in (26.02,26.1,26.18,26.26,26.5,26.58,26.66,26.74,26.9): satu('tembak',t,.42,1.25,.15)
ulang('mesin_balap',27,27.27,.3,1.5); h=27+14/30/BAR; satu('benturan',h,1.0,.6); satu('benturan',h+.04,.7,.9,.3); satu('benturan',27.92,.35,.5)
ulang('sirine',28,30,.055,.9); ulang('malam',28,30,.2); satu('benturan',30,.8,.45)
k=[int(x*BAR*sr) for x in (15.75,16)]; E[k[0]:k[1]]*=np.linspace(1,0,k[1]-k[0])[:,None]
def tulis(f,x):
    with wave.open(f,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
def lufs(f):
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I: +(-?[\d.]+) LUFS',e)[-1]),float(re.findall(r'Peak: +(-?[\d.]+)',e)[-1])
def jadi(x,f):
    x=x.copy(); k=int(.6*sr); x[-k:]*=np.linspace(1,0,k)[:,None]; tulis(f,x*.5/max(.01,np.abs(x).max())); 
    for _ in range(3): L,_p=lufs(f) ; y=ubah(f,2); g=10**((-14-L)/20); y*=g; a=np.abs(y); y=np.where(a>.7,np.sign(y)*(.7+.18*np.tanh((a-.7)/.18)),y); tulis(f,y)
    print(f,lufs(f))
tt=np.arange(n)/sr/BAR; AW=10**(np.interp(tt,[0,13.9,14.1,30,30.5,34],[4,4,0,0,2.5,2.5])/20); m*=AW[:,None]; E*=AW[:,None]
jadi(m+E*.75,'m2-biasa.wav')
VO=[(.3,1.9),(2.1,3.9),(4.1,5.9),(6.1,7.9),(8.1,9.9),(10.1,11.9),(12.1,13.9),(14.1,15.75),(22.05,24.9),(28.2,29.9),(31,33.3)]; t=np.arange(n)/sr/BAR; g=np.zeros(n)
for a,b in VO: g=np.maximum(g,np.clip((t-a+.1)/.1,0,1)*np.clip((b+.1-t)/.1,0,1))
jadi((m+E*.5)*(10**(-9*g/20))[:,None],'m2-vo.wav')
