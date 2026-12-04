# Adds a final "To serve:" (or "To use:" for bases) step with per-portion grams to cards that lack one.
# Usage from repo root: python3 tools/recipes/add_serve_lines.py [--dry] <folder> ...
import json,sys,re
I=json.load(open('index.json'));R={r[0]:r for r in I['r']}
ASM=re.compile(r'ASSEMBL|PLATING|PLATE|SERVICE|TO SERVE|FINISH|BOWL|GARNISH|SERVING',re.I)
HOT=re.compile(r'63 ?°C|hot|reheat|≥ ?75|serve warm|serve hot',re.I)
COLD=re.compile(r'chill|0–4 °C|0–3 °C|cold|ice|≤ ?5 °C',re.I)
def nm(c):
    n=re.sub(r'\s*[·(].*$','',c[0]).strip().lower()
    return n
U='g'
def fmt(g,u=None):
    u=u or U
    if u=='L': return f'{g:g} L'
    return f'{g:.0f} {u}' if g>=10 else f'{g:.1f} {u}'.replace(f'.0 {u}',f' {u}')
NOV=set('sauces prep-mise-en-place stocks-fonds-consomm-s marinades fermentation-pickling butchery-yield-tests salumi-dry-curing house-dairy-cheese-making breakfast-preserves bakery-bread sourdough-long-fermentation-bread viennoiserie-lab sugar-chocolate-decor bonbons-confectionery drinks bar-lounge batch-cocktails-event-punches classic-cocktails-bar-spec zero-proof-hot-beverages sous-vide-cook-chill fine-dining-components gluten-free-bakery-pastry asian-p-tisserie p-tisserie-boutique celebration-wedding-cakes canapes cheese-course-trolley texture-modified-meals-iddsi'.split())
FOLDER=''
USE=set('stocks-fonds-consomm-s marinades fermentation-pickling butchery-yield-tests house-dairy-cheese-making breakfast-preserves sous-vide-cook-chill fine-dining-components prep-mise-en-place'.split())
BAKE=re.compile(r'brioche|\bbuns?\b|cake|muffin|croissant|bread|tart\b|cookie|biscuit|scone|loaf|bagel|roll\b|danish|veneziane|pastr|focaccia|bun\b|doughnut|donut',re.I)
def build(k,v):
    r=R.get(k); 
    if not r: return None
    N=r[4]; pg=r[5]; unit=r[6]
    if not N or unit not in ('g','ml','L') or not pg or re.search(r'reference|guide|chart|card\b|protocol|handling|tableside|breakdown|stages|calibration|\bspec\b',r[1],re.I): return None
    global U; U=unit
    parts=[]
    for c in v['c']:
        if ASM.search(c[0]) and not any(i[0]=='Yield' for i in c[2]): continue
        y=[i[1] for i in c[2] if i[0]=='Yield']
        if not y or ASM.search(c[0]): continue
        g=y[0]/N
        if g<1: continue
        parts.append((g,f'{fmt(g,"g")} {nm(c)}'))
    tot=sum(g for g,_ in parts)
    if U!='g': parts=[]
    if any(re.search(r'dough|batter|levain|détrempe|& ?(bake|fry|top|serve|cook)|\bfry\b|\bcook\b|\bprep\b|seal|shape|lamination|skin|wrap|fill\b|stuff\b',t,re.I) for _,t in parts): parts=[]
    parts=[t for g,t in parts] if parts and abs(tot-pg)<=0.1*pg and max(g for g,_ in parts)<0.9*pg else []
    st=v['st']; last=' '.join(v['c'][-1][3][-2:])
    h=bool(re.search(r'≥ ?63|above 63|hot.hold|hold hot|reheat|serve (hot|warm)|cook to order|fry to order',st+' '+last,re.I))
    lastc=' '.join(v['c'][-1][3])
    hx=h
    if re.search(r'\b(fry|fried|deep-fry|grill|roast|bake|gratin|sear|simmer|braise)',lastc,re.I) and not re.search(r'cool|chill|room temperature',last,re.I): h=True
    c=bool(re.search(r'serve (chilled|cold)|≤ ?[58] °C|chilled plate|on ice',st+' '+last,re.I) or re.search(r'carpaccio|crudo|tartare|raw|salad|sorbet|gelato|ice cream|panna cotta|tiramis|ceviche|sashimi|oyster',R[k][1],re.I))
    if re.search(r'room temperature|ambient',last,re.I): h=c=False
    hot = 'hot' if h and not c else ('cold' if c and not h else None)
    n=R[k][1]
    CN=re.search(r'chilled|\bcold\b(?! ?-?ferment)|salad|ice cream|sorbet|gelato|mousse|parfait|jelly|cendol|drink|tartare|carpaccio|ceviche|crudo|raita|\bdip\b|spread|pâté|rillettes|\bbox\b|sandwich|ciabatta|on rye|platter|spec\b|sauce bar|sashimi|tataki|terrine|trifle|cheesecake|panna cotta|tiramis|sundae|split',n,re.I)
    HN=re.search(r'soup|grill|roast|fried|fry|braise|stew|curry|laksa|tom yum|hot\b|warm|baked|skewer|kebab|shashlik|mtsvadi|steamed|gratin|flambé|pie\b',n,re.I)
    if re.search(r'warm salad|warm .*salad',n,re.I): CN=None
    if CN and HN: hot=None
    elif CN: hot='cold'
    elif HN: hot='hot'
    use = FOLDER in USE or N==1 or bool(re.search(r'\bstock\b|\bfond\b|fumet|court-bouillon|\boil\b|\brub\b|spice blend|seven-spice|ras el hanout|za.atar|hawaij|\bblend\b|marinade|\bbrine\b|\bcure\b',r[1],re.I) and not re.search(r'soup|consommé',r[1],re.I))
    if pg<30 and FOLDER not in ('p-tisserie-boutique','bonbons-confectionery'): use=True
    base=((f'To use: batch ≈ {fmt(pg)}' if N==1 and pg>=50 else f'To use: portion {fmt(pg)}')+'; label with name, date and use-by' if use else f'To serve: {fmt(pg)} per portion')
    if len(parts)>=2 and not use: base+=' ('+', '.join(parts)+')'
    bowl=bool(re.search(r'soup|zuppa|minestr|broth|chowder|bisque|ramen|\bpho\b|laksa|congee|\bbowl\b|velouté|consommé|shorba|chorba|borscht|\bsopa\b',R[k][1],re.I))
    return base, (hot, hx, bowl, use)
def apply(f,dry=False):
    global FOLDER; FOLDER=f
    p=f'r/{f}.json';raw=open(p).read();d=json.loads(raw);n=0;out=[]
    for k,v in d.items():
        if re.search('To (serve|use):',' '.join(s for c in v['c'] for s in c[3])): continue
        b=build(k,v)
        if not b: continue
        line,hot=b
        last=v['c'][-1][3]
        hot,hx,bowl,use=hot
        if FOLDER in NOV or U!='g' and not bowl or (BAKE.search(R[k][1]) and not hx): hot=None
        tail={'hot':(', in a warm bowl' if bowl else ', on a warm plate')+(', above 63 °C' if hx else ''),'cold':(', in a chilled bowl' if bowl else ', on a chilled plate')}.get(hot,'')
        if use: new=line+'.'; last.append(new)
        elif last and re.match(r'(Serve|Plate|Plating|Present|Garnish|Finish|Dress|Portion|Divide|Spoon|Arrange)',last[-1]) and re.search(r'\d+ ?g\b',last[-1]):
            t=re.sub(r'^Serve\s+','',last[-1]); new='To serve: '+t[0].lower()+t[1:]
            last[-1]=new
        elif last and re.match(r'(Serve|Plate|Plating|Present|Garnish|Finish|Dress|Portion|Divide|Spoon|Arrange)',last[-1]):
            new=line+'. '+last[-1]
            last[-1]=new
        else:
            new=line+tail+'.'
            last.append(new)
        n+=1;out.append((R[k][1],new))
    if not dry:
        open(p,'w').write(json.dumps(d,ensure_ascii=False,separators=(',',':')) if ': ' not in raw[:200] else json.dumps(d,ensure_ascii=False))
    return n,out
if __name__=='__main__':
    dry=sys.argv[1]=='--dry'; fs=sys.argv[2:] if dry else sys.argv[1:]
    for f in fs:
        n,out=apply(f,dry)
        print('##',f,n)
        if dry:
            for a,b in out[:int(__import__('os').environ.get('SHOW','8'))]: print(' -',a,'||',b[:300])
