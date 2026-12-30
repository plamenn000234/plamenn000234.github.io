"""Key frames with Qwen-Image-Edit-2511 (Apache 2.0) on a Hugging Face ZeroGPU Space. jobs.json: [{"n","p","ref":[],"s":[]}]"""
import os,shutil,time,json,io
from gradio_client import Client,handle_file
S='linoyts/Qwen-Image-Edit-2511-Fast'; C=Client(S,token=os.environ['HF_TOKEN'],verbose=False)
api=C.view_api(return_format='dict',print_info=False)['named_endpoints']; print({k:[p['parameter_name'] for p in v['parameters']] for k,v in api.items()})
os.makedirs('out',exist_ok=True); log=[]
def walk(x):
    if isinstance(x,str): return [x] if os.path.isfile(x) else []
    return [f for v in (x.values() if isinstance(x,dict) else x if isinstance(x,(list,tuple)) else []) for f in walk(v)]
for j in json.load(open('jobs.json')):
    for s in j['s']:
        t=time.time()
        try:
            r=C.predict(images=[{'image':handle_file(f),'caption':None} for f in j['ref']],prompt=j['p'],seed=s,randomize_seed=False,true_guidance_scale=1.0,num_inference_steps=j.get('steps',8),height=j.get('h',1536),width=j.get('w',864),rewrite_prompt=False,api_name='/infer')
            f=walk(r)[0]; shutil.copy(f,f"out/{j['n']}-{s}{os.path.splitext(f)[1]}"); log.append(f"{j['n']}-{s} {time.time()-t:.0f}s")
        except Exception as e: log.append(f"{j['n']}-{s} FAILED {str(e)[:300]}")
        print(log[-1],flush=True)
from huggingface_hub import get_zero_gpu_quota
q=get_zero_gpu_quota(token=os.environ['HF_TOKEN']); log.append(f'left {q.remaining/60:.1f} of {q.base/60:.0f} min'); print(log[-1]); open('out/log.txt','w').write('\n'.join(log))
