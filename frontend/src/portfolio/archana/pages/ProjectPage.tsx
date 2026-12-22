import { lazy, Suspense, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePortfolio } from "../services/PortfolioContext";
import { usePageMeta } from "../hooks/usePageMeta";
import { hasWebGL } from "../lib/motion";
import ErrorBoundary from "../components/ui/ErrorBoundary";
import BbsCalculator from "../sections/BbsCalculator";
import type { ViewMode } from "../components/three/ModelViewer";

const ModelViewer = lazy(() => import("../components/three/ModelViewer"));
const MODE: Record<string, { mode: ViewMode; caption: string }> = {
  "epc-quantity-and-bbs": { mode: "rebar", caption: "Illustrative reinforcement cage. Real schedules and drawings from client projects are not shown." },
  "revit-residential-commercial": { mode: "exploded", caption: "Illustrative multi-level BIM-style model. It is not one of the models she built." },
  "iocl-concreting-qc": { mode: "qc", caption: "Illustrative slump test. Drag the slider to see how slump changes the shape. The shapes are schematic, not a simulation." },
};

export default function ProjectPage() {
  const { slug = "" } = useParams();
  const { data, error, loading, retry } = usePortfolio();
  const x = data?.projects.find(project => project.slug === slug);
  const missing = !!data && !x;
  const [slump, setSlump] = useState(75);
  usePageMeta(x ? `${x.title} | Archana Singh` : undefined);
  const view = MODE[slug];
  return (
    <main className="px-6 md:px-16 pt-28 pb-24 max-w-5xl">
      <Link to="/portfolio/archana#projects" className="text-arch-cyan underline">Back to case studies</Link>
      {loading && <p className="text-arch-steel mt-8" role="status">Loading…</p>}
      {error && <p className="text-arch-brass mt-8" role="alert">Could not load the portfolio: {error} <button onClick={retry} className="underline">Retry</button></p>}
      {missing && <p className="text-arch-brass mt-8" role="alert">This case study does not exist.</p>}
      {x && (
        <article className="mt-8">
          <p className="font-arch-mono text-xs text-arch-cyan">{x.discipline}</p>
          <h1 className="font-arch-display text-4xl md:text-6xl my-4 leading-tight">{x.title}</h1>
          <p className="text-lg text-arch-steel max-w-prose">{x.description}</p>
          {x.illustrative && <p className="text-arch-brass text-sm mt-3">Illustrative summary based on her resume. No client data is shown.</p>}
          <div className="grid md:grid-cols-2 gap-10 mt-10">
            <div><h2 className="font-arch-display text-2xl mb-3">Her responsibilities</h2><ul className="list-disc pl-5 text-arch-steel space-y-1">{x.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul></div>
            <div><h2 className="font-arch-display text-2xl mb-3">Tools</h2>{x.tools.length ? <p className="font-arch-mono text-arch-steel">{x.tools.join(", ")}</p> : <p className="text-arch-steel">No software is listed for this role.</p>}
              <h2 className="font-arch-display text-2xl mt-6 mb-3">Verified outcomes</h2>{x.outcomes.length ? <ul className="list-disc pl-5 text-arch-steel">{x.outcomes.map((o) => <li key={o}>{o}</li>)}</ul> : <p className="text-arch-steel">None recorded yet. Results will be added once she confirms them.</p>}</div>
          </div>
          {(view || x.glbUrl) && hasWebGL() && (
            <div className="mt-12">
              <ErrorBoundary fallback={<p className="text-arch-brass">The 3D view could not load on this device.</p>}>
                <Suspense fallback={<p className="text-arch-steel" role="status">Loading 3D view…</p>}><ModelViewer mode={view?.mode ?? "model"} slump={slump} glbUrl={x.glbUrl} /></Suspense>
              </ErrorBoundary>
              <p className="text-arch-steel text-sm mt-3">{x.glbUrl ? "Model supplied by Archana." : view?.caption}</p>
              {view?.mode === "qc" && !x.glbUrl && <label className="block mt-4 text-sm">Slump: <span className="font-arch-mono text-arch-cyan">{slump} mm</span><input type="range" min={25} max={150} step={5} value={slump} onChange={(e) => setSlump(+e.target.value)} className="block w-full max-w-sm mt-1" /></label>}
            </div>
          )}
          {view?.mode === "rebar" && !x.glbUrl && <BbsCalculator />}
        </article>
      )}
    </main>
  );
}
