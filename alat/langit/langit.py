# Menyiapkan langit untuk map: python3 alat/langit/langit.py <berkas.hdr 8k> <folder keluar>
# Sumber: Poly Haven "Sunflowers (Pure Sky)" (Sergej Majboroda, Jarod Guest), CC0, https://polyhaven.com/a/sunflowers_puresky
# Hasil: langit-6k.webp dan langit-2k.webp (terang y/(1+y) dalam sRGB, tinggi sudut -4..90 derajat), langit.bin (256x64 RGBE untuk pantulan, tanpa cakram matahari).
# Matahari di foto ada di 43 derajat; tinggi sudut dipetakan ulang sampai jadi SUDUT, dan diputar ke arah MATAHARI di map.
import sys,os,zlib,numpy as np
from PIL import Image
SUDUT=33.0;AZ=np.degrees(np.arctan2(-.866,-.5)) # arah mendatar matahari (x utara, z timur)
def baca(f):
    b=open(f,'rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);_,h,_,w=b[i:j].split();h=int(h);w=int(w);p=j+1;d=np.frombuffer(b,np.uint8);o=np.empty((h,4,w),np.uint8)
    for y in range(h):
        p+=4
        for c in range(4):
            x=0;r=o[y,c]
            while x<w:
                n=b[p];p+=1
                if n>128:r[x:x+n-128]=b[p];p+=1;x+=n-128
                else:r[x:x+n]=d[p:p+n];p+=n;x+=n
    o=o.transpose(0,2,1).astype(np.float32);return (o[...,:3]+.5)*np.where(o[...,3:]>0,np.exp2(o[...,3:]-136),0)
def ambil(a,az,el): # derajat, bilinear
    h,w,_=a.shape;x=(az/360*w-.5)%w;y=np.clip((90-el)/180*h-.5,0,h-1.001);i=x.astype(int);j=y.astype(int);u=(x-i)[...,None];v=(y-j)[...,None];k=(i+1)%w
    return (a[j,i]*(1-u)+a[j,k]*u)*(1-v)+(a[j+1,i]*(1-u)+a[j+1,k]*u)*v
a=baca(sys.argv[1]);out=sys.argv[2];h,w,_=a.shape;L=a@np.array([.2126,.7152,.0722],np.float32);m=np.unravel_index(L.argmax(),L.shape);s0=90-(m[0]+.5)/h*180;a0=(m[1]+.5)/w*360;print('matahari di foto',s0,a0)
def el(e): # tinggi di map -> tinggi di foto
    t=np.clip(e/90,0,1);k=np.log(1-s0/90)/np.log(1-SUDUT/90);return np.where(e<0,e,90*(1-(1-t)**k))
def buat(W,H,e0,e1):
    e=el(e1-(np.arange(H)+.5)/H*(e1-e0));z=(np.arange(W)+.5)/W*360-180;E,Z=np.meshgrid(e,z,indexing='ij');n=max(1,min(2,round(w/W)) if W>300 else round(w/W));o=0
    for i in range(n):
        for j in range(n):o=o+ambil(a,Z-AZ+a0+((i+.5)/n-.5)*360/W,E+((j+.5)/n-.5)*(e1-e0)/H)
    return o/(n*n)
for nm,W in(('6k',6144),('2k',2048)):
    x=buat(W,round(W*94/360),-4,90);y=x/(1+x);y=np.where(y<=.0031308,y*12.92,1.055*np.maximum(y,1e-6)**(1/2.4)-.055);Image.fromarray((np.clip(y,0,1)*255+.5).astype(np.uint8)).save(f'{out}/langit-{nm}.webp',quality=90,method=6)
x=buat(256,64,0,90);e=90-(np.arange(64)+.5)/64*90;z=(np.arange(256)+.5)/256*360-180;E,Z=np.meshgrid(np.radians(e),np.radians(z),indexing='ij');r=lambda A,B:np.stack([np.cos(B)*np.cos(A),np.sin(B),np.sin(A)*np.cos(B)],-1)
c=r(Z,E)@r(np.radians(AZ),np.radians(SUDUT));dw=np.cos(E)*(np.pi/2/64)*(2*np.pi/256);S=x.copy();Y=x@np.array([.2126,.7152,.0722]);k=np.minimum(1,8/np.maximum(Y,1e-6));x=x*k[...,None]
print('E langit mendatar',(x*(np.sin(E)*dw)[...,None]).sum((0,1)),'E matahari tegak lurus',((S-x)*dw[...,None]).sum((0,1)))
for d in range(-180,180,30):
    q=ambil(a,np.linspace(d-10,d+10,40)[None]-AZ+a0,el(np.linspace(1,5,8))[:,None]+0*np.zeros((1,40)));print('cakrawala',d-round(AZ),q.mean((0,1)).round(3))
mx=x.max(-1);ex=np.ceil(np.log2(np.maximum(mx,1e-9)));b=np.concatenate([np.clip(x/np.exp2(ex)[...,None]*255+.5,0,255),(ex+128)[...,None]],-1).astype(np.uint8);open(f'{out}/langit.bin','wb').write(zlib.compress(b.tobytes(),9))
for f in('langit-6k.webp','langit-2k.webp','langit.bin'):print(f,os.path.getsize(f'{out}/{f}'))
