import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Copy, Gamepad2, Share2 } from "lucide-react";

const games = [
  { id: "hit-machar", title: "Hit Machar!", summary: "Aim, release and swat.", href: "/games/hit-machar", mark: "🦟", theme: "machar" },
  { id: "memory-match", title: "Find Pairs", summary: "Flip cards. Match all pairs.", href: "#memory-match", mark: "✧", theme: "pairs" },
];

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const input = document.createElement("textarea"); input.value = text; input.style.position = "fixed"; input.style.opacity = "0"; document.body.appendChild(input); input.select();
    const copied = document.execCommand("copy"); input.remove(); return copied;
  }
}

export default function GameCatalog({ onNotice }) {
  const navigate = useNavigate();
  const [openShare, setOpenShare] = useState("");
  const shareLink = (game) => new URL(game.href.startsWith("#") ? "/games" : game.href, window.location.origin).toString();
  const shareNative = async (game) => {
    const url = shareLink(game); const data = { title: `${game.title} · Savitri Livings`, text: `${game.title} — play Savitri Livings games!`, url };
    try { if (navigator.share) await navigator.share(data); else { await copyText(url); onNotice?.("Game link copied. Paste it into Instagram or another app to share."); } }
    catch (error) { if (error.name !== "AbortError") onNotice?.("Could not open the share menu. Copy the game link instead."); }
    setOpenShare("");
  };
  const shareWhatsApp = (game) => { const url = shareLink(game); window.open(`https://wa.me/?text=${encodeURIComponent(`${game.title} — play Savitri Livings games! ${url}`)}`, "_blank", "noopener,noreferrer"); setOpenShare(""); };
  const shareInstagram = async (game) => { const copied = await copyText(shareLink(game)); onNotice?.(copied ? "Game link copied. Paste it into an Instagram post, Story or message." : "Copy the game link from your browser to share it on Instagram."); setOpenShare(""); };

  return <section className="sl-game-catalog" aria-label="Choose a game">
    {games.map((game) => <article className={`sl-game-tile sl-game-${game.theme}`} key={game.id}>
      <a className="sl-game-tile-play" href={game.href} onClick={(event) => { event.preventDefault(); if (game.href.startsWith("#")) document.getElementById("memory-match")?.scrollIntoView({ behavior: "smooth", block: "start" }); else navigate(game.href); }}>
        <span className="sl-game-tile-mark" aria-hidden="true">{game.mark}</span>
        <span className="sl-game-tile-copy"><b>{game.title}</b><small>{game.summary}</small><span className="sl-game-play-label">Play now <ArrowRight size={13}/></span></span>
      </a>
      <button className="sl-game-share-button" type="button" onClick={() => setOpenShare(openShare === game.id ? "" : game.id)} aria-label={`Share ${game.title}`} aria-expanded={openShare === game.id}><Share2 size={16}/></button>
      {openShare === game.id && <div className="sl-game-share-menu" role="group" aria-label={`Share ${game.title}`}>
        <button type="button" onClick={() => shareNative(game)}><Share2 size={14}/> Share…</button>
        <button type="button" onClick={() => shareWhatsApp(game)}><span className="sl-wa-icon">◉</span> WhatsApp</button>
        <button type="button" onClick={() => shareInstagram(game)}><span className="sl-ig-icon">◎</span> Instagram</button>
        <button type="button" onClick={async () => { await copyText(shareLink(game)); onNotice?.("Game link copied."); setOpenShare(""); }}><Copy size={14}/> Copy link</button>
      </div>}
    </article>)}
    <style>{`.sl-game-catalog{width:min(100%,1000px);margin:0 auto 22px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.sl-game-tile{position:relative;min-width:0;min-height:142px;display:flex;align-items:stretch;overflow:visible;border:1px solid #ffffff29;border-radius:18px;background:#173a42;color:#fff;box-shadow:0 12px 28px #14241d24}.sl-game-tile:before{content:"";position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;background:radial-gradient(ellipse at 95% 0,#ffffff22,transparent 45%),linear-gradient(125deg,transparent 40%,#070e163d)}.sl-game-machar{background:linear-gradient(110deg,#1c4147,#573b2c)}.sl-game-pairs{background:linear-gradient(110deg,#365746,#253647)}.sl-game-tile-play{position:relative;z-index:1;min-width:0;flex:1;display:flex;align-items:center;gap:13px;padding:15px;color:inherit;text-decoration:none}.sl-game-tile-mark{flex:none;width:57px;height:57px;display:grid;place-items:center;border:1px solid #ffffff59;border-radius:16px;background:#ffffff1a;font-size:28px;box-shadow:inset 0 1px 0 #ffffff42}.sl-game-pairs .sl-game-tile-mark{font-size:30px;color:#f4d8a3}.sl-game-tile-copy{min-width:0;display:grid;justify-items:start;gap:5px}.sl-game-tile-copy>b{font-size:16px;font-weight:800;line-height:1.1}.sl-game-tile-copy>small{color:#ffffffcf;font-size:11px;line-height:1.25}.sl-game-play-label{display:inline-flex;align-items:center;gap:5px;margin-top:1px;padding:6px 10px;border-radius:999px;background:#fff5e7;color:#443420;font-size:10px;font-weight:800}.sl-game-share-button{position:absolute;z-index:2;right:8px;top:8px;width:32px;height:32px;display:grid;place-items:center;border:1px solid #ffffff56;border-radius:50%;background:#0a171e55;color:white;cursor:pointer}.sl-game-share-button:hover{background:#ffffff2d}.sl-game-share-menu{position:absolute;z-index:6;right:8px;top:45px;width:176px;display:grid;gap:3px;padding:6px;border:1px solid #e7dfd2;border-radius:13px;background:#fffdf9;color:#332a1e;box-shadow:0 10px 28px #10182040}.sl-game-share-menu button{display:flex;align-items:center;gap:9px;min-height:34px;padding:6px 9px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;font-size:11px;font-weight:600;text-align:left;cursor:pointer}.sl-game-share-menu button:hover{background:#f4efe6}.sl-wa-icon,.sl-ig-icon{width:14px;text-align:center;color:#287c53;font-size:15px;font-weight:800}.sl-ig-icon{color:#b74769}@media(max-width:620px){.sl-game-catalog{grid-template-columns:1fr;gap:9px}.sl-game-tile{min-height:106px;border-radius:15px}.sl-game-tile-play{padding:12px}.sl-game-tile-mark{width:50px;height:50px;border-radius:14px}.sl-game-tile-copy>b{font-size:15px}.sl-game-tile-copy>small{font-size:10px}}`}</style>
  </section>;
}
