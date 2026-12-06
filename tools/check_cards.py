# Checks every tech card in index.json has its detail in r/<collection>.json with ingredients and steps.
# Run from the repo root: python3 tools/check_cards.py  (fails on missing files, details, ingredients or steps)
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import json,os,math,collections,re
d=json.load(open('index.json')); F=d['folders']; R=d['r']
ids_all={a[0] for a in R}
names=collections.Counter(a[1].lower() for a in R)
cache={}; prob=collections.Counter(); ex={}
def bad(k,id): prob[k]+=1; ex.setdefault(k,id)
# Cards that are not eaten (reference sheets, curing/testing protocols, sugar and chocolate showpieces):
# 0 kcal, no order lines and a whole-piece portion are correct for them.
NOT_FOOD={'75c28c5d','7df9bc88','7c70ea23','0d20fb12','2d14c9d7','7a21f13d','7f220a45','fcc9eed5','ff3debd0','66408f78','32937ae0','de477b50','d328877a',
         'c8a35995','dd913d69','109544bc'}  # 04.12.2026 fish brine, ferment brine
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
    # 06.12.2026 standard: every method states at least one temperature (cooking, core, holding, cooling or storage)
    if not any('°C' in str(st) for s in secs for st in s[3]): bad('no °C in method',rid)
    if not a[4] or a[4]<1: bad('batch<1',rid)
    if rid not in NOT_FOOD:
        if a[5] is not None and isinstance(a[5],(int,float)) and a[5]>3000: bad('portion>3kg',rid)
        if not a[8]: bad('no kcal',rid)
        if not a[10]: bad('no order lines',rid)
    txt=json.dumps(x,ensure_ascii=False)
    if re.search(r'\\\\[<>*_#\[\]]',txt): bad('markdown escape',rid)
    if re.search(r'\bTTKs?\b',txt): bad('TTK abbreviation',rid)
    h=(x.get('nu') or {}).get('h')
    if h and (h[0]+h[1]+h[2]>100.5 or h[3]>905 or h[1]>100): bad('per 100 g impossible',rid)
    for l in x.get('ln') or []:
        if l not in ids_all: bad('broken link',rid)
ids=[a[0] for a in R]; 
if max(names.values())>1: bad('duplicate name',[k for k,v in names.items() if v>1][0])
print('recipes',len(R),'dup ids',len(ids)-len(set(ids)))
print(dict(prob)); print(ex)
hard = {k: v for k, v in prob.items() if k in ('no file', 'no detail', 'no sections', 'no ingredients', 'no steps', 'empty ingredient name', 'bad qty', 'empty step', 'batch<1', 'markdown escape', 'TTK abbreviation', 'per 100 g impossible', 'broken link', 'duplicate name', 'no °C in method')}
if hard or len(ids) != len(set(ids)): raise SystemExit('FAILED: ' + str(hard))
