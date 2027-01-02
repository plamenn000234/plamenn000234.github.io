# White paper -> transparent. Body = everything inside the bold outline; the hatched shadow outside it keeps only its ink.
import os,sys
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as nd
F=ImageFilter
def L(b): return Image.fromarray(np.where(b,255,0).astype(np.uint8)).copy()
def flood(im):
    W,H=im.size; lab,_=nd.label(np.asarray(im)==255)
    at={lab[y,x] for x,y in [(0,0),(W-1,0),(0,H-1),(W-1,H-1),(W//2,0),(0,H//2),(W-1,H//2),(W//2,H-1)]}-{0}
    return np.isin(lab,list(at))
def body(m,bg):
    lab,n=nd.label((m>236)&~bg); area=np.bincount(lab.ravel()); big=np.isin(lab,1+np.flatnonzero(area[1:]>500)) if n else np.zeros_like(bg)
    tint=(m<=238)&(m>60); big|=nd.binary_dilation(nd.binary_erosion(tint,iterations=4),iterations=3)   # solid tint, pale or deep, is the object, not the shadow
    best=None
    for lim,k,g in [(120,5,2),(120,3,2),(150,3,2),(150,3,4),(170,3,4),(170,1,2),(200,1,2),(200,1,4)]:   # bold outline first, then more and more forgiving
        ink=L(m<lim); bold=np.asarray(ink.filter(F.MinFilter(k)).filter(F.MaxFilter(k+g)))>0
        b=~flood(L(~bold)); miss=(big&~b).sum()
        if miss<200: return b,(lim,k,g)
        if best is None or miss<best[0]: best=(miss,b)
    return best[1]|big,'patched %d'%best[0]
def tone(a):
    # bring the colours to the palette of the old set: one orange (#F98246 in the flat areas), everything else pale and muted
    mx=a.max(2); mn=a.min(2); c=mx-mn; r,g,b=a[...,0],a[...,1],a[...,2]; sat=c/np.maximum(mx,1); h=np.where(c>0,(g-b)/np.maximum(c,1)*60,0); warm=(mx==r)
    w=np.clip((sat-.50)/.16,0,1)*np.clip((c-55)/40,0,1)*warm*(h>2)*(h<44); w=nd.gaussian_filter(w,1.2)[...,None]
    l=(a@np.array((.3,.59,.11)))[...,None]; O=np.array((254,140,76.)); lo=(O@np.array((.3,.59,.11)))
    k=l/lo*1.12; org=np.where(k<1,O*k,O+(255-O)*np.clip((k-1)/.95,0,1))
    calm=l+(a-l)*np.where(sat[...,None]>.22,.42,.85)
    calm=255*np.clip((calm-38)/(246-38),0,1)**1.12       # the old set has solid blacks and clean paper
    return (org*w+calm*(1-w)).clip(0,255).astype(np.float32)
def cut(src,out,size=192,fill=170):
    im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(np.float32); m=a.min(2)
    p=m>236; bg=flood(L(p)); far=nd.binary_dilation(flood(L(nd.binary_erosion(p,iterations=3,border_value=1))),iterations=4)
    leak=nd.binary_dilation(nd.binary_erosion(bg&~far,iterations=5),iterations=9); bg&=~leak; hole=os.environ.get('HOLE')
    if hole:                                          # paper seen through a handle: a point inside it, in parts of the width and height
        H,W=m.shape; hl=np.zeros_like(bg)
        for q in hole.split(';'):
            x,y=[float(v) for v in q.split(',')]; lab,_=nd.label(m>240); v=lab[int(y*H),int(x*W)]; hl|=(lab==v)&(v>0)
        hl=nd.binary_dilation(hl,iterations=2); bg|=hl
    else: hl=None
    if os.environ.get('SEE'):                         # paper seen between shelves or through handles: every closed patch of pure white larger than this many pixels
        lab,n=nd.label(nd.binary_erosion(a.min(2)>=245,iterations=1)); area=np.bincount(lab.ravel()); ok=1+np.flatnonzero(area[1:]>int(os.environ['SEE'])); hl=nd.binary_dilation(np.isin(lab,ok),iterations=3)|(hl if hl is not None else False); bg|=hl
    # cream that the paper flooded through a gap in a thin outline
    b,how=body(m,bg); print(src.split("/")[-1],how)
    if os.environ.get('BODY'):                        # an open or hatched thing the outline search missed (a hand, a ball of twine): rough polygons, parts of width and height
        from PIL import ImageDraw
        I=L(np.zeros_like(bg)); d=ImageDraw.Draw(I)
        for q in os.environ['BODY'].split(';'): d.polygon([(float(x)*m.shape[1],float(y)*m.shape[0]) for x,y in (v.split(',') for v in q.split())],fill=255)
        I=np.asarray(I)>0; b|=I&~(bg&(m>236)); bg&=~(I&(m<=236))
    b=np.asarray(L(b).filter(F.MedianFilter(5)))>0
    if hl is not None: b&=~hl
    if os.environ.get('NOSTEAM'): a[:np.nonzero(b.any(1))[0][0]+int(os.environ['NOSTEAM'])][~b[:np.nonzero(b.any(1))[0][0]+int(os.environ['NOSTEAM'])]]=255; m=a.min(2)   # thin steam breaks into specks on the dark theme
    soft=np.asarray(L(b&~bg).filter(F.GaussianBlur(1.2))).astype(np.float32)/255
    inkA=np.clip((235-m)/200,0,1)                     # outside: alpha is the darkness of the ink
    A=np.where(b&~bg,np.maximum(soft,inkA),inkA*(~b|bg))
    a=tone(a)
    rgb=np.where(A[...,None]>.02,(a-255*(1-A[...,None]))/np.maximum(A[...,None],.02),255); rgb=np.clip(rgb,0,255)
    o=Image.fromarray(np.dstack([rgb,A*255]).round().astype(np.uint8),'RGBA'); B=Image.fromarray(((b&~bg)*255).astype(np.uint8)); box=L(A>.3).filter(F.MedianFilter(5)).getbbox(); o=o.crop(box); B=B.crop(box)
    k=min(fill/o.width,.87*fill/o.height); o=o.resize((round(o.width*k),round(o.height*k)),Image.LANCZOS)
    c=Image.new('RGBA',(size,size),(0,0,0,0)); at=((size-o.width)//2,(size-o.height)//2); c.paste(o,at)
    # a dark object (iron pan) gets a thin pale rim, unseen on light paper, so that it does not sink into the dark theme
    S=4 if size<300 else 2; q=Image.new('L',(size,size),0); q.paste(B.resize(o.size,Image.LANCZOS),at); Q=np.asarray(q.resize((size*S,size*S),Image.BICUBIC))>128
    w=size/192; d=nd.distance_transform_edt(~Q)/S/w; rim=np.asarray(Image.fromarray((np.clip(1.7-d,0,1)*255).astype(np.uint8)).resize((size,size),Image.BOX))/255.
    p=np.asarray(c).astype(float); al=p[...,3]/255; bd=np.asarray(q)/255.; lum=p[...,:3].mean(-1); num=nd.gaussian_filter(lum*bd,4*w); den=nd.gaussian_filter(bd,4*w)+1e-3
    R=rim*np.clip((105-num/den)/40,0,1)*(1-bd); o2=al+R*(1-al); col=(p[...,:3]*al[...,None]+np.array((228,232,236))*(R*(1-al))[...,None])/np.maximum(o2,1e-4)[...,None]
    c=Image.fromarray(np.dstack([col,o2*255]).round().clip(0,255).astype(np.uint8),'RGBA')
    c.save(out,quality=90,method=4) if out.endswith('webp') else c.save(out)
if __name__=='__main__': cut(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 192,int(sys.argv[4]) if len(sys.argv)>4 else 170)
