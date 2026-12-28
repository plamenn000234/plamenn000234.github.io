"""key frames in the film kitchen for Modal: key5.py o 0 1 2 ... (index = row of KEYS)"""
import sys,os; A=sys.argv[1:]; sys.path.insert(0,'/tmp/w/k3d')
import time,math; from kit import *; import kit
RX=int(os.environ.get('RX','540')); s=reset(); s.render.resolution_x=RX; s.render.resolution_y=RX*16//9; c=s.cycles; c.samples=int(os.environ.get('SPP','32')); c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=4; c.transparent_max_bounces=24; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False; c.adaptive_threshold=.03; c.use_light_tree=True; c.blur_glossy=.6; c.denoising_prefilter='ACCURATE'
s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.render.image_settings.color_depth='16'; world('#1a2744',.12)
G_=os.environ.get('GPU')
if G_:
    pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type=G_; pr.get_devices()
    for d in pr.devices: d.use=d.type==G_
    c.device='GPU'; c.denoising_use_gpu=True; print('DEVICES',[(d.name,d.type) for d in pr.devices if d.use],flush=True)
import set5,eye5; M,R=set5.build5(); FU={k:eye5.Fuego5(float(os.environ.get('R3','.0095')),k) for k in('iris','bean')}
KEYS=[('iris','proud','hero'),('iris','wow','hero'),('iris','angry','hero'),('iris','calm','wide'),('bean','proud','hero'),('bean','wow','hero'),('bean','angry','hero'),('bean','calm','wide')]
POSE=dict(proud=dict(t=2.3,s=1.0,lid=.30,look=(.25,.25),yaw=-6,brow=-.02,en=1.0,power=330,**{'raise':.5}),wow=dict(t=5.2,s=1.10,sq=-.08,eye=1.12,look=(.3,.7),yaw=-4,en=1.4,power=460,pup=.8,**{'raise':1.6}),angry=dict(t=3.1,s=1.08,lid=.26,brow=.42,en=1.45,look=(0,0),power=430),calm=dict(t=1.,s=1.,look=(.2,.1),yaw=-5,power=330,**{'raise':.7}))
L1=set5.light('POINT',(0,0,1),1,'#ffb070',.35); L2=set5.light('POINT',(0,0,1),1,'#ffc080',.2)
gl=set5.light('POINT',(0,0,.5),14,'#3f6cff',.3); gl.visible_glossy=False
CAMS=dict(hero=((.55,-4.75,1.66),(.02,0,1.22),1.55,.48),wide=((-1.7,-6.4,2.1),(.25,0,1.6),2.3,.22))
cd=bpy.data.cameras.new('c'); cam_=bpy.data.objects.new('c',cd); bpy.context.collection.objects.link(cam_); s.camera=cam_; cd.sensor_fit='VERTICAL'; cd.dof.use_dof=True; cd.clip_end=200
os.makedirs('/tmp/w/out/'+A[0],exist_ok=True); fps=float(os.environ.get('FPS','1'))
for a in A[1:]:
    i=int(round(float(a)*fps)); st,pn,cn=KEYS[i]; ps=POSE[pn]; t0=time.time()
    for k_,f in FU.items():
        for o in [f.vol,f.gas.v,*f.eyes,*f.brows,*f.sock]:
            if o: o.hide_render=k_!=st
    FU[st].pose(ps['t'],ps); [setattr(o,'hide_render',False) for o in (FU[st].vol,FU[st].gas.v)]; k=ps['s']; P_=ps['power']
    L1.location=(0,-.10,.29+.74*k); L1.data.energy=P_; L1.data.shadow_soft_size=.35*k; L2.location=(.15,0,.29+1.2*k); L2.data.energy=P_*.35
    loc,to,half,fst=CAMS[cn]; v=Vector(to)-Vector(loc); cam_.location=loc; cam_.rotation_euler=v.to_track_quat('-Z','Y').to_euler(); cd.angle=2*math.atan(half/v.length); cd.dof.focus_distance=v.length-.42; cd.dof.aperture_fstop=fst
    t1=time.time(); s.render.filepath=f'/tmp/w/out/{A[0]}/{i:04d}.png'; bpy.ops.render.render(write_still=True); print('FRAME',a,'geo %.1f render %.1f'%(t1-t0,time.time()-t1),flush=True)
