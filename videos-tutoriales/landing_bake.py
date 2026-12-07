# Hornea en las fotos el primer cuadro de cada pantalla, para que se vean
# antes de que cargue el JavaScript. Correr desde la raíz del repo nxtup.
import os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
SRC='Imagenes/web'; OUT='src/public/landing/s'; SCR='src/public/landing/s'
def save(im,name,width=None,q=78):
    im=im.convert('RGB')
    if width and im.width>width: im=im.resize((width,round(im.height*width/im.width)),Image.LANCZOS)
    p=f'{OUT}/{name}.webp'; im.save(p,'WEBP',quality=q,method=6); print(name,im.size,os.path.getsize(p)//1024,'KB')
def coeffs(dst,w,h):
    src=[(0,0),(w,0),(w,h),(0,h)]; A=[];B=[]
    for (x,y),(u,v) in zip(dst,src):
        A.append([x,y,1,0,0,0,-u*x,-u*y]); B.append(u)
        A.append([0,0,0,x,y,1,-v*x,-v*y]); B.append(v)
    return np.linalg.solve(np.array(A,float),np.array(B,float)).tolist()
def glass(img):
    w,h=img.size; yy,xx=np.mgrid[0:h,0:w].astype(float)
    a=np.deg2rad(115); d=(xx*np.sin(a)-yy*np.cos(a)); t=(d-d.min())/(d.max()-d.min())
    al=np.interp(t,[0,0.38,0.6,1],[0.10,0.02,0,0])
    arr=np.asarray(img.convert('RGB')).astype(float); arr=arr+(255-arr)*al[...,None]
    return Image.fromarray(arr.clip(0,255).astype('uint8'))
def mount(photo,screen_file,quad,radius=0,sw=None):
    sc=Image.open(screen_file).convert('RGB')
    if sw: sc=sc.resize((sw,round(sc.height*sw/sc.width)),Image.LANCZOS)
    w,h=sc.size; sc=glass(sc)
    m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rounded_rectangle([0,0,w-1,h-1],radius=radius,fill=255)
    c=coeffs(quad,w,h)
    warped=sc.transform(photo.size,Image.PERSPECTIVE,c,Image.BICUBIC)
    mask=m.transform(photo.size,Image.PERSPECTIVE,c,Image.BICUBIC)
    out=photo.convert('RGB').copy(); out.paste(warped,(0,0),mask); return out
def occ(im,quad):
    a=np.asarray(im.convert('RGB')).astype(int)
    m=Image.new('L',im.size,0); ImageDraw.Draw(m).polygon(quad,fill=255)
    inside=ndimage.binary_dilation(np.asarray(m)>0,iterations=4)
    mk=inside&(a.max(axis=2)>55); lab,n=ndimage.label(mk)
    sizes=ndimage.sum(mk,lab,range(1,n+1))
    keep=ndimage.binary_closing(np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>400]),iterations=2)
    al=Image.fromarray((keep*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
    o=im.convert('RGBA'); o.putalpha(al); return o
TV_H=[(910,87),(1382,88),(1382,330),(910,336)]
TV_V=[(232,108),(1062,109),(1054,551),(235,557)]
TV_P4=[(230,-32),(1059,-32),(1051,424),(233,433)]
TABLET_P2=[(327,875),(618,873),(636,1277),(329,1283)]
PHONE_P4=[(472,854),(656,854),(667,1285),(463,1289)]
PHONE_P5=[(751,889),(1022,888),(1026,1448),(754,1448)]
im=mount(Image.open(f'{SRC}/p3-fondo-h.png'),f'{SCR}/tv-1.webp',TV_H)
save(im,'p3-fondo-2304'); save(im,'p3-fondo-1280',width=1280)
im=mount(Image.open(f'{SRC}/p3-completa-v.png'),f'{SCR}/tv-1.webp',TV_V)
save(im,'p3-v-1080',width=1080); save(im,'p3-v-720',width=720)
src=Image.open(f'{SRC}/p2-puerta-completa.png'); hand=occ(src,TABLET_P2)
im=mount(src,f'{SCR}/kiosko.webp',TABLET_P2,radius=10); im=im.convert('RGBA'); im.alpha_composite(hand)
save(im,'p2-1080',width=1080); save(im,'p2-720',width=720)
im=mount(Image.open(f'{SRC}/p4-silla-completa.png'),f'{SCR}/tv-2.webp',TV_P4)
im=mount(im,f'{SCR}/barbero.webp',PHONE_P4,radius=44)
save(im,'p4-1080',width=1080); save(im,'p4-720',width=720)
im=mount(Image.open(f'{SRC}/p5-dueno-completa.png'),f'{SCR}/dueno.webp',PHONE_P5,radius=44)
save(im,'p5-1080',width=1080); save(im,'p5-720',width=720)
