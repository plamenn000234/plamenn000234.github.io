"""06.12.2026 one-off: fix diet tags and blood-orange protein on cards hit by old generic nutrition rows (blood, fish sauce, dried shrimp, queso fresco, evaporated milk). Run with --apply."""
import re, sys
sys.path.insert(0,'tools/recipes'); sys.path.insert(0,'tools')
argv=list(sys.argv); sys.argv=['x','--dry']
import cardfix as cf
exec(open('tools/recipes/nutrition_fix.py').read().split('n = skip = 0')[0])
BO=re.compile(r"blood orange",re.I)
n=0
for rid,(f,c) in cf.CARDS.items():
    a=cf.IDX.get(rid)
    if not a: continue
    g=sum(x[1] for _,_,x in cf.ings(c) if BO.search(x[0]))
    if not g: continue
    N=a[4] or 1; p=(c.get('nu') or {}).get('p'); q=compute(c,N)
    dp=g*(18-0.9)/100/N; dc=g*(12-0.1)/100/N
    ok = p and q and abs((p[0]-q[0])-dp) <= max(0.5,0.3*dp)
    print(rid,a[1][:40],'g',g,'p',p,'calc',q,'dp',round(dp,1),'FIX' if ok else '')
    if ok:
        np_=[round(p[0]-dp,1),p[1],round(p[2]+dc,1)]; np_.append(round(np_[0]*4+np_[1]*9+np_[2]*4))
        pg=a[5] if a[6]=='g' and a[5] else None
        c['nu']={'p':np_,'h':([round(x*100/pg,1) for x in np_[:3]]+[round(np_[3]*100/pg)]) if pg else np_}
        a[8]=np_[3]; cf.DIRTY.add(f); n+=1; print('   ->',np_)
DIET={'09998fac':1,'467d3f14':0,'7d81e606':1,'0d662c94':1,'1c099d8c':1,'be1faf1b':1,'36631740':1}
for k,v in DIET.items():
    cf.IDX[k][11]=v; print('diet',k,v)

print(n,'nutrition fixed')
print('f8eb9b29 algs',cf.IDX['f8eb9b29'][7], cf.CARDS['f8eb9b29'][1]['al'])
if '--apply' in argv: cf.save()
