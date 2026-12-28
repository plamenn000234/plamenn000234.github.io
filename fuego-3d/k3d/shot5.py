import os; os.environ.setdefault('ACT','act5')
"""frames of the studio-look scene: shot5.py OUT t0 t1 ... (ACT=act5)"""
import sys,os; A=sys.argv[1:]; sys.path.insert(0,'/tmp/w/k3d')
EXE=sys.executable; ENV=dict(os.environ)
import time,math,importlib,subprocess,tempfile,pickle; from kit import *; import kit
RX=int(os.environ.get('RX','540')); s=reset(); s.render.resolution_x=RX; s.render.resolution_y=RX*16//9; c=s.cycles; c.samples=int(os.environ.get('SPP','32')); c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=4; c.transparent_max_bounces=24; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False; c.adaptive_threshold=.03; c.use_light_tree=True; c.blur_glossy=.6; c.denoising_prefilter='ACCURATE'
s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.render.image_settings.color_depth='16'; world('#1a2744',.12)
G_=os.environ.get('GPU')
if G_:
    pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type=G_; pr.get_devices()
    for d in pr.devices: d.use=d.type==G_
    c.device='GPU'; c.denoising_use_gpu=True; print('DEVICES',[(d.name,d.type) for d in pr.devices if d.use],flush=True)
from mathutils import Matrix,Vector
import set5,eye5,act; M,R=set5.build5(); GR=os.environ.get('R3','.0075'); STYLE=os.environ.get('EYES','bean'); Fu=eye5.Fuego5(float(GR),STYLE); AC=importlib.import_module(os.environ['ACT'])
L1=set5.light('POINT',(0,0,1),1,'#ffb070',.35); L2=set5.light('POINT',(0,0,1),1,'#ffc080',.2); gl=set5.light('POINT',(0,0,.5),14,'#3f6cff',.3); gl.visible_glossy=False
cd=bpy.data.cameras.new('c'); cam_=bpy.data.objects.new('c',cd); bpy.context.collection.objects.link(cam_); s.camera=cam_; cd.sensor_fit='VERTICAL'; cd.dof.use_dof=True; cd.clip_end=200
emb=act.Embers(); P(emb.m).inputs['Emission Color'].default_value=srgb('#ff6a14'); P(emb.m).inputs['Emission Strength'].default_value=7
# the pot: lid and knob move together, round a point of the rim
POT=Vector((1.95,2.55,1.92)); Lk=bpy.data.objects['lk']; Ld=bpy.data.objects['lid']; bpy.context.view_layer.update(); Lk.parent=Ld; Lk.matrix_parent_inverse=Ld.matrix_world.inverted()
def pose_lid(t):
    a,phi=AC.lid(t); ax=Vector((math.cos(phi),math.sin(phi),0)); q=Matrix.Rotation(a,4,ax); piv=Vector((-math.sin(phi),math.cos(phi),0))*-1.0     # the far rim stays down, the near rim hops
    Ld.matrix_world=Matrix.Translation(POT+piv+Vector((0,0,.22*a)))@q@Matrix.Translation(-piv)
class Steam:
    """soft puffs that leave the rim, billow and thin out; always face the camera"""
    def __init__(s,n=16):
        s.o=[]; r=np.random.RandomState(8); s.P=[(r.rand(),r.uniform(1.5,2.3),r.uniform(-1,1),r.uniform(-.3,.3),r.uniform(0,50)) for _ in range(n)]
        for i in range(n):
            m=bpy.data.materials.new('steam%d'%i); m.use_nodes=True; N=m.node_tree.nodes; K=m.node_tree.links; N.clear(); ou=N.new('ShaderNodeOutputMaterial'); tc=N.new('ShaderNodeTexCoord'); gr=N.new('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; K.new(tc.outputs['Object'],gr.inputs[0])
            nz=N.new('ShaderNodeTexNoise'); nz.noise_dimensions='4D'; nz.name='n'; nz.inputs['Scale'].default_value=1.7; nz.inputs['Detail'].default_value=4; K.new(tc.outputs['Object'],nz.inputs['Vector']); f=N.new('ShaderNodeMapRange'); f.inputs[1].default_value=.36; f.inputs[2].default_value=.72; K.new(nz.outputs[0],f.inputs[0])
            def mu(a,b,op='MULTIPLY'):
                q=N.new('ShaderNodeMath'); q.operation=op; K.new(a,q.inputs[0]); (K.new(b,q.inputs[1]) if not isinstance(b,(int,float)) else setattr(q.inputs[1],'default_value',b)); return q.outputs[0]
            k=N.new('ShaderNodeValue'); k.name='a'; al=mu(mu(mu(gr.outputs['Fac'],1.3,'POWER'),f.outputs[0]),k.outputs[0]); e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=srgb('#e6e4ee'); e.inputs[1].default_value=.85; tr=N.new('ShaderNodeBsdfTransparent'); mx=N.new('ShaderNodeMixShader'); K.new(al,mx.inputs[0]); K.new(tr.outputs[0],mx.inputs[1]); K.new(e.outputs[0],mx.inputs[2]); K.new(mx.outputs[0],ou.inputs[0])
            q=mesh('steam',[(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[(0,1,2,3)],m,False); q.visible_shadow=q.visible_diffuse=q.visible_glossy=False; s.o.append(q)
    def pose(s,t,rot):
        for q,(ph,life,x,y,w) in zip(s.o,s.P):
            u=(t/life+ph)%1; born=t-u*life; k=AC.steam(max(0,born)); a=k*min(1,u/.12)*(1-u)**1.4; q.hide_render=a<.01
            if q.hide_render: continue
            z=.10+1.75*u**.85*(.6+.4*k); r=.22+.75*u; q.location=(1.95+.92*x+.35*u*x+.10*math.sin(2.2*t+w),2.55-.55-.25*abs(y),1.92+z); q.scale=(r,r*1.25,1); q.rotation_euler=rot; n=q.data.materials[0].node_tree.nodes; n['a'].outputs[0].default_value=min(1,a*1.7); n['n'].inputs['W'].default_value=w+.5*t
st=Steam(22)
gl2=set5.light('POINT',(1.95,2.45,.42),10,'#3f6cff',.3); gl2.visible_glossy=False; G2=None
def frame(t,pre=None):
    ps=AC.pose(t); Fu.pose(t,ps,pre); emb.pose(t-2.72); [setattr(o,'scale',(o.scale[0]*.55,o.scale[0]*.55,o.scale[0]*.8)) for o in emb.o]; pose_lid(t)
    global G2
    if G2 is None: G2=bpy.data.objects.new('gas_pot',Fu.gas.v.data); bpy.context.collection.objects.link(G2); G2.location=(1.95,2.45,-.02); G2.scale=(1.25,1.25,.85); G2.rotation_euler=(0,0,.7); G2.visible_shadow=G2.visible_diffuse=False     # the pot stands on a lit burner too
    k=ps['s']*(1-ps['sq']); E_=ps['power']*(1+.035*math.sin(17*t)+.025*math.sin(29.3*t+1)); x=ps['lean']; L1.location=(x*.8,-.10,.29+.74*k); L1.data.energy=E_; L1.data.shadow_soft_size=.35*ps['s']; L2.location=(.15+x*1.4+.04*math.sin(5*t),0,.29+1.2*k); L2.data.energy=E_*.35; gl.data.energy=14*ps['gas']
    loc,to,half,fst,fo=AC.camera(t); v=Vector(to)-Vector(loc); cam_.location=loc; cam_.rotation_euler=v.to_track_quat('-Z','Y').to_euler(); cd.angle=2*math.atan(half/v.length); f=v.normalized(); d0=v.length-.42; d1=(Vector((1.95,1.6,1.9))-Vector(loc)).dot(f); cd.dof.focus_distance=d0+(d1-d0)*fo; cd.dof.aperture_fstop=fst; st.pose(t,cam_.rotation_euler)
D=f'/tmp/w/out/{A[0]}'; os.makedirs(D,exist_ok=True); fps=float(os.environ.get('FPS','60')); times=[float(x) for x in A[1:]]; times=[t for t in times if not(os.environ.get('SKIP') and os.path.exists(f'{D}/{int(round(t*fps)):04d}.png'))]
NW=min(int(os.environ.get('NW','2')),len(times)); J=tempfile.mkdtemp(); W_=[subprocess.Popen([EXE,'/tmp/w/k3d/prep4.py',J,GR,os.environ['ACT'],str(k),*map(repr,times[k::NW])],env=ENV) for k in range(NW)]
def ready(i,t):
    f=f'{J}/{t!r}.pkl'
    while not os.path.exists(f):
        if W_[i%NW].poll() not in(None,0): raise RuntimeError('geometry worker failed')
        time.sleep(.03)
    r=pickle.load(open(f,'rb')); os.remove(f); return r
for i,t in enumerate(times):
    t0=time.time(); frame(t,ready(i,t)); c.seed=int(os.environ.get('SEED','5')); s.render.filepath=f'{D}/{int(round(t*fps)):04d}.png'; t1=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',t,'geo %.1f render %.1f'%(t1-t0,time.time()-t1),flush=True)
