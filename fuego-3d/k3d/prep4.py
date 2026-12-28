"""worker process: prepares the geometry of frames ahead of the renderer.  prep4.py DIR RES ACT WORKER t0 t1 ..."""
import os,sys,pickle,time
os.environ['OMP_NUM_THREADS']='1'; sys.path.insert(0,'/tmp/w/k3d')
if __name__=='__main__':
    d,res,act,w=sys.argv[1:5]; ts=sys.argv[5:]; import importlib,fm4; A=importlib.import_module(act)
    for k,t in enumerate(ts):
        while sum(f.endswith('.pkl') for f in os.listdir(d))>40: time.sleep(.2)
        r=fm4.Fuego4.prep(float(t),A.pose(float(t)),float(res)); q=f'{d}/{t}.tmp'; pickle.dump(r,open(q,'wb')); os.rename(q,q[:-4]+'.pkl')
