"""Cuts the four renders of render.sh into every icon file of the app, the site and Google Play."""
import sys, os
from PIL import Image, ImageDraw
import numpy as np
R=sys.argv[1]; I=sys.argv[2]; L=Image.LANCZOS
op=lambda n:Image.open(f'{I}/{n}.png')
sq,mk,bg=op('iconSq').convert('RGB'),op('iconMask').convert('RGB'),op('iconBg').convert('RGB')
fg,cut=op('iconFg').convert('RGBA'),op('iconCut').convert('RGBA')
def shrink(im,s):   # premultiplied, so transparent edges do not turn dark
    a=np.asarray(im).astype('f4'); a[...,:3]*=a[...,3:]/255
    ch=[Image.fromarray(a[...,i]).resize((s,s),L) for i in range(4)]; o=np.stack([np.asarray(c) for c in ch],-1); al=np.clip(o[...,3:],0,255)
    rgb=np.where(al>.5,o[...,:3]*255/np.maximum(al,.5),0); return Image.fromarray(np.clip(np.concatenate([rgb,al],-1)+.5,0,255).astype('u1'),'RGBA')
def cutout(im,kind):
    s=im.width*4; m=Image.new('L',(s,s),0); d=ImageDraw.Draw(m)
    d.ellipse((0,0,s-1,s-1),255) if kind=='round' else d.rounded_rectangle((0,0,s-1,s-1),s*.2,255)
    o=im.convert('RGBA'); o.putalpha(m.resize(im.size,L)); return o
sv=lambda im,p:im.save(os.path.join(R,p),optimize=True)
sv(sq.resize((512,512),L),'icon-512.png'); sv(sq.resize((192,192),L),'icon-192.png'); sv(mk.resize((512,512),L),'icon-maskable-512.png'); sv(sq.resize((512,512),L),'store/play-icon-512-v5.png')
full=bg.resize((864,864),L).convert('RGBA'); full.alpha_composite(fg); vis=full.convert('RGB').crop((144,144,720,720))
a=np.asarray(cut)[...,3]; mono=np.zeros((864,864,4),'u1'); mono[...,:3]=255; mono[...,3]=a; mono=Image.fromarray(mono,'RGBA')
for d,k in(('mdpi',1),('hdpi',1.5),('xhdpi',2),('xxhdpi',3),('xxxhdpi',4)):
    p=f'android-cap/app/src/main/res/mipmap-{d}/ic_launcher'; b,s=int(108*k),int(48*k)
    sv(bg.resize((b,b),L),p+'_background.png'); sv(shrink(fg,b),p+'_foreground.png'); sv(shrink(mono,b),p+'_monochrome.png')
    v=vis.resize((s,s),L); sv(cutout(v,'sq'),p+'.png'); sv(cutout(v,'round'),p+'_round.png')
