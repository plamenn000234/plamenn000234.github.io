"""Cards whose name promises an ingredient the card did not contain: add it with grams (and a step), or fix the row."""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import cardfix as cf
P = cf.D["products"]

def prod(name, sec=3):
    k = cf.fold(name)
    if k not in cf.PN:
        P.append([name, sec, "kg", 1.0, 1000.0, ""]); cf.PN[k] = len(P) - 1
    return cf.PN[k]

def comp(rid, title):
    c = cf.CARDS[rid][1]
    return next(i for i, x in enumerate(c["c"]) if x[0].startswith(title))

def add(rid, ctitle, name, g, sec=3):
    prod(name, sec)
    f, c = cf.CARDS[rid]; ci = comp(rid, ctitle); rows = c["c"][ci][2]
    at = next((i for i, r in enumerate(rows) if isinstance(r[0], str) and cf.YIELD.match(r[0])), len(rows))
    rows.insert(at, [name, 0]); cf.set_qty(rid, ci, at, g)

def step(rid, ctitle, old, new):
    c = cf.CARDS[rid][1]; st = c["c"][comp(rid, ctitle)][3]
    i = next(i for i, s in enumerate(st) if old in s)
    st[i] = st[i].replace(old, new); cf.DIRTY.add(cf.CARDS[rid][0])

def insert_step(rid, ctitle, after, text):
    c = cf.CARDS[rid][1]; st = c["c"][comp(rid, ctitle)][3]
    i = next(i for i, s in enumerate(st) if after in s)
    st.insert(i + 1, text); cf.DIRTY.add(cf.CARDS[rid][0])

def drop_row(rid, ctitle, name):
    f, c = cf.CARDS[rid]; ci = comp(rid, ctitle); rows = c["c"][ci][2]
    ri = next(i for i, r in enumerate(rows) if r[0].startswith(name))
    cf.set_qty(rid, ci, ri, 0); rows.pop(ri)
    a = cf.IDX[rid]; a[10] = [l for l in a[10] if abs(l[1]) > 0.004]

# Lahmajo: lemon wedges
add("3dd6504f", "TOPPING", "Lemons (wedges)", 250)
# Cake soaking syrups: the three flavourings
add("215d9b27", "BASE SYRUP", "Vanilla pod", 2)
add("215d9b27", "BASE SYRUP", "Lemon zest, no pith", 6)
add("215d9b27", "BASE SYRUP", "Lemon juice, strained", 50)
add("215d9b27", "BASE SYRUP", "Espresso, cooled", 250)
step("215d9b27", "BASE SYRUP", "Vanilla: add 1 split pod per litre. Lemon: add zest and 50 ml juice per litre. Coffee: replace half the water with espresso.",
     "Flavour one batch at a time: vanilla, 1 split pod (2 g) infused 30 min; lemon, 6 g zest and 50 g juice added when cool; coffee, 250 g espresso in place of 250 g of the water. The amounts above list all three; use only the one you make.")
# Blood orange tart: vanilla in the sablé
add("c6884d2a", "SHELLS & CURD", "Vanilla pod", 2)
insert_step("c6884d2a", "SHELLS & CURD", "Bake shells", "Sablé: rub cold butter into flour, icing sugar, almonds, salt and the seeds of the vanilla pod; bind with 50 g of the eggs; chill 1 h; line 20 rings 8 cm, 3 mm thick.")
c = cf.CARDS["c6884d2a"][1]["c"][0][3]; c.insert(1, c.pop(0))
# Pasta alla Norcina: black truffle
add("6e806983", "PASTA ALLA NORCINA", "Black truffle", 5)
step("6e806983", "PASTA ALLA NORCINA", "Off the heat, stir in the pecorino and pepper until smooth. Adjust with the salt. Serve at once.",
     "Off the heat, stir in the pecorino and pepper until smooth. Adjust with the salt. Shave 5 g black truffle over each plate at the pass. Serve at once.")
# Pasta alla Norma: ricotta salata, not hard cheese
drop_row("9ec4ce9b", "ASSEMBLY", "Vegetarian hard cheese")
add("9ec4ce9b", "ASSEMBLY", "Ricotta salata", 80, 2)
step("9ec4ce9b", "ASSEMBLY", "finish with olive oil, the remaining basil and vegetarian hard cheese", "finish with olive oil, the remaining basil and 20 g grated ricotta salata")
# Risotto alla Milanese: bone marrow in the soffritto
add("30b2b8be", "RISOTTO", "Beef bone marrow, diced", 15, 1)
step("30b2b8be", "RISOTTO", "Sweat the shallot in part of the fat", "Melt the diced bone marrow with 5 g of the butter; sweat the shallot in it")
# Scottadito, Fritto misto, Revithokeftedes: lemon wedges
add("ec2f6d9e", "LAMB CHOPS", "Lemons (wedges)", 300)
add("91e2ab6e", "FRITTO MISTO", "Lemons (wedges)", 250)
add("d6ea13a4", "FRY", "Lemons (wedges)", 250)
# Pollo al Marsala: the mushrooms
add("c044e3ff", "POLLO AL MARSALA", "Chestnut mushrooms", 1200)
add("c044e3ff", "POLLO AL MARSALA", "Parsley, flat-leaf", 20)
insert_step("c044e3ff", "POLLO AL MARSALA", "Sear in batches", "In the same pan, sauté the mushrooms, sliced 5 mm, over high heat 5–6 min until golden and dry.")
step("c044e3ff", "POLLO AL MARSALA", "Deglaze the pan with the Marsala", "Deglaze the mushrooms with the Marsala")
step("c044e3ff", "POLLO AL MARSALA", "Marsala mushroom sauce spooned over, parsley.", "80 g Marsala mushroom sauce spooned over, 1 g chopped parsley.")
# Nam prik noom: the pork crackling it is served with
add("fda82e5e", "SERVE", "Pork crackling (kaep moo)", 200, 0)
step("fda82e5e", "SERVE", "(and pork crackling if offered)", "and 10 g pork crackling")
# Pasztet: cranberry and horseradish
add("6c54fa4c", "PASZTET", "Cranberry sauce", 320)
add("6c54fa4c", "PASZTET", "Horseradish, prepared", 80)
step("6c54fa4c", "PASZTET", "20 g ćwikła or cranberry", "20 g cranberry sauce, 5 g horseradish")
# Nalli Nihari: marrow bones
add("c7a0ea47", "NIHARI", "Beef marrow bones, canoe cut", 1000, 1)
step("c7a0ea47", "GARNISH", "then the shanks to seal", "then the shanks and the marrow bones (nalli, 10 pieces) to seal")
step("c7a0ea47", "GARNISH", "To serve: 420 g per portion.", "To serve: 420 g per portion with 1 marrow bone.")
# Battenberg: raspberry in the pink sponge
add("92a115b5", "SPONGE", "Freeze-dried raspberry powder", 15)
step("92a115b5", "SPONGE", "colour half pink", "colour half pink with the gel and the raspberry powder")
# Donauwelle: vanilla buttercream
add("93aa301c", "BUTTERCREAM", "Vanilla pod", 2)
step("93aa301c", "BUTTERCREAM", "Cook a stiff custard with milk, custard powder and sugar", "Cook a stiff custard with milk, the split vanilla pod, custard powder and sugar")
# Lemon icebox pie: vanilla wafers, as named
f, c = cf.CARDS["da23e4c1"]; row = c["c"][0][2][0]
old = cf.product_for(row[0], cf.IDX["da23e4c1"]); row[0] = "Vanilla wafers, crushed"
for l in cf.IDX["da23e4c1"][10]:
    if l[0] == old: l[0] = prod("Vanilla wafers", 4)
step("da23e4c1", "TOPPING", "Crush biscuits", "Crush vanilla wafers")
# Fraisier: almond paste top
f, c = cf.CARDS["b9a0e521"]; ci = comp("b9a0e521", "ASSEMBLY")
ri = next(i for i, r in enumerate(c["c"][ci][2]) if r[0] == "Fondant icing")
cf.set_qty("b9a0e521", ci, ri, 0); c["c"][ci][2][ri][0] = "Marzipan"; cf.set_qty("b9a0e521", ci, ri, 120)
cf.IDX["b9a0e521"][10] = [l for l in cf.IDX["b9a0e521"][10] if abs(l[1]) > 0.004]
step("b9a0e521", "ASSEMBLY", "cover with 2 mm rolled almond paste or fondant", "cover with 2 mm rolled marzipan (almond paste)")
cf.add_alg("b9a0e521", 8, "marzipan")
# Feijoada: orange slices
add("86dc1c9e", "FEIJOADA", "Oranges", 500)
step("86dc1c9e", "FEIJOADA", "Serve with rice, farofa, couve and orange slices.", "Serve with rice, farofa, couve and 50 g orange slices.")
# Foie gras: fig chutney
add("4d339609", "TORCHON", "Fig chutney", 270)
# Siu Mei plate: the two roasts on the plate
add("3103d210", "PLATE", "Siu yuk (crispy roast pork belly), from its tech card", 900, 1)
add("3103d210", "PLATE", "Roast duck, from its tech card", 1000, 1)
f, c = cf.CARDS["3103d210"]
for r in c["c"][0][2]:
    if r[0] == "Yield": r[1] = 4800
c["yl"] = re.sub(r"Portion: \d+ g", "Portion: 480 g", c["yl"])
cf.IDX["3103d210"][5] = 480
p = c["nu"]["p"]; c["nu"]["h"] = [round(x * 100 / 480, 1) for x in p[:3]] + [round(p[3] * 100 / 480)]
cf.save(); print("ok")
