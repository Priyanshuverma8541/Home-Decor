import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Part } from "./parts";

const FLOORS = 7, W = 4, D = 3, H = 1;
const seg = (p: number, a: number, b: number) => THREE.MathUtils.clamp((p - a) / (b - a), 0, 1);
const COLS: [number, number][] = [[-W / 2 + 0.15, -D / 2 + 0.15], [W / 2 - 0.15, -D / 2 + 0.15], [-W / 2 + 0.15, D / 2 - 0.15], [W / 2 - 0.15, D / 2 - 0.15], [0, -D / 2 + 0.15], [0, D / 2 - 0.15]];
const CYAN = new THREE.Color("#00E5FF"), WHITE = new THREE.Color("#ffffff");
const base = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive: "#00E5FF", emissiveIntensity: 0, ...extra });

interface Props { progress: { current: number }; highlight?: { current: Part }; spin?: boolean }

// progress 0..1: wireframe (0-.25) -> rebar (.25-.5) -> concrete (.5-.8) -> brick finish (.8-1)
export default function Building({ progress, highlight, spin = true }: Props) {
  const group = useRef<THREE.Group>(null!), slabs = useRef<THREE.Group>(null!), cols = useRef<THREE.Group>(null!),
    core = useRef<THREE.Group>(null!), bricks = useRef<THREE.Group>(null!), cube = useRef<THREE.Mesh>(null!);

  const geo = useMemo(() => ({
    wire: new THREE.EdgesGeometry(new THREE.BoxGeometry(W, FLOORS * H, D)),
    rebar: (() => {
      const pts: number[] = [];
      for (let x = -W / 2; x <= W / 2; x += 0.5) for (const z of [-D / 2, D / 2]) pts.push(x, -FLOORS * H / 2, z, x, FLOORS * H / 2, z);
      for (let f = 0; f <= FLOORS; f++) { const y = -FLOORS * H / 2 + f * H; for (let x = -W / 2; x <= W / 2; x += 0.5) pts.push(x, y, -D / 2, x, y, D / 2); }
      return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    })(),
    slab: new THREE.BoxGeometry(W, 0.12, D), brick: new THREE.BoxGeometry(W - 0.1, H - 0.14, D - 0.1),
    col: new THREE.BoxGeometry(0.22, FLOORS * H, 0.22), core: new THREE.BoxGeometry(0.9, FLOORS * H, 0.9), cube: new THREE.BoxGeometry(0.36, 0.36, 0.36),
  }), []);
  const mat = useMemo(() => ({
    wire: new THREE.LineBasicMaterial({ color: "#00E5FF", transparent: true }),
    rebar: new THREE.LineBasicMaterial({ color: "#D8B46A", transparent: true, opacity: 0 }),
    slab: base("#B8C4D6"), col: base("#8e9bb0"), core: base("#7c8aa0"), cube: base("#B8C4D6"),
    brick: base("#6b7a90", { transparent: true, opacity: 0.55 }),
  }), []);

  useFrame((_, dt) => {
    const p = progress.current, h = highlight?.current ?? null, k = Math.min(1, dt * 8);
    if (spin) group.current.rotation.y += dt * 0.08;
    (["slab", "col", "core", "cube"] as const).forEach((n) => {
      const on = h === (n === "col" ? "column" : n);
      mat[n].emissiveIntensity = THREE.MathUtils.lerp(mat[n].emissiveIntensity, on ? 0.9 : 0, k);
    });
    mat.wire.opacity = h === "wire" ? 1 : 0.9 - 0.6 * seg(p, 0.5, 0.8);
    mat.wire.color.copy(h === "wire" ? WHITE : CYAN);
    mat.rebar.opacity = h === "rebar" ? 1 : seg(p, 0.2, 0.4) * (1 - 0.7 * seg(p, 0.7, 0.9));
    slabs.current.children.forEach((m, i) => { const t = h === "slab" ? 1 : seg(p, 0.5 + (i / FLOORS) * 0.25, 0.55 + (i / FLOORS) * 0.25); m.scale.set(1, t, 1); m.visible = t > 0; });
    const ct = h === "column" ? 1 : seg(p, 0.45, 0.65);
    cols.current.children.forEach((m) => { m.scale.y = Math.max(ct, 0.0001); m.visible = ct > 0; });
    const kt = h === "core" ? 1 : seg(p, 0.55, 0.75);
    core.current.scale.y = Math.max(kt, 0.0001); core.current.visible = kt > 0;
    bricks.current.children.forEach((m, i) => { const t = seg(p, 0.8 + (i / FLOORS) * 0.15, 0.85 + (i / FLOORS) * 0.15); m.scale.set(t, 1, t); m.visible = t > 0; });
    cube.current.visible = h === "cube" || p > 0.85;
  });

  const y0 = -FLOORS * H / 2;
  return (
    <group ref={group}>
      <lineSegments geometry={geo.wire} material={mat.wire} />
      <lineSegments geometry={geo.rebar} material={mat.rebar} />
      <group ref={slabs}>{Array.from({ length: FLOORS + 1 }, (_, i) => <mesh key={i} geometry={geo.slab} material={mat.slab} position={[0, y0 + i * H, 0]} visible={false} />)}</group>
      <group ref={cols}>{COLS.map(([x, z]) => <group key={`${x}${z}`} position={[x, y0, z]} visible={false}><mesh geometry={geo.col} material={mat.col} position={[0, FLOORS * H / 2, 0]} /></group>)}</group>
      <group ref={core} position={[0, y0, 0]} visible={false}><mesh geometry={geo.core} material={mat.core} position={[0, FLOORS * H / 2, 0]} /></group>
      <group ref={bricks}>{Array.from({ length: FLOORS }, (_, i) => <mesh key={i} geometry={geo.brick} material={mat.brick} position={[0, y0 + i * H + H / 2, 0]} visible={false} />)}</group>
      <mesh ref={cube} geometry={geo.cube} material={mat.cube} position={[W / 2 + 0.9, y0 + 0.18, D / 2]} visible={false} />
    </group>
  );
}
