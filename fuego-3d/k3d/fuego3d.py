import math, numpy as np, bpy
from skimage.measure import marching_cubes
from kit import *
# ---------- pose: dict(h=height scale, sq=squash(+wide/-tall), lean, look=(x,y), lid 0..1 (1 closed), lidlow, blue, wob)
Z0=.30          # flame starts just above the burner cap
def deform(p,ps):
    q=np.array(p,dtype=np.float64); z=q[...,2]-Z0
    s=ps['s']; sz=s*(1-ps['sq']); sx=s/math.sqrt(max(.2,1-ps['sq']))
    # the foot of the flame stays in the burner ring
    k=np.clip(z/.35,0,1); k=k*k*(3-2*k); fx=1+(sx-1)*(.35+.65*k) if s>1 else sx
    x=q[...,0]*fx; y=q[...,1]*fx; zz=np.maximum(z,-.2)*sz
    x=x+ps['lean']*np.maximum(zz,0)**1.5
    return np.stack([x,y,zz+Z0],-1)
def spine(p0,ctrl,n):
    P=np.array([p0]+ctrl,float); t=np.linspace(0,1,n)[:,None]
    # Catmull-Rom through points
    k=len(P)-1; out=[]
    for u in t[:,0]:
        i=min(int(u*k),k-1); f=u*k-i; a=P[max(i-1,0)];b=P[i];c=P[i+1];d=P[min(i+2,k)]
        out.append(.5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f**3))
    return np.array(out)
# name, start, controls, base radius, flicker amp, speed, phase, depth squash
TONGUES=[
 ('main',(-.02,.04,1.02),[(-.13,.05,1.36),(-.02,.06,1.70),(.26,.06,1.98),(.40,.05,2.40)],.40,.085,5.2,0.0),
 ('m2',(-.10,.02,1.10),[(-.08,.0,1.42),(.02,-.02,1.70),(.20,-.03,1.98)],.25,.075,6.0,1.3),
 ('r1',(.20,.02,1.00),[(.33,.0,1.24),(.34,.0,1.50),(.52,-.02,1.84)],.25,.07,6.6,2.1),
 ('r2',(.34,.0,.86),[(.45,-.02,1.05),(.46,-.03,1.27),(.62,-.04,1.52)],.21,.06,7.1,3.4),
 ('l1',(-.33,.0,.90),[(-.40,-.01,1.14),(-.33,-.01,1.38),(-.40,-.02,1.66)],.22,.055,6.9,4.6),
 ('b1',(.05,.28,.95),[(.0,.36,1.25),(-.12,.36,1.55),(-.20,.34,1.80)],.25,.07,5.8,5.2),
 ('b2',(.25,.25,.85),[(.38,.33,1.10),(.40,.34,1.35),(.30,.34,1.62)],.21,.06,6.4,.7),
 ('fl',(-.40,.0,.60),[(-.49,.0,.78),(-.51,.0,.94),(-.585,.0,1.12)],.13,.03,7.7,2.7),
 ('fr',(.40,.0,.46),[(.51,.0,.60),(.55,.0,.74),(.64,.0,.90)],.12,.03,7.4,4.0),
]
BODY=[((0,0,.62),(.50,.45,.42)),((0,0,.42),(.40,.38,.26)),((0,0,.86),(.44,.40,.40))]
def field(t,ps,res=.026,core=False):
    en=ps.get('en',1.0)
    xs=np.arange(-.95,1.0,res,dtype=np.float32); ys=np.arange(-.62,.66,res,dtype=np.float32); zs=np.arange(.02,2.62,res,dtype=np.float32)
    X,Y,Z=np.meshgrid(xs,ys,zs,indexing='ij')
    F=np.full(X.shape,9.,np.float32)
    def smin(a,b,k): h=np.clip(.5+.5*(a-b)/k,0,1); return a+(b-a)*h-k*h*(1-h)
    for c,r in BODY:
        d=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2); d=(d-1)*min(r)
        F=smin(F,d.astype(np.float32),.12)
    for nm,p0,ct,r0,am,sp,ph in TONGUES:
        n=26 if nm in('main','m2') else 18
        S=spine(p0,ct,n); u=np.linspace(0,1,n)
        w=(u**1.4)*am*en
        S[:,0]+=w*(np.sin(sp*t-3.2*u+ph)+.45*np.sin(sp*1.9*t-5.1*u+ph*2.3))
        S[:,1]+=.7*w*np.sin(sp*.83*t-2.7*u+ph*1.7)
        ln=1+.09*en*math.sin(sp*.71*t+ph*1.9)+.05*en*math.sin(sp*1.7*t+ph)
        S=S[0]+(S-S[0])*np.array([1,1,ln])
        R=r0*(1-u)**1.02*(1+.10*np.sin(sp*1.2*t-6*u+ph)*u)+.004
        T=np.full(X.shape,9.,np.float32)
        lo=S.min(0)-r0-.12; hi=S.max(0)+r0+.12
        ix=slice(*np.searchsorted(xs,[lo[0],hi[0]])); iy=slice(*np.searchsorted(ys,[lo[1],hi[1]])); iz=slice(*np.searchsorted(zs,[lo[2],hi[2]]))
        x=X[ix,iy,iz];y=Y[ix,iy,iz];z=Z[ix,iy,iz]; T=np.full(x.shape,9.,np.float32)
        for a,b,ra,rb in zip(S[:-1],S[1:],R[:-1],R[1:]):   # tapered capsules
            ba=(b-a).astype(np.float32); L=float(ba@ba)
            h=np.clip(((x-a[0])*ba[0]+(y-a[1])*ba[1]+(z-a[2])*ba[2])/L,0,1)
            d=np.sqrt((x-a[0]-ba[0]*h)**2+(y-a[1]-ba[1]*h)**2+(z-a[2]-ba[2]*h)**2)-(ra+(rb-ra)*h)
            T=np.minimum(T,d.astype(np.float32))
        F[ix,iy,iz]=smin(F[ix,iy,iz],T,.055)
    # licks that break off the top and burn out
    for i in range(3):
        u=(t*.95+i/3+.1)%1; a=max(0,en-.75)*1.6; q=.075*a*math.sin(math.pi*u)**.8*(1-.5*u)
        if q<.012: continue
        c=(.40+.10*math.sin(3*t+i*2)+(.05*i-.05),.04,2.18+.72*u*1.0-.12*i)
        ln=q*6; w=((Z-c[2])/ln+.3); wc=np.clip(w,0,1); rr=q*2.6*np.sqrt(wc)*(1-wc)
        T=np.sqrt((X-c[0]-.10*np.sin(9*(Z-c[2])+5*t+i)-(Z-c[2])*.2)**2+(Y-c[1])**2)-rr; T=np.where((w<0)|(w>1),np.maximum(T,.02),T); F=np.minimum(F,T.astype(np.float32))
    # ripples that climb the body: what the eye reads as burning
    mask=np.clip((Z-.80)/.5,0,1)*np.where(Y<-.1,np.clip((Z-.95)/.35,0,1),1)
    F=F-(.021*en*mask*(np.sin(8*Z-8.2*t*.8+3.1*X+2*Y)*np.cos(5.5*X-1.7*t+1.0)+.6*np.sin(14*Z-11*t+7*Y-4*X))).astype(np.float32)
    return F,(xs[0],ys[0],zs[0]),res
def flame_mesh(t,ps,res=.026):
    F,o,r=field(t,ps,res)
    v,f,n,_=marching_cubes(F,0,spacing=(r,r,r)); v=v+np.array(o)
    G=F[::2,::2,::2]; v2,f2,n,_=marching_cubes(G,.055,spacing=(2*r,2*r,2*r)); return v,f,v2+np.array(o),f2
def emission_material(name='fire'):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); mix=N.new('ShaderNodeMixShader')
    rest=N.new('ShaderNodeAttribute'); rest.attribute_name='rest'     # undeformed position
    sep=N.new('ShaderNodeSeparateXYZ'); L.new(rest.outputs['Vector'],sep.inputs[0])
    core=N.new('ShaderNodeAttribute'); core.attribute_name='core'
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value=.5
    def math_(op,a,b=None,c=None,cl=False):
        n=N.new('ShaderNodeMath'); n.operation=op; n.use_clamp=cl
        for i,q in enumerate((a,b,c)):
            if q is None: continue
            if isinstance(q,(int,float)): n.inputs[i].default_value=q
            else: L.new(q,n.inputs[i])
        return n.outputs[0]
    # heat value: 1 = pale core, 0 = deep orange rim
    no=N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3.2; no.inputs['Detail'].default_value=3
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.45); mp.name='flow'; L.new(rest.outputs['Vector'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs['Vector'])
    n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=7.5; n2.inputs['Detail'].default_value=2; mp2=N.new('ShaderNodeMapping'); mp2.name='flow2'; mp2.inputs['Scale'].default_value=(1,1,.22); L.new(rest.outputs['Vector'],mp2.inputs[0]); L.new(mp2.outputs[0],n2.inputs['Vector'])
    nz=math_('ADD',math_('SUBTRACT',no.outputs[0],.5),math_('MULTIPLY',math_('SUBTRACT',n2.outputs[0],.5),.8))
    face=math_('SUBTRACT',1.0,lw.outputs['Facing'])
    h=math_('MULTIPLY',core.outputs['Fac'],1.0); h=math_('ADD',h,math_('MULTIPLY',nz,.34)); h=math_('ADD',h,math_('MULTIPLY',math_('SUBTRACT',face,.75),.34))
    ramp=N.new('ShaderNodeValToRGB'); cr=ramp.color_ramp; cr.interpolation='EASE'
    cols=[(0,'#d8420a'),(.16,'#ee5a0c'),(.32,'#fb7a18'),(.48,'#ff9a2c'),(.62,'#ffb950'),(.78,'#ffd98e'),(1,'#ffebbc')]
    while len(cr.elements)<len(cols): cr.elements.new(.5)
    for e,(p,c) in zip(cr.elements,cols): e.position=p; e.color=srgb(c)
    L.new(h,ramp.inputs[0])
    # cheeks
    ck=None
    for sx in(-1,1):
        vd=N.new('ShaderNodeVectorMath'); vd.operation='DISTANCE'; L.new(rest.outputs['Vector'],vd.inputs[0]); vd.inputs[1].default_value=(sx*.335,-.36,.50)
        c=math_('MULTIPLY',math_('SUBTRACT',1,math_('DIVIDE',vd.outputs['Value'],.15),cl=True),1.0); c=math_('SMOOTHSTEP',c) if False else c
        c=math_('POWER',c,.8); ck=c if ck is None else math_('ADD',ck,c,cl=True)
    mc=N.new('ShaderNodeMix'); mc.data_type='RGBA'; L.new(math_('MULTIPLY',ck,.95),mc.inputs[0]); L.new(ramp.outputs[0],mc.inputs[6]); mc.inputs[7].default_value=srgb('#ff6a4a')
    # blue foot
    zf=N.new('ShaderNodeMapRange'); L.new(sep.outputs[2],zf.inputs[0]); zf.inputs[1].default_value=.26; zf.inputs[2].default_value=.47; zf.inputs[3].default_value=1; zf.inputs[4].default_value=0; zf.interpolation_type='SMOOTHSTEP'
    mb=N.new('ShaderNodeMix'); mb.data_type='RGBA'; L.new(math_('MULTIPLY',zf.outputs[0],.85),mb.inputs[0]); L.new(mc.outputs[2],mb.inputs[6]); mb.inputs[7].default_value=srgb('#4f9dff')
    L.new(mb.outputs[2],em.inputs[0]); em.name='em'
    gl=N.new('ShaderNodeValue'); gl.name='glow'; st=N.new('ShaderNodeMapRange'); L.new(h,st.inputs[0]); st.inputs[1].default_value=.15; st.inputs[2].default_value=.85; st.inputs[3].default_value=1.0; st.inputs[4].default_value=2.15; st.interpolation_type='SMOOTHSTEP'
    L.new(math_('MULTIPLY',st.outputs[0],gl.outputs[0]),em.inputs[1])
    # transparency: tips and rim are thin gas, foot melts into the burner
    sm=N.new('ShaderNodeMapRange'); L.new(face,sm.inputs[0]); sm.inputs[1].default_value=.02; sm.inputs[2].default_value=.42; sm.inputs[3].default_value=.10; sm.inputs[4].default_value=1; sm.interpolation_type='SMOOTHSTEP'; a=sm.outputs[0]
    tipf=N.new('ShaderNodeMapRange'); L.new(sep.outputs[2],tipf.inputs[0]); tipf.inputs[1].default_value=1.45; tipf.inputs[2].default_value=2.45; tipf.inputs[3].default_value=1; tipf.inputs[4].default_value=.45
    a=math_('MULTIPLY',a,tipf.outputs[0]); a=math_('MULTIPLY',a,math_('SUBTRACT',1,math_('MULTIPLY',zf.outputs[0],.88)))
    L.new(a,mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(em.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0])
    return m
def halo_material():
    m=bpy.data.materials.new('halo'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); em.name='em'; tr=N.new('ShaderNodeBsdfTransparent'); mix=N.new('ShaderNodeMixShader')
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; g=N.new('ShaderNodeNewGeometry')
    r=N.new('ShaderNodeMapRange'); L.new(lw.outputs['Facing'],r.inputs[0]); r.inputs[1].default_value=1.0; r.inputs[2].default_value=.45; r.inputs[3].default_value=0; r.inputs[4].default_value=.10; r.interpolation_type='SMOOTHSTEP'
    at=N.new('ShaderNodeAttribute'); at.attribute_name='fade'; b=N.new('ShaderNodeMath'); b.operation='MULTIPLY'; L.new(r.outputs[0],b.inputs[0]); L.new(at.outputs['Fac'],b.inputs[1])
    bf=N.new('ShaderNodeMath'); bf.operation='SUBTRACT'; bf.inputs[0].default_value=1; L.new(g.outputs['Backfacing'],bf.inputs[1]); c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'; L.new(b.outputs[0],c.inputs[0]); L.new(bf.outputs[0],c.inputs[1])
    em.inputs[0].default_value=srgb('#ff7a1e'); L.new(c.outputs[0],mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(em.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0]); return m
def gas_material():
    m=bpy.data.materials.new('gas'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); tr=N.new('ShaderNodeBsdfTransparent'); mix=N.new('ShaderNodeMixShader')
    a=N.new('ShaderNodeAttribute'); a.attribute_name='u'; r=N.new('ShaderNodeValToRGB'); L.new(a.outputs['Fac'],r.inputs[0])
    cr=r.color_ramp; cr.elements[0].color=srgb('#2a6bff'); cr.elements[1].color=srgb('#6d62ff'); e=cr.elements.new(.35); e.color=srgb('#5fb4ff')
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.35
    al=N.new('ShaderNodeMath'); al.operation='MULTIPLY_ADD'; L.new(lw.outputs['Facing'],al.inputs[0]); al.inputs[1].default_value=-.62; al.inputs[2].default_value=.62
    f=N.new('ShaderNodeMapRange'); L.new(a.outputs['Fac'],f.inputs[0]); f.inputs[1].default_value=.35; f.inputs[2].default_value=1; f.inputs[3].default_value=1; f.inputs[4].default_value=0
    b=N.new('ShaderNodeMath'); b.operation='MULTIPLY'; L.new(al.outputs[0],b.inputs[0]); L.new(f.outputs[0],b.inputs[1])
    L.new(r.outputs[0],em.inputs[0]); em.inputs[1].default_value=1.7
    L.new(b.outputs[0],mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(em.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0]); return m
def setmesh(o,v,f,attrs={}):
    me=bpy.data.meshes.new(o.name); v=np.asarray(v,np.float32); f=np.asarray(f,np.int32)
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); k=f.shape[1]
    me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f))
    me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype=np.int32)); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    for n,(ty,a) in attrs.items():
        at=me.attributes.new(n,ty,'POINT'); at.data.foreach_set('vector' if ty=='FLOAT_VECTOR' else 'value',np.asarray(a,np.float32).ravel())
    m=o.data.materials[0] if o.data and o.data.materials else None
    old=o.data; o.data=me
    if m and not me.materials: me.materials.append(m)
    if old: bpy.data.meshes.remove(old)
def newobj(name,m,noshadow=True,nodiff=True):
    me=bpy.data.meshes.new(name); me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if noshadow: o.visible_shadow=False
    if nodiff: o.visible_diffuse=False
    return o
E_=dict(x=.232,z=.70,rx=.116,ry=.062,rz=.158)
class Fuego:
    def __init__(s,res=.026,loc=(0,0,0)):
        s.res=res; s.loc=np.array(loc,float); s.fire=emission_material(); s.body=newobj('fuego',s.fire); s.halom=halo_material(); s.halo=newobj('halo',s.halom); s.halo.visible_glossy=False; s.halo.hide_render=True; s.gas=newobj('gasring',gas_material())
        em=mat('eye','#0d0a09',.06,coat=1); s.eyes=[];s.lids=[];s.hl=[];s.lash=[]
        hm=mat('hl','#ffffff',.3,emit='#fffaf0',es=3.2); lm=s.lidmat(); km=mat('lash','#2a1208',.6)
        for sx in(-1,1):
            s.eyes.append(newobj('eye',em,True,True)); s.hl.append([newobj('h1',hm),newobj('h2',hm)]); s.lids.append(newobj('lid',lm)); s.lash.append(newobj('lash',km))
        d=bpy.data.lights.new('fl','POINT'); d.shadow_soft_size=.34; d.color=(1,.50,.20); s.light=bpy.data.objects.new('fl',d); bpy.context.collection.objects.link(s.light)
        d=bpy.data.lights.new('fl2','POINT'); d.shadow_soft_size=.16; d.color=(1,.56,.26); s.light2=bpy.data.objects.new('fl2',d); bpy.context.collection.objects.link(s.light2)
        d=bpy.data.lights.new('gl','POINT'); d.shadow_soft_size=.3; d.color=(.15,.35,1); s.gl=bpy.data.objects.new('gl',d); bpy.context.collection.objects.link(s.gl)
    def lidmat(s):
        m=bpy.data.materials.new('lidm'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; L=nt.links
        for n in list(N): N.remove(n)
        out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); lw=N.new('ShaderNodeLayerWeight'); r=N.new('ShaderNodeValToRGB')
        L.new(lw.outputs['Facing'],r.inputs[0]); r.color_ramp.elements[0].color=srgb('#ffdc98'); r.color_ramp.elements[1].color=srgb('#ffa845'); r.color_ramp.elements[1].position=.8; L.new(r.outputs[0],em.inputs[0]); L.new(em.outputs[0],out.inputs[0]); s.lidem=em; return m
    def ell(s,c,r,rot=None,n=28,a0=0,a1=math.pi,flip=False):
        u=np.linspace(0,2*np.pi,2*n,endpoint=False); w=np.linspace(a0,a1,n)
        U,Wq=np.meshgrid(u,w,indexing='ij'); p=np.stack([np.sin(Wq)*np.cos(U),np.sin(Wq)*np.sin(U),np.cos(Wq)],-1).reshape(-1,3)
        if rot is not None: p=p@rot.T
        p=p*np.array(r)+np.array(c); m=len(w); k=len(u); i=np.arange(k)[:,None]; j=np.arange(m-1)[None]
        i2=(i+1)%k; f=np.stack([i*m+j,i2*m+j,i2*m+j+1,i*m+j+1],-1).reshape(-1,4); return p,f
    def pose(s,t,ps):
        v,f,vh,fh=flame_mesh(t,ps,s.res); z=v[:,2]; 
        # core: inner flame shape = pale area on the front, lower half, with a tongue going up
        x=v[:,0]; y=v[:,1]
        def prof(peaks,base):   # layered licks: height of the tone's edge above each x
            h=np.full(x.shape,base)
            for px,ph,pw,sw,phs in peaks:
                xx=x-px-sw*np.sin(2.3*t+phs)*((z-.7).clip(0,1))-(.28*(z-1.0).clip(0,1.2)**1.5)
                pk=ph*(1+.06*np.sin(3.1*t+phs*2)); q=(1-np.abs(xx)/pw).clip(0,1); h=np.maximum(h,.42+(pk-.42)*q**.62)
            return h
        kx=np.abs(x)/np.interp(z,[.2,.45,.75,1.2,3],[.40,.47,.47,.44,.44])
        h1=prof([(-.05,1.50,.34,.05,0),(.19,1.22,.24,.05,2),(-.25,1.10,.19,.04,4)],.30); h2=prof([(-.02,2.02,.42,.06,1),(.30,1.46,.24,.05,3),(-.33,1.32,.20,.04,5),(.10,1.74,.3,.05,6)],.55)
        s1=1/(1+np.exp(-(h1-z)/.045)); s2=1/(1+np.exp(-(h2-z)/.075)); side=(1-((kx-.66)/.30).clip(0,1)**1.5)
        core=.16-.16*((z-1.7)/.8).clip(0,1)+.30*s2*(.35+.65*side)+.42*s1*side
        w=deform(v,ps)+s.loc
        setmesh(s.body,w,f[:,::-1],{'rest':('FLOAT_VECTOR',v),'core':('FLOAT',core)})
        setmesh(s.halo,deform(vh,ps)+s.loc,fh[:,::-1],{'fade':('FLOAT',np.interp(vh[:,2],[.4,.8,1.6,2.5],[0,.8,1,.7]))}); s.halom.node_tree.nodes['em'].inputs[1].default_value=ps.get('glow',1.)*.9
        mp=s.fire.node_tree.nodes['flow']; mp.inputs['Location'].default_value=(0,0,-t*.55)
        s.fire.node_tree.nodes['flow2'].inputs['Location'].default_value=(0,0,-t*.42); glow=ps.get('glow',1.); s.fire.node_tree.nodes['glow'].outputs[0].default_value=glow; s.lidem.inputs[1].default_value=glow*2.0
        # ---- face
        S=ps['s']; lx,ly=ps['look']; es=ps.get('eye',1.)
        for k,sx in enumerate((-1,1)):
            X=sx*E_['x']+lx*.055; Zz=E_['z']+ly*.045
            a=max(0.,1-(X/.50)**2-((Zz-.62)/.46)**2); Y=-.45*math.sqrt(a)-.012
            c=deform([X,Y,Zz],ps)+s.loc; tz=S*(1-ps['sq']*.6); txx=S*(1+ps['sq']*.25)
            r=(E_['rx']*es*txx,E_['ry']*es*S,E_['rz']*es*tz)
            yaw=sx*.34; R=np.array([[math.cos(yaw),-math.sin(yaw),0],[math.sin(yaw),math.cos(yaw),0],[0,0,1]])
            def put(o,p,f,flipc=False): setmesh(o,(p@R.T)+c,f)
            p,f=s.ell((0,0,0),r); put(s.eyes[k],p,f)
            hx,hy=-.36+lx*.12,.42+ly*.08
            yy=-math.sqrt(max(0,1-hx*hx-hy*hy)); p,f=s.ell((hx*r[0],yy*r[1]*1.0,hy*r[2]),(.030*es*txx,.012*S,.041*es*tz),n=14); 
            shut=ps['lid']; 
            put(s.hl[k][0],p,f); p,f=s.ell((.34*r[0],-math.sqrt(1-.34**2-.6**2)*r[1],-.60*r[2]),(.012*S,.008*S,.014*S),n=10); put(s.hl[k][1],p,f)
            # upper lid: dome shell that rotates down over the eye ball
            ang=math.radians(np.interp(shut,[0,.5,1],[-96,-10,46]))   # open -> behind; 1 -> closed
            ca,sa=math.cos(ang),math.sin(ang); RX=np.array([[1,0,0],[0,ca,-sa],[0,sa,ca]])
            tilt=ps.get('brow',0)*sx; RY=np.array([[math.cos(tilt),0,math.sin(tilt)],[0,1,0],[-math.sin(tilt),0,math.cos(tilt)]])
            r2=(r[0]*1.10,r[1]*1.30,r[2]*1.06)
            p,f=s.ell((0,0,0),r2,RY@RX,a1=math.pi/2); put(s.lids[k],p,f)
            u=np.linspace(0,2*np.pi,72,endpoint=False); q=np.linspace(0,2*np.pi,8,endpoint=False); U,Q=np.meshgrid(u,q,indexing='ij'); tr=.055
            p=np.stack([(1.0+tr*np.cos(Q))*np.cos(U),(1.0+tr*np.cos(Q))*np.sin(U),tr*1.2*np.sin(Q)],-1).reshape(-1,3)@(RY@RX).T*np.array(r2)
            i=np.arange(72)[:,None];j=np.arange(8)[None]; f=np.stack([i*8+j,((i+1)%72)*8+j,((i+1)%72)*8+(j+1)%8,i*8+(j+1)%8],-1).reshape(-1,4); put(s.lash[k],p,f)
            for o in(s.lids[k],s.lash[k]): o.hide_render=shut<.22
            s.eyes[k].hide_render=shut>.86; s.hl[k][0].hide_render=shut>.36; s.hl[k][1].hide_render=shut>.70
        # ---- gas ring
        V=[];F=[];Uu=[]; n=24; rng=np.arange(12)
        for i in range(n):
            a=2*np.pi*(i+.18)/n; L=(.17+.03*math.sin(23*t+i*2.4)+.02*math.sin(37*t+i*5.1))*ps.get('gas',1)
            for j,u in enumerate(np.linspace(0,1,10)):
                rad=.034*(math.sin(math.pi*min(1,(u*.92+.12))**.8)**.8 if u<1 else 0)*(1+.2*(ps.get('gas',1)-1))
                rr=.49+.13*u**.8*ps.get('gas',1)*1.0; zz=.145+L*(u**1.25)
                c=np.array([rr*math.cos(a),rr*math.sin(a),zz]); tt=np.array([-math.sin(a),math.cos(a),0]); up=np.array([-math.cos(a)*.6,-math.sin(a)*.6,.8])
                b0=len(V)
                for q in rng: th=2*np.pi*q/12; V.append(c+tt*rad*math.cos(th)+up*rad*math.sin(th)); Uu.append(u)
                if j: F+= [(b0-12+q,b0-12+(q+1)%12,b0+(q+1)%12,b0+q) for q in rng]
        setmesh(s.gas,np.array(V)+s.loc,np.array(F),{'u':('FLOAT',Uu)})
        # ---- light he throws on the kitchen
        fl=1+.05*math.sin(17*t)+.04*math.sin(29.3*t+1)+.03*math.sin(41*t+2)
        c=deform([0.02,-.05,.85],ps)+s.loc; s.light.location=c; s.light.data.energy=ps['power']*fl; s.light.data.shadow_soft_size=.34*S
        c=deform([.18+.05*math.sin(5*t),0,1.55],ps)+s.loc; s.light2.location=c; s.light2.data.energy=ps['power']*.42*(2-fl)
        s.gl.location=s.loc+np.array([0,0,.42]); s.gl.data.energy=6*ps.get('gas',1)
