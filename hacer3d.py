#!/usr/bin/env python3
"""Shorts 3D de «Caso Recortado» con una orden.

    python hacer3d.py short_<caso>3d.py --revisar   # voz + guion de tomas + sonido + hoja de revisión (out/rev_<slug>.png)
    python hacer3d.py short_<caso>3d.py             # todo lo anterior + vídeo out/<slug>.mp4 + miniatura
    python hacer3d.py short_<caso>3d.py --calidad   # vídeo más nítido (más lento)

El short es solo datos (BLOQUES, TOMAS, ROTULOS, SONIDOS, MINIATURA): ver animados3d/LEEME.md.
La voz sale de voz_gratis.py (gratis, en este ordenador) y se guarda en cache_audio/<slug>/.
"""
import importlib.util, json, math, os, re, subprocess, sys, unicodedata, wave
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
PROY = os.path.join(AQUI, "animados3d")
FPS, SR = 30, 44100
CHROME = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell"
REMO = ["--gl=swangle", "--timeout=600000", f"--browser-executable={CHROME}"]


def cargar(path):
    spec = importlib.util.spec_from_file_location("short", path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


def norm(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9ñ%]+", "", s)


# ---------------- voz ----------------
def voz(m, path):
    d = os.path.join(AQUI, "cache_audio", m.SLUG)
    mp3, pal = os.path.join(d, "narracion.mp3"), os.path.join(d, "narracion_palabras.json")
    if not (os.path.exists(mp3) and os.path.exists(pal)):
        print("▶ Voz (gratis, en este ordenador)…", flush=True)
        subprocess.run([sys.executable, os.path.join(AQUI, "voz_gratis.py"), path], check=True, cwd=AQUI)
    p = json.load(open(pal))["palabras"]
    texto = " ".join(b["voz"] for b in m.BLOQUES).split()
    if len(p) != len(texto) or any(norm(a["text"]) != norm(b) for a, b in zip(p, texto)):
        sys.exit(f"✗ {d} tiene la voz de OTRO texto. Borra esa carpeta o cambia SLUG.")
    return mp3, p


# ---------------- guion de tomas → spec ----------------
def resolver(m, pal):
    words = [norm(w["text"]) for w in pal]
    fr = lambda i: int(round(pal[i]["start"] * FPS))

    def idx(cue, desde=0):
        seq = [norm(t) for t in cue.split()]
        for i in range(desde, len(words) - len(seq) + 1):
            if words[i:i + len(seq)] == seq: return i
        sys.exit(f"✗ No encuentro «{cue}» en la voz (después de la palabra {desde}: «{pal[desde]['text']}»).")

    total = int(math.ceil((pal[-1]["end"] + 1.2) * FPS))
    inicios, ult = [], 0
    for k, t in enumerate(m.TOMAS):
        i = 0 if k == 0 else idx(t["en"], ult); inicios.append(i); ult = i
    tomas = []
    for k, t in enumerate(m.TOMAS):
        i0 = inicios[k]; f0 = 0 if k == 0 else fr(i0) - 3
        f1 = total if k + 1 == len(m.TOMAS) else fr(inicios[k + 1]) - 3
        F = lambda cue: fr(idx(cue, i0))
        cam = dict(pos=t["cam"]["pos"], mira=t["cam"]["mira"])
        cam2 = None
        if t.get("cam2"): cam2 = dict(pos=t["cam2"]["pos"], mira=t["cam2"]["mira"], f=F(t["cam2"]["en"]))
        cosas = []
        for c in t.get("cosas", []):
            o = {k2: v for k2, v in c.items() if k2 not in ("desde", "hasta", "expr", "gestos", "habla", "anda", "vuela")}
            if "desde" in c: o["f0"] = F(c["desde"])
            if "hasta" in c: o["f1"] = F(c["hasta"])
            e = c.get("expr")
            if isinstance(e, list):
                o["expr"] = e[0]; o["exprs"] = [[F(cue), ex] for cue, ex in e[1:]]
            elif e: o["expr"] = e
            if c.get("gestos"): o["gestos"] = [[F(cue), g or ""] for cue, g in c["gestos"]]
            if c.get("habla"):
                o["habla"] = [[F(a), int(round(pal[idx(b, idx(a, i0)) + len(b.split()) - 1]["end"] * FPS))] for a, b in c["habla"]]
            if c.get("anda"):
                a = c["anda"]; g0 = F(a["en"]); o["anda"] = dict(f0=g0, f1=g0 + int(a.get("dur", 1.2) * FPS), x=a["x"], z=a["z"])
            if c.get("vuela"):
                a = c["vuela"]; g0 = F(a["en"]); o["vuela"] = dict(f0=g0, f1=g0 + int(a.get("dur", 0.8) * FPS), pos=a["pos"])
            o.setdefault("h", 1.2)
            cosas.append(o)
        tomas.append(dict(f0=f0, f1=f1, lugar=t["lugar"], cam=cam, cam2=cam2, cosas=cosas))
    rot = []
    for r in getattr(m, "ROTULOS", []):
        i = idx(r["en"]); f0 = fr(i)
        f1 = fr(idx(r["hasta"], i)) if r.get("hasta") else f0 + int(2.5 * FPS)
        rot.append(dict(f0=f0, f1=f1, texto=r["texto"], sub=r.get("sub", "")))
    palabras = [dict(w=re.sub(r"[«»“”\"…]", "", w["text"]).strip(".,;:"), f0=int(round(w["start"] * FPS)), f1=int(round(w["end"] * FPS))) for w in pal]
    sonidos = [(fr(idx(c)) / FPS + d, tipo) for c, tipo, d in getattr(m, "SONIDOS", [])]
    return dict(total=total, palabras=palabras, tomas=tomas, rotulos=rot), sonidos


# ---------------- sonido: música alegre sintetizada + efectos + voz al frente ----------------
def leer_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def musica(n, estilo=0):
    t = np.arange(n) / SR; out = np.zeros(n, np.float32)
    bpm = 104; negra = 60 / bpm; corch = negra / 2
    acordes = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]] if estilo == 0 else [[62, 65, 69], [58, 62, 65], [60, 64, 67], [57, 61, 64]]
    hz = lambda mm: 440 * 2 ** ((mm - 69) / 12)
    def pulso(f0, dur, amp, dec=6.0):
        k = int(dur * SR); tt = np.arange(k) / SR
        s = (np.sin(2 * np.pi * f0 * tt) + 0.35 * np.sin(4 * np.pi * f0 * tt) + 0.12 * np.sin(6 * np.pi * f0 * tt)) * np.exp(-dec * tt)
        return (s * amp).astype(np.float32)
    paso, i = 0, 0
    while paso * corch < n / SR:
        a = acordes[(paso // 8) % 4]; t0 = int(paso * corch * SR)
        nota = a[[0, 1, 2, 1, 0, 2, 1, 2][paso % 8]] + 12
        s = pulso(hz(nota), 0.5, 0.22); e = min(n, t0 + len(s)); out[t0:e] += s[:e - t0]
        if paso % 4 == 0:
            s = pulso(hz(a[0] - 12), 0.9, 0.35, 3.5); e = min(n, t0 + len(s)); out[t0:e] += s[:e - t0]
        if paso % 2 == 0:  # golpecito de percusión suave
            k = int(0.06 * SR); ruido = np.random.default_rng(paso).standard_normal(k).astype(np.float32) * np.exp(-60 * np.arange(k) / SR) * 0.08
            e = min(n, t0 + k); out[t0:e] += ruido[:e - t0]
        paso += 1
    return out


def efecto(tipo):
    rng = np.random.default_rng(7)
    if tipo == "whoosh":
        k = int(0.35 * SR); tt = np.arange(k) / SR; r = rng.standard_normal(k).astype(np.float32)
        r = np.convolve(r, np.ones(18) / 18, "same"); env = np.sin(np.pi * tt / tt[-1]) ** 2; return r * env * 0.5
    if tipo in ("pop", "gota"):
        k = int(0.18 * SR); tt = np.arange(k) / SR; f = 900 - 2600 * tt if tipo == "gota" else 500 + 1800 * tt
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-22 * tt) * 0.6).astype(np.float32)
    if tipo == "boing":
        k = int(0.5 * SR); tt = np.arange(k) / SR; f = 220 + 120 * np.sin(2 * np.pi * 9 * tt) * np.exp(-4 * tt)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-5 * tt) * 0.5).astype(np.float32)
    if tipo == "golpe":
        k = int(0.3 * SR); tt = np.arange(k) / SR
        return ((np.sin(2 * np.pi * 70 * tt) * 0.8 + rng.standard_normal(k) * 0.15 * np.exp(-30 * tt)) * np.exp(-12 * tt)).astype(np.float32)
    if tipo == "ding":
        k = int(0.8 * SR); tt = np.arange(k) / SR
        return ((np.sin(2 * np.pi * 1320 * tt) + 0.4 * np.sin(2 * np.pi * 1980 * tt)) * np.exp(-5 * tt) * 0.35).astype(np.float32)
    return np.zeros(10, np.float32)


def mezcla(m, mp3, spec, sonidos):
    v = leer_audio(mp3); n = int(spec["total"] / FPS * SR); v = np.pad(v, (int(0.15 * SR), 0))[:n]; v = np.pad(v, (0, n - len(v)))
    mu = musica(n, getattr(m, "MUSICA", 0))
    rms = lambda x: np.sqrt(np.mean(x ** 2) + 1e-12)
    mu *= rms(v) / rms(mu) * 10 ** (-17 / 20)
    fx = np.zeros(n, np.float32)
    marcas = [(t["f0"] / FPS, "whoosh") for t in spec["tomas"][1:]] + sonidos
    for t, tipo in marcas:
        s = efecto(tipo); s = s * rms(v) / max(rms(s), 1e-6) * 10 ** (-9 / 20); a = int(t * SR); e = min(n, a + len(s))
        if a < n: fx[a:e] += s[:e - a]
    total = v + mu + fx
    fade = int(0.8 * SR); total[-fade:] *= np.linspace(1, 0, fade)
    d = os.path.join(PROY, "public", m.SLUG); os.makedirs(d, exist_ok=True)
    crudo, fin = os.path.join(d, "crudo.wav"), os.path.join(d, "mezcla.wav")
    with wave.open(crudo, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(total / max(1e-6, np.abs(total).max()) * 0.9, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", crudo, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "2", fin], check=True)
    os.remove(crudo)
    out = subprocess.run(["ffmpeg", "-i", fin, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    lufs = float(re.findall(r'"input_i" : "(-?[\d.]+)"', out)[-1])
    if abs(lufs + 14) > 0.4:   # segunda pasada: ganancia exacta + limitador
        tmp = fin + ".tmp.wav"; os.rename(fin, tmp)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"volume={-14 - lufs:.2f}dB,alimiter=limit=0.89:level=false", fin], check=True); os.remove(tmp)
        out = subprocess.run(["ffmpeg", "-i", fin, "-af", "loudnorm=print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
        lufs = float(re.findall(r'"input_i" : "(-?[\d.]+)"', out)[-1])
    print(f"✔ sonido: {fin} ({spec['total'] / FPS:.1f} s, {lufs:.1f} LUFS)")
    return lufs


# ---------------- Remotion ----------------
def npx(args):
    subprocess.run(["npx", "remotion"] + args, cwd=PROY, check=True, stdout=subprocess.DEVNULL)


def props(m, spec, dpr, mini=False):
    p = os.path.join(PROY, "public", m.SLUG, "props.json")
    json.dump(dict(spec=spec, dpr=dpr, slug=m.SLUG, mini=mini), open(p, "w"), ensure_ascii=False); return p


def revisar(m, spec):
    os.makedirs(os.path.join(PROY, "out"), exist_ok=True)
    p = props(m, spec, 0.5)
    print("▶ Hoja de revisión…", flush=True)
    npx(["bundle", "src/index.ts", "--out-dir", "build"])
    fotos = []
    for i, t in enumerate(spec["tomas"]):
        f = t["f0"] + int((t["f1"] - t["f0"]) * 0.7)
        o = os.path.join(PROY, "out", f"_rev{i}.png"); fotos.append(o)
        npx(["still", "build", "Auto", o, f"--props={p}", f"--frame={f}", "--scale=0.25"] + REMO)
    hoja = os.path.join(PROY, "out", f"rev_{m.SLUG}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y"] + sum([["-i", x] for x in fotos], []) +
                   ["-filter_complex", f"hstack=inputs={len(fotos)}" if len(fotos) > 1 else "null", hoja], check=True)
    for x in fotos: os.remove(x)
    print(f"✔ {hoja}")


def render(m, spec, calidad):
    p = props(m, spec, 0.75 if calidad else 0.6)
    out = os.path.join(PROY, "out", f"{m.SLUG}.mp4")
    print("▶ Vídeo (unos 30 min)…", flush=True)
    npx(["bundle", "src/index.ts", "--out-dir", "build"])
    subprocess.run(["npx", "remotion", "render", "build", "Auto", out, f"--props={p}", "--concurrency=4", "--codec=h264", "--crf=18"] + REMO, cwd=PROY, check=True)
    return out


def miniatura(m, spec):
    from PIL import Image, ImageDraw, ImageFont
    mi = getattr(m, "MINIATURA", None)
    if not mi: return
    pal = spec["palabras"]; w = [norm(x["w"]) for x in pal]; seq = [norm(t) for t in mi["en"].split()]
    i = next(k for k in range(len(w)) if w[k:k + len(seq)] == seq)
    f = pal[i]["f0"] + mi.get("mas", 6)
    p = props(m, spec, 0.75, True); base = os.path.join(PROY, "out", "_mini.png")
    npx(["still", "build", "Auto", base, f"--props={p}", f"--frame={f}"] + REMO)
    im = Image.open(base).convert("RGB"); d = ImageDraw.Draw(im, "RGBA")
    d.rectangle([0, 0, 1080, 1050], fill=(0, 0, 0, 120)); d.rectangle([0, 1380, 1080, 1920], fill=(0, 0, 0, 0))
    col = {"blanco": (255, 255, 255), "amarillo": (255, 216, 74), "rojo": (255, 74, 58)}
    y = 200
    for txt, tam, c in mi["lineas"]:
        fnt = ImageFont.truetype(os.path.join(AQUI, "fuentes", "InterDisplay-Black.otf"), tam)
        while d.textlength(txt, font=fnt) > 1000: tam -= 6; fnt = ImageFont.truetype(os.path.join(AQUI, "fuentes", "InterDisplay-Black.otf"), tam)
        d.text((540, y), txt, font=fnt, fill=col[c], anchor="ma", stroke_width=max(6, tam // 12), stroke_fill=(20, 20, 20))
        y += int(tam * 1.12)
    o = os.path.join(PROY, "out", f"miniatura-{m.SLUG}.png"); im.save(o); os.remove(base); print(f"✔ {o}")


def main():
    path = sys.argv[1]; m = cargar(path)
    mp3, pal = voz(m, path)
    spec, son = resolver(m, pal)
    print(f"▶ {len(spec['tomas'])} tomas, {len(spec['rotulos'])} rótulos, {len(son)} efectos")
    lufs = mezcla(m, mp3, spec, son)
    if "--revisar" in sys.argv:
        revisar(m, spec); return
    out = render(m, spec, "--calidad" in sys.argv)
    miniatura(m, spec)
    print(f"✔ LISTO: {out}  ·  volumen {lufs:.1f} LUFS")


if __name__ == "__main__":
    main()
