"""List cards whose method is still short (<400 chars) and dump them for rewriting (plan item 2, 04.12.2026).
Usage: python3 tools/recipes/short_methods.py [course_index count out.txt]   (course index = COURSES order in app constants.ts)
"""
import json,glob,sys,collections
I=json.load(open('index.json'));F=I['folders']
R={}
for f in glob.glob('r/*.json'):
    R.update(json.load(open(f)))
rows={r[0]:r for r in I['r']}
def mlen(c): return sum(len(s) for x in c['c'] for s in x[3])
short=[]
for k,c in R.items():
    if k in rows and mlen(c)<400: short.append(k)
cnt=collections.Counter(rows[k][12][0] if len(rows[k])>12 and rows[k][12] else None for k in short)
print(len(short),cnt)
want=int(sys.argv[1]) if len(sys.argv)>1 else None
if want is None: sys.exit()
sel=[k for k in short if rows[k][12][0]==want]
fn=lambda f: F[f][0]
sel.sort(key=lambda k:(str(fn(rows[k][2])),rows[k][3],rows[k][1]))
out=[]
for k in sel[:int(sys.argv[2])]:
    r=rows[k];c=R[k]
    out.append(f"@@ {k} | {r[1]} | N {r[4]} pg {r[5]} | {fn(r[2])} / {r[3]}")
    for x in c['c']:
        ing='; '.join(f"{a} {b}" for a,b in x[2])
        out.append(f"## {x[0]} :: {ing}")
        out+= [f"  {i+1}. {s}" for i,s in enumerate(x[3])]
    out.append("st "+str(c.get('st','')))
open(sys.argv[3],'w').write('\n'.join(out)+'\n')
