import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor, Stats } from "@react-three/drei";
import Building from "./Building";
import { showStats } from "../../lib/motion";

export default function HeroScene({ progress, lowPower, active }: { progress: { current: number }; lowPower: boolean; active: boolean }) {
  const top = lowPower ? 1 : 1.75;
  const [dpr, setDpr] = useState(top);
  return (
    <Canvas frameloop={active ? "always" : "never"} dpr={dpr} camera={{ position: [7, 3, 9], fov: 38 }} aria-hidden="true" gl={{ antialias: !lowPower, powerPreference: "high-performance" }}>
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(top)} />
      <color attach="background" args={["#10131e"]} />
      <fog attach="fog" args={["#10131e", 13, 30]} />
      <ambientLight intensity={0.65} color="#c4d6ed" />
      <directionalLight position={[6, 8, 4]} intensity={2} color="#fff1d4" />
      <pointLight position={[-5, 2, -4]} intensity={16} color="#e5bd79" />
      <gridHelper args={[30, 30, "#574935", "#252737"]} position={[0, -3.6, 0]} />
      <Building progress={progress} />
      {showStats && <Stats />}
    </Canvas>
  );
}
