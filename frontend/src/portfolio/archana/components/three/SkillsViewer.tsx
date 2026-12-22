import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Building from "./Building";
import type { Part } from "./parts";
import { useInView } from "../../hooks/useInView";
import { lowPower } from "../../lib/motion";

const DONE = { current: 1 };
export default function SkillsViewer({ highlight }: { highlight: { current: Part } }) {
  const [ref, visible] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className="h-80 md:h-[26rem] border border-arch-steel/20 bg-arch-ink" role="img" aria-label="3D building model. The part related to the selected skill glows.">
      <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.5]} camera={{ position: [7, 3, 9], fov: 38 }}>
        <ambientLight intensity={0.5} /><directionalLight position={[6, 8, 4]} intensity={1.3} /><pointLight position={[-5, 2, -4]} intensity={8} color="#00E5FF" />
        <Building progress={DONE} highlight={highlight} spin={lowPower} />
        {!lowPower && <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.6} />}
      </Canvas>
    </div>
  );
}
