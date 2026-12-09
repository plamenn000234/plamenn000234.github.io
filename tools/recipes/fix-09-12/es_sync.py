"""09.12.2026: sync Spanish translations of cards changed by fix-09-12 edits.
Each edit: (id, component, step, old substring, new substring); step None = append."""
import json, glob, sys
sys.path.insert(0, 'tools/recipes')
import jsonio
E = [
("0148df91",2,3,"añadir un poco de colorante alimentario negro en gel al glaseado","añadir 1 g de colorante alimentario negro en gel por cada 750 g de glaseado"),
("025d2132",2,0,"añadir agua fría poco a poco","añadir los 75 g de agua fría de 15 g en 15 g"),
("16987b18",0,2,"añadiendo líquido según sea necesario","añadiendo hasta 100 g del líquido de cocción caliente si queda demasiado espeso"),
("18e3606f",0,1,"con la mantequilla fría en dados poco a poco","con la mantequilla fría en dados, 20 g cada vez"),
("30f18501",1,2,"mezclar con un poco de vinagreta","mezclar con 15 g de la vinagreta"),
("a3b7e8a4",0,2,"Para servir:","Para el servicio:"),
("a3b7e8a4",0,None,None,"Para servir: 300 g de risotto en un plato hondo caliente, 30 g de calabaza asada encima, 5 g de mantequilla noisette con salvia por encima y 2 hojas de salvia crujientes; servir por encima de 63 °C al momento (mantenimiento en caliente máx. 30 min)."),
("a78a7464",1,1,"Un poco de mermelada en el extremo cortado de algunos dedos","2 g de mermelada en el extremo cortado de la mitad de los dedos"),
("b6980b6c",0,4,"aligerar con caldo caliente si hace falta","aligerar con 20–40 g de caldo caliente por ración si se espesa"),
("bd5fbc98",1,0,"con un poco de ajo","con 5 g de ajo machacado"),
("c80ab150",2,0,"mezclar con un poco del aceite","mezclar con 10 g del aceite"),
("dde7014b",1,3,"Para servir:","Para el servicio:"),
("dde7014b",3,None,None,"Para servir: 460 g por plato: 180 g de risotto a la milanesa en el centro de un plato caliente, 80 g de caponata templada en quenelle al lado, 1 entrecot (200 g cocinado) apoyado en el risotto, 0,5 g de escamas de sal marina sobre la carne; servir por encima de 63 °C antes de 2 min tras emplatar."),
("df5f94e9",2,0,"con un chorrito de agua","con 30 g de agua"),
("e042f0d1",2,0,"unas gotas de aceite de oliva y hojas de albahaca por encima","10 g de aceite de oliva en gotas y 1,5 g de hojas de albahaca por encima de cada sopera"),
("f17978f3",2,1,"Dejar caer un poco de coulis","Dejar caer 5 g de coulis"),
("31956609",0,1,"con una parte de la sal","con 2 g de la sal"),
("86866f6f",1,2,"Hornear a 190 °C 35 min;","Hornear a 190 °C 35 min hasta dorar y ≥ 75 °C en el centro;"),
("b495ea41",0,1,"destapar a 220 °C 20 min.","destapar a 220 °C 20 min; ≥ 75 °C en el centro, la carne se separa del hueso."),
("c5a74d7e",1,0,"Dorar el cordero;","Dorar el cordero hasta que no quede nada rosado (≥ 75 °C en el centro);"),
("82ed9445",1,0,"con un poco de habanero","con 3 g del habanero"),
("bfa569ae",0,0,"olla a presión 40 min;","olla a presión 40 min (≥ 75 °C en el centro);"),
("bfa569ae",2,0,"hasta dorar.","hasta dorar y ≥ 75 °C en el centro."),
("c58a3fa6",1,2,"un poco de habanero","2 g de habanero sin semillas"),
("d4c5ce33",0,1,"retirando las semillas del habanero al gusto","retirando las semillas del habanero para una salsa más suave (dejarlas para el picante completo)"),
("04b03cca",1,0,"Terminar con unas gotas de aceite","Terminar con 2,5 g de aceite por cuenco"),
("a73f1203",0,2,"con un chorrito de agua fría","con 100 g de agua fría"),
("b142a23f",1,0,"en un poco del aceite","en 30 g del aceite"),
("c027b905",1,2,"napar un poco cada huevo","napar cada mitad de huevo con 5 g"),
]
files = {}
for f in glob.glob('tools/site-data/es/*.json'):
    d = jsonio.load(f)
    if isinstance(d, dict): files[f] = d
bad = 0
for rid, ci, si, old, new in E:
    f = next((f for f, d in files.items() if rid in d), None)
    if not f: print('no ES', rid); bad += 1; continue
    steps = files[f][rid]['c'][ci][1]
    if si is None: steps.append(new); continue
    s = steps[si]
    if s.count(old) != 1: print('miss', rid, ci, si, old); bad += 1; continue
    steps[si] = s.replace(old, new)
print(len(E), 'edits', bad, 'problems')
if bad or '--dry' in sys.argv: sys.exit(bad and 1)
for f, d in files.items():
    if any(r in d for r, *_ in E): jsonio.save(f, d)
