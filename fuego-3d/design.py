"""Character design pictures with open models (Apache 2.0) on Modal GPUs: modal run design.py --jobs jobs/x.json --name d1
A job: {"n": name, "p": prompt, "s": [seeds], "ref": [files in ref/], "wh": [w,h]}. No ref = Qwen-Image-2512, with ref = Qwen-Image-Edit-2511."""
import modal,json,pathlib,time,io,os
HERE=pathlib.Path(__file__).parent
app=modal.App('fuego-design'); vol=modal.Volume.from_name('hf-weights',create_if_missing=True)
img=(modal.Image.debian_slim(python_version='3.12').apt_install('ffmpeg').pip_install('torch','torchvision','diffusers==0.43.0','transformers','accelerate','safetensors','sentencepiece','pillow','huggingface_hub[hf_xet]')
     .env({'HF_HOME':'/hf','HF_XET_HIGH_PERFORMANCE':'1','PYTORCH_CUDA_ALLOC_CONF':'expandable_segments:True'}))
NEG='mouth, smile, lips, teeth, nose, arms, hands, legs, feet, human, text, watermark, logo, signature, frame, blurry, low quality, jpeg artifacts, deformed, extra eyes, dull colors, flat clip art, sticker, oversaturated plastic look'
VNEG='mouth, lips, talking, teeth, nose, arms, hands, legs, camera movement, zoom, morphing, flicker, blurry, low quality, jpeg artifacts, subtitles, text, watermark, static frozen image, new objects appearing'
@app.function(image=img,gpu='H100',volumes={'/hf':vol},timeout=1500,memory=65536,retries=0)
def go(jobs,edit,steps):
    import torch; from PIL import Image; t0=time.time()
    from huggingface_hub import snapshot_download; name='Qwen/Qwen-Image-Edit-2511' if edit else 'Qwen/Qwen-Image-2512'; snapshot_download(name); vol.commit(); print('weights',round(time.time()-t0),flush=True)
    from diffusers import DiffusionPipeline,QwenImageEditPlusPipeline; P=(QwenImageEditPlusPipeline if edit else DiffusionPipeline).from_pretrained(name,torch_dtype=torch.bfloat16).to('cuda'); P.set_progress_bar_config(disable=True); print('loaded',round(time.time()-t0),flush=True); out={}
    for j in jobs:
        for s in j['s']:
            k=dict(prompt=j['p'],negative_prompt=j.get('neg',NEG),num_inference_steps=j.get('steps',steps),true_cfg_scale=j.get('cfg',4.0),generator=torch.Generator('cuda').manual_seed(s))
            w,h=j.get('wh',[928,1664]); k.update(width=w,height=h)
            if edit: k['image']=[Image.open(io.BytesIO(b)).convert('RGB') for b in j['refs']]; k['guidance_scale']=1.0
            with torch.inference_mode(): im=P(**k).images[0]
            b=io.BytesIO(); im.save(b,'PNG'); out[f"{j['n']}-{s}"]=b.getvalue(); print(j['n'],s,round(time.time()-t0),flush=True)
    return out,time.time()-t0
@app.function(image=img.pip_install('ftfy','imageio','imageio-ffmpeg'),gpu='H100',volumes={'/hf':vol},timeout=2400,memory=131072,retries=0)
def film(J):   # Wan 2.2 image-to-video (Apache 2.0): 5 s, first frame and, if given, last frame
    import torch,numpy as np,subprocess; from PIL import Image; from huggingface_hub import snapshot_download; t0=time.time(); B='cbensimon/Wan2.2-I2V-A14B-bf16-Diffusers'; A='Wan-AI/Wan2.2-I2V-A14B-Diffusers'
    snapshot_download(B,allow_patterns=['transformer/*','transformer_2/*']); snapshot_download(A,ignore_patterns=['transformer/*','transformer_2/*','assets/*','examples/*']); vol.commit(); print('weights',round(time.time()-t0),flush=True)
    from diffusers import WanImageToVideoPipeline,WanTransformer3DModel,AutoencoderKLWan; kw=dict(torch_dtype=torch.bfloat16)
    P=WanImageToVideoPipeline.from_pretrained(A,transformer=WanTransformer3DModel.from_pretrained(B,subfolder='transformer',**kw),transformer_2=WanTransformer3DModel.from_pretrained(B,subfolder='transformer_2',**kw),vae=AutoencoderKLWan.from_pretrained(A,subfolder='vae',torch_dtype=torch.float32),**kw)
    P.enable_model_cpu_offload(); P.set_progress_bar_config(disable=True); print('loaded',round(time.time()-t0),flush=True); W,H=720,1280
    def fit(b): m=Image.open(io.BytesIO(b)).convert('RGB'); k=max(W/m.width,H/m.height); m=m.resize((round(m.width*k),round(m.height*k)),Image.LANCZOS); x,y=(m.width-W)//2,(m.height-H)//2; return m.crop((x,y,x+W,y+H))
    out={}
    for j in J:
        R=[fit(b) for b in j['refs']]
        for s in j['s']:
            k=dict(image=R[0],prompt=j['p'],negative_prompt=j.get('neg',VNEG),height=H,width=W,num_frames=j.get('frames',81),guidance_scale=j.get('cfg',3.5),guidance_scale_2=j.get('cfg2',3.5),num_inference_steps=j.get('steps',30),generator=torch.Generator('cpu').manual_seed(s))
            if len(R)>1: k['last_image']=R[1]
            def cb(p,i,t,d): print('step',i,round(time.time()-t0),flush=True); return d
            with torch.inference_mode(): f=P(**k,callback_on_step_end=cb).frames[0]
            def save(f,fps): q=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-c:v','libx264','-crf','10','-pix_fmt','yuv444p','/tmp/o.mp4'],stdin=subprocess.PIPE); q.communicate((np.clip(f,0,1)*255+.5).astype(np.uint8).tobytes()); return open('/tmp/o.mp4','rb').read()
            out[f"{j['n']}-{s}"]=save(f,16); print(j['n'],s,round(time.time()-t0),flush=True)
    return out,time.time()-t0
fimg=modal.Image.debian_slim(python_version='3.12').apt_install('ffmpeg').pip_install('torch==2.8.0','numpy')
@app.function(image=fimg,gpu='L4',volumes={'/hf':vol},timeout=900,memory=16384,cpu=4,retries=0)
def smooth(mp4,W=720,H=1280,times=2,fps=60):      # FILM in-between frames, 16 -> 60 fps (needs a torch that still has torch.jit)
    import torch,numpy as np,urllib.request,subprocess; p='/hf/film_net_fp16.pt'; t0=time.time()
    if not os.path.exists(p): urllib.request.urlretrieve('https://github.com/dajes/frame-interpolation-pytorch/releases/download/v1.0.2/film_net_fp16.pt',p); vol.commit()
    open('/tmp/i.mp4','wb').write(mp4); r=subprocess.run(['ffmpeg','-v','error','-i','/tmp/i.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout; F=list(torch.from_numpy(np.frombuffer(r,np.uint8).reshape(-1,H,W,3).copy()))
    m=torch.jit.load(p,map_location='cpu').eval().half().cuda(); dt=torch.full((1,1),.5).half().cuda(); T=lambda a: torch.nn.functional.pad(a.cuda().permute(2,0,1)[None].half()/255,(0,-W%64,0,-H%64),mode='replicate')
    def mid(a,b):
        with torch.no_grad(): return (m(T(a),T(b),dt)[0,:,:H,:W].float().clamp(0,1)*255+.5).byte().permute(1,2,0).cpu()
    for _ in range(times): F=[x for a,b in zip(F,F[1:]) for x in(a,mid(a,b))]+[F[-1]]
    q=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-c:v','libx264','-crf','10','-pix_fmt','yuv444p','/tmp/o.mp4'],stdin=subprocess.PIPE); q.communicate(torch.stack(F).numpy().tobytes()); print('smooth',len(F),round(time.time()-t0),flush=True); return open('/tmp/o.mp4','rb').read()
@app.local_entrypoint()
def main(jobs:str='',name:str='d1',steps:int=40,clip:str=''):
    if clip: o=pathlib.Path('out')/name; o.mkdir(parents=True,exist_ok=True); (o/'smooth.mp4').write_bytes(smooth.remote((HERE/clip).read_bytes())); return
    J=json.loads((HERE/jobs).read_text()); out=pathlib.Path('out')/name; out.mkdir(parents=True,exist_ok=True)
    for j in J: j['refs']=[(HERE/'ref'/f).read_bytes() for f in j.get('ref',[])]
    H=[film.spawn([j for j in J if j.get('film')==g]) for g in sorted({j['film'] for j in J if j.get('film')})]+[go.spawn(q,e,steps) for e in(False,True) if (q:=[j for j in J if not j.get('film') and bool(j['refs'])==e])]; rep=[]
    for h in H:
        try:
            r,t=h.get(); rep.append(round(t)); [(out/(k+('.png' if b[:4]==b'\x89PNG' else '.mp4'))).write_bytes(b) for k,b in r.items()]
        except Exception as ex: print('FAILED',repr(ex)[:3000])
    (pathlib.Path('out')/'report.json').write_text(json.dumps(dict(seconds=rep)))
