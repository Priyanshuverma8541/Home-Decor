import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, OrbitControls, Stats, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useInView } from "../../hooks/useInView";
import { lowPower, showStats } from "../../lib/motion";

export type ViewMode = "model" | "exploded" | "rebar" | "clash" | "qc";
type V3 = [number, number, number];
const CAMS: Record<ViewMode, V3> = { model: [9, 5.5, 11], exploded: [11, 7, 13], rebar: [1.6, 1.6, 2.6], clash: [3.5, 1.5, 4.5], qc: [1.1, 0.7, 1.3] };
const TARGETS: Record<ViewMode, V3> = { model: [0, 3.5, 0], exploded: [0, 5, 0], rebar: [0, 1.5, 0], clash: [0, 0, 0], qc: [0, 0.15, 0] };

function Rig({ mode }: { mode: ViewMode }) {
  const { camera, controls } = useThree();
  useEffect(() => {
    camera.position.set(...CAMS[mode]);
    const c = controls as unknown as { target: THREE.Vector3; update(): void } | null;
    if (c) { c.target.set(...TARGETS[mode]); c.update(); } else camera.lookAt(...TARGETS[mode]);
  }, [mode, camera, controls]);
  return null;
}

function Floor({ i, exploded }: { i: number; exploded: boolean }) {
  const ref = useRef<THREE.Group>(null!);
  useFrame((_, dt) => { ref.current.position.y = THREE.MathUtils.damp(ref.current.position.y, i * (exploded ? 4 : 2.5), 4, dt); });
  const cols = [-2.6, 0, 2.6].flatMap((x) => [-1.6, 1.6].map((z) => [x, z] as const));
  return (
    <group ref={ref}>
      <mesh><boxGeometry args={[6, 0.18, 4]} /><meshStandardMaterial color="#B8C4D6" roughness={0.9} /></mesh>
      {cols.map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 1.15, z]}><boxGeometry args={[0.28, 2.3, 0.28]} /><meshStandardMaterial color="#8e9bb0" /></mesh>)}
      <mesh position={[0, 1.15, -1.95]}><boxGeometry args={[6, 2.2, 0.1]} /><meshStandardMaterial color="#6b7a90" transparent opacity={0.45} /></mesh>
      <mesh position={[-2.95, 1.15, 0]}><boxGeometry args={[0.1, 2.2, 3.8]} /><meshStandardMaterial color="#6b7a90" transparent opacity={0.45} /></mesh>
      <mesh position={[2.95, 1.15, 0]}><boxGeometry args={[0.1, 2.2, 3.8]} /><meshStandardMaterial color="#6b7a90" transparent opacity={0.45} /></mesh>
    </group>
  );
}
const Bim = ({ exploded }: { exploded: boolean }) => <>{[0, 1, 2, 3].map((i) => <Floor key={i} i={i} exploded={exploded} />)}</>;

function RebarCage() {
  const bars: V3[] = [[-.15, -.15], [.15, -.15], [-.15, .15], [.15, .15], [0, -.15], [0, .15], [-.15, 0], [.15, 0]].map(([x, z]) => [x, 1.5, z]);
  const stirrups = new Float32Array((() => {
    const a: number[] = []; const s = 0.17;
    for (let y = 0.1; y <= 2.9; y += 0.2) a.push(-s, y, -s, s, y, -s, s, y, -s, s, y, s, s, y, s, -s, y, s, -s, y, s, -s, y, -s);
    return a;
  })());
  return (
    <group>
      {bars.map(([x, y, z], i) => <mesh key={i} position={[x, y, z]}><cylinderGeometry args={[0.014, 0.014, 3, 8]} /><meshStandardMaterial color="#D8B46A" metalness={0.6} roughness={0.4} /></mesh>)}
      <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[stirrups, 3]} /></bufferGeometry><lineBasicMaterial color="#D8B46A" /></lineSegments>
      <lineSegments position={[0, 1.5, 0]}><edgesGeometry args={[new THREE.BoxGeometry(0.4, 3, 0.4)]} /><lineBasicMaterial color="#00E5FF" transparent opacity={0.5} /></lineSegments>
    </group>
  );
}

function Clash() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => { (ref.current.material as THREE.MeshBasicMaterial).opacity = 0.3 + 0.2 * Math.sin(clock.elapsedTime * 3); });
  return (
    <group>
      <mesh><boxGeometry args={[6, 0.5, 0.35]} /><meshStandardMaterial color="#8e9bb0" /></mesh>
      <mesh position={[0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 2.4, 32]} /><meshStandardMaterial color="#D8B46A" metalness={0.5} roughness={0.5} /></mesh>
      <mesh ref={ref} position={[0.5, 0, 0]}><sphereGeometry args={[0.45, 24, 24]} /><meshBasicMaterial color="#ff4d4d" transparent opacity={0.4} /></mesh>
    </group>
  );
}

function Slump({ slump }: { slump: number }) {
  const s = slump / 1000, h = 0.3 - s;
  return (
    <group>
      <mesh position={[-0.6, 0.15, 0]}><cylinderGeometry args={[0.1, 0.2, 0.3, 32, 1, true]} /><meshBasicMaterial color="#00E5FF" wireframe /></mesh>
      <mesh key={slump} position={[0.6, h / 2, 0]}><cylinderGeometry args={[0.1 + s * 0.9, 0.2 + s * 0.5, h, 32]} /><meshStandardMaterial color="#8e9bb0" roughness={1} /></mesh>
      <mesh position={[0.6 + 0.3, 0.3 - s / 2, 0]}><boxGeometry args={[0.01, Math.max(s, 0.002), 0.01]} /><meshBasicMaterial color="#D8B46A" /></mesh>
      <mesh position={[0, -0.01, 0]}><boxGeometry args={[2.2, 0.02, 0.8]} /><meshStandardMaterial color="#1b2a40" /></mesh>
    </group>
  );
}

function GlbModel({ url }: { url: string }) { const { scene } = useGLTF(url); return <Center><primitive object={scene} /></Center>; }

export default function ModelViewer({ mode, slump = 75, glbUrl }: { mode: ViewMode; slump?: number; glbUrl?: string }) {
  const [ref, visible] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="h-80 md:h-[30rem] border border-arch-steel/20 bg-arch-ink">
      <Canvas frameloop={visible ? "always" : "never"} dpr={[1, lowPower ? 1.25 : 1.75]} camera={{ position: CAMS[mode], fov: 40 }}>
        <color attach="background" args={["#05070D"]} />
        <ambientLight intensity={0.55} /><directionalLight position={[6, 8, 4]} intensity={1.4} /><pointLight position={[-4, 2, -3]} intensity={6} color="#00E5FF" />
        <gridHelper args={[24, 24, "#1b2a40", "#0f1a2b"]} position={[0, -0.02, 0]} />
        <Rig mode={mode} />
        {glbUrl ? <Suspense fallback={null}><GlbModel url={glbUrl} /></Suspense> : (
          <>
            {(mode === "model" || mode === "exploded") && <Bim exploded={mode === "exploded"} />}
            {mode === "rebar" && <RebarCage />}
            {mode === "clash" && <Clash />}
            {mode === "qc" && <Slump slump={slump} />}
          </>
        )}
        {!lowPower && <OrbitControls makeDefault enablePan={false} minDistance={0.8} maxDistance={24} />}
        {showStats && <Stats />}
      </Canvas>
    </div>
  );
}
