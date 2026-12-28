"""Film eyes: warm white, amber iris with fibres, pupil, big soft catch light, thick lash line, glowing lids; flame brows."""
from fm4 import *
from kitchen import tube
def eye_material5(sx,style='iris'):
    m,N,K,ou=nodes('eye5%d'%sx); p,s=objz(N,K); x=mth(N,K,'MULTIPLY',s[0],sx); z=s[2]; V={}
    for n in('lid','tilt','curve','low','lx','lz','skin','shut','pup'): q=N.new('ShaderNodeValue'); q.name=n; V[n]=q.outputs[0]
    M=lambda o,a,b: mth(N,K,o,a,b); x2=M('MULTIPLY',x,x); r=M('POWER',M('ADD',x2,M('MULTIPLY',z,z)),.5)
    top=M('ADD',M('ADD',V['lid'],M('MULTIPLY',x2,V['curve'])),M('MULTIPLY',x,V['tilt'])); bot=M('SUBTRACT',V['low'],M('MULTIPLY',x2,mth(N,K,'MULTIPLY_ADD',V['low'],.75,.55)))
    dt=M('SUBTRACT',top,z); db=M('SUBTRACT',z,bot); up=mr(N,K,dt,-.015,.015,1,0); lo=M('MAXIMUM',mr(N,K,db,-.015,.015,1,0),M('MULTIPLY',V['shut'],M('SUBTRACT',1,up)))
    lash=M('MAXIMUM',mr(N,K,mth(N,K,'ABSOLUTE',M('ADD',dt,.03)),.045,.075,1,0),M('MULTIPLY',mr(N,K,mth(N,K,'ABSOLUTE',db),.02,.05,1,0),.75))
    def mix(f,a,b):
        q=N.new('ShaderNodeMix'); q.data_type='RGBA'; (K.new(f,q.inputs[0]) if not isinstance(f,(int,float)) else setattr(q.inputs[0],'default_value',f))
        for i,v in((6,a),(7,b)):
            if isinstance(v,str): q.inputs[i].default_value=srgb(v)
            else: K.new(v,q.inputs[i])
        return q.outputs[2]
    ax=M('DIVIDE',M('SUBTRACT',s[0],V['lx']),1.); az=M('SUBTRACT',z,V['lz']); IR=(.74,.70) if style=='iris' else (.93,.95)
    ri=M('POWER',M('ADD',M('POWER',M('DIVIDE',ax,IR[0]),2),M('POWER',M('DIVIDE',az,IR[1]),2)),.5); ang=M('ARCTAN2',az,ax)
    cx=N.new('ShaderNodeCombineXYZ'); K.new(M('MULTIPLY',ang,3.2),cx.inputs[0]); K.new(M('MULTIPLY',ri,.9),cx.inputs[1]); nz=N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=4.5; nz.inputs['Detail'].default_value=3; K.new(cx.outputs[0],nz.inputs[0])
    lit=mr(N,K,az,.35,-.55,0,1)     # iris glows from below, as if the fire shone through
    irc=mix(M('MULTIPLY',lit,mr(N,K,nz.outputs[0],.30,.70,.55,1)),'#5a230a','#ff9a24') if style=='iris' else mix(M('MULTIPLY',lit,mr(N,K,nz.outputs[0],.30,.70,.4,1)),'#140907','#a34a16')
    irc=mix(mr(N,K,ri,.80,1.0,0,1),irc,'#2a0f06'); pw=.50 if style=='iris' else .66; pu=M('SUBTRACT',1,mth(N,K,'MULTIPLY',mr(N,K,M('SUBTRACT',ri,M('MULTIPLY',V['pup'],pw)),-.05,.06,0,1),1.)); irc=mix(pu,irc,'#0a0403')
    wh=mix(mr(N,K,r,.55,1.0,0,1),'#fffaf0','#ffc48a') if style=='iris' else mix(1.,'#2a120a','#1a0b07'); ball=mix(mr(N,K,ri,.96,1.05,1,0),wh,irc)
    sh=mr(N,K,dt,.02,.42,.72,0); ball=mix(sh,ball,'#1a0906')       # shade of the lid
    def disc(cx_,cz_,rx,rz,so=(.72,1.18)):
        a=M('DIVIDE',M('SUBTRACT',s[0],cx_),rx); b=M('DIVIDE',M('SUBTRACT',z,cz_),rz); return mr(N,K,M('ADD',M('MULTIPLY',a,a),M('MULTIPLY',b,b)),*so,1,0)
    h=M('MAXIMUM',disc(M('ADD',M('MULTIPLY',V['lx'],.6),-.24),M('ADD',M('MULTIPLY',V['lz'],.6),.30),.215,.20),M('MULTIPLY',disc(M('ADD',M('MULTIPLY',V['lx'],.6),.27),M('ADD',M('MULTIPLY',V['lz'],.6),-.34),.10,.085),.85)); h=M('MULTIPLY',h,mr(N,K,dt,.02,.10,0,1)); ball=mix(h,ball,'#fffaf2')
    b=N.new('ShaderNodeBsdfPrincipled'); b.inputs['Coat Roughness'].default_value=.05; wet=mr(N,K,dt,.10,.34,0,1); K.new(M('MULTIPLY',wet,.55),b.inputs['Coat Weight']); K.new(M('MULTIPLY',wet,.2),b.inputs['Specular IOR Level']); b.inputs['Roughness'].default_value=.3
    K.new(ball,b.inputs['Base Color']); K.new(ball,b.inputs['Emission Color']); K.new(mth(N,K,'MULTIPLY_ADD',h,.7,1.25 if style=='iris' else .85),b.inputs['Emission Strength'])
    over=M('MULTIPLY',dt,-1); lt=M('MULTIPLY',mr(N,K,over,.02,.42,0,1),M('SUBTRACT',1,M('MULTIPLY',mr(N,K,r,.62,.98,0,1),mr(N,K,z,.0,.45,0,1)))); skin=mix(lt,'#ff9430','#ffd888'); low_=mix(mr(N,K,db,-.5,-.02,1,0),'#ffb04e','#ffcb7a')
    ld=M('MAXIMUM',lash,M('MULTIPLY',M('SUBTRACT',1,up),M('SUBTRACT',1,lo))); lids=mix(ld,mix(lo,skin,low_),'#260d06'); e=N.new('ShaderNodeEmission'); K.new(lids,e.inputs[0]); K.new(V['skin'],e.inputs[1])
    rim=M('MULTIPLY',mr(N,K,r,.945,.985,0,1),1.); isl=M('MAXIMUM',M('MAXIMUM',M('MAXIMUM',up,lo),lash),rim)     # a thin dark contour all round
    m1=N.new('ShaderNodeMixShader'); K.new(isl,m1.inputs[0]); K.new(b.outputs[0],m1.inputs[1]); K.new(e.outputs[0],m1.inputs[2]); fade=M('MAXIMUM',M('SUBTRACT',1,M('MAXIMUM',up,lo)),M('MAXIMUM',lash,mr(N,K,r,.86,.995,1,0)))
    ge=N.new('ShaderNodeNewGeometry'); vis=M('MULTIPLY',fade,ge.outputs['Backfacing']); tr=N.new('ShaderNodeBsdfTransparent'); ms=N.new('ShaderNodeMixShader'); K.new(vis,ms.inputs[0]); K.new(tr.outputs[0],ms.inputs[1]); K.new(m1.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],ou.inputs[0]); return m
def brow_material(sx):
    """a lick of flame: hot at the root, deeper towards the tip, edges melt into the body"""
    m,N,K,ou=nodes('brow%d'%sx); p,s=objz(N,K); x=mth(N,K,'MULTIPLY',s[0],sx); f=mr(N,K,x,-.09,.115,0,1)
    q=N.new('ShaderNodeValToRGB'); e=q.color_ramp.elements; e[0].position=0; e[0].color=srgb('#ff7a14'); e[1].position=1; e[1].color=srgb('#ff6a10'); k=e.new(.42); k.color=srgb('#e2440a'); K.new(f,q.inputs[0])
    em=N.new('ShaderNodeEmission'); K.new(q.outputs[0],em.inputs[0]); em.inputs[1].default_value=1.0
    lw=N.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; a=mth(N,K,'MULTIPLY',mr(N,K,lw.outputs['Facing'],.35,.97,1,0),mth(N,K,'MULTIPLY',mr(N,K,f,0,.10,.0,1),mr(N,K,f,.80,1,1,.0)))
    tr=N.new('ShaderNodeBsdfTransparent'); ms=N.new('ShaderNodeMixShader'); K.new(a,ms.inputs[0]); K.new(tr.outputs[0],ms.inputs[1]); K.new(em.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],ou.inputs[0]); return m
def socket_material():
    """soft warm shade round the eye, so that it sits in the flame and not on it"""
    m,N,K,ou=nodes('socket'); p,s=objz(N,K); M=lambda o,a,b: mth(N,K,o,a,b); r=M('POWER',M('ADD',M('MULTIPLY',s[0],s[0]),M('MULTIPLY',s[2],s[2])),.5)
    em=N.new('ShaderNodeEmission'); em.inputs[0].default_value=srgb('#f58a2c'); a=M('MULTIPLY',M('POWER',mr(N,K,r,.60,1.0,1,0),1.5),.42)
    tr=N.new('ShaderNodeBsdfTransparent'); ms=N.new('ShaderNodeMixShader'); K.new(a,ms.inputs[0]); K.new(tr.outputs[0],ms.inputs[1]); K.new(em.outputs[0],ms.inputs[2]); K.new(ms.outputs[0],ou.inputs[0]); return m
class Fuego5(Fuego4):
    def __init__(s,res=.0075,style='iris'):
        super().__init__(res); s.style=style; s.brows=[]; s.ES=(.118,.060,.142) if style=='iris' else (.100,.055,.134)
        for sx,e in zip((-1,1),s.eyes): e.data.materials.clear(); e.data.materials.append(eye_material5(sx,style))
        s.sock=[]; sm=socket_material()
        for sx in(-1,1):   # a small flame lick for a brow: thick inside, tip flicks up outside
            o=tube('brow',[(-.098*sx,.004,-.020),(-.085*sx,-.004,-.012),(-.045*sx,-.012,.014),(.015*sx,-.012,.028),(.070*sx,-.002,.018),(.128*sx,.026,-.016)],.028,brow_material(sx),[.15,.85,1.25,1.05,.62,.0],res=10); o.parent=s.root; o.visible_shadow=False; s.brows.append(o)
            bpy.ops.mesh.primitive_plane_add(size=2,rotation=(math.pi/2,0,0)); q=bpy.context.object; bpy.ops.object.transform_apply(rotation=True); q.data.materials.append(sm); q.parent=s.root; q.visible_shadow=False; s.sock.append(q)
    def pose(s,t,ps,pre=None):
        super().pose(t,ps,pre); lx,ly=ps.get('look',(0,0)); br=ps.get('brow',0.); ra=ps.get('raise',0.); lid=ps.get('lid',0.); es=ps.get('eye',1.)
        for i,(sx,e,o) in enumerate(zip((-1,1),s.eyes,s.brows)):
            n=e.data.materials[0].node_tree.nodes; g=.30 if s.style=='iris' else .10; n['lx'].outputs[0].default_value=lx*g; n['lz'].outputs[0].default_value=ly*g*.7; n['pup'].outputs[0].default_value=ps.get('pup',1.)
            l=lid if isinstance(lid,(int,float)) else lid[i]; x,y,z=e.location; yw=e.rotation_euler[2]; h=s.ES[2]*es+.052+.045*ra-.050*max(0,br)/.45-.035*l*(1 if br<.1 else 0)
            q=s.sock[i]; q.location=(x+math.sin(yw)*.034,y-.030,z); q.rotation_euler=e.rotation_euler; q.scale=(s.ES[0]*es*1.75,1,s.ES[2]*es*1.6)
            o.location=(x+math.sin(yw)*.02-sx*.014*max(0,br)/.45,y-.012+.18*max(0,z+h-.62),z+h); o.rotation_euler=(0,sx*(.16*ra-.02-1.15*br) ,yw)
