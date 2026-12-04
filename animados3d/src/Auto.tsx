// Motor genérico de shorts 3D: decorados de cajas con tinta, personajes/animales 2D en cartas, cámara siempre en movimiento.
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {textura, Opts} from './dibujos';

type V3 = [number, number, number];
type Cam = {pos: V3; mira: V3; f?: number};
type Cosa = Opts & {
  pos: V3; h: number; f0?: number; f1?: number; mira?: number; plano?: boolean; anim?: string;
  exprs?: [number, string][]; gestos?: [number, string][]; habla?: [number, number][]; anda?: {f0: number; f1: number; x: number; z: number};
  vuela?: {f0: number; f1: number; pos: V3};
};
type Toma = {f0: number; f1: number; lugar: string; cam: Cam; cam2?: Cam; cosas: Cosa[]};
export type Spec = {total: number; palabras: {w: string; f0: number; f1: number}[]; tomas: Toma[]; rotulos: {f0: number; f1: number; texto: string; sub?: string}[]};

const TINTA = '#141414';
const fuente = new FontFace('InterDisplay', `url(${staticFile('fonts/InterDisplay-Black.otf')})`);

// ---------- decorados ----------
const Caja: React.FC<{p: V3; s: V3; c: string; borde?: boolean}> = ({p, s, c, borde = true}) => (
  <group position={p}>
    <mesh><boxGeometry args={s} /><meshToonMaterial color={c} /></mesh>
    {borde && <mesh scale={[1 + 0.06 / s[0], 1 + 0.06 / s[1], 1 + 0.06 / s[2]]}><boxGeometry args={s} /><meshBasicMaterial color={TINTA} side={THREE.BackSide} /></mesh>}
  </group>
);
const Suelo: React.FC<{c: string; tam?: number}> = ({c, tam = 60}) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[tam, tam]} /><meshToonMaterial color={c} /></mesh>
);
const Bola: React.FC<{p: V3; r: number; c: string}> = ({p, r, c}) => (
  <group position={p}>
    <mesh><sphereGeometry args={[r, 24, 16]} /><meshToonMaterial color={c} /></mesh>
    <mesh scale={1 + 0.05 / r}><sphereGeometry args={[r, 24, 16]} /><meshBasicMaterial color={TINTA} side={THREE.BackSide} /></mesh>
  </group>
);
const Valla: React.FC<{z: number; x0: number; x1: number; c?: string}> = ({z, x0, x1, c = '#f2efe6'}) => {
  const postes = []; for (let x = x0; x <= x1 + 0.01; x += 1.2) postes.push(<Caja key={x} p={[x, 0.55, z]} s={[0.12, 1.1, 0.12]} c={c} />);
  return <>{postes}<Caja p={[(x0 + x1) / 2, 0.8, z]} s={[x1 - x0, 0.1, 0.06]} c={c} /><Caja p={[(x0 + x1) / 2, 0.45, z]} s={[x1 - x0, 0.1, 0.06]} c={c} /></>;
};

export const CIELOS: Record<string, string> = {granja: '#9fd3f0', casa: '#e8d9b8', campo: '#a8dcf5', sabana: '#f6c98a', rio: '#f3b98a', gimnasio: '#2b2e3a', estudio: '#3a3550'};

const Lugar: React.FC<{n: string}> = ({n}) => {
  if (n === 'granja') return <>
    <Suelo c="#7fb54a" />
    <Caja p={[-1.5, 1.6, -5]} s={[5, 3.2, 2]} c="#b8392e" /><Caja p={[-1.5, 3.6, -5]} s={[5.4, 0.8, 2.2]} c="#7a2a22" />
    <Caja p={[-1.5, 1.0, -3.95]} s={[1.6, 2.0, 0.1]} c="#f2efe6" /><Caja p={[-1.5, 1.0, -3.9]} s={[1.3, 1.7, 0.1]} c="#5a2a1a" />
    <Valla z={-2.6} x0={1.2} x1={6} /><Bola p={[6, -2, -14]} r={6} c="#6aa340" /><Bola p={[-8, -3, -16]} r={8} c="#5e9838" />
  </>;
  if (n === 'casa') return <>
    <Suelo c="#b9834f" /><Caja p={[0, 2, -3.2]} s={[12, 4, 0.2]} c="#e9d9b5" borde={false} />
    <Caja p={[0, 0.06, -3.05]} s={[12, 0.12, 0.08]} c="#7a5230" />
    <Caja p={[-1.8, 0.45, -2.4]} s={[2.6, 0.9, 1.0]} c="#3f6fa0" /><Caja p={[-1.8, 1.05, -2.85]} s={[2.6, 0.9, 0.25]} c="#3f6fa0" />
    <Caja p={[1.6, 2.1, -3.05]} s={[1.4, 1.2, 0.08]} c="#bfe6ff" /><Caja p={[1.6, 2.1, -3.0]} s={[0.06, 1.2, 0.06]} c="#ffffff" />
    <Caja p={[2.7, 0.35, -2.5]} s={[0.8, 0.7, 0.8]} c="#a5603a" />
  </>;
  if (n === 'campo') return <>
    <Suelo c="#86c04e" /><Valla z={-2.2} x0={-6} x1={6} /><Bola p={[-4, -3, -14]} r={7} c="#6aa340" /><Bola p={[5, -4, -15]} r={8} c="#5e9838" />
    <Caja p={[3.5, 1.2, -6]} s={[2.2, 2.4, 1.6]} c="#8a4a2a" /><Caja p={[3.5, 2.6, -6]} s={[2.5, 0.5, 1.9]} c="#4a2a1a" />
  </>;
  if (n === 'sabana' || n === 'rio') return <>
    <Suelo c="#d9a35a" />
    {n === 'rio' && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -1.2]}><planeGeometry args={[30, 3.6]} /><meshToonMaterial color="#3a8fc8" /></mesh>}
    <Bola p={[-6, -5, -18]} r={9} c="#c98a48" /><Bola p={[7, -6, -20]} r={10} c="#b97a3a" />
    <Caja p={[2.8, 0.25, -3.5]} s={[1.2, 0.5, 0.9]} c="#a07a50" />
  </>;
  if (n === 'gimnasio') return <>
    <Suelo c="#3d3f48" /><Caja p={[0, 2, -3.2]} s={[12, 4, 0.2]} c="#585d6e" borde={false} />
    <Caja p={[0, 2.0, -3.05]} s={[5, 1.8, 0.05]} c="#9fb3c8" />
    <Caja p={[-2.6, 0.6, -2.6]} s={[1.6, 1.2, 0.5]} c="#2a2a2a" />
    {[0.3, 0.6, 0.9].map((y) => <Caja key={y} p={[-2.6, y + 0.12, -2.25]} s={[1.4, 0.12, 0.12]} c="#8a8a8a" />)}
    <Caja p={[2.4, 0.3, -2.2]} s={[1.8, 0.6, 0.6]} c="#c03a3a" />
    <Caja p={[0, 3.7, -3.0]} s={[3.4, 0.5, 0.1]} c="#ffd84a" />
  </>;
  // estudio: fondo de color con focos
  return <><Suelo c="#4a4560" /><Caja p={[0, 2, -3.2]} s={[12, 4, 0.2]} c="#5a5378" borde={false} /></>;
};

// ---------- cartas (personajes, animales, objetos) ----------
const pick = <T,>(xs: [number, T][] | undefined, f: number, def: T): T => {
  let v = def; for (const [k, x] of xs || []) if (f >= k) v = x; return v;
};
const Carta: React.FC<{o: Cosa; f: number; cam: THREE.Vector3}> = ({o, f, cam}) => {
  if ((o.f0 !== undefined && f < o.f0) || (o.f1 !== undefined && f >= o.f1)) return null;
  const q = Math.floor(f / 3);                        // las poses cambian a 10 por segundo (aire de animación a mano)
  const sd = (o.tipo.length * 7 + Math.round(o.pos[0] * 13)) % 17;
  const expr = pick(o.exprs, f, o.expr || '');
  const gesto = pick(o.gestos, f, o.gesto || '');
  const hablando = (o.habla || []).some(([a, b]) => f >= a && f <= b);
  let [x, y, z] = o.pos;
  let paso = 0;
  if (o.anda && f >= o.anda.f0) {
    const k = Math.min(1, (f - o.anda.f0) / Math.max(1, o.anda.f1 - o.anda.f0));
    x = x + (o.anda.x - x) * k; z = z + (o.anda.z - z) * k; if (k < 1) paso = q * 1.3;
  }
  if (o.vuela && f >= o.vuela.f0) {
    const k = Easing.out(Easing.cubic)(Math.min(1, (f - o.vuela.f0) / Math.max(1, o.vuela.f1 - o.vuela.f0)));
    x += (o.vuela.pos[0] - x) * k; y += (o.vuela.pos[1] - y) * k; z += (o.vuela.pos[2] - z) * k;
  }
  if (o.anim === 'corre') paso = q * 1.4;
  const opts: Opts = {tipo: o.tipo, expr, gesto, texto: o.texto, ropa: o.ropa, pelo: o.pelo, piel: o.piel, color: o.color, suda: o.suda, extra: o.extra,
    paso: paso ? Math.round(paso * 10) / 10 : 0,
    boca: hablando ? [1, 0.5, 0, 1, 0.3, 0][(q + sd) % 6] : 0,
    fase: (o.extra === 'jadea' || o.extra === 'lame' || gesto === 'celebra' || o.tipo === 'sol' || o.tipo === 'termometro' || o.anim === 'corre') ? (q % 6) : 0};
  const {tex, asp} = textura(opts);
  // aparición con salto (pop) y respiración
  const t0 = o.f0 ?? -100, edad = f - t0;
  const pop = edad < 8 ? interpolate(edad, [0, 4, 8], [0.2, 1.15, 1], {extrapolateRight: 'clamp'}) : 1;
  const ex = (o.exprs || []).filter(([k]) => k <= f).pop();
  const salto = ex && f - ex[0] < 9 ? Math.sin((f - ex[0]) / 9 * Math.PI) * 0.08 : 0;
  const resp = 1 + Math.sin((q + sd) * 0.7) * 0.012;
  let bob = 0;
  if (o.anim === 'flota') bob = Math.sin(f / 9 + sd) * 0.06;
  if (o.anim === 'bota' || o.anim === 'corre' || paso) bob = Math.abs(Math.sin(q * 0.9)) * 0.06;
  const late = o.anim === 'late' ? 1 + Math.abs(Math.sin(f / 5)) * 0.12 : 1;
  const h = o.h * pop * late, w = h * asp;
  const flip = (o.mira ?? 1) < 0 ? -1 : 1;
  if (o.plano) return (
    <mesh position={[x, 0.015, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.05} /></mesh>);
  const ry = Math.atan2(cam.x - x, cam.z - z);
  const ladeo = (o.tipo === 'persona' || o.tipo === 'canguro') ? Math.sin((q + sd) * 0.35) * 0.025 : 0;
  return (
    <group position={[x, y + bob + salto, z]} rotation={[0, ry, 0]}>
      <mesh position={[0.04, -h * 0.0 + 0.01, -0.02]} rotation={[-Math.PI / 2, 0, 0]} visible={y < 0.3}>
        <circleGeometry args={[w * 0.32, 24]} /><meshBasicMaterial color="#000" transparent opacity={0.18} /></mesh>
      <mesh position={[0, h * resp / 2, 0]} rotation={[0, 0, ladeo]} scale={[flip, resp, 1]}>
        <planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent alphaTest={0.05} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// ---------- cámara ----------
const suave = (k: number) => k * k * (3 - 2 * k);
const Escena: React.FC<{t: Toma; f: number}> = ({t, f}) => {
  const {camera, scene} = useThree();
  const dur = Math.max(1, t.f1 - t.f0), k = (f - t.f0) / dur;
  const A = t.cam, B = t.cam2;
  let pos = new THREE.Vector3(...A.pos), mira = new THREE.Vector3(...A.mira);
  // empuje lento hacia lo que se mira (la cámara nunca está quieta)
  const empuja = (p: THREE.Vector3, m: THREE.Vector3, kk: number) => p.clone().lerp(m, 0.12 * kk);
  if (B && B.f !== undefined && f >= B.f) {
    const kb = suave(Math.min(1, (f - B.f) / 20));
    pos = pos.lerp(new THREE.Vector3(...B.pos), kb); mira = mira.lerp(new THREE.Vector3(...B.mira), kb);
    pos = empuja(pos, mira, (f - B.f) / Math.max(1, t.f1 - B.f));
  } else pos = empuja(pos, mira, k);
  pos.x += Math.sin(f / 23) * 0.04; pos.y += Math.sin(f / 31) * 0.03;
  camera.position.copy(pos); camera.lookAt(mira);
  (camera as THREE.PerspectiveCamera).fov = 50; (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  const cielo = CIELOS[t.lugar] || '#3a3550';
  scene.background = new THREE.Color(cielo); scene.fog = new THREE.Fog(cielo, 9, 26);
  return <>
    <ambientLight intensity={1.6} /><directionalLight position={[3, 6, 4]} intensity={2.2} />
    <Lugar n={t.lugar} />
    {t.cosas.map((o, i) => <Carta key={i} o={o} f={f} cam={pos} />)}
  </>;
};

// ---------- capa 2D: subtítulos y rótulos ----------
const borde = (n: number) => `${n}px ${n}px 0 ${TINTA}, -${n}px ${n}px 0 ${TINTA}, ${n}px -${n}px 0 ${TINTA}, -${n}px -${n}px 0 ${TINTA}, 0 ${n}px 0 ${TINTA}, 0 -${n}px 0 ${TINTA}, ${n}px 0 0 ${TINTA}, -${n}px 0 0 ${TINTA}`;
const Subtitulo: React.FC<{s: Spec; f: number}> = ({s, f}) => {
  const p = s.palabras.find((w) => f >= w.f0 && f < Math.max(w.f1, w.f0 + 6)) || null;
  if (!p) return null;
  const sc = interpolate(f - p.f0, [0, 3, 6], [0.7, 1.12, 1], {extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', top: 1440, width: '100%', textAlign: 'center', fontFamily: 'InterDisplay', fontSize: 104,
    color: '#fff', textShadow: borde(7), transform: `scale(${sc})`, letterSpacing: 1}}>{p.w.toUpperCase()}</div>;
};
const Rotulo: React.FC<{s: Spec; f: number}> = ({s, f}) => {
  const r = s.rotulos.find((x) => f >= x.f0 && f < x.f1); if (!r) return null;
  const e = f - r.f0, sc = interpolate(e, [0, 5, 9], [0.3, 1.15, 1], {extrapolateRight: 'clamp'}), sal = r.f1 - f < 6 ? (r.f1 - f) / 6 : 1;
  return <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontFamily: 'InterDisplay', opacity: sal, transform: `scale(${sc}) rotate(-2deg)`}}>
    <div style={{fontSize: r.texto.length > 10 ? 96 : 130, color: '#ffd84a', textShadow: borde(8), lineHeight: 1.05}}>{r.texto}</div>
    {r.sub && <div style={{fontSize: 52, color: '#fff', textShadow: borde(5), marginTop: 10}}>{r.sub}</div>}
  </div>;
};

export const Auto: React.FC<{spec: Spec; dpr: number; slug: string; mini?: boolean}> = ({spec, dpr, slug, mini}) => {
  const f = useCurrentFrame();
  const [listo, setListo] = useState(false);
  const [h] = useState(() => delayRender('fuente'));
  useEffect(() => { fuente.load().then((ff) => { (document.fonts as any).add(ff); return document.fonts.ready; }).then(() => { setListo(true); continueRender(h); }); }, [h]);
  if (!spec || !listo) return <AbsoluteFill style={{background: '#000'}} />;
  const t = spec.tomas.find((x) => f >= x.f0 && f < x.f1) || spec.tomas[spec.tomas.length - 1];
  const corte = f - t.f0;
  const blur = t.f0 > 0 && corte < 6 ? (6 - corte) * 3 : 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{filter: blur ? `blur(${blur}px)` : undefined, transform: blur ? `translateX(${(6 - corte) * 14}px)` : undefined}}>
        <ThreeCanvas width={1080} height={1920} dpr={dpr} gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 50, near: 0.1, far: 80}}>
          <Escena t={t} f={f} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)'}} />
      {!mini && <Rotulo s={spec} f={f} />}
      {!mini && <Subtitulo s={spec} f={f} />}
      {slug && <Audio src={staticFile(`${slug}/mezcla.wav`)} />}
    </AbsoluteFill>
  );
};
