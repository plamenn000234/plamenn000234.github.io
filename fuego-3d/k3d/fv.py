"""Fuego as a voxel flame: heat and density computed lick by lick (numpy -> OpenVDB -> Cycles volume)"""
import sys,os,glob,bpy,math,numpy as np
import site; sys.path+=[g for q in site.getsitepackages() for g in glob.glob(q+'/bpy/*/python/lib/python3*/site-packages')]
import openvdb as vdb
from scipy.ndimage import zoom,map_coordinates,gaussian_filter
from f2 import *
def noise(shape,cells,seed,oct=1,t=0):
    r=np.random.RandomState(seed); out=np.zeros(shape,np.float32); a=1
    for k in range(oct):
        c=[max(2,int(q*2**k)) for q in cells]; g=r.normal(0,1,[q+3 for q in c]).astype(np.float32)
        ix=[np.linspace(1,c[i]+.99,shape[i]) for i in range(3)]
        out+=a*map_coordinates(g,np.meshgrid(*ix,indexing='ij'),order=3,mode='nearest',prefilter=False).astype(np.float32); a*=.55
    return out/out.std()
def sst(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
def grids(kind,res=.01):
    xs=np.arange(-.72,.78,res,dtype=np.float32); ys=np.arange(-.58,.60,res,dtype=np.float32); zs=np.arange(-.10,1.90,res,dtype=np.float32)
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij'); sh=X.shape; X0,Y0,Z0_=X,Y,Z
    if kind=='fire':
        up=sst(.35,1.2,Z); a=.012+.030*up
        n1=noise(sh,(5,4,5),1,2); n2=noise(sh,(5,4,5),2,2); n3=noise(sh,(12,9,10),3,1); n4=noise(sh,(12,9,10),4,1)
        X=X+a*n1+.35*a*n3; Y=Y+a*n2+.35*a*n4; Z=Z+.6*a*n3
    D=body_sdf(X,Y,Z,BODY,0,.88); heat=np.clip(-D/.36,0,1)**.8; 
    for nm,P in LICKS.items():
        S=cr(P,34 if nm=='main' else 22); T=np.full(sh,9,np.float32); H=np.zeros(sh,np.float32); n=len(S)-1
        lo=S[:,:3].min(0)-P[0,3]-.16; hi=S[:,:3].max(0)+P[0,3]+.16
        sl=tuple(slice(*np.searchsorted(q,[l,h])) for q,l,h in zip((xs,ys,zs),lo,hi)); x,y,z=X[sl],Y[sl],Z[sl]; T=np.full(x.shape,9,np.float32); h=np.zeros(x.shape,np.float32)
        for i,(a,b) in enumerate(zip(S[:-1],S[1:])):
            d=(b-a)[:3]; q=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/float(d@d),0,1); r=a[3]+(b[3]-a[3])*q
            dd=np.sqrt((x-a[0]-d[0]*q)**2+((y-a[1]-d[1]*q)/.92)**2+(z-a[2]-d[2]*q)**2)-r
            m=dd<T; T=np.where(m,dd,T).astype(np.float32); h=np.where(m,np.clip(-dd/(r+.012),0,1)*(1-.45*(i+q)/n),h).astype(np.float32)
        D[sl]=smin(D[sl],T,.035); heat[sl]=np.maximum(heat[sl],h*.78)
    C,o2=field_like(CORE,CBODY,X,np.maximum(Y,-.13) if kind=='gas' else Y,Z,xs,ys,zs); 
    fr=sst(.10,-.30,Y)       # pale face lives at the front
    c1=sst(.03,-.05,C); c2=sst(-.05,-.17,C)
    dens=sst(.0,-.026,D)
    if kind=='gas':
        n1=noise(sh,(5,4,2),11,1); n2=noise(sh,(4,4,2),12,1); w=noise(sh,(9,8,2.2),13,1) # slow silk bands that follow the licks
        band=np.exp(-(w/.33)**2); heat=(.66*heat*sst(1.8,.5,Z)+.24*heat)*(1+.12*n1)+.13*band*np.clip(heat*4,0,1)*sst(1.7,.6,Z); heat=heat*(1-c1)+c1*np.maximum(heat,.62+.05*band)+c2*.20
    else:
        q=(X*0+.0); wx=.05*noise(sh,(4,4,3),21,2)*sst(.2,1.,Z)
        def strands(cx,cz,seed):   # ridged noise stretched along the rise = filaments
            g=noise(sh,(cx,cx*.8,cz),seed,2); return np.exp(-(g/.30)**2)
        s1=strands(9,3.2,7); s2=strands(20,6,8); s3=strands(38,11,9); f=.50*s1+.32*s2+.22*s3
        edge=D+.036*(.42-f)*sst(.15,.8,Z)+.012*(.4-s2)
        dens=sst(.0,-.045,edge)*(.35+1.25*f); dens*=sst(1.95,1.15,Z)*.5+.5
        heat=heat*(.42+.50*f)+.10*f*np.clip(heat*5,0,1); heat=heat*(1-.55*c1)+c1*(.30+.22*f)+c2*.20
    fz=sst(.20,.0,Z)          # blue foot, thin gas
    dens=dens*(1-.72*sst(.13,.0,Z))
    return dict(density=dens.astype(np.float32),heat=np.clip(heat,0,1.2).astype(np.float32)),D,np.array([xs[0],ys[0],zs[0]]),res
def field_like(licks,body,X,Y,Z,xs,ys,zs):
    F=body_sdf(X,Y,Z,body,-.10,.80)
    for nm,P in licks.items():
        for a,b in zip(*(lambda S:(S[:-1],S[1:]))(cr(P,16).astype(np.float32))):
            d=(b-a)[:3]; lo=np.minimum(a,b)[:3]-a[3]-.08; hi=np.maximum(a,b)[:3]+a[3]+.08; sl=tuple(slice(*np.searchsorted(q,[l,h])) for q,l,h in zip((xs,ys,zs),lo,hi)); x,y,z=X[sl],Y[sl],Z[sl]
            q=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/float(d@d),0,1); T=np.sqrt((x-a[0]-d[0]*q)**2+(y-a[1]-d[1]*q)**2+(z-a[2]-d[2]*q)**2)-(a[3]+(b[3]-a[3])*q); F[sl]=np.minimum(F[sl],T)
    return gaussian_filter(F,2),None
def volume_object(kind,G,o,res,dens,cols,stren):
    os.makedirs('/tmp/w/vdb',exist_ok=True); p=f'/tmp/w/vdb/{kind}-{os.getpid()}.vdb'; gs=[]
    for n,a in G.items():
        g=vdb.FloatGrid(); g.copyFromArray(a,tolerance=1e-4); g.name=n; g.gridClass=vdb.GridClass.FOG_VOLUME; T=vdb.createLinearTransform(voxelSize=res); T.postTranslate(tuple(map(float,o))); g.transform=T; gs.append(g)
    vdb.write(p,grids=gs); v=bpy.data.volumes.new(kind); v.filepath=p; ob=bpy.data.objects.new(kind,v); bpy.context.collection.objects.link(ob); ob.visible_shadow=False; ob.visible_diffuse=False
    m,N,K,out=nodes(kind); at=N.new('ShaderNodeAttribute'); at.attribute_name='density'; ah=N.new('ShaderNodeAttribute'); ah.attribute_name='heat'; P_,s=objz(N,K)
    c=ramp(N,K,ah.outputs['Fac'],cols,'LINEAR'); b=mr(N,K,s[2],.02,.20,.9,0); mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(b,mx.inputs[0]); K.new(c,mx.inputs[6]); mx.inputs[7].default_value=srgb('#4a8dff')
    # rosy cheeks
    ck=None
    for sx in(-1,1):
        vd=N.new('ShaderNodeVectorMath'); vd.operation='DISTANCE'; K.new(P_,vd.inputs[0]); vd.inputs[1].default_value=(sx*.30+.005,-.33,.40); q=mr(N,K,vd.outputs['Value'],.0,.13,.75,0); ck=q if ck is None else mth(N,K,'ADD',ck,q)
    mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; K.new(ck,mc.inputs[0]); K.new(mx.outputs[2],mc.inputs[6]); mc.inputs[7].default_value=srgb('#ff5a3c')
    em=N.new('ShaderNodeEmission'); ab=N.new('ShaderNodeVolumeAbsorption'); ad=N.new('ShaderNodeAddShader'); d=mth(N,K,'MULTIPLY',at.outputs['Fac'],dens); st=mr(N,K,ah.outputs['Fac'],.0,.9,*stren)
    K.new(mc.outputs[2],em.inputs[0]); K.new(mth(N,K,'MULTIPLY',d,st),em.inputs[1]); ab.inputs[0].default_value=(0,0,0,1); K.new(d,ab.inputs[1]); K.new(em.outputs[0],ad.inputs[0]); K.new(ab.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],out.inputs[1]); v.materials.append(m); return ob
GAS=[(0,'#c92a04'),(.12,'#ec4806'),(.28,'#ff6d10'),(.46,'#ff9a30'),(.62,'#ffc066'),(.80,'#ffdfa6'),(1,'#fff0d2')]
FIRE=[(0,'#8c1500'),(.10,'#d63202'),(.24,'#ff5a08'),(.42,'#ff8a1e'),(.60,'#ffb53e'),(.80,'#ffd884'),(1,'#ffefc4')]
def build_v(kind,loc=(0,0,Z0),res=.01):
    G,D,o,r=grids(kind,res); ob=volume_object(kind,G,o,r,*((24,GAS,(.95,1.5)) if kind=='gas' else (24,FIRE,(.95,2.3)))); objs=[ob]
    if kind=='fire': D,o,r=(lambda q:(q[0],q[1],res))(field(LICKS,BODY,res))
    objs+=eyes((D,o,r)); e=bpy.data.objects.new('fuegov',None); bpy.context.collection.objects.link(e)
    for q in objs: q.parent=e
    e.location=loc; return e,objs
