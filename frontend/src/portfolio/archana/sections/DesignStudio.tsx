import { lazy, Suspense, useState } from "react";
import ErrorBoundary from "../components/ui/ErrorBoundary";
import BbsCalculator from "./BbsCalculator";
import { hasWebGL } from "../lib/motion";
import type { ViewMode } from "../components/three/ModelViewer";

const ModelViewer = lazy(() => import("../components/three/ModelViewer"));
type Tab = "plan" | ViewMode;
const TABS: { id: Tab; label: string; note: string }[] = [
  { id: "plan", label: "Plan", note: "A 2D sheet in the style of an AutoCAD drawing: grid lines, double-line walls, column marks and dimensions. Her resume lists AutoCAD 2D/3D drafting and construction drawing interpretation." },
  { id: "model", label: "3D model", note: "A floor-by-floor model in the style of a Revit view. Drag to orbit. Her resume lists Revit architecture and structure modelling." },
  { id: "exploded", label: "Exploded", note: "Levels separated so each floor can be reviewed on its own, the way BIM models are checked by level." },
  { id: "rebar", label: "Rebar and BBS", note: "A column reinforcement cage with stirrups, plus a bar weight calculator. Related to her Bar Bending Schedule work at McNally Bharat." },
  { id: "clash", label: "Clash check", note: "A duct passing through a beam, flagged red. Her resume lists Revit clash detection." },
];

function PlanDrawing() {
  const L = 140, M = 340, R = 540, T = 130, B = 330;
  const wall = (d: string, k: string) => (<g key={k}><path className="arch-draw" pathLength={1} d={d} stroke="#B8C4D6" strokeWidth={10} fill="none" /><path className="arch-draw" pathLength={1} d={d} stroke="#05070D" strokeWidth={6} fill="none" /></g>);
  const t = { fontFamily: "IBM Plex Mono", fontSize: 12, fill: "#B8C4D6" } as const;
  return (
    <svg viewBox="0 0 800 460" role="img" aria-label="Illustrative 2D floor plan sheet with grid lines, walls, columns and dimensions" className="w-full border border-arch-steel/20 bg-arch-ink">
      {[L, M, R].map((x, i) => <g key={x}><line x1={x} y1={84} x2={x} y2={400} stroke="#00E5FF" strokeOpacity=".25" strokeDasharray="10 4 2 4" /><circle cx={x} cy={66} r={14} fill="none" stroke="#B8C4D6" /><text x={x} y={71} textAnchor="middle" {...t}>{"ABC"[i]}</text></g>)}
      {[T, B].map((y, i) => <g key={y}><line x1={90} y1={y} x2={580} y2={y} stroke="#00E5FF" strokeOpacity=".25" strokeDasharray="10 4 2 4" /><circle cx={76} cy={y} r={14} fill="none" stroke="#B8C4D6" /><text x={76} y={y + 4} textAnchor="middle" {...t}>{i + 1}</text></g>)}
      {[`M${L} ${T}H${R}`, `M${R} ${T}V${B}`, `M${L} ${T}V${B}`, `M${L} ${B}H220`, `M270 ${B}H${R}`, `M${M} ${T}V250`].map(wall)}
      <path className="arch-draw" pathLength={1} d="M220 330V280M270 330A50 50 0 0 0 220 280" stroke="#D8B46A" fill="none" strokeWidth={1.5} />
      {[L, M, R].flatMap((x) => [T, B].map((y) => <rect key={`${x}${y}`} x={x - 8} y={y - 8} width={16} height={16} fill="#00E5FF" />))}
      <g stroke="#B8C4D6" strokeWidth={1}><line x1={L} y1={380} x2={R} y2={380} /><line x1={L} y1={374} x2={L} y2={386} /><line x1={M} y1={374} x2={M} y2={386} /><line x1={R} y1={374} x2={R} y2={386} /><line x1={L} y1={420} x2={R} y2={420} /><line x1={L} y1={414} x2={L} y2={426} /><line x1={R} y1={414} x2={R} y2={426} /></g>
      <text x={240} y={372} textAnchor="middle" {...t}>6000</text><text x={440} y={372} textAnchor="middle" {...t}>6000</text><text x={340} y={412} textAnchor="middle" {...t}>12000</text>
      <rect x={570} y={350} width={210} height={90} fill="none" stroke="#B8C4D6" strokeOpacity=".6" />
      <text x={580} y={374} {...t} fill="#F5F7FA">SAMPLE FLOOR PLAN</text><text x={580} y={394} {...t}>Illustrative drawing</text><text x={580} y={412} {...t}>Not client work</text><text x={580} y={430} {...t}>Dimensions in mm</text>
    </svg>
  );
}

export default function DesignStudio() {
  const [tab, setTab] = useState<Tab>("plan"); const webgl = hasWebGL();
  const cur = TABS.find((x) => x.id === tab)!;
  return (
    <section id="studio" className="px-6 md:px-16 py-28">
      <h2 className="font-arch-display text-4xl mb-2">Drafting and BIM studio</h2>
      <p className="text-arch-steel mb-8 max-w-2xl">Drawing and model views generated in your browser to show the workflows on her resume. They are illustrative, not exports from AutoCAD or Revit, and not client work.</p>
      <div role="group" aria-label="Studio views" className="flex flex-wrap gap-2 mb-6">
        {TABS.map((x) => <button key={x.id} aria-pressed={tab === x.id} onClick={() => setTab(x.id)} className={`px-4 py-2 border ${tab === x.id ? "border-arch-cyan text-arch-cyan" : "border-arch-steel/30"}`}>{x.label}</button>)}
      </div>
      {tab === "plan" ? <PlanDrawing /> : webgl ? (
        <ErrorBoundary fallback={<p className="text-arch-brass">The 3D view could not load on this device.</p>}>
          <Suspense fallback={<p className="text-arch-steel" role="status">Loading 3D view…</p>}><ModelViewer mode={tab} /></Suspense>
        </ErrorBoundary>
      ) : <p className="text-arch-brass">3D views need WebGL, which this browser does not provide.</p>}
      <p className="text-arch-steel text-sm mt-4 max-w-2xl">{cur.note}</p>
      {tab === "rebar" && <BbsCalculator />}
    </section>
  );
}
