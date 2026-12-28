"""Fuego 3D, approved model "cartoon flame" (28.12): voxel body + drawn-style eyes, animated by pose(t,ps)."""
from fv import *
import fv, time
MOT=dict(main=(.075,5.0,0.),r1=(.050,6.2,2.1),r2=(.050,6.8,3.4),l1=(.045,6.5,4.6),fl=(.022,7.5,2.7),fr=(.022,7.2,4.0),b1=(.05,5.6,5.2),b2=(.05,6.1,.7))
def lnoise(sh,cells,seed,t=0,speed=0,q=4):
    """smooth noise that climbs: periodic lattice sampled at an offset, computed coarse and upsampled"""
    r=np.random.RandomState(seed); nz=24; g=r.normal(0,1,(int(cells[0])+4,int(cells[1])+4,nz)).astype(np.float32)
    c=[n//q+2 for n in sh]; ix=[np.arange(c[i])*q/sh[i]*cells[i]+(1 if i<2 else -t*speed) for i in range(3)]
    a=map_coordinates(g,np.meshgrid(*ix,indexing='ij'),order=3,mode='grid-wrap').astype(np.float32)
    for ax in range(3):   # linear upsample axis by axis
        n=sh[ax]; x=np.arange(n)/q; i=x.astype(int); f=(x-i).astype(np.float32).reshape([-1 if k==ax else 1 for k in range(3)]); a=np.take(a,i,ax)*(1-f)+np.take(a,i+1,ax)*f
    return a/.55
def lick(P,nm,t,en,n):
    S=cr(P,n); u=np.linspace(0,1,n); am,sp,ph=MOT[nm]; w=am*en*u**1.5
    S=S.copy(); S[:,:3]=S[0,:3]+(S[:,:3]-S[0,:3])*np.array([1,1,1+en*(.075*math.sin(sp*.73*t+ph*1.9)+.045*math.sin(sp*1.63*t+ph))])
    S[:,0]+=w*(np.sin(sp*t-3.0*u+ph)+.40*np.sin(1.83*sp*t-5.2*u+2.3*ph)); S[:,1]+=.6*w*np.sin(sp*.81*t-2.6*u+1.7*ph); return S
def grid(t,ps,res):
    en=ps.get('en',1.); lean=ps.get('lean',0.); xs=np.arange(-.80,.92,res,dtype=np.float32); ys=np.arange(-.56,.58,res,dtype=np.float32); zs=np.arange(-.08,2.12,res,dtype=np.float32)
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij',sparse=False); sh=X.shape; X=X-lean*np.maximum(Z,0)**1.5
    xo=[lean*max(q,0)**1.5 for q in(0,1)]
    D=body_sdf(X,Y,Z,BODY,0,.88); heat=np.clip(-D/.36,0,1)**.8
    def add(S,k,amp,taper=.45):
        S=np.asarray(S,np.float32); n=len(S)-1; lo=S[:,:3].min(0)-S[:,3].max()-.12; hi=S[:,:3].max(0)+S[:,3].max()+.12; sx=[lean*max(q,0)**1.5 for q in(lo[2],hi[2])]; lo[0]+=min(sx);hi[0]+=max(sx)
        sl=tuple(slice(*np.searchsorted(q,[l,h])) for q,l,h in zip((xs,ys,zs),lo,hi)); x,y,z=X[sl],Y[sl],Z[sl]; T=np.full(x.shape,9,np.float32); h=np.zeros(x.shape,np.float32)
        for i,(a,b) in enumerate(zip(S[:-1],S[1:])):
            d=(b-a)[:3]; q=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/max(1e-9,float(d@d)),0,1); r=a[3]+(b[3]-a[3])*q
            dd=np.sqrt((x-a[0]-d[0]*q)**2+((y-a[1]-d[1]*q)/.92)**2+(z-a[2]-d[2]*q)**2)-r; m=dd<T; T=np.where(m,dd,T).astype(np.float32); h=np.where(m,np.clip(-dd/(r+.012),0,1)*(1-taper*(i+q)/n),h).astype(np.float32)
        D[sl]=smin(D[sl],T,k) if k else np.minimum(D[sl],T); heat[sl]=np.maximum(heat[sl],h*amp)
    tips={}
    for nm,P in LICKS.items(): S=lick(P,nm,t,en,26 if nm=='main' else 16); tips[nm]=S[-1]; add(S,.035,.78)
    for i,(nm,rate) in enumerate((('main',.92),('r2',.71),('main',.92),('l1',.63))):     # licks that let go and burn out
        u=(t*rate+[0,.35,.5,.8][i])%1; q=(.052 if nm=='main' else .034)*math.sin(math.pi*u)**.7*(1-.45*u)*min(1.3,max(0,(en-.45)*1.8))
        if q<.010: continue
        t0=t-u/rate; b=lick(LICKS[nm],nm,t0,en,12)[-1]; c=np.array([b[0]+.10*u+.03*math.sin(9*u+i),b[1],b[2]-.02+.42*u]); L=q*4.2; v=np.linspace(0,1,9)
        S=np.stack([c[0]+L*.35*v+.018*np.sin(5*v+8*t),c[1]+0*v,c[2]+L*v,q*np.interp(v,[0,.12,.3,1],[.35,.9,1,0])],-1); add(S,0,.5,.6)
    D=D-(.0065*en*sst(.45,.95,Z)*(np.sin(10*Z-8.5*t+4*X+2*Y)+.6*np.sin(17*Z-12*t+5*Y-6*X))).astype(np.float32)
    C,_=field_like(CORE,CBODY,X-.02*en*np.sin(3.1*t-3*Z)*sst(.7,1.2,Z),np.maximum(Y,-.13),Z*(1+.03*en*math.sin(3.7*t)*0),xs,ys,zs) if not lean else core_lean(X,Y,Z,xs,ys,zs,t,en,lean)
    c1=sst(.03,-.05,C); c2=sst(-.05,-.17,C); dens=sst(.0,-.019,D)
    n1=lnoise(sh,(6,5,2.4),11,t,2.0); w=lnoise(sh,(9,7,2.6),13,t,2.6); band=np.exp(-(w/.33)**2)
    heat=(.66*heat*sst(1.9,.5,Z)+.24*heat)*(1+.12*n1)+.13*band*np.clip(heat*4,0,1)*sst(1.7,.6,Z); heat=heat*(1-c1)+c1*np.maximum(heat,.62+.05*band)+c2*.20
    dens=dens*(1-.72*sst(.13,.0,Z)); return dict(density=dens.astype(np.float32),heat=np.clip(heat+ps.get('hot',0),0,1.2).astype(np.float32)),(D,np.array([xs[0],ys[0],zs[0]]),res)
def core_lean(X,Y,Z,xs,ys,zs,t,en,lean):
    # inner flame: boxes are taken in straight space, so give it room for the lean
    F=body_sdf(X,np.maximum(Y,-.13),Z,CBODY,-.10,.80); Yc=np.maximum(Y,-.13); xx=X-.02*en*np.sin(3.1*t-3*Z)*sst(.7,1.2,Z)
    for nm,P in CORE.items():
        S=cr(P,12).astype(np.float32); z0,z1=S[:,2].min()-.35,S[:,2].max()+.05; k=slice(*np.searchsorted(zs,[z0,z1])); x,y,z=xx[:,:,k],Yc[:,:,k],Z[:,:,k]; T=np.full(x.shape,9,np.float32)
        for a,b in zip(S[:-1],S[1:]):
            d=(b-a)[:3]; q=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/float(d@d),0,1); T=np.minimum(T,np.sqrt((x-a[0]-d[0]*q)**2+(y-a[1]-d[1]*q)**2+(z-a[2]-d[2]*q)**2)-(a[3]+(b[3]-a[3])*q))
        F[:,:,k]=np.minimum(F[:,:,k],T)
    return gaussian_filter(F,2),None
def eye_material(sx):
    """Unit sphere, front = -y. Pupil, catch lights, lids and lash are drawn in the eye's own x,z: above the lid the eye is simply not there."""
    m,N,K,ou=nodes('eye%d'%sx); p,s=objz(N,K); x=mth(N,K,'MULTIPLY',s[0],sx); z=s[2]; V={}
    for n in('lid','tilt','low','lx','lz','glow'): q=N.new('ShaderNodeValue'); q.name=n; V[n]=q.outputs[0]
    x2=mth(N,K,'MULTIPLY',x,x)
    top=mth(N,K,'ADD',mth(N,K,'SUBTRACT',V['lid'],mth(N,K,'MULTIPLY',x2,mth(N,K,'MULTIPLY_ADD',mth(N,K,'ABSOLUTE',V['lid']),.16,.15))),mth(N,K,'MULTIPLY',x,V['tilt']))
    bot=mth(N,K,'SUBTRACT',V['low'],mth(N,K,'MULTIPLY',x2,mth(N,K,'MULTIPLY_ADD',V['low'],.55,.60)))
    dt=mth(N,K,'SUBTRACT',top,z); db=mth(N,K,'SUBTRACT',z,bot)            # >0 inside
    vis=mth(N,K,'MULTIPLY',mr(N,K,dt,-.02,.02,0,1),mr(N,K,db,-.02,.02,0,1))
    ge=N.new('ShaderNodeNewGeometry'); vis=mth(N,K,'MULTIPLY',vis,ge.outputs['Backfacing'])   # mesh faces point inwards: keep the near shell only
    lash=mr(N,K,dt,.10,.14,1,0); lash=mth(N,K,'MULTIPLY',lash,mr(N,K,V['lid'],.92,1.05,1,0))
    c=ramp(N,K,mr(N,K,z,-1,1,0,1,False),[(0,'#8a4a26'),(.22,'#52291a'),(.55,'#20110d'),(1,'#0d0807')])
    def disc(cx,cz,rx,rz): 
        a=mth(N,K,'DIVIDE',mth(N,K,'SUBTRACT',s[0],cx),rx); b=mth(N,K,'DIVIDE',mth(N,K,'SUBTRACT',z,cz),rz); return mr(N,K,mth(N,K,'ADD',mth(N,K,'MULTIPLY',a,a),mth(N,K,'MULTIPLY',b,b)),.80,1.15,1,0)
    h=mth(N,K,'MAXIMUM',disc(mth(N,K,'ADD',V['lx'],-.32),mth(N,K,'ADD',V['lz'],.42),.27,.24),disc(mth(N,K,'ADD',V['lx'],.36),mth(N,K,'ADD',V['lz'],-.52),.11,.095)); h=mth(N,K,'MULTIPLY',mth(N,K,'MULTIPLY',h,mth(N,K,'SUBTRACT',1,lash)),mr(N,K,V['lid'],-.22,.10,0,1))
    b=N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value=.18; b.inputs['Coat Weight'].default_value=.6; b.inputs['Coat Roughness'].default_value=.06; b.inputs['Specular IOR Level'].default_value=.25
    mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; K.new(lash,mx.inputs[0]); K.new(c,mx.inputs[6]); mx.inputs[7].default_value=srgb('#1c0c07'); mh=N.new('ShaderNodeMix'); mh.data_type='RGBA'; K.new(h,mh.inputs[0]); K.new(mx.outputs[2],mh.inputs[6]); mh.inputs[7].default_value=srgb('#fffaf0')
    K.new(mh.outputs[2],b.inputs['Base Color']); K.new(mh.outputs[2],b.inputs['Emission Color']); K.new(mth(N,K,'MULTIPLY_ADD',h,1.1,.55),b.inputs['Emission Strength'])
    tr=N.new('ShaderNodeBsdfTransparent'); ms=N.new('ShaderNodeMixShader'); K.new(vis,ms.inputs[0]); K.new(tr.outputs[0],ms.inputs[1]); K.new(b.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],ou.inputs[0]); return m
class Fuego3:
    def __init__(s,res=.009,loc=(0,0,.265)):
        s.res=res; s.root=bpy.data.objects.new('fuego3',None); bpy.context.collection.objects.link(s.root); s.root.location=loc; s.vol=None; s.eyes=[]; s.n=0
        for sx in(-1,1):
            v,f=f3.Fuego.ell(None,(0,0,0),(1,1,1),n=48); e=put('eye%d'%sx,v,f,eye_material(sx)); e.parent=s.root; s.eyes.append(e)
    def pose(s,t,ps):
        G,(F,o,res)=grid(t,ps,s.res); old=getattr(s,'path',None)
        if s.vol is None: s.vol=volume_object('gas',G,o,res,24,GAS,(.95,1.5)); s.vol.parent=s.root; s.path=s.vol.data.filepath; s.st=[n for n in s.vol.data.materials[0].node_tree.nodes if n.type=='MAP_RANGE'][-1]
        else:
            s.n+=1; p=f'/tmp/w/vdb/gas-{os.getpid()}-{s.n}.vdb'; gs=[]
            for n,a in G.items(): g=vdb.FloatGrid(); g.copyFromArray(a,tolerance=1e-4); g.name=n; g.gridClass=vdb.GridClass.FOG_VOLUME; T=vdb.createLinearTransform(voxelSize=res); T.postTranslate(tuple(map(float,o))); g.transform=T; gs.append(g)
            vdb.write(p,grids=gs); s.vol.data.filepath=p; os.remove(s.path); s.path=p
        gl=ps.get('glow',1.); s.st.inputs[3].default_value=.95*gl; s.st.inputs[4].default_value=1.5*gl
        k=ps.get('s',1.); sq=ps.get('sq',0.); s.root.scale=(k*(1+.55*sq),k*(1+.55*sq),k*(1-sq)); s.root.rotation_euler=(0,0,math.radians(ps.get('yaw',0)))
        lx,ly=ps.get('look',(0,0)); es=ps.get('eye',1.)
        for sx,e in zip((-1,1),s.eyes):
            z=.545+.040*ly; x=.005+sx*.196+.050*lx+ps.get('lean',0)*z**1.5; ix=int((x-o[0])/res); iz=int((z-o[2])/res); col=F[ix,:,iz]; iy=int(np.argmax(col<0)); y=o[1]+iy*res
            gx=F[ix+4,iy,iz]-F[ix-4,iy,iz]; gy=F[ix,iy+4,iz]-F[ix,iy-4,iz]; yaw=math.atan2(gx,-gy)*.75; e.location=(x,y+.016,z); e.rotation_euler=(0,0,yaw); e.scale=(.083*es,.046*es,.116*es*ps.get('eyeh',1.))
            nd=e.data.materials[0].node_tree.nodes; lid=ps.get('lid',0.); lid=lid if isinstance(lid,(int,float)) else lid[0 if sx<0 else 1]
            low=ps.get('low',0.); top=1.12-lid*1.62 if low<=0 else 1.12-lid*1.62   # lid 0 open .. 1 shut (a line at -.50)
            nd['lid'].outputs[0].default_value=top; nd['tilt'].outputs[0].default_value=ps.get('brow',0.)-.13*min(1,lid*2); nd['low'].outputs[0].default_value=-1.6+low*1.9
            if lid>=.995: nd['low'].outputs[0].default_value=-1.6
            nd['lx'].outputs[0].default_value=lx*.08; nd['lz'].outputs[0].default_value=ly*.06
