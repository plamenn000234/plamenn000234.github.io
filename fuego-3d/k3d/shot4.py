import sys,os; EXE=sys.executable; ENV=dict(os.environ)
import sys,os,math,time; A=sys.argv[1:]; name=A[0]; times=[float(x) for x in A[1:]]; sys.argv=['shot','x']; sys.path.insert(0,'/tmp/w/k3d')
os.environ.setdefault('RES','.06'); GR=os.environ.get('R3','.007'); import shot; from kit import *; import fm4,act,importlib
AC=importlib.import_module(os.environ.get('ACT','act4')); s,Fg,emb,cam_,R=shot.s,shot.Fg,shot.emb,shot.cam_,shot.R; OLD=[Fg.body,Fg.halo,*Fg.eyes,*Fg.lids,*Fg.lash,*[h for q in Fg.hl for h in q],Fg.gas]
Fu=fm4.Fuego4(float(GR)); cam_.data.sensor_fit='VERTICAL'; Fg.gl.visible_glossy=False
P(emb.m).inputs['Emission Color'].default_value=srgb('#ff6a14'); P(emb.m).inputs['Emission Strength'].default_value=7
def frame(t,pre=None):
    ps=AC.pose(t); old=dict(act.pose(min(t,5.)),gas=ps['gas']); Fg.pose(t,old)
    for o in OLD: o.hide_render=True
    emb.pose(t-1.02); [setattr(o,'scale',(o.scale[0]*.55,o.scale[0]*.55,o.scale[0]*.8)) for o in emb.o]; Fu.pose(t,ps,pre); k=ps['s']*(1-ps['sq']); up=ps.get('up',0); P=ps['power']*(1+.04*math.sin(17*t)+.03*math.sin(29.3*t+1)); x=ps['lean']
    Fg.light.location=(x*.8,-.10,.29+up+.74*k); Fg.light.data.energy=P; Fg.light.data.shadow_soft_size=.35*ps['s']; Fg.light2.location=(.12+x*1.4+.04*math.sin(5*t),0,.29+up+1.2*k); Fg.light2.data.energy=P*.35
    loc,to,half,fst=AC.camera(t); cam_.location=loc; v=Vector(to)-Vector(loc); cam_.rotation_euler=v.to_track_quat('-Z','Y').to_euler(); cam_.data.angle=2*math.atan(half/v.length); cam_.data.dof.focus_distance=v.length-.42; cam_.data.dof.aperture_fstop=fst
    for i,p in enumerate(R['pans']): p.rotation_euler=(shot.base[i][0]+act.swing(t-.12,i)*.6,shot.base[i][1]+act.swing(t-.12,i),0)
    R['knobs'][2].rotation_euler=(0,math.radians(-55),0)
D=f'/tmp/w/out/{name}'; os.makedirs(D,exist_ok=True); fps=float(os.environ.get('FPS','24'))
times=[t for t in times if not(os.environ.get('SKIP') and os.path.exists(f'{D}/{int(round(t*fps)):04d}.png'))]
import subprocess,tempfile,pickle; NW=min(int(os.environ.get('NW','3')),len(times)); J=tempfile.mkdtemp(); W_=[subprocess.Popen([EXE,'/tmp/w/k3d/prep4.py',J,GR,os.environ.get('ACT','act4'),str(k),*map(repr,times[k::NW])],env=ENV) for k in range(NW)]
def ready(i,t):
    f=f'{J}/{t!r}.pkl'
    while not os.path.exists(f):
        if W_[i%NW].poll() not in(None,0): raise RuntimeError('geometry worker failed')
        time.sleep(.03)
    r=pickle.load(open(f,'rb')); os.remove(f); return r
for i,t in enumerate(times):
    p=f'{D}/{int(round(t*fps)):04d}.png'
    t0=time.time(); frame(t,ready(i,t)); s.cycles.seed=int(os.environ.get('SEED','5')); s.render.filepath=p; t1=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',t,'geo %.1f render %.1f'%(t1-t0,time.time()-t1),flush=True)

