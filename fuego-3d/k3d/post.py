import sys, numpy as np, imageio.v3 as iio, cv2
def post(p,o,seed=0):
    a=iio.imread(p)[...,:3]; a=a.astype(np.float32)/(65535 if a.dtype==np.uint16 else 255); H,W=a.shape[:2]
    l=a**2.2; q=cv2.resize(l,(W//4,H//4),interpolation=cv2.INTER_AREA); m=q.max(-1,keepdims=True); br=q*np.clip((m-.42)/.4,0,1)
    k=W/1080
    g=sum(w*cv2.GaussianBlur(br,(0,0),s*k/4) for s,w in((10,.12),(34,.11),(110,.15)))
    l=l+cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR)*np.array([1,.86,.66],np.float32)
    y,x=np.mgrid[0:H,0:W].astype(np.float32); d=((x/W-.5)/.62)**2+((y/H-.56)/.70)**2; l*= (1-.34*np.clip(d,0,1.4))[...,None]
    b=np.clip(l,0,1)**(1/2.2); r=np.random.RandomState(seed); n=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype(np.float32),(0,0),.6*max(k,.5)); b+=n[...,None]*.007
    cv2.imwrite(o,(np.clip(b,0,1)[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,98,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444] if o.endswith('.jpg') else [])
if __name__=='__main__':
    for p in sys.argv[2:]: post(p,sys.argv[1]+'/'+p.split('/')[-1])
