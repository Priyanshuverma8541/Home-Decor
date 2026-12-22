import { useState } from "react";

interface Row { dia: number; nos: number; len: number }
const DIAS = [8, 10, 12, 16, 20, 25, 32];
const unitWt = (d: number) => (d * d) / 162; // kg per metre, d in mm

export default function BbsCalculator() {
  const [rows, setRows] = useState<Row[]>([{ dia: 16, nos: 8, len: 3 }]);
  const set = (i: number, k: keyof Row, v: number) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const total = rows.reduce((a, r) => a + r.nos * r.len * unitWt(r.dia), 0);
  const f = "bg-arch-ink border border-arch-steel/30 px-2 py-1 w-full";
  return (
    <div className="border border-arch-steel/20 p-4 sm:p-6 mt-6">
      <h3 className="font-arch-display text-xl">Bar weight calculator</h3>
      <p className="text-arch-steel text-sm mt-1 mb-4">Weight (kg) = nos × length (m) × d² ÷ 162, with d in mm. The starting values are an example; enter your own.</p>
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-4 gap-2 items-end">
            <label className="text-xs text-arch-steel">Diameter (mm)<select className={f} value={r.dia} onChange={(e) => set(i, "dia", +e.target.value)}>{DIAS.map((d) => <option key={d}>{d}</option>)}</select></label>
            <label className="text-xs text-arch-steel">Number of bars<input type="number" min={0} className={f} value={r.nos} onChange={(e) => set(i, "nos", Math.max(0, +e.target.value))} /></label>
            <label className="text-xs text-arch-steel">Length (m)<input type="number" min={0} step="0.1" className={f} value={r.len} onChange={(e) => set(i, "len", Math.max(0, +e.target.value))} /></label>
            <p className="font-arch-mono text-sm text-arch-cyan pb-1">{(r.nos * r.len * unitWt(r.dia)).toFixed(2)} kg</p>
          </div>
        ))}
      </div>
      <div className="flex justify-between items-center mt-4">
        <button onClick={() => setRows([...rows, { dia: 12, nos: 1, len: 1 }])} className="text-sm border border-arch-steel/30 px-3 py-1.5 hover:border-arch-cyan">Add a row</button>
        <p className="font-arch-mono">Total: <span className="text-arch-cyan">{total.toFixed(2)} kg</span></p>
      </div>
    </div>
  );
}
