"""Fuego 3D frames on Modal GPUs. modal run render.py --frames 8,37,49,54,72 --gpus L40S --name test"""
import modal, os, time, json, pathlib, subprocess, re
HERE=pathlib.Path(__file__).parent
app=modal.App('fuego-3d')
img=(modal.Image.debian_slim(python_version='3.13').apt_install('xorg','libxkbcommon0','libegl1','libgomp1')
     .pip_install('bpy==5.3.1','scipy','scikit-image','pillow','imageio','opencv-python-headless')
     .add_local_dir(HERE/'k3d','/tmp/w/k3d',ignore=['__pycache__']))
def finish(idx):   # bloom, vignette and grain here, so that only light 8-bit pictures travel (16-bit PNGs of 480 frames pass the 2 GB asset limit)
    import sys,cv2; from concurrent.futures import ThreadPoolExecutor; sys.path.insert(0,'/tmp/w/k3d'); import post
    def one(i): post.post(f'/tmp/w/out/o/{i:04d}.png',f'/tmp/w/out/o/{i:04d}.jpg',i); return i,open(f'/tmp/w/out/o/{i:04d}.jpg','rb').read()
    with ThreadPoolExecutor(6) as ex: return dict(ex.map(one,idx))
def work(idx,env,fps):
    t0=time.time(); ts=[repr(i/fps) for i in idx]
    p=subprocess.Popen(['python','-u','/tmp/w/k3d/'+env.get('SCRIPT','shot.py'),'o',*ts],env={**os.environ,'FPS':str(fps),**env},stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    out=''
    for l in p.stdout: out+=l; print(round(time.time()-t0,1),l,end='',flush=True)
    p.wait()
    if p.returncode: raise RuntimeError(out[-1500:])
    fr=[(float(a),float(b),float(c)) for a,b,c in re.findall(r'FRAME (\S+) geo (\S+) render (\S+)',out)]
    return dict(wall=time.time()-t0,frames=fr,dev=re.findall(r'DEVICES (.*)',out)),finish(idx)
@app.cls(image=img,cpu=8,memory=24576,timeout=600,max_containers=10,scaledown_window=5,retries=0)
class R:
    @modal.method()
    def go(self,idx,env,fps): return work(idx,env,fps)
@app.local_entrypoint()
def main(frames:str='8,37,49,54,72',gpus:str='L40S',name:str='test',chunk:int=5,fps:int=24,spp:int=14,rx:int=1080,res:str='.016',seed:str='5',script:str='shot4.py',r3:str='.0085'):
    idx=[j for f in frames.split(',') for j in (range(int(f.split('-')[0]),int(f.split('-')[1])+1) if '-' in f else [int(f)])]
    env=dict(RX=str(rx),SPP=str(spp),RES=res if script=='shot.py' else '.06',NW='8',GPU='CUDA',SCRIPT=script,R3=r3)
    if seed: env['SEED']=seed
    rep={}
    for g in gpus.split(','):
        out=pathlib.Path('out')/f'{name}-{g}'; out.mkdir(parents=True,exist_ok=True); t0=time.time(); rs=[]
        ch=[idx[i:i+chunk] for i in range(0,len(idx),chunk)]
        for r,fs in R.with_options(gpu=g)().go.starmap([(c,env,fps) for c in ch]):
            rs.append(r)
            for i,b in fs.items(): (out/f'{i:04d}.jpg').write_bytes(b)
        rep[g]=dict(total_wall=round(time.time()-t0,1),gpu_seconds=round(sum(r['wall'] for r in rs),1),chunks=rs); print(g,json.dumps(rep[g]))
    pathlib.Path('out/report.json').write_text(json.dumps(rep,indent=1))
