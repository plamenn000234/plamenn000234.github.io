"""Fuego model 2: sculpted from the approved drawing (silhouette traced lick by lick), four materials."""
import math, numpy as np, bpy
from skimage.measure import marching_cubes
from kit import *
import fuego3d as f3
Z0=.31
# lick: control points x,y,z,r ; front silhouette = the drawing
def L(*p): return np.array(p,float)
LICKS=dict(
 main=L((-.06,.03,.62,.34),(-.055,.02,.86,.275),(-.02,.0,1.06,.195),(.07,-.02,1.25,.125),(.20,-.03,1.42,.076),(.325,-.02,1.56,.036),(.43,.0,1.70,.0)),
 r1=L((.17,.06,.76,.21),(.245,.05,.94,.135),(.275,.04,1.09,.078),(.32,.02,1.23,.038),(.415,.0,1.38,.0)),
 r2=L((.28,-.04,.62,.20),(.36,-.05,.78,.120),(.405,-.05,.91,.070),(.455,-.05,1.02,.034),(.555,-.04,1.15,.0)),
 l1=L((-.27,.0,.62,.20),(-.335,.0,.82,.115),(-.340,.0,.96,.068),(-.335,.01,1.08,.032),(-.365,.02,1.21,.0)),
 fl=L((-.36,-.02,.30,.14),(-.445,-.03,.42,.075),(-.485,-.03,.50,.036),(-.535,-.02,.60,.0)),
 fr=L((.37,-.02,.36,.14),(.45,-.03,.50,.075),(.485,-.03,.58,.036),(.53,-.02,.68,.0)),
 b1=L((-.10,.24,.60,.24),(-.13,.29,.86,.160),(-.10,.31,1.06,.100),(-.02,.32,1.22,.050),(.07,.31,1.36,.0)),
 b2=L((.20,.26,.55,.20),(.27,.31,.76,.130),(.27,.34,.92,.075),(.31,.36,1.04,.036),(.36,.37,1.14,.0)),
)
CORE=dict(
 main=L((.0,-.10,.45,.30),(-.02,-.10,.72,.225),(.02,-.09,.92,.150),(.10,-.09,1.08,.085),(.20,-.08,1.24,.0)),
 r=L((.17,-.10,.45,.17),(.21,-.10,.66,.115),(.225,-.10,.80,.06),(.265,-.09,.93,.0)),
 l=L((-.18,-.10,.45,.17),(-.225,-.10,.62,.11),(-.225,-.10,.76,.055),(-.255,-.09,.88,.0)),
)
def cr(P,n):
    k=len(P)-1; out=[]
    for u in np.linspace(0,k,n):
        i=min(int(u),k-1); f=u-i; a=P[max(i-1,0)];b=P[i];c=P[i+1];d=P[min(i+2,k)]
        out.append(.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f**3))
    out=np.array(out); out[:,3]=np.maximum(out[:,3],0); return out
def smin(a,b,k): h=np.clip(.5+.5*(a-b)/k,0,1); return a+(b-a)*h-k*h*(1-h)
def body_sdf(X,Y,Z,prof,cy,depth):
    r=np.interp(Z,[p[0] for p in prof],[p[1] for p in prof]).astype(np.float32); return (np.sqrt(X*X+((Y-cy)/depth)**2)-r)*.86
def smooth_prof(pr):
    from scipy.interpolate import PchipInterpolator as P; z=np.linspace(pr[0][0],pr[-1][0],80); return list(zip(z,P(*zip(*pr))(z)))
BODY=smooth_prof([(-.02,.0),(.0,.17),(.04,.27),(.12,.375),(.24,.455),(.38,.49),(.52,.485),(.66,.435),(.80,.35),(.94,.22),(1.05,.0)])
CBODY=smooth_prof([(.0,.0),(.03,.16),(.10,.27),(.22,.345),(.36,.37),(.50,.355),(.64,.29),(.78,.16),(.86,.0)])
def field(licks,body,res,k=.05,cy=0,depth=.88,sway=None,flat=.92,noise=None):
    xs=np.arange(-.66,.66,res,dtype=np.float32); ys=np.arange(-.52,.56,res,dtype=np.float32); zs=np.arange(-.06,1.80,res,dtype=np.float32)
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij'); F=body_sdf(X,Y,Z,body,cy,depth)
    for nm,P in licks.items():
        S=cr(P,30 if nm=='main' else 20); lo=S[:,:3].min(0)-P[0,3]-.1; hi=S[:,:3].max(0)+P[0,3]+.1
        sl=tuple(slice(*np.searchsorted(a,[l,h])) for a,l,h in zip((xs,ys,zs),lo,hi)); x,y,z=X[sl],Y[sl],Z[sl]; T=np.full(x.shape,9,np.float32)
        for a,b in zip(S[:-1],S[1:]):
            d=(b-a)[:3]; q=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/float(d@d),0,1)
            T=np.minimum(T,(np.sqrt((x-a[0]-d[0]*q)**2+((y-a[1]-d[1]*q)/flat)**2+(z-a[2]-d[2]*q)**2)-(a[3]+(b[3]-a[3])*q)).astype(np.float32))
        F[sl]=smin(F[sl],T,k)
    return F,np.array([xs[0],ys[0],zs[0]])
def surf(F,o,res,lev=0):
    v,f,n,_=marching_cubes(F,lev,spacing=(res,)*3); return v+o,f[:,::-1]
def nodes(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; K=m.node_tree.links
    for n in list(N): N.remove(n)
    return m,N,K,N.new('ShaderNodeOutputMaterial')
def mth(N,K,op,*a,cl=False):
    n=N.new('ShaderNodeMath'); n.operation=op; n.use_clamp=cl
    for i,q in enumerate(a):
        if isinstance(q,(int,float)): n.inputs[i].default_value=q
        else: K.new(q,n.inputs[i])
    return n.outputs[0]
def ramp(N,K,fac,cols,inter='EASE'):
    r=N.new('ShaderNodeValToRGB'); e=r.color_ramp; e.interpolation=inter
    while len(e.elements)<len(cols): e.elements.new(.5)
    for q,(p,c) in zip(e.elements,cols): q.position=p; q.color=srgb(c)
    K.new(fac,r.inputs[0]); return r.outputs[0]
def mr(N,K,v,a,b,c,d,smooth=True):
    n=N.new('ShaderNodeMapRange'); K.new(v,n.inputs[0]); [setattr(n.inputs[i+1],'default_value',q) for i,q in enumerate((a,b,c,d))]
    if smooth: n.interpolation_type='SMOOTHSTEP'
    return n.outputs[0]
def objz(N,K):
    t=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); K.new(t.outputs['Object'],s.inputs[0]); return t.outputs['Object'],s.outputs
def vol(name,dens,cols,stren,streak=0,foot=True,z=(0,1.6)):
    """gas: emission volume, absorbs a little so the edge stays soft and the middle solid"""
    m,N,K,out=nodes(name); p,s=objz(N,K); h=mr(N,K,s[2],z[0],z[1],0,1,False); c=ramp(N,K,h,cols)
    em=N.new('ShaderNodeEmission'); ab=N.new('ShaderNodeVolumeAbsorption'); ad=N.new('ShaderNodeAddShader'); d=dens
    if streak:
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.26); K.new(p,mp.inputs[0]); no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=9; no.inputs['Detail'].default_value=4; no.inputs['Distortion'].default_value=1.1; K.new(mp.outputs[0],no.inputs['Vector'])
        g=mr(N,K,no.outputs[0],.36,.66,1-streak,1+streak); d=mth(N,K,'MULTIPLY',dens,g)
    K.new(c,em.inputs[0]); K.new(mth(N,K,'MULTIPLY',d,stren),em.inputs[1]); ab.inputs[0].default_value=(0,0,0,1)
    K.new(d,ab.inputs[1]) if not isinstance(d,(int,float)) else setattr(ab.inputs[1],'default_value',d)
    K.new(em.outputs[0],ad.inputs[0]); K.new(ab.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],out.inputs[1]); return m
def put(name,v,f,m,shadow=False,diffuse=False):
    o=f3.newobj(name,m,not shadow,not diffuse); f3.setmesh(o,v,f); return o
def eyes(FX,look=(0,0),half=0.,bodymat=None,style='gloss',z=.545):
    """eyes sit in the surface: found by ray from the front on the field"""
    F,o,res=FX; out=[]
    em,N,K,ou=nodes('eye2'); p,s=objz(N,K); b=N.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value=.12; b.inputs['Coat Weight'].default_value=1; b.inputs['Coat Roughness'].default_value=.03; b.inputs['Specular IOR Level'].default_value=.35
    c=ramp(N,K,mr(N,K,s[2],-1,1,0,1,False),[(0,'#7a4426'),(.28,'#47261a'),(.6,'#1c100d'),(1,'#0b0707')]); K.new(c,b.inputs['Base Color']); K.new(c,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.55; K.new(b.outputs[0],ou.inputs[0])
    hm=mat('hl2','#fff',.3,emit='#fffdf8',es=1.6)
    for sx in(-1,1):
        x=.005+sx*.196; ix=int((x-o[0])/res); iz=int((z-o[2])/res); col=F[ix,:,iz]; iy=int(np.argmax(col<0)); y=o[1]+iy*res
        gx=(F[ix+3,iy,iz]-F[ix-3,iy,iz]); gy=F[ix,iy+3,iz]-F[ix,iy-3,iz]; yaw=math.atan2(gx,-gy)*.75
        R=np.array([[math.cos(yaw),-math.sin(yaw),0],[math.sin(yaw),math.cos(yaw),0],[0,0,1]]); r=np.array([.083,.046,.116]); cc=np.array([x,y+.016,z])
        v,f=f3.Fuego.ell(None,(0,0,0),(1,1,1),n=40); e=put('eye2',v,f,em); e.location=cc; e.scale=r; e.rotation_euler=(0,0,yaw); out.append(e)
        for hx,hz,q in((-.30,.42,.27),(.30,-.55,.10)):
            hx+=look[0]*.1; hz+=look[1]*.08; hy=-math.sqrt(1-hx*hx-hz*hz); n=np.array([hx,hy,hz]); w=(n*r)@R.T+cc
            v,f=f3.Fuego.ell(None,(0,0,0),(r[0]*q*1.05,.010,r[2]*q*.95),n=20); nn=n/r; nn/=np.linalg.norm(nn); az=math.atan2(nn[0],-nn[1]); el=math.asin(nn[2])
            h=put('h2',v,f,hm); h.location=w; h.rotation_euler=(-el*.9,0,az+yaw); out.append(h)
    return out
def build(kind,res=.0075,loc=(0,0,Z0)):
    objs=[]; F,o=field(LICKS,BODY,res); FX=(F,o,res)
    if kind=='gas':       # 1 animated-film flame: layered glowing gas
        v,f=surf(F,o,res); objs.append(put('out',v,f,vol('go',9,[(0,'#3f8dff'),(.05,'#ff8a3a'),(.14,'#ff6a10'),(.5,'#fb5406'),(.8,'#ee3d04'),(1,'#d92c02')],1.05)))
        M,o2=field(CORE,CBODY,res,k=.04,cy=-.10,depth=.80); v,f=surf(M,o2,res); objs.append(put('in',v,f,vol('gi',9,[(0,'#9cc6ff'),(.06,'#ffd9a0'),(.25,'#ffe2ac'),(.55,'#ffd085'),(.8,'#ffb04a')],1.75)))
        v,f=surf(M,o2,res,-.085); objs.append(put('in2',v,f,vol('gi2',9,[(0,'#fff0d0'),(1,'#ffeec6')],1.6)))
    elif kind=='fire':    # 2 real fire: streaks, filaments, soft edge
        nz=None; v,f=surf(F,o,res); objs.append(put('out',v,f,vol('fo',9,[(0,'#3f8dff'),(.06,'#ff7a24'),(.3,'#ff6408'),(.7,'#f34602'),(1,'#c92500')],1.5,streak=.92)))
        M,o2=field(CORE,CBODY,res,k=.04,cy=-.06,depth=.80); v,f=surf(M,o2,res); objs.append(put('in',v,f,vol('fi',8,[(0,'#9cc6ff'),(.08,'#ffc06a'),(.4,'#ffb650'),(.8,'#ff8d22')],1.7,streak=.8)))
    elif kind=='clay':    # 3 stop-motion plasticine: orange body, pale front layer pressed on
        def claymat(name,cols,em):
            m,N,K,ou=nodes(name); p,s=objz(N,K); b=N.new('ShaderNodeBsdfPrincipled'); c=ramp(N,K,mr(N,K,s[2],0,1.65,0,1,False),cols)
            K.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.52; b.inputs['Subsurface Weight'].default_value=.18; b.inputs['Subsurface Radius'].default_value=(1,.45,.2); b.inputs['Subsurface Scale'].default_value=.06; b.inputs['Specular IOR Level'].default_value=.4
            K.new(c,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em
            hs=0
            for sc,st,di in((4.5,.45,.06),(16,.25,.02),(60,.14,.006)):
                n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=3; K.new(p,n.inputs['Vector']); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=st; bp.inputs['Distance'].default_value=di; K.new(n.outputs[0],bp.inputs['Height']); 
                if hs: K.new(hs,bp.inputs['Normal'])
                hs=bp.outputs[0]
            K.new(hs,b.inputs['Normal']); K.new(b.outputs[0],ou.inputs[0]); return m
        # body: licks stay readable as separate rolls, front layers are flat slabs pressed on
        F,o=field(LICKS,BODY,res,k=.022); yy=(o[1]+np.arange(F.shape[1])*res)[None,:,None]
        v,f=surf(smooth(F),o,res); objs.append(put('out',v,f,claymat('co',[(0,'#f26a12'),(.35,'#ee5510'),(.7,'#df3d0a'),(1,'#c42a08')],.10),True,True))
        def slab(grow,th,cols,em,nm,dz=0,use=('main','r','l')):
            lay={n:np.c_[P[:,0],P[:,1]*0,P[:,2]+dz*P[:,2],np.maximum(P[:,3]+grow*(P[:,3]>0),0)] for n,P in CORE.items() if n in use}
            X,_=field(lay,[(z,r+grow if r>0 else 0) for z,r in CBODY],res,k=.02,cy=0,depth=30.,flat=30.)
            G=smax(X,F-th,.022); G=np.maximum(G,(yy+.02).astype(np.float32)); v,f=surf(smooth(G),o,res); objs.append(put(nm,v,f,claymat(nm,cols,em),True,True)); return G
        G1=slab(.055,.020,[(0,'#ff9c2c'),(.4,'#ff9a26'),(.8,'#ff7f16')],.14,'mid',.02); G2=slab(-.01,.040,[(0,'#ffdca8'),(.4,'#ffe2b2'),(.8,'#ffd088')],.20,'in',0,('main',)); F=np.minimum(F,G2); FX=(F,o,res)
    elif kind=='glass':   # 4 blown glass with a light inside
        m,N,K,ou=nodes('gl'); p,s=objz(N,K); g=N.new('ShaderNodeBsdfPrincipled'); g.inputs['Transmission Weight'].default_value=1; g.inputs['Roughness'].default_value=.04; g.inputs['IOR'].default_value=1.28; g.inputs['Base Color'].default_value=(1,.93,.86,1); K.new(g.outputs[0],ou.inputs[0])
        vv=vol('gv',7,[(0,'#ff9a3c'),(.3,'#ff6d10'),(.7,'#f24606'),(1,'#d62a04')],.85); src=vv.node_tree
        a=N.new('ShaderNodeEmission'); ab=N.new('ShaderNodeVolumeAbsorption'); ad=N.new('ShaderNodeAddShader'); c=ramp(N,K,mr(N,K,s[2],0,1.6,0,1,False),[(0,'#ff9a3c'),(.3,'#ff6d10'),(.7,'#f24606'),(1,'#d62a04')]); K.new(c,a.inputs[0]); a.inputs[1].default_value=3.2; ab.inputs[0].default_value=srgb('#ff7a20'); ab.inputs[1].default_value=4.5; K.new(a.outputs[0],ad.inputs[0]); K.new(ab.outputs[0],ad.inputs[1]); K.new(ad.outputs[0],ou.inputs[1])
        v,f=surf(F,o,res); objs.append(put('out',v,f,m)); M,o2=field(CORE,CBODY,res,k=.04,cy=-.08,depth=.80); v,f=surf(M,o2,res,-.02); objs.append(put('in',v,f,vol('gi',10,[(0,'#ffe2b0'),(.5,'#ffdc9c'),(1,'#ffc060')],1.35)))
    objs+=eyes(FX)
    r=bpy.data.objects.new('fuego2',None); bpy.context.collection.objects.link(r)
    for q in objs: q.parent=r
    r.location=loc; return r,objs
def smax(a,b,k): return -smin(-a,-b,k)
def smooth(G):
    from scipy.ndimage import gaussian_filter as g; return g(G,1.1)
