# Shorts 3D (Caso Recortado) — v3, reconstruido en dic-2026

Personajes y animales dibujados en 2D (tinta negra, colores planos) colocados como cartas en decorados 3D,
con la cámara siempre en movimiento. Remotion 4.0.522 + three 0.169 + @react-three/fiber 8.

## Uso
```
cd animados3d && npm install          # solo en un ordenador nuevo
cd .. && python3 voz_gratis.py --instalar   # solo en un ordenador nuevo
python3 hacer3d.py short_<caso>3d.py --revisar   # voz + sonido + hoja out/rev_<slug>.png (~3 min sin voz)
python3 hacer3d.py short_<caso>3d.py             # vídeo out/<slug>.mp4 + miniatura (~30 min)
```

## El short (solo datos; ejemplo: short_sudor3d.py)
- `BLOQUES`: la voz, 5 bloques, 85-100 palabras.
- `TOMAS`: `lugar` (granja, casa, campo, sabana, rio, gimnasio, estudio), `en` (primera palabra de la toma),
  `cam` = {pos, mira}, `cam2` = {en, pos, mira} (segundo encuadre sin corte), `cosas`.
- `cosas`: `K(tipo, x, z, alto, y=0, ...)`. Tipos: persona, cerdo, perro, caballo, hipopotamo, canguro, ciguena,
  gota, gota_roja, sol, arbol, nube, barro y agua (con `plano=True`), termometro, mancuerna, interrogacion, exclama,
  corazon, tache, check, bocadillo / grito / letrero (con `texto`).
- Opciones: `mira` (1 derecha, -1 izquierda), `expr` (neutral, feliz, risa, sorpresa, cansado, asco, enfado, grita;
  o `["neutral", ["palabra", "sorpresa"]]`), `gesto`/`gestos` (celebra, senala, cabeza, pesas, flexiona), `habla`
  `[["desde", "hasta"]]`, `suda=True`, `extra` (cerdo: barro · perro: jadea · caballo: espuma · hipopotamo: rojo ·
  canguro: lame · ciguena: caca), `anim` (flota, bota, late, corre), `desde`/`hasta`, `anda` {en, x, z, dur},
  `vuela` {en, pos, dur}, `ropa`, `pelo`, `piel`, `color`.
- `ROTULOS` [{en, hasta, texto, sub}], `SONIDOS` [(palabra, whoosh|pop|gota|boing|golpe|ding, desfase)], `MUSICA` 0/1,
  `MINIATURA` {en, mas, lineas: [[texto, tamaño, blanco|amarillo|rojo]]}.

## Encuadre
Pantalla vertical: a 4,5 m de distancia caben unos 2,4 m de ancho. Personajes dentro de x ±0,5 si hay dos.
La voz del usuario NUNCA se sube aquí (por defecto la voz es «narrador», voz A).
