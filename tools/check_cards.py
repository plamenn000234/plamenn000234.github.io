# Checks every tech card in index.json has its detail in r/<collection>.json with ingredients and steps.
# Run from the repo root: python3 tools/check_cards.py  (fails on missing files, details, ingredients or steps)
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import json,os,math,collections
d=json.load(open('index.json')); F=d['folders']; R=d['r']
cache={}; prob=collections.Counter(); ex={}
def bad(k,id): prob[k]+=1; ex.setdefault(k,id)
for a in R:
    rid,f=a[0],a[2]; slug=F[f][1]
    if slug not in cache:
        p='r/'+slug+'.json'
        cache[slug]=json.load(open(p)) if os.path.exists(p) else None
    c=cache[slug]
    if c is None: bad('no file',slug); continue
    x=c.get(rid)
    if not x: bad('no detail',rid); continue
    secs=x.get('c') or []
    if not secs: bad('no sections',rid); continue
    ning=sum(len(s[2]) for s in secs); nst=sum(len(s[3]) for s in secs)
    if ning==0: bad('no ingredients',rid)
    if nst==0: bad('no steps',rid)
    for s in secs:
        for i in s[2]:
            if not str(i[0]).strip(): bad('empty ingredient name',rid)
            if isinstance(i[1],(int,float)) and (not math.isfinite(i[1]) or i[1]<0): bad('bad qty',rid)
        for st in s[3]:
            if not str(st).strip(): bad('empty step',rid)
    if not a[4] or a[4]<1: bad('batch<1',rid)
    if a[5] is not None and isinstance(a[5],(int,float)) and a[5]>3000: bad('portion>3kg',rid)
    if not a[8]: bad('no kcal',rid)
    if not a[10]: bad('no order lines',rid)
ids=[a[0] for a in R]; 
print('recipes',len(R),'dup ids',len(ids)-len(set(ids)))
print(dict(prob)); print(ex)
hard = {k: v for k, v in prob.items() if k in ('no file', 'no detail', 'no sections', 'no ingredients', 'no steps', 'empty ingredient name', 'bad qty', 'empty step', 'batch<1')}
if hard or len(ids) != len(set(ids)): raise SystemExit('FAILED: ' + str(hard))
