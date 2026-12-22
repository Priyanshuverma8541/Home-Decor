import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, PerformanceMonitor, Stats } from "@react-three/drei";
import Building from "./Building";
import { showStats } from "../../lib/motion";

export default function HeroScene({ progress, lowPower, active }: { progress: { current: number }; lowPower: boolean; active: boolean }) {
  const top = lowPower ? 1 : 1.75;
  const [dpr, setDpr] = useState(top);
  return (
    <Canvas frameloop={active ? "always" : "never"} dpr={dpr} camera={{ position: [7, 3, 9], fov: 38 }} aria-hidden="true" gl={{ antialias: !lowPower, powerPreference: "high-performance" }}>
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(top)} />
      <color attach="background" args={["#05070D"]} />
      <fog attach="fog" args={["#05070D", 12, 26]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 8, 4]} intensity={1.4} color="#F5F7FA" />
      <pointLight position={[-5, 2, -4]} intensity={8} color="#00E5FF" />
      <gridHelper args={[30, 30, "#1b2a40", "#0f1a2b"]} position={[0, -3.6, 0]} />
      <Building progress={progress} />
      <Environment preset="city" environmentIntensity={0.15} />
      {showStats && <Stats />}
    </Canvas>
  );
}
