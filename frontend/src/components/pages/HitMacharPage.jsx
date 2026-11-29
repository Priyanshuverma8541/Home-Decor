import { Link } from "react-router-dom";
import { ArrowLeft, Maximize2 } from "lucide-react";
import { API_BASE_URL } from "../../services/api.js";

export default function HitMacharPage() {
  const fullscreen = () => document.getElementById("hit-machar-frame")?.requestFullscreen?.();
  return <main style={{ position:"fixed", inset:0, zIndex:150, overflow:"hidden", background:"#fff" }}>
    <iframe id="hit-machar-frame" title="Hit Machar — Savitri Arcade" src={`/games/hit-machar/index.html?api=${encodeURIComponent(API_BASE_URL)}`} allow="autoplay; fullscreen" style={{ width:"100%", height:"100%", border:0, display:"block" }}/>
    <div style={{ position:"absolute", top:"max(10px,env(safe-area-inset-top))", left:12, display:"flex", gap:7, zIndex:2 }}>
      <Link to="/games" aria-label="Back to games" style={{ display:"grid", placeItems:"center", width:38, height:38, borderRadius:999, border:"1px solid #ffffffb8", background:"#182b3bd9", color:"white", boxShadow:"0 4px 15px #0003" }}><ArrowLeft size={18}/></Link>
      <button type="button" onClick={fullscreen} aria-label="Enter fullscreen" style={{ display:"grid", placeItems:"center", width:38, height:38, borderRadius:999, border:"1px solid #ffffffb8", background:"#182b3bd9", color:"white", boxShadow:"0 4px 15px #0003", cursor:"pointer" }}><Maximize2 size={16}/></button>
    </div>
  </main>;
}
