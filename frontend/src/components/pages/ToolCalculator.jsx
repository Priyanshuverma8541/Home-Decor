import { useState } from "react";
import { Copy, RotateCcw } from "lucide-react";

const money = value => new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits:2 }).format(value);
const number = value => new Intl.NumberFormat("en-IN", { maximumFractionDigits:4 }).format(value);
const field = (key, label, initial, options = {}) => ({ key, label, initial, ...options });
const positive = { min:0, step:"any" };

export const calculators = {
  emi: {
    fields:[field("amount","Loan amount (₹)","500000",positive),field("rate","Annual interest (%)","10",positive),field("years","Term (years)","5",{ min:1, max:50, step:1 })],
    calculate:({ amount, rate, years }) => {
      const r = rate / 1200, months = years * 12;
      const emi = r ? amount * r / (1 - Math.pow(1 + r, -months)) : amount / months;
      return [["Monthly EMI",money(emi)],["Total interest",money(emi * months - amount)],["Total payment",money(emi * months)]];
    }
  },
  budget: {
    fields:[field("income","Monthly income (₹)","40000",positive),field("spend","Planned spending (₹)","28000",positive)],
    calculate:({ income, spend }) => [["Remaining budget",money(income-spend)],["Spending share",income ? number(spend/income*100)+"%" : "—"]]
  },
  length: {
    fields:[field("value","Measurement","1",positive),field("unit","From","cm",{ options:[["cm","Centimetres"],["in","Inches"],["m","Metres"]] })],
    calculate:({ value, unit }) => {
      const cm = value * ({ cm:1, in:2.54, m:100 }[unit]);
      return [["Centimetres",number(cm)+" cm"],["Inches",number(cm/2.54)+" in"],["Metres",number(cm/100)+" m"]];
    }
  },
  gst: {
    fields:[field("amount","Amount before GST (₹)","1000",positive),field("rate","GST rate (%)","18",positive)],
    calculate:({ amount, rate }) => [["GST amount",money(amount*rate/100)],["Total including GST",money(amount*(1+rate/100))]]
  },
  discount: {
    fields:[field("amount","Original price (₹)","2500",positive),field("rate","Discount (%)","15",{ ...positive, max:100 })],
    calculate:({ amount, rate }) => [["Final price",money(amount*(1-rate/100))],["You save",money(amount*rate/100)]]
  },
  split: {
    fields:[field("amount","Total bill (₹)","1500",positive),field("people","People","3",{ min:1, step:1 })],
    calculate:({ amount, people }) => [["Per person",money(amount/people)],["Total bill",money(amount)]]
  },
  percent: {
    fields:[field("value","Value","200",positive),field("rate","Percentage (%)","15",positive)],
    calculate:({ value, rate }) => [["Percentage value",number(value*rate/100)],["Remaining value",number(value-value*rate/100)]]
  },
  area: {
    fields:[field("length","Length (metres)","5",positive),field("width","Width (metres)","4",positive)],
    calculate:({ length, width }) => [["Square metres",number(length*width)+" m²"],["Square feet",number(length*width*10.7639)+" ft²"]]
  }
};

export default function ToolCalculator({ tool, definition, onClose }) {
  const defaults = () => Object.fromEntries(definition.fields.map(f => [f.key,f.initial]));
  const [values,setValues] = useState(defaults);
  const [copyStatus,setCopyStatus] = useState("");
  const valid = definition.fields.every(f => f.options || (values[f.key] !== "" && Number.isFinite(Number(values[f.key])) &&
    (f.min == null || Number(values[f.key]) >= f.min) && (f.max == null || Number(values[f.key]) <= f.max) &&
    (f.step !== 1 || Number.isInteger(Number(values[f.key])))));
  const data = Object.fromEntries(definition.fields.map(f => [f.key,f.options ? values[f.key] : Number(values[f.key])]));
  const result = valid ? calculators[tool].calculate(data) : [];
  const copy = async () => {
    try { await navigator.clipboard.writeText(result.map(([k,v]) => k + ": " + v).join("\n")); setCopyStatus("Copied"); }
    catch { setCopyStatus("Copy unavailable in this browser"); }
  };
  return <section className="tw-calculator" aria-label={definition.title}>
    <header><div><span className="tw-eyebrow">INTERACTIVE TOOL</span><h2>{definition.title}</h2><p>{definition.description}</p></div><button type="button" className="tw-text-button" onClick={onClose}>Close</button></header>
    <div className="tw-calc-fields">{definition.fields.map(f => <label key={f.key}>{f.label}
      {f.options ? <select value={values[f.key]} onChange={e => { setValues({ ...values,[f.key]:e.target.value }); setCopyStatus(""); }}>{f.options.map(([v,label]) => <option key={v} value={v}>{label}</option>)}</select>
        : <input type="number" min={f.min} max={f.max} step={f.step} value={values[f.key]} onChange={e => { setValues({ ...values,[f.key]:e.target.value }); setCopyStatus(""); }}/>}
    </label>)}</div>
    <div className="tw-results" aria-live="polite">{valid ? result.map(([label,value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>) : <p>Enter valid values in all fields to calculate a result.</p>}</div>
    <div className="tw-calc-actions"><button type="button" onClick={() => { setValues(defaults()); setCopyStatus(""); }}><RotateCcw size={15}/> Reset</button><button type="button" onClick={copy} disabled={!valid}><Copy size={15}/> Copy result</button><span role="status">{copyStatus}</span></div>
    <small className="tw-note">Calculated on this device. Values are not sent to the server.</small>
  </section>;
}
