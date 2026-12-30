"""ComfyUI on Modal. modal run cui.py --job job_x.py --name k1   (get = only download the models, on a cheap processor)
The job is a Python file in cui/, run next to a local ComfyUI; it reads cui/in/ and writes to /root/out."""
import modal,pathlib,time,subprocess,sys,os
HERE=pathlib.Path(__file__).parent; app=modal.App('fuego-cui'); vol=modal.Volume.from_name('comfy-models',create_if_missing=True)
G='git clone -q --depth 1 https://github.com/'
base=modal.Image.debian_slim(python_version='3.12').pip_install('huggingface_hub[hf_xet]').env({'HF_XET_HIGH_PERFORMANCE':'1'})
img=(modal.Image.debian_slim(python_version='3.12').apt_install('git','ffmpeg','libgl1','libglib2.0-0').pip_install('torch','torchvision','torchaudio')
 .run_commands(G+'comfyanonymous/ComfyUI /root/ComfyUI',G+'city96/ComfyUI-GGUF /root/ComfyUI/custom_nodes/gguf',G+'Kosinkadink/ComfyUI-VideoHelperSuite /root/ComfyUI/custom_nodes/vhs',
  'cd /root/ComfyUI && pip install -q -r requirements.txt -r custom_nodes/gguf/requirements.txt -r custom_nodes/vhs/requirements.txt','mkdir -p /content && ln -s /root/ComfyUI /content/ComfyUI'))
Q='Comfy-Org/Qwen-Image_ComfyUI';W='Comfy-Org/Wan_2.1_ComfyUI_repackaged';V='QuantStack/Wan2.2-VACE-Fun-A14B-GGUF';L='lightx2v/Wan2.2-Lightning';D='Wan2.2-T2V-A14B-4steps-lora-250928/'
M=[('unet','qe.gguf','unsloth/Qwen-Image-Edit-2511-GGUF','qwen-image-edit-2511-Q8_0.gguf'),('loras','qe8.safetensors','lightx2v/Qwen-Image-Edit-2511-Lightning','Qwen-Image-Edit-2511-Lightning-8steps-V1.0-bf16.safetensors'),
 ('text_encoders','qwen25vl.safetensors',Q,'split_files/text_encoders/qwen_2.5_vl_7b_fp8_scaled.safetensors'),('vae','qwen_vae.safetensors',Q,'split_files/vae/qwen_image_vae.safetensors'),
 ('unet','vh.gguf',V,'HighNoise/Wan2.2-VACE-Fun-A14B-high-noise-Q8_0.gguf'),('unet','vl.gguf',V,'LowNoise/Wan2.2-VACE-Fun-A14B-low-noise-Q8_0.gguf'),('loras','wh.safetensors',L,D+'high_noise_model.safetensors'),('loras','wl.safetensors',L,D+'low_noise_model.safetensors'),
 ('text_encoders','umt5.safetensors',W,'split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors'),('vae','wan_vae.safetensors',W,'split_files/vae/wan_2.1_vae.safetensors'),
 ('diffusion_models','seedvr.safetensors','Comfy-Org/SeedVR2','diffusion_models/seedvr2_3b_fp16.safetensors'),('vae','seedvr_vae.safetensors','Comfy-Org/SeedVR2','vae/ema_vae_fp16.safetensors'),
 ('frame_interpolation','film.safetensors','Comfy-Org/Frame-Interpolation','frame_interpolation/film_net_fp16.safetensors')]
@app.function(image=base,volumes={'/m':vol},timeout=1500,cpu=4,memory=8192)
def get():
    from huggingface_hub import hf_hub_download; import shutil
    from concurrent.futures import ThreadPoolExecutor
    def one(x):
        d,n,r,f=x; p=pathlib.Path('/m')/d/n
        if p.exists(): return n+' had'
        p.parent.mkdir(parents=True,exist_ok=True); t=time.time(); q=hf_hub_download(r,f,local_dir='/m/_dl/'+n); os.rename(q,p); return f'{n} {time.time()-t:.0f}s {p.stat().st_size/1e9:.1f}GB'
    with ThreadPoolExecutor(4) as e: r=list(e.map(one,M))
    shutil.rmtree('/m/_dl',ignore_errors=True); vol.commit(); return r
def body(files,job):
    import urllib.request; t0=time.time(); w=pathlib.Path('/root/w'); w.mkdir(exist_ok=True); pathlib.Path('/root/out').mkdir(exist_ok=True); C=pathlib.Path('/root/ComfyUI')
    (C/'extra_model_paths.yaml').write_text('m:\n  base_path: /m\n'+''.join(f'  {k}: {k}\n' for k in ('unet','loras','text_encoders','vae','diffusion_models','frame_interpolation')))
    for k,b in files.items():
        for d in ([C/'input',w/'in'] if k.startswith('in/') else [w]): p=d/k.removeprefix('in/'); p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(b)
    s=subprocess.Popen([sys.executable,'main.py','--listen','127.0.0.1','--port','8188','--disable-auto-launch'],cwd=C,stdout=open('/root/out/comfy.log','w'),stderr=subprocess.STDOUT)
    for _ in range(120):
        try: urllib.request.urlopen('http://127.0.0.1:8188/api/queue',timeout=2); break
        except Exception: time.sleep(1)
    print('comfy up',round(time.time()-t0),flush=True); r=subprocess.run([sys.executable,job],cwd=w); s.kill(); print('done',r.returncode,round(time.time()-t0),flush=True)
    return {str(p.relative_to('/root/out')):p.read_bytes() for p in pathlib.Path('/root/out').rglob('*') if p.is_file()},time.time()-t0
kw=dict(image=img,volumes={'/m':vol},timeout=1500,cpu=4,memory=40960,retries=0)
@app.function(gpu='L40S',**kw)
def run(files,job): return body(files,job)
@app.function(gpu='H100',**kw)
def runh(files,job): return body(files,job)
@app.local_entrypoint()
def main(job:str='',name:str='k1',gpu:str='L40S'):
    print('\n'.join(get.remote()),flush=True)
    if not job: return
    F={str(p.relative_to(HERE/'cui')):p.read_bytes() for p in (HERE/'cui').rglob('*') if p.is_file() and '__pycache__' not in str(p)}
    o=pathlib.Path('out')/name; hs=[(j,(runh if gpu=='H100' else run).spawn(F,j)) for j in job.split(',')]
    for j,h in hs:
        try:
            r,t=h.get()
            for k,b in r.items(): p=o/(k if k!='comfy.log' else j+'.log'); p.parent.mkdir(parents=True,exist_ok=True); p.write_bytes(b)
            print(j,'seconds',round(t),flush=True)
        except Exception as ex: print('FAILED',j,repr(ex)[:2000],flush=True)
