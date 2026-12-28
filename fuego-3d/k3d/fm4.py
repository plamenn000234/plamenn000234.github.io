"""Fuego 3D, second pass (28.12): layered licks with their own rims, golden veil over a pale core (gives form), flow inside, real eyelids, voxel gas ring."""
from fm import *
from fm import lnoise,lick
import fuego3d as f3
BODY4=smooth_prof([(-.03,.0),(-.02,.20),(.0,.31),(.04,.375),(.12,.435),(.24,.482),(.38,.50),(.52,.485),(.66,.435),(.80,.35),(.94,.22),(1.05,.0)])
CB4=smooth_prof([(-.02,.0),(.0,.20),(.05,.29),(.14,.345),(.26,.375),(.38,.375),(.52,.345),(.66,.27),(.80,.14),(.88,.0)])
RAMP4=[(0,'#c21e02'),(.10,'#e63c03'),(.24,'#ff6207'),(.40,'#ff8c14'),(.54,'#ffb428'),(.68,'#ffd25a'),(.82,'#ffe89c'),(1,'#fff6d2')]
EXTRA=dict(   # small tongues that lie on the body, in front
 s1=L((-.40,-.10,.40,.10),(-.455,-.12,.55,.075),(-.45,-.12,.68,.045),(-.475,-.10,.80,.0)),
 s2=L((.40,-.12,.22,.10),(.47,-.13,.34,.066),(.475,-.13,.44,.036),(.515,-.12,.54,.0)),
 s3=L((-.14,-.02,.90,.15),(-.21,-.03,1.06,.09),(-.215,-.03,1.17,.045),(-.26,-.02,1.28,.0)),
)
MOT.update(s1=(.030,7.2,.6),s2=(.028,7.9,1.9),s3=(.05,6.6,5.0))
def seg_sdf(S,x,y,z,taper):
    T=np.full(x.shape,9,np.float32); h=np.zeros(x.shape,np.float32); n=len(S)-1
    for i,(a,b) in enumerate(zip(S[:-1],S[1:])):
        d=(b-a)[:3]; q=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/max(1e-9,float(d@d)),0,1); r=a[3]+(b[3]-a[3])*q
        dd=np.sqrt((x-a[0]-d[0]*q)**2+((y-a[1]-d[1]*q)/.92)**2+(z-a[2]-d[2]*q)**2)-r; m=dd<T; T=np.where(m,dd,T).astype(np.float32)
        h=np.where(m,np.clip(-dd/(r+.012),0,1)*(1-taper*(i+q)/n),h).astype(np.float32)
    return T,h
def grid4(t,ps,res):
    en=ps.get('en',1.); lean=ps.get('lean',0.); xs=np.arange(-.80,.96,res,dtype=np.float32); ys=np.arange(-.56,.58,res,dtype=np.float32); zs=np.arange(-.08,2.10,res,dtype=np.float32)
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij'); sh=X.shape; X=X-lean*np.maximum(Z,0)**1.5-ps.get('bend',0.)*np.maximum(Z-.35,0)**1.6
    B=body_sdf(X,Y,Z,BODY4,0,.88); D=B.copy(); heat=.10+.46*np.clip(-B/.26,0,1)**.75
    def add(S,k,amp,base=.03,taper=.35,own=.03):
        S=np.asarray(S,np.float32); lo=S[:,:3].min(0)-S[:,3].max()-.10; hi=S[:,:3].max(0)+S[:,3].max()+.10; sx=[lean*max(q,0)**1.5 for q in(lo[2],hi[2])]; bs=[ps.get('bend',0.)*max(q-.35,0)**1.6 for q in(lo[2],hi[2])]; lo[0]+=min(sx)+min(bs); hi[0]+=max(sx)+max(bs)
        sl=tuple(slice(*np.searchsorted(q,[l,h])) for q,l,h in zip((xs,ys,zs),lo,hi)); T,h=seg_sdf(S,X[sl],Y[sl],Z[sl],taper)
        w=sst(own,-own,T-D[sl])*sst(.02,-.0,T); h=base+amp*h**.8      # the nearest lick owns the place: its rim stays visible against its neighbour
        heat[sl]=heat[sl]*(1-w)+h*w; D[sl]=smin(D[sl],T,k) if k else np.minimum(D[sl],T)
    for nm in('b1','b2','main','l1','r1','r2','fl','fr'): S=lick(LICKS[nm],nm,t,en,26 if nm=='main' else 16); add(S,.022,.50 if nm[0]!='b' else .30,.02 if nm[0]=='b' else .05)
    for nm,P_ in EXTRA.items(): add(lick(P_,nm,t,en,12),.012,.42,.08,.45,.015)
    for i,(nm,rate) in enumerate((('main',.92),('r2',.71),('main',.92),('l1',.63))):
        u=(t*rate+[0,.35,.5,.8][i])%1; q=(.044 if nm=='main' else .032)*math.sin(math.pi*u)**.7*(1-.80*u)*min(1.,max(0,(en-.45)*1.8))
        if q<.010: continue
        b=lick(LICKS[nm],nm,t-u/rate,en,12)[-1]; c=np.array([b[0]+.10*u+.03*math.sin(9*u+i),b[1],b[2]-.02+.34*u]); q_=q*4.6; v=np.linspace(0,1,9)
        add(np.stack([c[0]+q_*.35*v+.018*np.sin(5*v+8*t),c[1]+0*v,c[2]+q_*v,q*np.interp(v,[0,.12,.3,1],[.35,.9,1,0])],-1),0,.42,.06)
    D=D-(.0060*en*sst(.45,.95,Z)*(np.sin(10*Z-8.5*t+4*X+2*Y)+.6*np.sin(17*Z-12*t+5*Y-6*X))).astype(np.float32)
    # pale core with its own tongues; the edge waves as it climbs
    xx=X-.03*en*np.sin(3.1*t-3*Z)*sst(.6,1.2,Z); Yc=np.maximum(Y,-.13); wv=.012*np.sin(13*Z-6.5*t+3*np.sign(X))+.008*np.sin(23*Z-9*t+5*X); C=body_sdf(xx,Yc,Z,CB4,-.10,.80)
    for nm,P_ in CORE.items():
        S=cr(P_,12).astype(np.float32); S[:,0]+=.035*en*np.linspace(0,1,12)**1.5*np.sin(5.2*t-3*np.linspace(0,1,12)+len(nm)); S[:,2]+=.03*en*math.sin(4.1*t+len(nm)*2)*np.linspace(0,1,12)
        z0,z1=S[:,2].min()-.35,S[:,2].max()+.05; k=slice(*np.searchsorted(zs,[z0,z1])); C[:,:,k]=np.minimum(C[:,:,k],seg_sdf(S,xx[:,:,k],Yc[:,:,k],Z[:,:,k],0)[0])
    C=C+wv*sst(.25,.6,Z)
    f1=lnoise(sh,(7,5,2.2),13,t,2.2); f2=lnoise(sh,(14,9,3.6),17,t,3.1); fil=np.exp(-(f1/.30)**2)*.55+np.exp(-(f2/.24)**2)*.45   # filaments that rise
    veil=sst(.0,-.060,D); g=sst(.085,-.0,C); c1=sst(.010,-.022,C); c2=sst(-.03,-.17,C)
    core=.66+.12*c1+.26*c2-.20*(1-fil)*sst(.62,1.0,Z)-.07*(1-fil)-.10*sst(.62,1.15,Z)
    heat=heat*(1+.10*f1)+.26*(fil-.40)*sst(.0,-.04,D)*sst(1.9,.8,Z); heat=heat+(.50-heat)*np.clip(g*veil,0,1)*.55*(heat<.5); heat=heat*(1-c1*(.35+.65*veil))+core*c1*(.35+.65*veil)
    dens=sst(.002,-.0125,D)*(1-.80*sst(.10,-.02,Z)); return dict(density=dens.astype(np.float32),heat=np.clip(heat+ps.get('hot',0),0,1.).astype(np.float32)),(D,np.array([xs[0],ys[0],zs[0]]),res)
def eye_material4(sx):
    """Unit sphere, front = -y; eyeball, lash line, upper lid and lower lid drawn in the eye's own x,z."""
    m,N,K,ou=nodes('eye4%d'%sx); p,s=objz(N,K); x=mth(N,K,'MULTIPLY',s[0],sx); z=s[2]; V={}
    for n in('lid','tilt','curve','low','lx','lz','skin','shut'): q=N.new('ShaderNodeValue'); q.name=n; V[n]=q.outputs[0]
    M=lambda o,a,b: mth(N,K,o,a,b); x2=M('MULTIPLY',x,x); r2=M('ADD',x2,M('MULTIPLY',z,z)); r=M('POWER',r2,.5)
    top=M('ADD',M('ADD',V['lid'],M('MULTIPLY',x2,V['curve'])),M('MULTIPLY',x,V['tilt'])); bot=M('SUBTRACT',V['low'],M('MULTIPLY',x2,M('MULTIPLY_ADD',V['low'],.45) if 0 else mth(N,K,'MULTIPLY_ADD',V['low'],.75,.55)))
    dt=M('SUBTRACT',top,z); db=M('SUBTRACT',z,bot); up=mr(N,K,dt,-.015,.015,1,0); lo=M('MAXIMUM',mr(N,K,db,-.015,.015,1,0),M('MULTIPLY',V['shut'],M('SUBTRACT',1,up)))
    lash=M('MAXIMUM',mr(N,K,mth(N,K,'ABSOLUTE',M('ADD',dt,.03)),.045,.075,1,0),M('MULTIPLY',mr(N,K,mth(N,K,'ABSOLUTE',db),.02,.05,1,0),.75)); lash=M('MULTIPLY',lash,mr(N,K,r,1.5,1.6,1,0))
    c=ramp(N,K,mr(N,K,z,-1,.9,0,1,False),[(0,'#7a3a1c'),(.25,'#4a2214'),(.6,'#1c0e0b'),(1,'#0b0606')])
    def disc(cx,cz,rx,rz):
        a=M('DIVIDE',M('SUBTRACT',s[0],cx),rx); b=M('DIVIDE',M('SUBTRACT',z,cz),rz); return mr(N,K,M('ADD',M('MULTIPLY',a,a),M('MULTIPLY',b,b)),.80,1.15,1,0)
    sh=mr(N,K,dt,.03,.30,.0,1)     # the lid throws a shade on the ball
    h=M('MAXIMUM',disc(M('ADD',V['lx'],-.30),M('ADD',V['lz'],.36),.29,.25),disc(M('ADD',V['lx'],.34),M('ADD',V['lz'],-.50),.12,.10)); h=M('MULTIPLY',h,mr(N,K,dt,.02,.10,0,1))
    def mix(f,a,b,col=None):
        q=N.new('ShaderNodeMix'); q.data_type='RGBA'; (K.new(f,q.inputs[0]) if not isinstance(f,(int,float)) else setattr(q.inputs[0],'default_value',f))
        for i,v in((6,a),(7,b)):
            if isinstance(v,str): q.inputs[i].default_value=srgb(v)
            else: K.new(v,q.inputs[i])
        return q.outputs[2]
    ball=mix(h,mix(sh,'#0a0504',c),'#fffaf0')
    b=N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value=.20; b.inputs['Coat Weight'].default_value=.4; b.inputs['Coat Roughness'].default_value=.08; b.inputs['Specular IOR Level'].default_value=.2
    K.new(ball,b.inputs['Base Color']); K.new(ball,b.inputs['Emission Color']); K.new(mth(N,K,'MULTIPLY_ADD',h,1.15,.62),b.inputs['Emission Strength'])
    wet=mr(N,K,dt,.10,.34,0,1); K.new(M('MULTIPLY',wet,.4),b.inputs['Coat Weight']); K.new(M('MULTIPLY',wet,.2),b.inputs['Specular IOR Level']); K.new(mth(N,K,'MULTIPLY_ADD',wet,-.7,.9),b.inputs['Roughness'])
    # lids: glowing skin, darker towards the crease and the lash, lighter on the bulge
    over=M('MULTIPLY',dt,-1); lit=M('MULTIPLY',mr(N,K,over,.02,.42,0,1),M('SUBTRACT',1,M('MULTIPLY',mr(N,K,r,.62,.98,0,1),mr(N,K,z,.0,.45,0,1)))); skin=mix(lit,'#ff9430','#ffd888'); low_=mix(mr(N,K,db,-.5,-.02,1,0),'#ffb04e','#ffcb7a')
    ld=M('MAXIMUM',lash,M('MULTIPLY',M('SUBTRACT',1,up),M('SUBTRACT',1,lo))); lids=mix(ld,mix(lo,skin,low_),'#1c0a07'); e=N.new('ShaderNodeEmission'); K.new(lids,e.inputs[0]); K.new(V['skin'],e.inputs[1])
    isl=M('MAXIMUM',M('MAXIMUM',up,lo),lash); rim=M('MULTIPLY',mr(N,K,r,.86,.93,0,1),M('MAXIMUM',mr(N,K,dt,.20,.45,1,0),mr(N,K,db,.12,.35,1,0))); isl=M('MAXIMUM',isl,rim); m1=N.new('ShaderNodeMixShader'); K.new(isl,m1.inputs[0]); K.new(b.outputs[0],m1.inputs[1]); K.new(e.outputs[0],m1.inputs[2])
    fade=M('MAXIMUM',M('SUBTRACT',1,M('MAXIMUM',up,lo)),M('MAXIMUM',lash,mr(N,K,r,.86,.995,1,0)))
    ge=N.new('ShaderNodeNewGeometry'); vis=M('MULTIPLY',fade,ge.outputs['Backfacing']); tr=N.new('ShaderNodeBsdfTransparent'); ms=N.new('ShaderNodeMixShader'); K.new(vis,ms.inputs[0]); K.new(tr.outputs[0],ms.inputs[1]); K.new(m1.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],ou.inputs[0]); return m
def vdbfile(G,o,res):
    s=vdbfile; s.n=getattr(s,'n',0)+1; os.makedirs('/tmp/w/vdb',exist_ok=True); p=f'/tmp/w/vdb/f4-{os.getpid()}-{s.n}.vdb'; gs=[]
    for n,a in G.items(): g=vdb.FloatGrid(); g.copyFromArray(a,tolerance=1e-4); g.name=n; g.gridClass=vdb.GridClass.FOG_VOLUME; T=vdb.createLinearTransform(voxelSize=res); T.postTranslate(tuple(map(float,o))); g.transform=T; gs.append(g)
    vdb.write(p,grids=gs); return p
class Gas:
    """ring of real gas flames: dark blue shell, pale inner cone; they stand round his foot"""
    COL=[(0,'#0a2cff'),(.35,'#1f63ff'),(.7,'#58b4ff'),(1,'#d6f4ff')]
    def __init__(s,res=.0075): s.res=res; s.v=None
    def file(t,g,r):
        xs=np.arange(-.80,.80,r,dtype=np.float32); zs=np.arange(.10,.95,r,dtype=np.float32); D=np.full((len(xs),len(xs),len(zs)),9,np.float32); H=np.zeros_like(D); n=22
        for i in range(n):
            a=2*math.pi*(i+.5)/n; L_=(.32+.035*math.sin(23*t+i*2.4)+.022*math.sin(37*t+i*5.1)+.02*math.sin(i*1.7))*g; w=.02*math.sin(11*t+i*1.9); u=np.linspace(0,1,8)
            rr=.48+.10*np.sin(u*2.1)*(.75+.25*g); aa=a+w*u; S=np.stack([rr*np.cos(aa),rr*np.sin(aa),.185+L_*u**1.15,.046*np.interp(u,[0,.15,.4,1],[.5,.95,1,0])],-1).astype(np.float32)
            lo=S[:,:3].min(0)-.06; hi=S[:,:3].max(0)+.06; sl=tuple(slice(*np.searchsorted(q,[l,h])) for q,l,h in zip((xs,xs,zs),lo,hi)); x,y,z=np.meshgrid(xs[sl[0]],xs[sl[1]],zs[sl[2]],indexing='ij'); T,h=seg_sdf(S,x,y,z,.75); m=T<D[sl]; D[sl]=np.where(m,T,D[sl]); H[sl]=np.where(m,h,H[sl])
        G=dict(density=sst(.004,-.012,D)*(.55+.45*H),heat=np.clip(H*1.15,0,1)); return vdbfile(G,(xs[0],xs[0],zs[0]),r)
    def pose(s,p):
        if s.v is None:
            v=bpy.data.volumes.new('gas4'); s.v=bpy.data.objects.new('gas4',v); bpy.context.collection.objects.link(s.v); s.v.visible_shadow=False; s.v.visible_diffuse=False
            m,N,K,out=nodes('gas4'); A=[N.new('ShaderNodeAttribute') for _ in(0,1)]; A[0].attribute_name='density'; A[1].attribute_name='heat'; c=ramp(N,K,A[1].outputs['Fac'],s.COL,'LINEAR'); em=N.new('ShaderNodeEmission'); K.new(c,em.inputs[0]); K.new(mth(N,K,'MULTIPLY',A[0].outputs['Fac'],mr(N,K,A[1].outputs['Fac'],0,1,26,34)),em.inputs[1])
            ab=N.new('ShaderNodeVolumeAbsorption'); ab.inputs[0].default_value=(0,0,0,1); K.new(mth(N,K,'MULTIPLY',A[0].outputs['Fac'],11),ab.inputs[1]); ad=N.new('ShaderNodeAddShader'); K.new(em.outputs[0],ad.inputs[0]); K.new(ab.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],out.inputs[1]); v.materials.append(m)
        else: os.remove(s.v.data.filepath)
        s.v.data.filepath=p
class Fuego4:
    EX=.176; ES=(.094,.052,.128); EZ=.50
    def __init__(s,res=.0075,loc=(0,0,.262)):
        s.res=res; s.root=bpy.data.objects.new('fuego4',None); bpy.context.collection.objects.link(s.root); s.root.location=loc; s.vol=None; s.eyes=[]; s.gas=Gas()
        for sx in(-1,1): v,f=f3.Fuego.ell(None,(0,0,0),(1,1,1),n=64); e=put('eye%d'%sx,v,f,eye_material4(sx)); e.parent=s.root; s.eyes.append(e)
    def prep(t,ps,res):
        """everything heavy for one frame: two vdb files and where the eyes sit; needs no scene"""
        G,(F,o,res)=grid4(t,ps,res); lx,ly=ps.get('look',(0,0)); E=[]
        for sx in(-1,1):
            z=Fuego4.EZ+.045*ly; x=.005+sx*Fuego4.EX+.060*lx+ps.get('lean',0)*z**1.5+ps.get('bend',0.)*max(z-.35,0)**1.6; ix=int((x-o[0])/res); iz=int((z-o[2])/res); d=max(2,int(.035/res))
            def surf(i): c=F[i,:,iz]; j=int(np.argmax(c<0)); return o[1]+(j-1+c[j-1]/(c[j-1]-c[j]))*res,j      # sub-voxel, so the eyes do not jitter
            y,iy=surf(ix); y1,_=surf(ix+1); fx=(x-o[0])/res-ix; y=y*(1-fx)+y1*fx; gx=F[ix+d,iy,iz]-F[ix-d,iy,iz]; gy=F[ix,iy+d,iz]-F[ix,iy-d,iz]; E.append((float(x),float(y),float(z),math.atan2(gx,-gy)*.8))
        return vdbfile(G,o,res),Gas.file(t,ps.get('gas',1.),.0075),E
    def pose(s,t,ps,pre=None):
        p,pg,E=pre or Fuego4.prep(t,ps,s.res); s.gas.pose(pg)
        if s.vol is None: s.vol=volume_object('gas',dict(density=np.ones((2,2,2),np.float32),heat=np.ones((2,2,2),np.float32)),(0,0,0),s.res,36,RAMP4,(.86,1.62)); s.vol.parent=s.root; s.st=[n for n in s.vol.data.materials[0].node_tree.nodes if n.type=='MAP_RANGE'][-1]
        os.remove(s.vol.data.filepath); s.vol.data.filepath=p
        gl=ps.get('glow',1.); s.st.inputs[3].default_value=.86*gl; s.st.inputs[4].default_value=1.62*gl
        k=ps.get('s',1.); sq=ps.get('sq',0.); s.root.location=(ps.get('dx',0.),0,.262+ps.get('up',0.)); s.root.scale=(k*(1+.55*sq),k*(1+.55*sq),k*(1-sq)); s.root.rotation_euler=(0,0,math.radians(ps.get('yaw',0)))
        lx,ly=ps.get('look',(0,0)); es=ps.get('eye',1.)
        for sx,e,(x,y,z,yw) in zip((-1,1),s.eyes,E):
            e.location=(x,y+.014,z); e.rotation_euler=(0,0,yw); e.scale=(s.ES[0]*es,s.ES[1]*es,s.ES[2]*es*ps.get('eyeh',1.))
            nd=e.data.materials[0].node_tree.nodes; lid=ps.get('lid',0.); lid=lid if isinstance(lid,(int,float)) else lid[0 if sx<0 else 1]; low=ps.get('low',0.); br=ps.get('brow',0.)
            nd['lid'].outputs[0].default_value=1.15-lid*1.60; nd['curve'].outputs[0].default_value=-.10+.42*max(0,(lid-.45)/.55)**1.5-(.25*(1-lid) if lid<.4 else .15*(.55-min(lid,.55))/.15 if lid<.55 else 0)
            nd['tilt'].outputs[0].default_value=br-.12*min(1,lid*2)*(1-max(0,(lid-.6)/.4)); nd['low'].outputs[0].default_value=-1.7+low*1.75; nd['lx'].outputs[0].default_value=lx*.08; nd['lz'].outputs[0].default_value=ly*.06; nd['shut'].outputs[0].default_value=float(sst(.84,.97,np.float32(lid))); nd['skin'].outputs[0].default_value=1.30*gl
