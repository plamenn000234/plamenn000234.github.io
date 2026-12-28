"""Character design pictures with open models (Apache 2.0) on Modal GPUs: modal run design.py --jobs jobs/x.json --name d1
A job: {"n": name, "p": prompt, "s": [seeds], "ref": [files in ref/], "wh": [w,h]}. No ref = Qwen-Image-2512, with ref = Qwen-Image-Edit-2511."""
import modal,json,pathlib,time,io,os
HERE=pathlib.Path(__file__).parent
app=modal.App('fuego-design'); vol=modal.Volume.from_name('hf-weights',create_if_missing=True)
img=(modal.Image.debian_slim(python_version='3.12').pip_install('torch','torchvision','diffusers==0.43.0','transformers','accelerate','safetensors','sentencepiece','pillow','huggingface_hub[hf_xet]')
     .env({'HF_HOME':'/hf','HF_XET_HIGH_PERFORMANCE':'1','PYTORCH_CUDA_ALLOC_CONF':'expandable_segments:True'}))
NEG='mouth, smile, lips, teeth, nose, arms, hands, legs, feet, human, text, watermark, logo, signature, frame, blurry, low quality, jpeg artifacts, deformed, extra eyes, dull colors, flat clip art, sticker, oversaturated plastic look'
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
@app.local_entrypoint()
def main(jobs:str,name:str='d1',steps:int=40):
    J=json.loads((HERE/jobs).read_text()); out=pathlib.Path('out')/name; out.mkdir(parents=True,exist_ok=True)
    for j in J: j['refs']=[(HERE/'ref'/f).read_bytes() for f in j.get('ref',[])]
    H=[go.spawn(q,e,steps) for e in(False,True) if (q:=[j for j in J if bool(j['refs'])==e])]; rep=[]
    for h in H:
        try:
            r,t=h.get(); rep.append(round(t)); [(out/f'{k}.png').write_bytes(b) for k,b in r.items()]
        except Exception as ex: print('FAILED',repr(ex)[:3000])
    (pathlib.Path('out')/'report.json').write_text(json.dumps(dict(seconds=rep)))
