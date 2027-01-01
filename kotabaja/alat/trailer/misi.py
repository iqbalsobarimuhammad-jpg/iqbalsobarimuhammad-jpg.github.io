"""misi.py <map rekaman> <map keluar> <video|semua> [cek] : rekaman uji/uji_misi.gd -> video misi 16:9 lengkap dengan suara.
cek = lembar gambar saja. Musik dari aset/radio dan musik.wav (keluaran musik.py, di map keluar)."""
import sys,os,re,math,subprocess,json
sys.dont_write_bytecode=True
import numpy as np,wave
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops,ImageEnhance
D,O=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/'; W,H,FPS,sr=1920,1080,30,48000; KG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..',''); KARTU=round(6.857*FPS)
F='/usr/share/fonts/opentype/inter/'; fb=lambda u,n='Inter-Black.otf':ImageFont.truetype(F+n,u)
KUNING=(255,208,24); HITAM=(18,16,14)
DLG=(.5,.80,1.0,1.10); POP=(.5,.49,1.0,1.42); POP4=(.5,.49,1.0,1.2)   # pusat x, y, zoom awal, zoom akhir
# adegan: (nama, dari, sampai, terang, zoom, [(teks, mulai detik, selesai, letak)]) ; letak: kiri, atas, bawah, las
V={
'1-tes-las':('las_',[('las1',60,126,1.0,None,[('PRAKTEK NGELAS BENERAN?',.15,2.15,'las')]),
  ('calo00',0,999,1.05,DLG,[('MAU KERJA DI PABRIK',.2,2.4,'atas')]),('calo02',0,999,1.05,DLG,[('KURSINYA UDAH DIPESEN',2.6,5.2,'atas')]),('calo04',0,999,1.05,DLG,[('SISA 4 KURSI, 200 PELAMAR',.3,3.6,'atas')]),('calo06',0,999,1.05,DLG,[('NYOGOK ATAU JUJUR?',1.2,4.4,'atas')]),
  ('bilik',0,26,1.05,None,[]),('broto02',0,999,1.05,DLG,[]),('broto04',0,999,1.05,DLG,[]),
  ('setel0',0,102,1.05,POP,[('ATUR AMPERE',.4,3.2,'atas')]),('las0',0,210,1.0,None,[('DUA JEMPOL, TANGAN JANGAN GEMETAR',.5,3.4,'las'),('TANGAN GOYANG DIKIT...',-1,2.2,'las2')]),('ketok0',0,62,1.05,None,[('KETOK KERAKNYA',.2,1.95,'las')]),
  ('las2',66,126,1.0,None,[]),('hasil',20,100,1.05,(.5,.72,1.0,1.18),[]),('nilai00',0,86,1.05,DLG,[('LULUS ATAU NGGAK?',.6,2.8,'atas')])],
  [('senja2',20,0,'broto04',.50),('koplo1',14.3,'setel0','hasil',.42)]),
'2-sopir-ambulans':('ambulans_',[('klinik',150,206,1.0,None,[('SOPIR AMBULANS DADAKAN',.15,1.8,'kiri')]),
  ('tawar',0,140,1.0,POP,[('SOPIRNYA CUMA SATU, UDAH TEPAR',1.0,4.7,'atas')]),('berangkat',20,115,1.0,None,[('IBU HAMIL, NUNGGU DI PINGGIR JALAN',.3,3.0,'kiri')]),('jemput',74,134,1.0,None,[]),('tandu',22,87,1.0,None,[('NAIKIN KE TANDU',.3,2.0,'atas')]),
  ('klinik',62,150,1.0,None,[('JANGAN SAMPAI TELAT',.3,2.7,'kiri')]),('sampai',62,146,1.0,None,[('KONDISINYA TURUN TERUS',.3,2.6,'kiri')]),
  ('pejabat',0,232,1.0,POP,[('KAMU JEMPUT SIAPA?',4.6,7.6,'atas')])],[('cadas2',0,0,'sampai',.30),('tegang',0,'pejabat','pejabat',1.0)]),
'3-rampok-toko':('rampok_',[('toko',16,222,1.06,POP4,[('UANG DI DOMPET TINGGAL 35 RIBU',.2,3.0,'kiri'),('NEKAT...',4.4,6.5,'atas')]),('tas',0,156,1.06,None,[('MAKIN LAMA, MAKIN PENUH',1.6,4.6,'bawah')]),
  ('kabur',18,102,1.06,None,[('LARI!',.15,1.9,'kiri')]),('kejar',6,178,1.06,None,[('POLISI LANGSUNG DATANG',.3,2.8,'kiri'),]),('adang',22,128,1.06,None,[('LOLOS ATAU KETANGKEP?',.5,3.1,'kiri')])],
  [('tegang',0,0,'tas',.9),('kejar',0,'kabur','adang',.52)]),
'4-diajak-geng':('geng_',[('ribut',176,228,1.2,None,[('TAWURAN, 8 LAWAN 8',.12,1.7,'kiri')]),('dering',0,100,1.18,POP,[('AWALNYA CUMA DITELEPON...',.15,2.9,'atas')]),('imas00',0,999,1.15,DLG,[]),('imas04',0,999,1.15,DLG,[]),('imas05',0,999,1.15,DLG,[('IKUT, ATAU JALAN SENDIRI?',1.6,6.2,'atas')]),
  ('markas',0,80,1.03,None,[('MASUK ANAK JANGKAR',.2,2.4,'kiri')]),('hadap',0,76,1.2,None,[('MALAMNYA, REBUTAN WILAYAH',.2,2.4,'kiri')]),('ribut',34,326,1.2,None,[('PIPA BESI LAWAN PIPA BESI',2.0,4.8,'kiri'),('KAMU PILIH PIHAK SIAPA?',-3.0,9.6,'kiri')])],
  [('tegang',0,0,'imas05',.9),('senja1',20,'markas','markas',.5),('geng',0,'hadap','ribut',.46)]),
'5-balapan-liar':('balap_',[('tengah',60,110,1.18,None,[('BALAPAN LIAR JAM 10 MALAM',.12,1.62,'kiri')]),('ipul',10,162,1.15,POP4,[('BERANI TARUHAN BERAPA?',1.6,5.2,'atas')]),('start',15,290,1.18,None,[('SEJUTA. MENANG DAPAT 3 JUTA',.3,3.2,'kiri'),('GAS!',4.3,6.0,'kiri')]),
  ('tengah',110,235,1.18,None,[('SALIP SATU-SATU',.4,3.2,'kiri')]),('akhir',42,206,1.18,None,[('GARIS AKHIR TINGGAL DIKIT...',.5,3.0,'kiri'),('SATU LAGI!',3.5,5.3,'kiri')])],[('tegang',0,0,'ipul',.55),('koplo2',0,'start','akhir',.50)]),
'6-tagih-utang':('utang_',[('enok',0,155,1.02,POP,[('KERJA SAMPINGAN: NAGIH UTANG',.2,4.6,'atas')]),('datang',24,76,1.02,None,[]),('datang',90,308,1.02,POP4,[('UTANG SEJUTA, UDAH BAYAR DUA JUTA',.5,4.0,'atas'),('EMPAT PILIHAN. KAMU YANG MANA?',4.3,7.1,'atas')]),
  ('ancam',0,214,1.02,None,[('KALO DIANCAM...',.1,1.3,'atas'),('...TEMANNYA DATANG',1.9,4.2,'kiri')]),('MUNDUR',0,24,1,None,[]),('bayar',28,170,1.02,None,[('KALO DIBAYARIN...',.1,1.3,'atas'),('...NAMA KAMU JADI BAIK',1.8,4.5,'kiri')])],
  [('senja1',20,0,'datang',.50),('cadas1',0,'ancam','ancam',.34),('senja2',20,'bayar','bayar',.50)])}
def rol(a): return {n:(int(x),int(c)) for (n,x),(m,c) in zip(re.findall(r'^ROL (\w+) (\d+)',open(D+f'f-{a}.log').read(),re.M),re.findall(r'^CUT (\w+) (\d+)',open(D+f'f-{a}.log').read(),re.M))}
def susun(v):   # [(nama, dari, sampai, terang, zoom, teks, mulai bingkai)]
    a,K,_=V[v]; R=rol(a); S=[]; n=0
    for (nm,p,q,t,z,x) in K: q=min(q,R[nm][1]-(10 if z==DLG else 0)) if nm in R else q; S.append((nm,p,q,t,z,x,n)); n+=q-p
    return S,n
# ---------------- gambar
def pita(t,u=72):
    f=fb(u); w=int(f.getlength(t)); p=u*2; h=int(u*1.55); q=Image.new('RGBA',(w+2*p,h),KUNING+(255,)); d=ImageDraw.Draw(q)
    for y in (0,h-7): d.rectangle((0,y,w+2*p,y+7),fill=HITAM+(255,))
    for x0 in (u*.35,w+p+u*.45):
        for i in range(3): x=x0+i*u*.42; d.polygon([(x+u*.28,h*.24),(x+u*.5,h*.24),(x+u*.22,h*.76),(x,h*.76)],fill=HITAM+(255,))
    d.text((p,h/2),t,font=f,fill=HITAM+(255,),anchor='lm'); k=Image.new('L',q.size,255); kd=ImageDraw.Draw(k)
    for s in (0,1):
        for i in range(4): y=i*h/4; X=0 if s==0 else q.width; z=12 if s==0 else -12; kd.polygon([(X,y),(X+z,y+h/8),(X,y+h/4)],fill=0)
    q.putalpha(k); q=q.rotate(1.6,expand=True,resample=Image.BICUBIC); b=Image.new('RGBA',(q.width+60,q.height+60)); b.paste((0,0,0,255),(34,42),q.getchannel('A').point(lambda v:v*6//10)); b=b.filter(ImageFilter.GaussianBlur(11)); b.alpha_composite(q,(30,30)); return b
def lut(k):
    R=[]
    for c in ((1.012,.003),(1,0),(.988,.010)): R+=[int(255*min(1,(lambda x:x*.72+(x*x*(3-2*x))*.28)(min(1,(v/255)**(1/k)))*c[0]+c[1]*(1-v/255))) for v in range(256)]
    return R
def ambil(n,i):
    while i>0 and not os.path.exists(D+f'f_{n}_{i:04d}.jpg'): i-=1
    return Image.open(D+f'f_{n}_{i:04d}.jpg').convert('RGB')
def zum(im,cx,cy,z):
    w,h=im.size; 
    if z<=1.0005: return im if (w,h)==(W,H) else im.resize((W,H),Image.BICUBIC)
    cw,ch=w/z,h/z; x=min(max(0,cx*w-cw/2),w-cw); y=min(max(0,cy*h-ch/2),h-ch); return im.resize((W,H),Image.BICUBIC,box=(x,y,x+cw,y+ch))
hal=lambda x:(lambda u:u*u*(3-2*u))(min(1,max(0,x)))
def teks_tengah(im,y,t,f,w,al=1.):
    d=Image.new('RGBA',(W,f.size*2)); q=ImageDraw.Draw(d); q.text((W/2+2,f.size+3),t,font=f,fill=(0,0,0,170),anchor='mm'); q.text((W/2,f.size),t,font=f,fill=w+(255,),anchor='mm')
    if al<1: d.putalpha(d.getchannel('A').point(lambda v:int(v*al)))
    im.paste(d,(0,int(y-f.size)),d)
C={}
def awal(v):
    S,n=susun(v); vg=Image.new('L',(96,54))
    for y in range(54):
        for x in range(96): vg.putpixel((x,y),int(255*(1-.30*max(0,math.hypot((x/96-.5)*1.25,(y/54-.5)*1.15)-.40)**1.25)))
    lg=Image.open(KG+'aset/logo.png').convert('RGBA'); lg=lg.resize((1080,lg.height*1080//lg.width),Image.LANCZOS); ak=ambil(S[-1][0],S[-1][2]-1); ak=ImageEnhance.Brightness(zum(ak,.5,.5,1).filter(ImageFilter.GaussianBlur(16))).enhance(.34)
    C.update(S=S,n=n,V=Image.merge('RGB',[vg.resize((W,H),Image.BICUBIC)]*3),L={s[3]:lut(s[3]) for s in S},P={x[0]:pita(x[0],72 if len(x[0])<30 else 62) for s in S for x in s[5]},lg=lg,ak=ak)
def popbuka(s,k):   # kapan jendela pilihan terbuka: latar menggelap. dihitung sekali
    q=C.setdefault('buka',{})
    if s[0] not in q:
        q[s[0]]=s[1]; t0=None
        for i in range(s[1],s[2],2):
            if not os.path.exists(D+f'f_{s[0]}_{i:04d}.jpg'): continue
            a=np.asarray(ambil(s[0],i).resize((32,18)),float)[3:,26:].mean(); t0=t0 or a
            if a<t0*.62: q[s[0]]=i; break
    return q[s[0]]
def bingkai(n):
    if n<C['n']:
        s=[x for x in C['S'] if x[6]<=n][-1]; k=n-s[6]; nm,p,q=s[0],s[1],s[2]; i=p+k
        if nm=='MUNDUR':   # putar balik ke pilihan
            j=C['S'].index(s); a=C['S'][j-1]; i=int(a[2]-1-(k/23)**1.3*(a[2]-1-a[1])); im=zum(ambil(a[0],i),.5,.5,1).convert('L').convert('RGB'); px=np.asarray(im).copy(); r=np.random.default_rng(k)
            for _ in range(7): y=int(r.integers(0,H-60)); h=int(r.integers(8,60)); px[y:y+h]=np.roll(px[y:y+h],int(r.integers(-130,130)),1)
            im=Image.fromarray(px); d=ImageDraw.Draw(im)
            for x in (0,90): d.polygon([(W/2-20+x,H/2-70),(W/2-20+x,H/2+70),(W/2-110+x,H/2)],fill=(255,255,255))
            return im
        im=ambil(nm,i); z=s[4]
        if z: 
            if z[1]==.49: b=popbuka(s,k); e=hal((i-b)/11); im=zum(im,z[0],z[1],1+(z[3]-1)*e+.02*e*hal((i-b)/220))
            else: im=zum(im,z[0],z[1],z[2]+(z[3]-z[2])*hal(k/max(1,q-p)))
        else: im=zum(im,.5,.5,1)
        im=ImageChops.multiply(im.point(C['L'][s[3]]),C['V'])
        for (t,a,b,l) in s[5]:
            if a<0:
                if nm=='las0': a=(C.setdefault('tempel',tempel())-p)/FPS; b=a+b
                else: a=(q-p)/FPS+a; 
            g=k-a*FPS; o=min(b*FPS,q-p)-k
            if g<0 or o<=0: continue
            b_=C['P'][t]; e=1-(1-min(1,g/7))**3; x0=30 if l=='kiri' else (W-b_.width)//2; x=int(x0-(1-e)*(b_.width+x0+40))
            if o<5: x+=int((1-o/5)**2*(W+100))
            im.paste(b_,(x,{'kiri':int(H*.335),'atas':14,'bawah':int(H*.80),'las':int(H*.155),'las2':int(H*.60)}[l]),b_)
        if k<3 and n and s[3]!=1.05 and nm not in('pejabat',): im=Image.blend(im,Image.new('RGB',(W,H),(255,255,255)),.22*(1-k/3))
        if n<4: im=Image.blend(Image.new('RGB',(W,H)),im,(n+1)/5)
        return im
    c=n-C['n']; w=c/FPS; im=zum(C['ak'],.5,.5,1.02+w*.012).copy(); z=1+.9*(1-min(1,c/7))**2; lg=C['lg']; lg=lg.resize((int(lg.width*z),int(lg.height*z)),Image.BICUBIC) if z>1.002 else lg
    sx=int(16*math.sin(c*2.4)*max(0,1-c/12)); im.paste(lg,((W-lg.width)//2+sx,int(H*.36)-lg.height//2),lg); y=H*.70
    if w>.8:
        e=1-(1-min(1,(w-.8)/.25))**3; s='VERSI BETA'; f=fb(58); tw=int(f.getlength(s)); b=Image.new('RGBA',(tw+90,96),KUNING+(255,)); d=ImageDraw.Draw(b); d.rectangle((0,0,b.width,6),fill=HITAM); d.rectangle((0,90,b.width,96),fill=HITAM); d.text((b.width/2,49),s,font=f,fill=HITAM,anchor='mm'); b=b.rotate(2,expand=True,resample=Image.BICUBIC); im.paste(b,(int(-b.width+((W+b.width)/2)*e),int(y-b.height/2)),b)
    a2=min(1,max(0,(w-1.5)/.35)); a3=min(1,max(0,(w-2.3)/.35))
    if a2: teks_tengah(im,y+112,'GRATIS  \u2022  ANDROID  \u2022  DEWASA 18+',fb(46,'Inter-ExtraBold.otf'),(255,255,255),a2)
    if a3: teks_tengah(im,y+190,'Masih dalam tahap pengembangan. Link download ada di deskripsi.',fb(38,'Inter-Medium.otf'),(235,228,214),a3)
    if c<6: im=Image.blend(im,Image.new('RGB',(W,H),(255,255,255)),.9*(1-c/6))
    if KARTU-c<16: im=Image.blend(Image.new('RGB',(W,H)),im,(KARTU-c)/16)
    return im
def tempel():   # bingkai las pertama saat busurnya mati karena elektroda menempel
    t=[(i,np.asarray(Image.open(f).convert('L').resize((96,54))).mean()) for i in range(40,210) if os.path.exists(f:=D+f'f_las0_{i:04d}.jpg')]; m=np.median([x[1] for x in t]); return next((i for i,x in t if x<m*.75),130)
def ruas(q):
    v,a,b,o=q; awal(v); e=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','21','-maxrate','14M','-bufsize','28M','-pix_fmt','yuv420p','-threads','2',o],stdin=subprocess.PIPE)
    for n in range(a,b): e.stdin.write(bingkai(n).tobytes())
    e.stdin.close(); return e.wait()
# ---------------- suara
def pcm(f,ss=0,lama=None): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-ss',str(ss)]+(['-t',str(lama)] if lama else [])+['-i',f,'-vn','-f','f32le','-ac','2','-ar',str(sr),'-'],capture_output=True).stdout,'<f4').reshape(-1,2).astype(float)
BAR=60/140*4
def musik(n,mulai,lama):
    if n=='tegang': x=pcm(O+'musik.wav',28*BAR,2*BAR); k=int(.02*sr); x[-k:]*=np.linspace(1,0,k)[:,None]; x=np.tile(x,(int(lama/(2*BAR))+1,1))
    elif n in('kejar','geng'): x=pcm(O+'musik.wav',(16 if n=='kejar' else 20)*BAR,(12 if n=='kejar' else 8)*BAR); x=np.tile(x,(int(lama/(8*BAR))+1,1))
    else: x=pcm(KG+f'aset/radio/{n}.ogg',mulai,lama)
    return x[:int(lama*sr)]
def suara(v):
    a,K,M=V[v]; S,n=susun(v); R=rol(a); N=int((n+KARTU)/FPS*sr); E=np.zeros((N,2)); X=np.zeros((N,2)); G=pcm(D+f'f-{a}.avi')
    for (nm,p,q,_,_,_,m) in S:
        i=int(m/FPS*sr); L=int((q-p)/FPS*sr); f=int(.03*sr)
        if nm=='MUNDUR': j=[s for s in S if s[0]=='ancam'][0]; x=G[(R['ancam'][0]+2*j[1])*800:(R['ancam'][0]+2*j[2])*800][::-1]; x=x[::max(1,len(x)//L)][:L]*.5
        else: o=(R[nm][0]+2*p)*800; x=G[o:o+L+f]
        x=x.copy(); f=min(f,len(x)//3); x[:f]*=np.linspace(0,1,f)[:,None]; x[-f:]*=np.linspace(1,0,f)[:,None]; E[i:i+len(x)]+=x[:N-i]
    at=lambda s,akhir=False: (0 if s==0 else [(x[6]+(x[2]-x[1] if akhir else 0))/FPS for x in S if x[0]==s][-1 if akhir else 0])
    for (nm,ss,dr,sp,vol) in M:
        p,q=at(dr),at(sp,True); x=musik(nm,ss,q-p); k=int(.35*sr); x=x/max(.02,np.sqrt((x**2).mean()))*.11*vol; x[:k//4]*=np.linspace(0,1,k//4)[:,None]; x[-k:]*=np.linspace(1,0,k)[:,None]; i=int(p*sr); X[i:i+len(x)]+=x[:N-i]
    rms=np.sqrt((E**2).mean()); E*=min(6.,.085/max(rms,1e-4)); z=pcm(O+'musik.wav',30*BAR,4*BAR); z=z/max(.02,np.sqrt((z**2).mean()))*.12; i=int(n/FPS*sr); X[i:i+len(z)]+=z[:N-i]
    return E+X
def tulis(f,x):
    with wave.open(f,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
def lufs(f): e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; return float(re.findall(r'I: +(-?[\d.]+) LUFS',e)[-1]),float(re.findall(r'Peak: +(-?[\d.]+)',e)[-1])
def jadi(x,f):
    k=int(.6*sr); x[-k:]*=np.linspace(1,0,k)[:,None]; y=x*.5/max(.01,np.abs(x).max()); tulis(f,y)
    for _ in range(4): L,_p=lufs(f); y*=10**((-14-L)/20); a=np.abs(y); y=np.where(a>.58,np.sign(y)*(.58+.22*np.tanh((a-.58)/.22)),y); tulis(f,y)
    return lufs(f)
if __name__=='__main__':
    for v in (V if sys.argv[3]=='semua' else [x for x in V if x[0] in sys.argv[3]]):
        S,n=susun(v); T=n+KARTU
        if len(sys.argv)>4:
            awal(v); I=sorted({min(n-1,int(s[6]+f*(s[2]-s[1]))) for s in S for f in ((.12,.5,.93) if s[2]-s[1]>70 else (.5,))})+[n+40,n+130]; w,h=480,270; A=Image.new('RGB',(w*5,h*((len(I)+4)//5)))
            for j,i in enumerate(I): A.paste(bingkai(i).resize((w,h),Image.BICUBIC),(j%5*w,j//5*h))
            A.save(O+f'cek-{v}.jpg',quality=86); print(v,round(T/FPS,1),'detik',len(I)); continue
        b=[T*i//8 for i in range(9)]; Q=[(v,b[i],b[i+1],f'{O}r-{v}-{i}.mp4') for i in range(8)]
        with ProcessPoolExecutor(int(os.environ.get('KERJA','4'))) as e: assert not any(e.map(ruas,Q))
        L=jadi(suara(v),O+f's-{v}.wav'); open(O+f'r-{v}.txt','w').write(''.join(f"file '{q[3]}'\n" for q in Q))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',O+f'r-{v}.txt','-i',O+f's-{v}.wav','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','-shortest',O+f'TKP-Misi-{v}.mp4'],check=True); print(v,round(T/FPS,1),'detik',L,flush=True)
