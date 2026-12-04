"""Caso Recortado 3D: ¿sudan los animales? Fuentes: Scientific American (Most pets can't sweat), A-Z Animals (Animals that sweat),
Science Friday (How animals keep their cool), Frontiers for Young Minds (2024, canguros), Scientific Reports 2021 (urohidrosis en aves),
Nature 2004 (Saikawa et al., «sudor rojo» del hipopótamo)."""
SLUG = "animales-sudan"
BLOQUES = [
    {"voz": "¿Los animales sudan como nosotros? Pues casi ninguno. Y lo de sudar como un cerdo… es mentira."},
    {"voz": "Los cerdos casi no sudan: por eso se revuelcan en el barro. Los perros solo sudan por las patas, y se refrescan jadeando."},
    {"voz": "El caballo sí suda a chorros, tanto que le sale espuma. Y el hipopótamo suelta un líquido rojo que le sirve de crema solar."},
    {"voz": "Los canguros se lamen los brazos para enfriarse… y algunas cigüeñas se hacen caca en las patas."},
    {"voz": "Así que, la próxima vez que sudes en el gimnasio, presume: eres de los pocos animales que sudan de verdad."},
]
PRONUNCIA = {}

C = lambda pos, mira: dict(pos=[pos[0], pos[1], pos[2] + 1.0], mira=mira)
def K(tipo, x, z, h, y=0, **k): return dict(tipo=tipo, pos=[x, y, z], h=h, **k)
TOMAS = [
    {"lugar": "granja", "cam": C([0, 1.3, 3.8], [0, 0.9, 0]), "cam2": dict(en="Y lo", pos=[0.5, 1.0, 2.8], mira=[0.45, 0.6, 0]),
     "cosas": [K("persona", -0.42, 0, 1.55, mira=1, suda=True, expr=["cansado", ["casi", "sorpresa"]], ropa="#c0392b", gestos=[["animales", "cabeza"]]),
               K("cerdo", 0.42, 0.1, 0.85, mira=-1, expr=["feliz", ["mentira", "sorpresa"]]),
               K("interrogacion", -0.1, -0.2, 0.45, y=1.55, anim="flota", desde="animales", hasta="Y lo"),
               K("tache", 0.42, 0.15, 0.7, y=0.15, desde="mentira")]},
    {"lugar": "granja", "en": "Los cerdos", "cam": C([0.3, 1.6, 3.2], [0, 0.4, 0]),
     "cosas": [K("barro", 0, 0.2, 1.4, plano=True), K("cerdo", 0, 0.25, 0.9, extra="barro", expr="feliz", anim="bota"),
               K("bocadillo", 0.35, 0.1, 0.45, y=1.05, texto="¡QUÉ FRESQUITO!", desde="barro")]},
    {"lugar": "casa", "en": "Los perros", "cam": C([0, 1.1, 3.2], [0, 0.5, 0]), "cam2": dict(en="y se", pos=[0.3, 0.9, 2.4], mira=[0.1, 0.5, 0]),
     "cosas": [K("perro", 0, 0, 0.85, mira=1, suda=True, expr="feliz", extra="jadea", anim="bota"),
               K("termometro", -0.75, -0.3, 0.7, y=0.6)]},
    {"lugar": "campo", "en": "El caballo", "cam": C([0, 1.5, 4.2], [0, 1.0, 0]),
     "cosas": [K("caballo", 0, 0, 1.7, mira=1, suda=True, expr="cansado", hasta="tanto"),
               K("caballo", 0, 0, 1.7, mira=1, suda=True, expr="sorpresa", extra="espuma", desde="tanto"),
               K("nube", -0.9, -4, 0.8, y=2.6), K("sol", 1.0, -4, 1.0, y=2.7, anim="flota")]},
    {"lugar": "rio", "en": "Y el hipopótamo", "cam": C([0, 1.4, 3.6], [0, 0.8, 0]), "cam2": dict(en="crema", pos=[0, 1.6, 3.4], mira=[0, 1.1, 0]),
     "cosas": [K("hipopotamo", 0, 0.1, 1.25, mira=1, expr="feliz", hasta="rojo"),
               K("hipopotamo", 0, 0.1, 1.25, mira=1, expr="feliz", extra="rojo", desde="rojo"),
               K("sol", 0.7, -3, 0.9, y=2.3, anim="flota", desde="solar"),
               K("bocadillo", -0.45, 0.3, 0.4, y=0.95, texto="FACTOR 50", desde="crema")]},
    {"lugar": "sabana", "en": "Los canguros", "cam": C([0, 1.4, 3.6], [0, 0.9, 0]),
     "cosas": [K("arbol", -1.3, -2.5, 2.6), K("sol", 1.0, -5, 1.2, y=3.0, anim="flota"),
               K("canguro", 0.1, 0, 1.6, mira=1, expr="feliz", extra="lame")]},
    {"lugar": "campo", "en": "y algunas", "cam": C([0, 1.2, 3.4], [0, 0.8, 0]), "cam2": dict(en="en las", pos=[0.1, 0.7, 2.4], mira=[0.05, 0.45, 0]),
     "cosas": [K("ciguena", 0, 0, 1.5, mira=1, expr="neutral", hasta="caca"),
               K("ciguena", 0, 0, 1.5, mira=1, expr="feliz", extra="caca", desde="caca"),
               K("exclama", -0.45, 0.1, 0.35, y=0.9, desde="caca")]},
    {"lugar": "gimnasio", "en": "Así que", "cam": C([0, 1.4, 3.8], [0, 1.0, 0]), "cam2": dict(en="presume", pos=[0, 1.5, 2.9], mira=[0, 1.1, 0]),
     "cosas": [K("persona", 0, 0, 1.6, suda=True, ropa="#c0392b", expr=["cansado", ["presume", "feliz"]], gesto="pesas", gestos=[["presume", "flexiona"]]),
               K("cerdo", -0.85, -0.4, 0.7, mira=1, expr=["neutral", ["pocos", "sorpresa"]], desde="presume"),
               K("perro", 0.85, -0.4, 0.65, mira=-1, expr=["neutral", ["pocos", "sorpresa"]], desde="presume"),
               K("corazon", 0, 0.1, 0.35, y=1.95, anim="late", desde="verdad")]},
]
ROTULOS = [{"en": "mentira", "hasta": "Los cerdos", "texto": "¡MENTIRA!", "sub": "«sudar como un cerdo»"},
           {"en": "solo sudan", "hasta": "El caballo", "texto": "SOLO LAS PATAS", "sub": "y jadean"},
           {"en": "rojo", "hasta": "Los canguros", "texto": "SUDOR ROJO", "sub": "crema solar natural"},
           {"en": "sudan de", "texto": "SUPERPODER", "sub": "sudar de verdad"}]
SONIDOS = [("mentira", "golpe", 0), ("barro", "boing", 0), ("jadeando", "pop", 0), ("espuma", "pop", 0), ("rojo", "gota", 0),
           ("lamen", "pop", 0), ("caca", "boing", 0), ("presume", "ding", 0)]
MUSICA = 0
MINIATURA = {"en": "mentira", "mas": 10, "lineas": [["¿LOS ANIMALES", 110, "blanco"], ["SUDAN?", 170, "amarillo"], ["casi ninguno", 84, "blanco"], ["(y el cerdo tampoco)", 70, "rojo"]]}

for _t in TOMAS:
    if _t.get("cam2"): _t["cam2"]["pos"][2] += 0.8
