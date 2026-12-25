"""Adds to the Spanish allergen line the allergens that the English card names and the Spanish one does not.
Run it after cardreview.py: check_cards.py fails when the two lines differ. Safe to run again."""
import glob, json, re

ES = {1: 'Gluten', 2: 'Crustáceos', 3: 'Huevos', 4: 'Pescado', 5: 'Cacahuetes', 6: 'Soja', 7: 'Leche', 8: 'Frutos de cáscara', 9: 'Apio',
      10: 'Mostaza', 11: 'Sésamo', 12: 'Sulfitos', 13: 'Altramuces', 14: 'Moluscos'}
SOURCE = {'dark chocolate': 'chocolate negro', 'white chocolate': 'chocolate blanco', 'milk chocolate': 'chocolate con leche',
          'chocolate': 'chocolate', 'basil pesto': 'pesto de albahaca'}
SEG = re.compile(r'(?:^|(?<=[·.;] ))(\d+) (?=[A-ZÁ])')
nums = lambda s: {int(n) for n in SEG.findall(s or '')}

cards = {}
for p in glob.glob('r/*.json'):
    cards.update({k: v for k, v in json.load(open(p, encoding='utf-8')).items() if isinstance(v, dict)})
for p in sorted(glob.glob('tools/site-data/es/*.json')):
    raw = open(p, encoding='utf-8').read(); d = json.loads(raw); changed = False
    for rid, e in d.items() if isinstance(d, dict) else []:
        if rid not in cards or not isinstance(e, dict) or 'al' not in e: continue
        old = e['al']
        for n in sorted(nums(cards[rid].get('al')) - nums(e['al'])):
            src = re.search(rf'(?:^|· ){n} [^(·]+\(([^)]*)\)', cards[rid]['al'])
            if not src or src[1] not in SOURCE: print('by hand:', rid, n, cards[rid]['al']); continue
            head, dot, tail = e['al'].partition('. Contiene ')
            segs = [] if head.startswith('Ninguno') else head.split(' · ')
            segs.insert(next((k for k, s in enumerate(segs) if int(re.match(r'\d+', s)[0]) > n), len(segs)), f'{n} {ES[n]} ({SOURCE[src[1]]})')
            names = [re.sub(r'^\d+ ([^(]+?) *(\(.*)?$', r'\1', s).lower() for s in segs]
            words = names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' y ' + names[-1]
            e['al'] = ' · '.join(segs) + (f'. Contiene {words}.' + tail.partition('.')[2] if dot else ''); print(rid, e['al'])
        if e['al'] != old:   # only this line of the file changes
            at = raw.index(f'"{rid}"'); a, b = (json.dumps(x, ensure_ascii=False) for x in (old, e['al'])); k = raw.index(a, at)
            raw = raw[:k] + b + raw[k + len(a):]; changed = True
    if changed: open(p, 'w', encoding='utf-8').write(raw)
