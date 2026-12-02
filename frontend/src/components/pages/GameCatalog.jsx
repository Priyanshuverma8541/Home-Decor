import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Copy, Share2 } from "lucide-react";
import { API_BASE_URL } from "../../services/api.js";

const games = [
  { id: "hit-machar", title: "Hit Machar!", summary: "Aim, release and protect your peaceful night.", href: "/games/hit-machar", theme: "machar", art: "🦟", colors: ["#123d42", "#d67b48"], tag: "ARCADE · LIVE", ready: true },
  { id: "memory-match", title: "Find Pairs", summary: "Flip the cards. Find every matching pair.", href: "#memory-match", theme: "pairs", art: "✧", colors: ["#28513d", "#d4aa69"], tag: "CLASSIC · LIVE", ready: true },
  { id: "sl-knockout", title: "SL Knockout", summary: "A playful low-poly boxing game with creator-managed fighters and sounds.", href: "#", theme: "knockout", art: "🥊", colors: ["#36234b", "#f1844d"], tag: "FIGHT · UPCOMING", ready: false },
  { id: "garden-quest", title: "Savitri’s Garden", summary: "Grow a garden through relaxing little puzzles.", href: "#", theme: "garden", art: "✿", colors: ["#31543e", "#8dc481"], tag: "PUZZLE · UPCOMING", ready: false },
  { id: "sl-runner", title: "Modi Dash", summary: "Dodge boulders, collect coins and stay ahead of the chaser.", href: "/games/modi-dash", theme: "runner", art: "🏃", colors: ["#16865b", "#64cde8"], tag: "3D RUNNER · LIVE", ready: true },
  { id: "cosmic-quest", title: "Cosmic Quest", summary: "Explore a bright little universe, one mission at a time.", href: "#", theme: "cosmic", art: "✦", colors: ["#18254b", "#9c80e8"], tag: "ADVENTURE · UPCOMING", ready: false },
];

const svgFor = (game) => `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="g" x2=".8" y2="1"><stop stop-color="${game.colors[0]}"/><stop offset="1" stop-color="${game.colors[1]}"/></linearGradient><radialGradient id="r"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="600" height="800" rx="38" fill="url(#g)"/><circle cx="440" cy="160" r="260" fill="url(#r)"/><path d="M0 590Q170 470 300 600T600 550V800H0Z" fill="#101920" opacity=".35"/><circle cx="300" cy="350" r="142" fill="#fff" fill-opacity=".13" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><text x="300" y="406" text-anchor="middle" font-size="160" font-family="system-ui">${game.art}</text><text x="48" y="656" fill="#fff" font-family="system-ui" font-size="24" font-weight="800" letter-spacing="3">SAVITRI ARCADE</text><text x="48" y="718" fill="#fff" font-family="system-ui" font-size="44" font-weight="800">${game.title.replaceAll("&", "&amp;")}</text></svg>`;
const svgUrl = (game) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgFor(game))}`;
const posterFile = async (game) => {
  const image = new Image(); image.src = svgUrl(game);
  if (image.decode) await image.decode(); else await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
  const canvas = document.createElement("canvas"); canvas.width = 600; canvas.height = 800;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return blob ? new File([blob], `${game.id}-savitri-arcade.png`, { type: "image/png" }) : null;
};
const copyText = async (text) => { try { await navigator.clipboard.writeText(text); return true; } catch { const input = document.createElement("textarea"); input.value = text; input.style.position = "fixed"; input.style.opacity = "0"; document.body.appendChild(input); input.select(); const copied = document.execCommand("copy"); input.remove(); return copied; } };

export default function GameCatalog({ onNotice }) {
  const navigate = useNavigate();
  const [openShare, setOpenShare] = useState("");
  const [fightConfig, setFightConfig] = useState(null);
  const posterFiles = useMemo(() => new Map(), []);
  useEffect(() => { fetch(`${API_BASE_URL}/api/arcade/sl-knockout`).then((response) => response.ok ? response.json() : null).then((data) => { if (data?.config) setFightConfig(data.config); }).catch(() => {}); }, []);
  const visibleGames = games.map((game) => game.id !== "sl-knockout" || !fightConfig ? game : { ...game, title: fightConfig.title || game.title, summary: fightConfig.tagline || game.summary, colors: [fightConfig.visual?.primary || game.colors[0], fightConfig.visual?.accent || game.colors[1]], tag: fightConfig.status === "preview" ? "FIGHT · PREVIEW" : "FIGHT · UPCOMING" });
  const shareLink = (game) => new URL(game.href.startsWith("#") ? "/games" : game.href, window.location.origin).toString();
  const shareNative = async (game) => {
    try {
      if (navigator.share) {
        let file;
        if (navigator.canShare) { if (!posterFiles.has(game.id)) posterFiles.set(game.id, await posterFile(game)); file = posterFiles.get(game.id); }
        const data = { title: `${game.title} · Savitri Arcade`, text: `${game.title} — Savitri Livings games!`, url: shareLink(game), ...(file ? { files: [file] } : {}) };
        if (file && navigator.canShare({ files: [file] })) await navigator.share(data); else await navigator.share(data);
      } else { await copyText(shareLink(game)); onNotice?.("Game link copied. Paste it into your favourite app."); }
    } catch (error) { if (error.name !== "AbortError") onNotice?.("Could not open sharing on this device."); }
    setOpenShare("");
  };
  const shareWhatsApp = async (game) => {
    const url = shareLink(game), text = `${game.title} — Savitri Arcade`;
    try {
      if (navigator.share && navigator.canShare) {
        if (!posterFiles.has(game.id)) posterFiles.set(game.id, await posterFile(game));
        const file = posterFiles.get(game.id);
        if (file && navigator.canShare({ files: [file] })) { await navigator.share({ title: game.title, text, url, files: [file] }); setOpenShare(""); return; }
      }
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener,noreferrer");
    } catch (error) { if (error.name !== "AbortError") onNotice?.("Could not open WhatsApp sharing on this device."); }
    setOpenShare("");
  };
  const shareInstagram = (game) => shareNative(game);
  const activate = (event, game) => { event.preventDefault(); if (!game.ready) return; if (game.href.startsWith("#")) document.getElementById("memory-match")?.scrollIntoView({ behavior: "smooth", block: "start" }); else navigate(game.href); };

  return <section className="sl-game-catalog" aria-label="Savitri Arcade games">
    {visibleGames.map((game) => <article className={`sl-game-tile sl-game-${game.theme}${game.ready ? " is-ready" : " is-upcoming"}`} key={game.id} style={{ "--game-a": game.colors[0], "--game-b": game.colors[1] }}>
      <button className="sl-game-share-button" type="button" onClick={() => setOpenShare(openShare === game.id ? "" : game.id)} aria-label={`Share ${game.title}`} aria-expanded={openShare === game.id}><Share2 size={17}/></button>
      <div className="sl-game-art" aria-hidden="true"><img src={svgUrl(game)} alt="" loading="lazy"/><span className="sl-game-tag">{game.tag}</span></div>
      <div className="sl-game-card-copy"><h2>{game.title}</h2><p>{game.summary}</p><button type="button" className={`sl-game-cta${game.ready ? "" : " coming"}`} disabled={!game.ready} onClick={(event) => activate(event, game)}>{game.ready ? <>Play now <ArrowRight size={15}/></> : "Coming soon"}</button></div>
      {openShare === game.id && <div className="sl-game-share-menu" role="group" aria-label={`Share ${game.title}`}>
        <button type="button" onClick={() => shareNative(game)}><Share2 size={14}/> Share image &amp; link</button>
        <button type="button" onClick={() => shareWhatsApp(game)}><span className="sl-wa-icon">◉</span> WhatsApp link</button>
        <button type="button" onClick={() => shareInstagram(game)}><span className="sl-ig-icon">◎</span> Instagram share</button>
        <button type="button" onClick={async () => { const ok = await copyText(shareLink(game)); onNotice?.(ok ? "Game link copied." : "Could not copy the link."); setOpenShare(""); }}><Copy size={14}/> Copy link</button>
      </div>}
    </article>)}
    <style>{`.sl-game-catalog{width:min(100%,1000px);margin:0 auto 24px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.sl-game-tile{position:relative;min-width:0;overflow:visible;border:1px solid #fff;border-radius:20px;background:#fffdfa;color:#433321;box-shadow:0 14px 36px #34261715;transition:transform .2s,box-shadow .2s}.sl-game-tile.is-ready:hover{transform:translateY(-4px);box-shadow:0 20px 42px #34261725}.sl-game-art{position:relative;aspect-ratio:3/3.5;overflow:hidden;border-radius:19px 19px 0 0;background:linear-gradient(145deg,var(--game-a),var(--game-b))}.sl-game-art img{display:block;width:100%;height:100%;object-fit:cover}.sl-game-tag{position:absolute;left:12px;top:12px;padding:6px 9px;border:1px solid #ffffff68;border-radius:999px;background:#111a1bc2;color:#fff;font-size:9px;font-weight:850;letter-spacing:.12em}.sl-game-card-copy{min-height:134px;padding:15px;display:flex;flex-direction:column;align-items:flex-start}.sl-game-card-copy h2{margin:0;color:#322619;font-size:17px;font-weight:850;line-height:1.2}.sl-game-card-copy p{min-height:34px;margin:7px 0 13px;color:#796b5b;font-size:11px;line-height:1.45}.sl-game-cta{display:inline-flex;align-items:center;justify-content:center;gap:6px;margin-top:auto;min-height:33px;padding:0 12px;border:0;border-radius:999px;background:#3d5b45;color:#fff;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer}.sl-game-cta.coming{background:#f0ece5;color:#796b5b;cursor:default}.sl-game-tile.is-upcoming .sl-game-art img{filter:saturate(.82)}.sl-game-share-button{position:absolute;z-index:3;right:10px;top:10px;width:35px;height:35px;display:grid;place-items:center;border:1px solid #ffffff9c;border-radius:50%;background:#111b1dcc;color:#fff;cursor:pointer}.sl-game-share-button:hover{background:#111b1d}.sl-game-share-menu{position:absolute;z-index:8;right:9px;top:50px;width:190px;display:grid;gap:3px;padding:6px;border:1px solid #e7dfd2;border-radius:13px;background:#fffdf9;color:#332a1e;box-shadow:0 10px 28px #10182040}.sl-game-share-menu button{display:flex;align-items:center;gap:9px;min-height:35px;padding:6px 9px;border:0;border-radius:8px;background:transparent;color:inherit;font-family:inherit;font-size:11px;font-weight:600;text-align:left;cursor:pointer}.sl-game-share-menu button:hover{background:#f4efe6}.sl-wa-icon,.sl-ig-icon{width:14px;text-align:center;color:#287c53;font-size:15px;font-weight:800}.sl-ig-icon{color:#b74769}@media(max-width:760px){.sl-game-catalog{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}.sl-game-tile{border-radius:16px}.sl-game-art{border-radius:15px 15px 0 0}.sl-game-card-copy{min-height:128px;padding:12px}.sl-game-card-copy h2{font-size:15px}.sl-game-card-copy p{font-size:10px;min-height:43px}.sl-game-cta{min-height:31px;padding:0 10px}}@media(max-width:360px){.sl-game-catalog{gap:8px}.sl-game-card-copy{padding:10px}.sl-game-card-copy h2{font-size:14px}.sl-game-card-copy p{font-size:9px}}@media(prefers-reduced-motion:reduce){.sl-game-tile{transition:none}}`}</style>
  </section>;
}
