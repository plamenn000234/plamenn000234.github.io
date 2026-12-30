# groups the dishes in fours and writes the prompt of every sheet
import json,re
V=dict(b="in a wide shallow bowl",s="in a deep soup bowl",p="on a plate",k="in a black cast iron pan",d="in an oval white baking dish with two small handles",r="in a rectangular white baking dish",c="in an open round enamel cooking pot with two handles, no lid",e="in a round clay pot, no lid",t="in a small round hammered steel bowl with two ring handles",w="on a small wooden board",n="")
D={}
for l in open('/tmp/s/art/prompts.txt'):
    k,v,s,a=l.rstrip('\n').split('|'); D[k]=(v,s,a)
order=[k for k in json.load(open('prompts.json')) if k not in('chickencurry','lohikeitto')]
HEAD="The attached sheet shows ten icons of our cookbook app. Draw four NEW icons for the same set, so that nobody can tell them from the old ones: the same engraver, the same black ink line weight and hatching, the same very pale flat tints (cream, sand, cool light grey, a hint of muted rose or pale yellow), the same three-quarter view from above, the same small hatched ink shadow under the object. Most of the food stays black ink on cream; only ONE clearly defined part of each dish is filled with the same flat orange as the cheese in the burger and the egg yolk. No brown, no green, no red, no other bright colour, no gradients. Arrange them in a 2x2 grid on a pure white square, each centred in its own quarter and filling about 70% of it, with wide white gaps, nothing touching or cropped, no text, no frames, no grid lines. "
P=["top left","top right","bottom left","bottom right"]; out=[]
# four different vessels on a sheet where possible, so that the drawings do not repeat each other
pool=list(order); 
while pool:
    pick=[];win=pool[:24]
    for k in win:
        if len(pick)<4 and D[k][0] not in [D[x][0] for x in pick]: pick.append(k)
    for k in win:
        if len(pick)<4 and k not in pick: pick.append(k)
    pool=[k for k in pool if k not in pick]
    t=HEAD+" ".join(f"{i+1}. {P[i]}: {D[k][1]}{(', '+V[D[k][0]]) if V[D[k][0]] else ''}; the orange part: {D[k][2]}." for i,k in enumerate(pick))
    out.append(dict(n=len(out)+1,k=pick,t=t))
json.dump(out,open('/tmp/s/art/sheets.json','w'),ensure_ascii=False); print(len(out),max(len(o['t']) for o in out)); 
for o in out[:3]: print(o['n'],o['k'],o['t'][len(HEAD):])
