import sys, os; sys.path.insert(0,'/tmp/w/k3d')
import time, math, numpy as np
from kit import *; import kit, kitchen, fuego3d, act
A=sys.argv[1:]; name=A[0]; times=[float(x) for x in A[1:]]
RX=int(os.environ.get('RX','360')); SPPv=int(os.environ.get('SPP','32'))
def setup():
    s=reset(); s.render.resolution_x=RX; s.render.resolution_y=RX*16//9; c=s.cycles; c.samples=SPPv
    c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transmission_bounces=2; c.transparent_max_bounces=16; c.sample_clamp_indirect=4; c.sample_clamp_direct=0
    c.caustics_reflective=False; c.caustics_refractive=False; c.adaptive_threshold=.03; c.adaptive_min_samples=12; c.use_light_tree=True; c.blur_glossy=.6
    if os.environ.get('GPU'):
        pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type=os.environ['GPU']; pr.get_devices()
        for d in pr.devices: d.use=d.type==os.environ['GPU']
        c.device='GPU'; c.denoising_use_gpu=True; print('DEVICES',[(d.name,d.type) for d in pr.devices if d.use],flush=True)
        assert any(d.use for d in pr.devices),'no GPU'
    c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='ACCURATE'; s.render.use_persistent_data=True; s.render.threads_mode='AUTO'
    s.view_settings.view_transform=os.environ.get('VT','AgX'); s.view_settings.look=os.environ.get('LOOK','AgX - Medium High Contrast' if os.environ.get('VT','AgX')=='AgX' else 'None')
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_depth='16'
    world('#20304f',.10); M,R=kitchen.build()
    # moon through a window on the left: sun lamp + window frame as a gobo
    d=bpy.data.lights.new('moon','SUN'); d.energy=2.6; d.angle=math.radians(.9); d.color=(.36,.52,1); o=bpy.data.objects.new('moon',d); bpy.context.collection.objects.link(o)
    dirv=Vector((.80,.95,-.62)); o.rotation_euler=dirv.to_track_quat('-Z','Y').to_euler()
    # gobo plate: big dark card with panes, placed up the light's path from the wall point
    c0=Vector((-.75,5,3.25))-dirv.normalized()*9; q=dirv.to_track_quat('-Z','Y'); mk=kit.mat('gobo','#000000',1); V=[];F=[]
    def quad(x0,y0,x1,y1):
        n=len(V); V.extend([tuple(c0+q@Vector(p)) for p in((x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0))]); F.append((n,n+1,n+2,n+3))
    W_,H_=1.05,1.55
    quad(-14,-14,-W_,14); quad(W_,-14,14,14); quad(-W_,-14,W_,-H_); quad(-W_,H_,W_,14)
    for x in(0,): quad(x-.05,-H_,x+.05,H_)
    for y in(-.52,.52): quad(-W_,y-.05,W_,y+.05)
    g=kitchen.obj('gobo',V,F,mk,False); g.visible_camera=False; g.visible_glossy=False; g.visible_diffuse=False
    area((-6,-3,6.5),(0,2,1.5),5,70,'#4a6cc8'); area((5,-1,7),(1,4,2),2.5,28,'#5a78d8')
    area((-3.5,-8,5.5),(0,-1.5,0),3,190,'#6f8ce0'); area((2.2,-5.2,.9),(0,-1.8,-.8),1.5,62,'#c3c8ea')
    # something for polished metal to mirror: soft window and dim room
    e=kitchen.box('refl',(-5,-9,4),(3,.1,5),kit.mat('re','#000',1,emit='#5d7fd6',es=.55),0); e.visible_camera=False; e.visible_shadow=False; e.visible_diffuse=False
    F_=fuego3d.Fuego(res=float(os.environ.get('RES','.026'))); emb=act.Embers()
    dc=bpy.data.cameras.new('c'); cam_=bpy.data.objects.new('c',dc); bpy.context.collection.objects.link(cam_); s.camera=cam_; dc.sensor_fit='VERTICAL'
    dc.dof.use_dof=True
    if os.environ.get('CROP'): x0,x1,y0,y1=map(float,os.environ['CROP'].split(',')); r=s.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x=x0; r.border_max_x=x1; r.border_min_y=y0; r.border_max_y=y1
    return s,F_,emb,cam_,R
s,Fg,emb,cam_,R=setup()
base=[p.rotation_euler.copy() for p in R['pans']]
def frame(t):
    ps=act.pose(t); Fg.pose(t,ps); emb.pose(t)
    loc,to,half,fst=act.camera(t); cam_.location=loc; v=Vector(to)-Vector(loc); cam_.rotation_euler=v.to_track_quat('-Z','Y').to_euler(); cam_.data.angle=2*math.atan(half/v.length)
    cam_.data.dof.focus_distance=(Vector((0,-.45,1.0))-Vector(loc)).dot(v.normalized()); cam_.data.dof.aperture_fstop=fst
    for i,p in enumerate(R['pans']): p.rotation_euler=(base[i][0]+act.swing(t,i)*.6,base[i][1]+act.swing(t,i),0)
    R['knobs'][2].rotation_euler=(0,math.radians(act.knob(t)),0)
if __name__=='__main__':
    os.makedirs(f'/tmp/w/out/{name}',exist_ok=True); fps=float(os.environ.get('FPS','24'))
    for t in times:
        if os.path.exists(f'/tmp/w/out/{name}/{int(round(t*fps)):04d}.png') and os.environ.get('SKIP'): continue
        t0=time.time(); frame(t); s.cycles.seed=int(os.environ['SEED']) if 'SEED' in os.environ else int(round(t*fps)); s.render.filepath=f'/tmp/w/out/{name}/{int(round(t*fps)):04d}.png'
        t1=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',t,'geo %.1f render %.1f'%(t1-t0,time.time()-t1),flush=True)
