# Checks every tech card in index.json has its detail in r/<collection>.json with ingredients and steps.
# Run from the repo root: python3 tools/check_cards.py  (fails on missing files, details, ingredients or steps)
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import json,os,math,collections,re,glob
d=json.load(open('index.json')); F=d['folders']; R=d['r']
ids_all={a[0] for a in R}
names=collections.Counter(a[1].lower() for a in R)
import sys; sys.path.insert(0,'tools'); import product_units
if (_u := product_units.problems(d['products'], d['r'])): raise SystemExit('FAILED product units (python3 tools/product_units.py fixes them): ' + '; '.join(_u[:10]))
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
    if h and (min(h)<0 or h[0]+h[1]+h[2]>100.5 or h[3]>905 or h[1]>100): bad('per 100 g impossible',rid)
    for l in x.get('ln') or []:
        if l not in ids_all: bad('broken link',rid)
ids=[a[0] for a in R]; 
if max(names.values())>1: bad('duplicate name',[k for k,v in names.items() if v>1][0])
print('recipes',len(R),'dup ids',len(ids)-len(set(ids)))
print(dict(prob)); print(ex)
hard = {k: v for k, v in prob.items() if k in ('no file', 'no detail', 'no sections', 'no ingredients', 'no steps', 'empty ingredient name', 'bad qty', 'empty step', 'batch<1', 'markdown escape', 'TTK abbreviation', 'per 100 g impossible', 'broken link', 'duplicate name', 'no °C in method')}
if hard or len(ids) != len(set(ids)): raise SystemExit('FAILED: ' + str(hard))

# 14.12.2026 tech card standard (tools/recipes/STANDARD.md) for NEW cards: at least 4 steps, the last step says how to
# serve, use or store it, meat and poultry state a core temperature, and no vague amounts. Cards that broke a rule on
# 14.12 are listed in tools/card-standard-baseline.json and are rewritten in batches; a card that is not listed must pass.
SERVE = re.compile(r'^\s*(to (serve|use|plate|finish|hold|store|send|portion|present|pass)|serve|plate|store|hold|portion|send|use|label|keep|dress|garnish|pipe|present|pass)\b', re.I)
MEAT = re.compile(r'\b(beef|veal|lamb|mutton|pork|chicken|duck|turkey|goose|guinea fowl|quail|pigeon|venison|rabbit|mince|minced|sausage|lardons?|bacon|ham hock|oxtail|short rib|brisket|tenderloin|sirloin|ribeye|rib-eye|loin|shoulder|belly|thigh|leg of|breast of|kidney|liver|offal|goat(?!\x27?s? (?:cheese|milk|curd|yoghurt|yogurt))|boar|pheasant|partridge|grouse)\b', re.I)
CURED = re.compile(r'\b(carpaccio|tartare|tartar|crudo|sauce|cured|prosciutto|serrano|jam[oó]n|parma|salami|chorizo|pancetta|bresaola|ham\b|smoked salmon|stock|fond|jus|consomm|demi|bone broth|glace)\b', re.I)
NOTMEAT = re.compile(r'stock|broth|fond|\bjus\b|fat\b|dripping|gelatin|glace|bouillon|marrow|powder|seasoning|cured|smoked|ham\b|salami|chorizo|pancetta|prosciutto|bacon', re.I)  # ingredients that need no core temperature
VAGUE = re.compile(r'\b(a pinch|pinch of|a little|to taste|a handful|handful of|a splash|a dash|a drizzle|some|as needed|q\.?s\.?)\b', re.I)
std = collections.defaultdict(list)
for a in R:
    rid, f = a[0], a[2]; x = (cache.get(F[f][1]) or {}).get(rid)
    if not x or rid in NOT_FOOD: continue
    secs = x.get('c') or []; steps = [str(st) for s in secs for st in s[3]]
    if len(steps) < 4: std['fewer than 4 steps'].append(rid)
    if steps and not SERVE.search(steps[-1]): std['last step does not serve, use or store'].append(rid)
    ings = ' '.join(str(i[0]) for s in secs for i in s[2] if not NOTMEAT.search(str(i[0])))
    if not (a[11] if len(a) > 11 else 0) and MEAT.search(ings) and not CURED.search(a[1]) and not re.search(r'\bcore\b', ' '.join(steps), re.I): std['meat without a core temperature'].append(rid)
    # 02.01.2027: portions × weight may not be more than what goes in. Rice, pasta, pulses and drinks over ice take up water: the old ones stand in the baseline
    put = sum(i[1] for s in secs for i in s[2] if isinstance(i[1], (int, float)) and not re.match('yield|total', str(i[0]), re.I))
    if put and a[5] and a[5] > 20 and a[4] * a[5] > put * 1.065: std['portions weigh more than the ingredients'].append(rid)
    if 12 not in a[7] and re.search(r'\bcider\b(?! vin)|golden raisin|dried apricot|apricots?, dried', ' '.join(str(i[0]) for s in secs for i in s[2]), re.I): std['sulphites missing (cider, golden raisins, dried apricots)'].append(rid)
    amts = ' '.join(f'{i[0]} {i[1]}' for s in secs for i in s[2] if not isinstance(i[1], (int, float)))
    if VAGUE.search(amts): std['vague amount'].append(rid)
BASE_F = 'tools/card-standard-baseline.json'
if os.environ.get('CARD_BASELINE') == 'write':
    json.dump({k: sorted(v) for k, v in sorted(std.items())}, open(BASE_F, 'w'), indent=0); print('baseline written', {k: len(v) for k, v in std.items()})
base = json.load(open(BASE_F)) if os.path.exists(BASE_F) else {}
new = {k: [i for i in v if i not in set(base.get(k, []))] for k, v in std.items()}
new = {k: v for k, v in new.items() if v}
print('standard (old cards still to rewrite):', {k: len(v) for k, v in std.items()})
if new: raise SystemExit('FAILED card standard (new or changed cards): ' + json.dumps({k: v[:10] for k, v in new.items()}))

# 24.12.2026 mustard and celery: bought mayonnaise nearly always has mustard, bought stock nearly always has celery.
# The "without" filters read a[7], so a card with either product must carry the number. Written without it on purpose:
# "no mustard" / "no celery" in the ingredient name, or a stock or mayonnaise made on the card itself.
MAYO = re.compile(r'^(?!.*no mustard)[^(]*mayonnaise', re.I)
STOCK = re.compile(r'^(?!.*(no celery|celery-free|no onion|bones|above))(vegetable|chicken|brown chicken|beef|veal|fish|prawn|veal or chicken) (stock|broth|demi-glace)\b', re.I)
hid = collections.defaultdict(list)
for a in R:
    x = (cache.get(F[a[2]][1]) or {}).get(a[0]) or {}; secs = x.get('c') or []; li = x.get('li') or {}
    ings = [str(i[0]) for s in secs for i in s[2]]
    own = any('mayo' in s[0].lower() and any('yolk' in str(i[0]).lower() for i in s[2]) for s in secs) or any('bones' in i.lower() for i in ings)
    if 10 not in (a[7] or []) and any(MAYO.search(i) for i in ings) and not own: hid['mustard'].append(a[0])
    if 9 not in (a[7] or []) and any(STOCK.search(i) and i not in li for i in ings) and not own: hid['celery'].append(a[0])
if hid: raise SystemExit('FAILED hidden allergens: ' + json.dumps(hid))

# 24.12.2026 diet flag a[11] (1 vegetarian, 2 vegan): gelatine, marshmallows, rennet and cheeses that must be made with
# animal rennet are not vegetarian. The library uses "Vegetarian hard cheese" where a dish has to stay vegetarian.
ANIMAL = re.compile(r'^(?!.*(vegetarian|vegan|agar|-style))(gelatine?\b|marshmallow|mini marshmallow|rennet|parmigiano|parmesan$|pecorino|gruy|comt|gorgonzola|kimchi|lard\b|anchov|fish sauce|oyster sauce|chicken|beef|pork|veal|lamb\b(?!.s lettuce)|bacon|ham\b|pepperoni|salami|chorizo|.?nduja|prosciutto|pancetta|guanciale|speck|mortadella|sausage|mince\b|minced|turkey|duck\b(?! eggs)|salmon|tuna|cod\b|prawn|shrimp|crab\b(?! apple)|squid|mussel|clam|fish)', re.I)
veg = [a[0] for a in R if len(a) > 11 and a[11] for x in [(cache.get(F[a[2]][1]) or {}).get(a[0]) or {}] if any(ANIMAL.search(str(i[0])) for s in x.get('c') or [] for i in s[2])]
if veg: raise SystemExit('FAILED vegetarian flag on cards with animal products: ' + json.dumps(veg))
vegan = [a[0] for a in R if len(a) > 11 and a[11] == 2 and set(a[7] or []) & {2, 3, 4, 7, 14}]
if vegan: raise SystemExit('FAILED vegan flag on cards with eggs, milk or fish: ' + json.dumps(vegan))

# 25.12.2026 the Spanish allergen line must name the same allergen numbers as the English one: 19 cards did not
NUMS = lambda s: sorted({int(n) for n in re.findall(r'(?:^|[·.;] )(\d+) [A-ZÁ]', s or '')})
diff = []; IDX_BY_ID = {a[0]: a for a in R}
for p in sorted(glob.glob('tools/site-data/es/*.json')):
    d = json.load(open(p, encoding='utf-8'))
    for rid, e in d.items() if isinstance(d, dict) else []:
        a = IDX_BY_ID.get(rid); x = (cache.get(F[a[2]][1]) or {}).get(rid) if a else None
        if x and isinstance(e, dict) and 'al' in e and NUMS(e['al']) != NUMS(x.get('al')): diff.append(rid)
if diff: raise SystemExit('FAILED Spanish allergens differ from the English card: ' + json.dumps(diff))

# 25.12.2026 the Spanish card follows the English one: 410 cards had steps that were changed in English only. Same number
# of components and steps, and the same numbers in the yield and storage lines ("2,5" = "2.5").
FIGS = lambda s: sorted(x.rstrip('.') for x in re.findall(r'\d+(?:\.\d+)?', re.sub(r'(\d),(\d)', r'\1.\2', s or '')))
late = []
for p in sorted(glob.glob('tools/site-data/es/*.json')):
    d = json.load(open(p, encoding='utf-8'))
    for rid, e in d.items() if isinstance(d, dict) else []:
        a = IDX_BY_ID.get(rid); x = (cache.get(F[a[2]][1]) or {}).get(rid) if a else None
        if not x or not isinstance(e, dict) or 'c' not in e: continue
        if [len(c[1]) for c in e['c']] != [len(c[3]) for c in x['c']] or any(FIGS(e.get(k)) != FIGS(x.get(k)) for k in ('yl', 'st')): late.append(rid)
if late: raise SystemExit('FAILED Spanish card is behind the English one (tools/site-data/es): ' + json.dumps(late))
