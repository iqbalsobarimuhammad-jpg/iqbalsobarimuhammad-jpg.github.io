"""gabung.py <h|v> [cek] : susun adegan, warna, teks pita, kilat, kartu akhir -> gambar-<h|v>.mp4 (tanpa suara). cek = lembar gambar saja"""
import sys,os,subprocess,math
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops,ImageEnhance
M=sys.argv[1]; W,H=(1920,1080) if M=='h' else (1080,1920); S=os.getcwd()+'/'; GIM=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..',''); BAR=60/140*4; FPS=30; N=round(34*BAR*FPS)
F='/usr/share/fonts/opentype/inter/'; fb=lambda u,n='Inter-Black.otf':ImageFont.truetype(F+n,u)
# (birama mulai, selesai, adegan, bingkai pertama, terang, gamma)
A=[(0,2,'udara',10,1.04,1),(2,4,'motor',5,1.12,.92),(4,6,'ojek',5,1.04,1),(6,8,'pabrik',2,1.05,.95),(8,10,'laut',20,1.03,1),
 (10,10.25,'gaya0',1,1,1),(10.25,10.5,'gaya1',1,1,1),(10.5,10.75,'gaya2',1,1,1),(10.75,11,'gaya3',1,1,1),(11,11.5,'gaya4',0,1,1),(11.5,12,'gaya5',0,1,1),
 (12,14,'mobil',8,1.15,.85),(14,16,'badai',12,1.2,.8),(16,18,'kejar',32,1.05,.95),(18,19,'kejar_hud',2,1.03,1),(19,20,'blokade',54,1.05,.95),(20,21,'balap',63,1.15,.85),(21,22,'heli',24,1.15,.85),
 (22,23,'geng_hadap',7,1.25,.75),(23,25,'tawuran',122,1.25,.72),(25,26,'seruduk',33,1.05,.95),(26,27,'tembak',39,1.05,.95),(27,28,'tabrak',38,1.05,1),(28,30,'sampul',20,1.1,.88)]
# teks: mulai, selesai, baris (tegak memakai pemenggalan sendiri)
T=[(.35,1.9,'SATU KOTA INDUSTRI'),(2.1,3.9,'HIDUP BEBAS'),(4.1,5.9,'CARI DUIT HALAL? BISA'),(6.1,7.9,'DARI KAWASAN PABRIK...'),(8.1,9.9,'...SAMPAI LAUT ANYER'),(10.05,11.95,'JADI SIAPA AJA'),(12.1,13.9,'MODIF SESUKA HATI'),(14.1,15.75,'TAPI KOTA INI PUNYA SISI GELAP'),
 (16.1,17.9,'LIMA TINGKAT BURON'),(22.05,22.97,'DUA GENG'),(23.05,24.95,'SATU KOTA'),(25.05,26.95,'PILIH PIHAK...'),(27.05,27.97,'...ATAU NEKAT SENDIRI'),(28.3,29.85,'PILIHANNYA DI TANGAN KAMU')]
KUNING=(255,208,24); HITAM=(18,16,14)
def pita(t):
    baris=[t]
    if M=='v' and len(t)>15:
        k=t.split(' '); c=min(range(1,len(k)),key=lambda i:abs(len(' '.join(k[:i]))-len(' '.join(k[i:])))); baris=[' '.join(k[:c]),' '.join(k[c:])]
    u=78 if M=='h' else 84; hs=[]
    for j,b in enumerate(baris):
        f=fb(u); w=int(f.getlength(b)); p=u*2; h=int(u*1.55); q=Image.new('RGBA',(w+2*p,h),KUNING+(255,)); d=ImageDraw.Draw(q)
        for y in (0,h-7): d.rectangle((0,y,w+2*p,y+7),fill=HITAM+(255,))
        for x0 in (u*.35,w+p+u*.45):
            for i in range(3): x=x0+i*u*.42; d.polygon([(x+u*.28,h*.24),(x+u*.5,h*.24),(x+u*.22,h*.76),(x,h*.76)],fill=HITAM+(255,))
        d.text((p,h/2),b,font=f,fill=HITAM+(255,),anchor='lm')
        k=Image.new('L',q.size,255); kd=ImageDraw.Draw(k)
        for s in (0,1):   # ujung robek
            for i in range(4): y=i*h/4; X=0 if s==0 else q.width; z=12 if s==0 else -12; kd.polygon([(X,y),(X+z,y+h/8),(X,y+h/4)],fill=0)
        q.putalpha(k); q=q.rotate(2.6 if j==0 else -1.6,expand=True,resample=Image.BICUBIC); hs.append(q)
    hs=[q if M=='h' or q.width<=980 else q.resize((980,q.height*980//q.width),Image.LANCZOS) for q in hs]
    O=[]
    for j,q in enumerate(hs):
        b=Image.new('RGBA',(q.width+60,q.height+60)); m=q.getchannel('A').point(lambda v:v*6//10); b.paste((0,0,0,255),(34,42),m); b=b.filter(ImageFilter.GaussianBlur(11)); b.alpha_composite(q,(30,30)); O.append(b)
    return O
def lut(terang,gam):
    def s(v): x=min(1,(v/255)**gam*terang); x=x*.55+(x*x*(3-2*x))*.45; return x
    R=[int(255*min(1,s(v)*1.015+.004)) for v in range(256)]; G=[int(255*s(v)) for v in range(256)]; B=[int(255*min(1,s(v)*.985+.012*(1-v/255))) for v in range(256)]; return R+G+B
v=Image.new('L',(96,54 if M=='h' else 170)); 
for y in range(v.height):
    for x in range(v.width): r=math.hypot((x/v.width-.5)*1.25,(y/v.height-.5)*1.15); v.putpixel((x,y),int(255*(1-.55*max(0,r-.34)**1.25)))
V=Image.merge('RGB',[v.resize((W,H),Image.BICUBIC)]*3)
def ambil(n,i,b): 
    if M=='v' and n=='kejar_hud':   # layar permainan asli (mendatar) di atas latar buram
        j=i
        while j>0 and not os.path.exists(f'{S}h/f_{n}_{j:04d}.jpg'): j-=1
        a=Image.open(f'{S}h/f_{n}_{j:04d}.jpg').convert('RGB'); k=a.resize((96*4,54*4)).crop((130,0,252,216)).filter(ImageFilter.GaussianBlur(7)).resize((W,H),Image.BICUBIC); k=ImageEnhance.Brightness(k).enhance(.5)
        g=Image.new('RGB',(W,628),KUNING); g.paste(a.resize((1080,608),Image.LANCZOS),(0,10)); k.paste(g,(0,(H-628)//2)); return k
    while i>0 and not os.path.exists(f'{S}{M}/f_{n}_{i:04d}.jpg'): i-=1
    return Image.open(f'{S}{M}/f_{n}_{i:04d}.jpg').convert('RGB')
def perbesar(im,z,dx=0,dy=0):
    if z<=1.0005 and not dx and not dy: return im if im.size==(W,H) else im.resize((W,H),Image.BICUBIC)
    w,h=im.size; z=max(z,1+2*max(abs(dx)/W,abs(dy)/H)); cw,ch=w/z,h/z; x=(w-cw)/2+dx*w/W; y=(h-ch)/2+dy*h/H; return im.resize((W,H),Image.BICUBIC,box=(max(0,x),max(0,y),min(w,x+cw),min(h,y+ch)))
pop=lambda u:0 if u<=0 else 1 if u>=1 else 1+2.2*(u-1)**3+1.2*(u-1)**2
L={}; P={}
def awal():
    global LG,AK
    for a in A: L[a[2]]=lut(a[4],a[5])
    for t in T: P[t[2]]=pita(t[2])
    LG=Image.open(GIM+'aset/logo.png').convert('RGBA'); w=1080 if M=='h' else 940; LG=LG.resize((w,LG.height*w//LG.width),Image.LANCZOS)
    b=(Image.open(GIM+'aset/sampul.jpg').convert('RGB').resize((W,H)) if not os.path.exists(S+M+'/f_sampul_0020.jpg') else ambil('sampul',20+int(2*BAR*FPS)-1,0)).point(L['sampul']); AK=b.filter(ImageFilter.GaussianBlur(9)); AK=ImageEnhance.Brightness(AK).enhance(.42)
def teks_tengah(im,y,t,f,w,al=1.):
    d=Image.new('RGBA',(W,f.size*2)); q=ImageDraw.Draw(d); q.text((W/2+2,f.size+3),t,font=f,fill=(0,0,0,170),anchor='mm'); q.text((W/2,f.size),t,font=f,fill=w+(255,),anchor='mm')
    if al<1: d.putalpha(d.getchannel('A').point(lambda v:int(v*al)))
    im.paste(d,(0,int(y-f.size)),d)
def bingkai(n):
    t=(n+.01)/FPS/BAR; ket=t*4%1
    if t<30:
        a=[x for x in A if x[0]<=t<x[1]][0]; k=n-math.ceil(a[0]*BAR*FPS-.01); im=ambil(a[2],a[3]+k,0); z=1.0;dx=dy=0
        if 16<=t<28: z+=.022*math.exp(-ket*6)*(1 if int(t*4)%2==0 else .5)
        if 16<=t<28 and k<7 : dx=9*math.sin(k*2.6)*(1-k/7); dy=7*math.cos(k*3.1)*(1-k/7)
        for (nm,w0) in (('seruduk',45),('tabrak',52)):
            c=a[3]+k-w0
            if a[2]==nm and 0<=c<12: dx+=20*math.sin(c*2.3)*(1-c/12); dy+=16*math.cos(c*2.9)*(1-c/12); z+=.02
        if 10<=t<12: z+=.05*math.exp(-k/3)
        im=perbesar(im,z,dx,dy).point(L[a[2]]); im=ImageEnhance.Color(im).enhance(1.10); im=ImageChops.multiply(im,V)
        kl=0
        if k<5 and a[0] in (16,19,21,23,25,27): kl=.55*(1-k/5)
        if a[2]=='badai' and (t%1>.6): x=t%1-.6; kl=max(kl,.35*math.exp(-x*22)+(.28*math.exp(-(x-.07)*30) if x>.07 else 0))
        if a[2]=='tabrak' and 0<=a[3]+k-52<4: kl=.5
        if kl>.01: im=Image.blend(im,Image.new('RGB',(W,H),(255,255,255)),kl)
        for (p,q,s) in T:
            if p<=t<q:
                i=(t-p)*BAR*FPS; o=(q-t)*BAR*FPS
                for j,b in enumerate(P[s]):
                    e=1-(1-min(1,max(0,(i-j*2)/7)))**3; x0=70-30 if M=='h' else (W-b.width)//2; x=int(x0-(1-e)*(b.width+x0+40))
                    if o<5: x+=int((1-o/5)**2*(W+100)) 
                    y=int(H*.785) if M=='h' else int(H*.70+j*132)-(66 if len(P[s])>1 else 0)
                    im.paste(b,(x,y),b)
        if t<2:
            f=fb(30 if M=='h' else 32,'Inter-SemiBold.otf'); al=min(1,max(0,t/.25))*min(1,(2-t)/.2); d=Image.new('RGBA',(W,60)); ImageDraw.Draw(d).text((W-50 if M=='h' else W/2,30),'Direkam langsung dari game versi beta',font=f,fill=(255,255,255,int(220*al)),anchor='rm' if M=='h' else 'mm',stroke_width=2,stroke_fill=(0,0,0,int(120*al))); im.paste(d,(0,28 if M=='h' else 150),d)
        if t<.18: im=Image.blend(Image.new('RGB',(W,H)),im,t/.18)
        if 15.75<=t<16: im=Image.new('RGB',(W,H))
    else:
        w=(t-30)*BAR; im=perbesar(AK,1.02+w*.012).copy(); c=w*FPS
        u=pop(min(1,c/8)); z=1+.9*(1-min(1,c/7))**2; lg=LG.resize((int(LG.width*z),int(LG.height*z)),Image.BICUBIC) if z>1.002 else LG
        sx=int(16*math.sin(c*2.4)*max(0,1-c/12)); cy=int(H*(.36 if M=='h' else .34)); im.paste(lg,((W-lg.width)//2+sx,cy-lg.height//2),lg)
        k=1 if M=='h' else 1.0; y=H*(.70 if M=='h' else .56)
        if w>.8:
            e=1-(1-min(1,(w-.8)/.25))**3; s='VERSI BETA'; f=fb(58); tw=int(f.getlength(s)); b=Image.new('RGBA',(tw+90,96),KUNING+(255,)); d=ImageDraw.Draw(b); d.rectangle((0,0,b.width,6),fill=HITAM); d.rectangle((0,90,b.width,96),fill=HITAM); d.text((b.width/2,49),s,font=f,fill=HITAM,anchor='mm'); b=b.rotate(-2,expand=True,resample=Image.BICUBIC); im.paste(b,(int(-b.width+((W+b.width)/2)*e),int(y-b.height/2)),b)
        a2=min(1,max(0,(w-1.5)/.35)); 
        if a2: teks_tengah(im,y+112,'GRATIS  \u2022  ANDROID  \u2022  DEWASA 18+',fb(46 if M=='h' else 48,'Inter-ExtraBold.otf'),(255,255,255),a2)
        a3=min(1,max(0,(w-2.3)/.35))
        if a3 and M=='h': teks_tengah(im,y+190,'Masih dalam tahap pengembangan. Link download ada di deskripsi.',fb(38,'Inter-Medium.otf'),(235,228,214),a3)
        elif a3: teks_tengah(im,y+200,'Masih dalam tahap pengembangan.',fb(38,'Inter-Medium.otf'),(235,228,214),a3); teks_tengah(im,y+256,'Link download ada di deskripsi.',fb(38,'Inter-Medium.otf'),(235,228,214),a3)
        if c<6: im=Image.blend(im,Image.new('RGB',(W,H),(255,255,255)),.9*(1-c/6))
        s=N-n
        if s<16: im=Image.blend(Image.new('RGB',(W,H)),im,s/16)
    return im
def ruas(q):
    awal(); a,b,o=q; e=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-threads','2',o],stdin=subprocess.PIPE)
    for n in range(a,b): e.stdin.write(bingkai(n).tobytes())
    e.stdin.close(); return e.wait()
if __name__=='__main__':
    if len(sys.argv)>2:
        awal(); K=6 if M=='h' else 9; L_=[float(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else [i*.85+.6 for i in range(36)]; w=480 if M=='h' else 300; h=w*H//W; O=Image.new('RGB',(w*K,h*((len(L_)+K-1)//K)))
        for i,t in enumerate(L_): O.paste(bingkai(min(N-1,int(t*BAR*FPS))).resize((w,h),Image.BICUBIC),(i%K*w,i//K*h))
        O.save(S+f'cek-{M}.jpg',quality=88); sys.exit()
    b=[N*i//12 for i in range(13)]; Q=[(b[i],b[i+1],f'{S}ruas-{M}{i}.mp4') for i in range(12)]
    if len(sys.argv)==2 and os.environ.get('RUAS'): J=[int(x) for x in os.environ['RUAS'].split(',')]
    else: J=range(12)
    with ProcessPoolExecutor(int(os.environ.get('KERJA','4'))) as e: print(list(e.map(ruas,[Q[j] for j in J])))
    if len(J)<12: sys.exit()
    open(S+f'ruas-{M}.txt','w').write(''.join(f"file '{q[2]}'\n" for q in Q)); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',S+f'ruas-{M}.txt','-c','copy',S+f'gambar-{M}.mp4'],check=True); print(N)
