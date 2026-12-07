import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function Eye({ x, speaking }) {
  const eye = useRef();
  const blink = useRef({ time: Math.random() * 4, value: 1 });
  useFrame((state, delta) => {
    blink.current.time += delta;
    const phase = blink.current.time % 4.6;
    const close = phase > 4.35 ? Math.sin(((phase - 4.35) / 0.25) * Math.PI) : 0;
    blink.current.value = 1 - close * 0.88;
    if (eye.current) eye.current.scale.y = blink.current.value;
  });
  return <group position={[x, 1.74, 0.56]} ref={eye}>
    <mesh scale={[0.15, 0.105, 0.08]}><sphereGeometry args={[1, 24, 20]} /><meshStandardMaterial color="#fff8ef" roughness={0.28} /></mesh>
    <mesh position={[0, -0.005, 0.067]} scale={[0.064, 0.07, 0.025]}><sphereGeometry args={[1, 20, 18]} /><meshStandardMaterial color="#8c5035" roughness={0.26} /></mesh>
    <mesh position={[0, -0.004, 0.087]} scale={[0.031, 0.045, 0.018]}><sphereGeometry args={[1, 18, 16]} /><meshStandardMaterial color="#17171a" roughness={0.18} /></mesh>
    <mesh position={[-0.018, 0.025, 0.104]} scale={[0.018, 0.018, 0.009]}><sphereGeometry args={[1, 14, 12]} /><meshBasicMaterial color="white" /></mesh>
  </group>;
}

function Face({ state }) {
  const group = useRef();
  const mouth = useRef();
  const eyesSpeaking = state === "speaking";
  useFrame(({ clock }) => {
    if (group.current) {
      const target = state === "listening" ? 0.035 : state === "thinking" ? -0.035 : 0;
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, target + Math.sin(clock.elapsedTime * 0.42) * 0.018, 0.035);
      group.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.012;
    }
    if (mouth.current) {
      const talking = eyesSpeaking ? 0.7 + Math.abs(Math.sin(clock.elapsedTime * 12)) * 0.9 : 0.08;
      mouth.current.scale.y = talking;
    }
  });
  return <group ref={group}>
    <mesh position={[0, 1.48, 0]} scale={[0.72, 0.92, 0.62]}><sphereGeometry args={[1, 48, 40]} /><meshStandardMaterial color="#f3c4a7" roughness={0.62} /></mesh>
    <mesh position={[0, 1.14, 0.28]} scale={[0.34, 0.23, 0.28]}><sphereGeometry args={[1, 28, 22]} /><meshStandardMaterial color="#f1b99e" roughness={0.7} /></mesh>
    <Eye x={-0.255} speaking={eyesSpeaking} /><Eye x={0.255} speaking={eyesSpeaking} />
    <mesh position={[-0.255, 1.9, 0.62]} rotation={[0, 0, 0.08]} scale={[0.19, 0.055, 0.06]}><sphereGeometry args={[1, 22, 16]} /><meshStandardMaterial color="#694635" roughness={0.82} /></mesh>
    <mesh position={[0.255, 1.9, 0.62]} rotation={[0, 0, -0.08]} scale={[0.19, 0.055, 0.06]}><sphereGeometry args={[1, 22, 16]} /><meshStandardMaterial color="#694635" roughness={0.82} /></mesh>
    <mesh position={[0, 1.51, 0.57]} rotation={[0.15, 0, 0]} scale={[0.11, 0.2, 0.13]}><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#e6a98e" roughness={0.65} /></mesh>
    <mesh ref={mouth} position={[0, 1.24, 0.66]} scale={[0.23, 0.1, 0.035]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#873c42" roughness={0.4} /></mesh>
    <mesh position={[0, 1.285, 0.696]} scale={[0.16, 0.026, 0.015]}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial color="#fff3e9" roughness={0.4} /></mesh>
    <mesh position={[0, 1.28, 0.69]} scale={[0.24, 0.055, 0.025]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#aa4d57" roughness={0.42} /></mesh>
    <mesh position={[0, 1.18, 0.68]} scale={[0.18, 0.045, 0.025]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#bf6970" roughness={0.42} /></mesh>
    <mesh position={[0, 1.41, -0.4]} scale={[0.78, 0.98, 0.52]}><sphereGeometry args={[1, 40, 32]} /><meshStandardMaterial color="#733e2d" roughness={0.88} /></mesh>
    <mesh position={[0, 1.99, 0.02]} scale={[0.77, 0.48, 0.66]}><sphereGeometry args={[1, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.72]} /><meshStandardMaterial color="#b96036" roughness={0.82} /></mesh>
    <mesh position={[-0.44, 1.78, 0.38]} rotation={[0, 0, 0.5]} scale={[0.22, 0.42, 0.22]}><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#a85032" roughness={0.86} /></mesh>
    <mesh position={[0.46, 1.74, 0.36]} rotation={[0, 0, -0.5]} scale={[0.2, 0.46, 0.2]}><sphereGeometry args={[1, 24, 18]} /><meshStandardMaterial color="#cb7140" roughness={0.84} /></mesh>
    {[[-0.73, 1.47], [0.73, 1.47]].map(([x, y]) => <group key={x} position={[x, y, 0]}><mesh><torusGeometry args={[0.28, 0.075, 12, 32]} /><meshStandardMaterial color="#272c32" metalness={0.75} roughness={0.28} /></mesh><mesh position={[0, 0, -0.035]} scale={[0.31, 0.38, 0.16]}><sphereGeometry args={[1, 24, 20]} /><meshStandardMaterial color="#161b21" metalness={0.55} roughness={0.32} /></mesh></group>)}
  </group>;
}

function AvatarScene({ state }) {
  const shoulders = useRef();
  useFrame(({ clock }) => { if (shoulders.current) shoulders.current.position.y = 0.28 + Math.sin(clock.elapsedTime * 0.8) * 0.012; });
  return <>
    <color attach="background" args={["#111827"]} />
    <ambientLight intensity={1.6} />
    <directionalLight position={[2, 4, 3]} intensity={2.2} color="#ffe4c2" />
    <pointLight position={[-3, 1, 1]} intensity={12} color="#44bce8" distance={7} />
    <pointLight position={[3, 2, -1]} intensity={16} color="#ff873f" distance={8} />
    <mesh ref={shoulders} position={[0, 0.28, -0.16]} scale={[1.18, 0.74, 0.54]}><sphereGeometry args={[1, 40, 26]} /><meshStandardMaterial color="#263944" roughness={0.72} /></mesh>
    <mesh position={[0, 0.74, 0.02]} scale={[0.31, 0.5, 0.29]}><cylinderGeometry args={[0.25, 0.3, 1, 32]} /><meshStandardMaterial color="#e8b69c" roughness={0.7} /></mesh>
    <Face state={state} />
    <OrbitControls target={[0, 1.3, 0]} enableZoom={false} enablePan={false} minPolarAngle={1.25} maxPolarAngle={1.75} minAzimuthAngle={-0.28} maxAzimuthAngle={0.28} />
  </>;
}

export default function ALIAAvatar3D({ state = "idle" }) {
  return <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.55, 4.7], fov: 34 }} gl={{ antialias: true, alpha: false }}>
    <AvatarScene state={state} />
  </Canvas>;
}
