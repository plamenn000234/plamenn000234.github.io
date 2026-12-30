# wait helpers: run graphs one after another, copy what they save
import json,time,urllib.request,pathlib,shutil
from lib import sub
def wait(pid,name=''):
    t=time.time()
    if len(pid)>60: print('REFUSED',name,pid,flush=True); return []
    while True:
        h=json.loads(urllib.request.urlopen(f'http://127.0.0.1:8188/api/history/{pid}').read())
        if pid in h: break
        time.sleep(1)
    h=h[pid]; st=h['status']['status_str']; o=[]
    for v in h['outputs'].values():
        for k in ('images','gifs'):
            for f in v.get(k,[]): o.append(str(pathlib.Path('/root/ComfyUI')/f['type']/f.get('subfolder','')/f['filename']))
    print(name,st,round(time.time()-t),'s',flush=True)
    if st!='success': print(json.dumps(h['status'])[-1500:],flush=True)
    return o
def do(g,name,ext=None):
    o=wait(sub(g),name)
    for f in o[:1]: shutil.copy(f,f'/root/out/{name}{ext or pathlib.Path(f).suffix}')
    return o
