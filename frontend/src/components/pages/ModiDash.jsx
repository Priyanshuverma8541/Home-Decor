import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ArrowLeft, ArrowRight, Volume2, VolumeX, Play, RotateCcw, MoveUp, MoveDown, MoveLeft, MoveRight } from "lucide-react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../services/api.js";

const sounds = { bgm: "/games/modi-dash/sounds/1.mp3", laneSwitch: "/games/modi-dash/sounds/2.mp3", jump: "/games/modi-dash/sounds/3.mp3", fastFall: "/games/modi-dash/sounds/4.mp3", coin: "/games/modi-dash/sounds/5.mp3", damage: "/games/modi-dash/sounds/6.mp3", pursuer: "/games/modi-dash/sounds/6.mp3", caught: "/games/modi-dash/sounds/7.mp3", uiClick: "/games/modi-dash/sounds/2.mp3" };
const baseConfig = { title: "Modi Dash", tagline: "Dodge, dash and collect the Savitri treasure.", visual: { grass: "#35ed4c", road: "#f8fbfb", sky: "#7bc7e7", runner: "#d5b99b", pursuer: "#263248" }, movement: { baseSpeed: 15, speedGrowth: .12, obstacleRate: 1, invincibilitySeconds: 2 }, audio: sounds };
const laneX = (lane) => lane * 1.8;

function makeRunner(color, chase = false) {
  const root = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color, roughness: .86 });
  const pants = new THREE.MeshStandardMaterial({ color: chase ? "#202637" : "#f3eee6", roughness: .9 });
  const skin = new THREE.MeshStandardMaterial({ color: chase ? "#a87961" : "#bf9476", roughness: .92 });
  const hair = new THREE.MeshStandardMaterial({ color: chase ? "#171c25" : "#e5e4df", roughness: .9 });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(.62, .8, .36), shirt); torso.position.y = 1.08; root.add(torso);
  const coat = new THREE.Mesh(new THREE.BoxGeometry(.68, .26, .38), pants); coat.position.set(0, .71, 0); root.add(coat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 9, 7), skin); head.position.set(0, 1.72, -.015); root.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.245, 8, 5, 0, Math.PI * 2, 0, Math.PI * .48), hair); cap.position.set(0, 1.79, -.015); root.add(cap);
  const armParts = [], legParts = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.18, .65, .18), chase ? shirt : skin); arm.position.set(side * .43, 1.08, 0); arm.userData.pivot = true; root.add(arm); armParts.push(arm);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.23, .66, .25), pants); leg.position.set(side * .18, .34, 0); root.add(leg); legParts.push(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(.26, .12, .38), new THREE.MeshStandardMaterial({ color: "#252522", roughness: 1 })); shoe.position.set(side * .18, .08, -.04); root.add(shoe);
  }
  const badge = new THREE.Mesh(new THREE.SphereGeometry(.08, 8, 6), new THREE.MeshStandardMaterial({ color: chase ? "#ed6648" : "#b8954a", metalness: .25, roughness: .5 })); badge.position.set(.12, 1.28, -.2); root.add(badge);
  root.userData = { armParts, legParts };
  return root;
}

function makeTree(x, z, scale = 1) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18, .25, 1.4, 5), new THREE.MeshStandardMaterial({ color: "#754323", flatShading: true })); trunk.position.y = .7; group.add(trunk);
  for (let i = 0; i < 3; i++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(1.05 - i * .17, 1.65, 5), new THREE.MeshStandardMaterial({ color: ["#09c873", "#24dc7b", "#13b66e"][i], flatShading: true })); cone.position.set(0, 1.55 + i * .76, 0); group.add(cone); }
  return group;
}

function buildScene(canvas, config, engine) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power", alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); renderer.shadowMap.enabled = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(config.visual.sky); scene.fog = new THREE.Fog(config.visual.sky, 36, 180);
  const camera = new THREE.PerspectiveCamera(58, canvas.clientWidth / canvas.clientHeight, .1, 240); camera.position.set(0, 5.2, 10.3); camera.lookAt(0, 1, -12);
  scene.add(new THREE.HemisphereLight(0xdff4ff, 0x5f8042, 2)); const sun = new THREE.DirectionalLight(0xfff6dc, 2.3); sun.position.set(-18, 28, 10); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), new THREE.MeshStandardMaterial({ color: config.visual.grass, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.08, -85); scene.add(ground);
  const roadMat = new THREE.MeshStandardMaterial({ color: config.visual.road, roughness: .96 });
  const chunks = [];
  for (let c = 0; c < 5; c++) {
    const chunk = new THREE.Group(); chunk.position.z = -26 - c * 54;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 58), roadMat); road.rotation.x = -Math.PI / 2; road.position.y = 0; chunk.add(road);
    const dashMat = new THREE.MeshStandardMaterial({ color: "#d7e1df", roughness: 1 });
    for (const x of [-1.25, 1.25]) for (let d = 0; d < 7; d++) { const dash = new THREE.Mesh(new THREE.BoxGeometry(.045, .016, 3.7), dashMat); dash.position.set(x, .012, -26 + d * 8); chunk.add(dash); }
    for (let t = 0; t < 8; t++) { const tz = -t * 7.5 - 3; chunk.add(makeTree(-5.3 - Math.random() * 1.8, tz, .82 + Math.random() * .52)); chunk.add(makeTree(5.3 + Math.random() * 1.8, tz - 2, .82 + Math.random() * .55)); }
    scene.add(chunk); chunks.push(chunk);
  }
  const runner = makeRunner(config.visual.runner); runner.position.z = 0; scene.add(runner);
  const pursuer = makeRunner(config.visual.pursuer, true); pursuer.scale.setScalar(1.15); pursuer.position.set(0, 0, 3.1); scene.add(pursuer);
  const obstacles = [], coins = [];
  const stoneMat = new THREE.MeshStandardMaterial({ color: "#74848a", roughness: 1, flatShading: true });
  const brickMat = new THREE.MeshStandardMaterial({ color: "#ad4b1e", roughness: 1, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#ffbd18", metalness: .64, roughness: .28 });
  const createObstacle = (z, lane) => {
    const wall = Math.random() < .48; const mesh = wall ? new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.05, .78), brickMat) : new THREE.Mesh(new THREE.DodecahedronGeometry(.65, 0), stoneMat);
    mesh.position.set(laneX(lane), wall ? .53 : .48, z); if (wall) { mesh.rotation.y = Math.random() * .3; mesh.userData.wall = true; } scene.add(mesh); obstacles.push({ mesh, lane, wall });
  };
  const createCoin = (z, lane) => { const mesh = new THREE.Mesh(new THREE.TorusGeometry(.3, .1, 7, 14), goldMat); mesh.position.set(laneX(lane), 1.08, z); mesh.rotation.y = Math.PI / 2; scene.add(mesh); coins.push({ mesh, lane, collected: false }); };
  for (let i = 0; i < 12; i++) { const z = -35 - i * 16; const lane = Math.floor(Math.random() * 3) - 1; createObstacle(z, lane); const coinLane = Math.random() < .6 ? lane : Math.floor(Math.random() * 3) - 1; for (let j = 0; j < 3; j++) createCoin(z - 5 - j * 1.7, coinLane); }
  const state = { renderer, scene, camera, chunks, runner, pursuer, obstacles, coins, speed: config.movement.baseSpeed, distance: 0, coinCount: 0, hearts: 3, lane: 0, x: 0, jumpY: 0, jumpV: 0, invincible: 0, pursuerGap: 3.1, running: false, finished: false, time: 0, spawnZ: -225, uiTick: 0, config, ...engine };
  const resize = () => { const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
  const observer = new ResizeObserver(resize); observer.observe(canvas);
  return { state, dispose: () => { observer.disconnect(); scene.traverse(o => { o.geometry?.dispose?.(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material?.dispose?.(); }); renderer.dispose(); } };
}

export default function ModiDash() {
  const canvasRef = useRef(null), gameRef = useRef(null), configRef = useRef(baseConfig), soundRef = useRef({}), loopRef = useRef(0), pointerRef = useRef(null), mutedRef = useRef(false), phaseRef = useRef("ready");
  const [config, setConfig] = useState(baseConfig), [phase, setPhase] = useState("ready"), [hud, setHud] = useState({ distance: 0, coins: 0, hearts: 3 }), [muted, setMuted] = useState(false);
  const phaseChange = (value) => { phaseRef.current = value; setPhase(value); };
  const playSound = useCallback((event, { loop = false } = {}) => {
    if (mutedRef.current) return;
    const src = configRef.current.audio?.[event] || sounds[event]; if (!src) return;
    let audio = soundRef.current[event];
    if (!audio || audio.dataset.source !== src) { audio?.pause(); audio = new Audio(src); audio.dataset.source = src; soundRef.current[event] = audio; }
    audio.loop = loop; audio.volume = event === "bgm" ? .34 : .75;
    if (event !== "bgm") { try { audio.currentTime = 0; } catch {} }
    audio.play().catch(() => {}); return audio;
  }, []);
  const updateHud = useCallback((game) => setHud({ distance: Math.floor(game.distance), coins: game.coinCount, hearts: game.hearts }), []);

  useEffect(() => { let alive = true; fetch(`${API_BASE_URL}/api/arcade/modi-dash`).then(r => r.ok ? r.json() : null).then(data => { if (alive && data?.config) { const next = { ...baseConfig, ...data.config, visual: { ...baseConfig.visual, ...data.config.visual }, movement: { ...baseConfig.movement, ...data.config.movement }, audio: { ...sounds, ...data.config.audio } }; configRef.current = next; setConfig(next); } }).catch(() => {}); return () => { alive = false; }; }, []);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const engine = buildScene(canvas, config, { onSound: playSound, onHud: updateHud, onFinish: (result) => { phaseChange("caught"); playSound("caught"); const game = gameRef.current; if (game) { game.pursuer.position.z = 1.35; game.pursuer.scale.setScalar(1.65); } window.setTimeout(() => { if (phaseRef.current === "caught") { phaseChange("over"); setHud(result); } }, 1250); } });
    gameRef.current = engine.state;
    let last = performance.now();
    const animate = (now) => {
      loopRef.current = requestAnimationFrame(animate); const g = engine.state; const dt = Math.min(.04, (now - last) / 1000); last = now;
      if (g.running && !g.finished) {
        g.time += dt; g.distance += g.speed * dt; g.speed = Math.min(31, config.movement.baseSpeed + g.distance * config.movement.speedGrowth * .012); g.invincible = Math.max(0, g.invincible - dt);
        const advance = g.speed * dt; g.chunks.forEach(chunk => { chunk.position.z += advance; if (chunk.position.z > 30) chunk.position.z -= 270; });
        g.x += (laneX(g.lane) - g.x) * Math.min(1, dt * 13); g.runner.position.x = g.x; g.runner.position.y = g.jumpY; g.runner.visible = !(g.invincible > 0 && Math.floor(g.time * 13) % 2 === 0);
        const stride = Math.sin(g.time * (9 + g.speed * .17)); g.runner.userData.legParts.forEach((leg, i) => { leg.rotation.x = stride * (i ? 1 : -1) * .62; }); g.runner.userData.armParts.forEach((arm, i) => { arm.rotation.x = stride * (i ? -1 : 1) * .42; });
        g.jumpV -= 25 * dt; g.jumpY = Math.max(0, g.jumpY + g.jumpV * dt); if (g.jumpY === 0) g.jumpV = 0;
        g.pursuerGap = Math.max(.65, g.pursuerGap - dt * .025); g.pursuer.position.x += (g.x - g.pursuer.position.x) * Math.min(1, dt * 3); g.pursuer.position.z = g.pursuerGap;
        g.obstacles.forEach(item => { const m = item.mesh; m.position.z += advance; if (m.position.z > 5) { m.position.z = g.spawnZ - Math.random() * 14; item.lane = Math.floor(Math.random() * 3) - 1; m.position.x = laneX(item.lane); item.wall = m.geometry.type === "BoxGeometry"; m.visible = true; g.spawnZ -= 12 + Math.random() * 10; } if (m.visible && Math.abs(m.position.z) < .85 && item.lane === g.lane && g.jumpY < (item.wall ? .92 : .78) && g.invincible <= 0) { m.visible = false; g.hearts--; g.invincible = config.movement.invincibilitySeconds; g.pursuerGap = Math.max(.5, g.pursuerGap - .9); g.onSound("damage"); if (g.hearts === 1) g.onSound("pursuer"); updateHud(g); if (g.hearts <= 0 && !g.finished) { g.finished = true; g.running = false; soundRef.current.bgm?.pause(); g.onFinish({ distance: Math.floor(g.distance), coins: g.coinCount, hearts: 0 }); } } });
        g.coins.forEach(item => { const m = item.mesh; m.position.z += advance; m.rotation.z += dt * 3.5; if (m.position.z > 5) { m.position.z = g.spawnZ + 12 - Math.random() * 18; item.lane = Math.floor(Math.random() * 3) - 1; m.position.x = laneX(item.lane); item.collected = false; m.visible = true; } if (m.visible && Math.abs(m.position.z) < .9 && item.lane === g.lane && g.jumpY < 1.2) { m.visible = false; item.collected = true; g.coinCount++; g.onSound("coin"); } });
        g.uiTick += dt; if (g.uiTick > .12) { updateHud(g); g.uiTick = 0; }
        const bgm = soundRef.current.bgm; if (bgm) bgm.playbackRate = 1 + Math.min(.25, (g.speed - config.movement.baseSpeed) / 65);
      }
      else if (phaseRef.current === "caught") { g.pursuer.position.z += (.42 - g.pursuer.position.z) * Math.min(1, dt * 2.2); g.pursuer.scale.setScalar(Math.min(1.95, g.pursuer.scale.x + dt * .22)); }
      engine.state.renderer.render(engine.state.scene, engine.state.camera);
    };
    loopRef.current = requestAnimationFrame(animate);
    return () => { cancelAnimationFrame(loopRef.current); Object.values(soundRef.current).forEach(audio => { audio.pause(); audio.src = ""; }); engine.dispose(); gameRef.current = null; };
  }, [config, playSound, updateHud]);

  const run = useCallback((again = false) => {
    const g = gameRef.current; if (!g) return; if (again) playSound("uiClick");
    g.distance = 0; g.coinCount = 0; g.hearts = 3; g.lane = 0; g.x = 0; g.jumpY = 0; g.jumpV = 0; g.invincible = 0; g.pursuerGap = 3.1; g.time = 0; g.finished = false; g.running = true; g.speed = configRef.current.movement.baseSpeed; g.spawnZ = -225;
    g.obstacles.forEach((item, i) => { item.mesh.visible = true; item.mesh.position.z = -35 - i * 16; item.lane = Math.floor(Math.random() * 3) - 1; item.mesh.position.x = laneX(item.lane); });
    g.coins.forEach((item, i) => { item.mesh.visible = true; item.collected = false; item.mesh.position.z = -35 - Math.floor(i / 3) * 16 - 5 - (i % 3) * 1.7; item.lane = Math.floor(Math.random() * 3) - 1; item.mesh.position.x = laneX(item.lane); });
    g.runner.visible = true; g.pursuer.position.set(0, 0, 3.1); g.pursuer.scale.setScalar(1.15); setHud({ distance: 0, coins: 0, hearts: 3 }); phaseChange("running");
    soundRef.current.bgm?.pause(); playSound("bgm", { loop: true });
  }, [playSound]);
  const action = useCallback((type) => { const g = gameRef.current; if (!g?.running) return;
    if (type === "left" || type === "right") { const next = THREE.MathUtils.clamp(g.lane + (type === "left" ? -1 : 1), -1, 1); if (next !== g.lane) { g.lane = next; playSound("laneSwitch"); } }
    if (type === "jump" && g.jumpY === 0) { g.jumpV = 10.5; playSound("jump"); }
    if (type === "drop" && g.jumpY > .1) { g.jumpV = -23; playSound("fastFall"); }
  }, [playSound]);
  useEffect(() => { const keydown = (event) => { const map = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", Space: "jump", KeyW: "jump", ArrowDown: "drop", KeyS: "drop" }; if (map[event.code]) { event.preventDefault(); action(map[event.code]); } }; window.addEventListener("keydown", keydown); return () => window.removeEventListener("keydown", keydown); }, [action]);
  const pointerDown = (event) => { pointerRef.current = { x: event.clientX, y: event.clientY }; };
  const pointerUp = (event) => { if (!pointerRef.current) return; const dx = event.clientX - pointerRef.current.x, dy = event.clientY - pointerRef.current.y; pointerRef.current = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; if (Math.abs(dx) > Math.abs(dy)) action(dx < 0 ? "left" : "right"); else action(dy < 0 ? "jump" : "drop"); };
  const toggleMute = () => { mutedRef.current = !mutedRef.current; setMuted(mutedRef.current); if (mutedRef.current) Object.values(soundRef.current).forEach(audio => audio.pause()); else if (phaseRef.current === "running") playSound("bgm", { loop: true }); };

  return <main className="modi-dash" onPointerDown={pointerDown} onPointerUp={pointerUp}>
    <canvas ref={canvasRef} className="modi-dash-canvas" aria-label="Three dimensional Modi Dash endless runner"/>
    <div className="modi-dash-hud"><div className="dash-pill"><span>★</span><b>{hud.distance} m</b></div><div className="dash-pill dash-coins"><span>●</span><b>{hud.coins}</b></div><div className="dash-pill dash-hearts"><span>♥</span><b>{hud.hearts}</b></div><button className="dash-sound" onClick={toggleMute} aria-label={muted ? "Unmute game" : "Mute game"}>{muted ? <VolumeX/> : <Volume2/>}</button></div>
    <Link className="dash-back" to="/games" aria-label="Back to games"><ArrowLeft size={17}/><span>Games</span></Link>
    <div className="dash-hint"><span><MoveLeft/> <MoveRight/> Switch lane</span><span><MoveUp/> Jump</span><span><MoveDown/> Drop</span></div>
    {phase === "ready" && <div className="dash-overlay"><section className="dash-dialog"><small>SAVITRI ARCADE · 3D RUNNER</small><h1>{config.title}</h1><p>{config.tagline}</p><p className="dash-instructions">Dodge the brick walls and boulders, collect gold, and keep ahead of the chaser.</p><div className="dash-controls"><span><MoveLeft/> <MoveRight/> Lane</span><span><MoveUp/> Jump</span><span><MoveDown/> Fast drop</span></div><button onClick={() => { playSound("uiClick"); run(); }}><Play size={18} fill="currentColor"/> RUN!</button></section></div>}
    {(phase === "over" || phase === "caught") && <div className="dash-overlay"><section className="dash-dialog dash-game-over"><small>{phase === "caught" ? "THE CHASER CAUGHT UP" : "RUN COMPLETE"}</small><h2>{phase === "caught" ? "Caught!" : "Run complete"}</h2><p>{phase === "caught" ? "The chase is over. Ready for another run?" : "Great run! Try to beat your best distance."}</p><div className="dash-results"><span>Distance <b>{hud.distance} m</b></span><span>Coins <b>{hud.coins}</b></span></div><button onClick={() => run(true)}><RotateCcw size={17}/> RUN AGAIN</button><Link to="/games"><ArrowRight size={15}/> Back to games</Link></section></div>}
    <style>{`.modi-dash{position:relative;width:100%;height:100dvh;min-height:540px;overflow:hidden;background:#7bc7e7;color:#fff;touch-action:none;font-family:'DM Sans',system-ui,sans-serif}.modi-dash-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.modi-dash-hud{position:absolute;z-index:2;top:max(22px,env(safe-area-inset-top));left:0;right:0;display:grid;grid-template-columns:1fr 1fr 1fr;align-items:start;padding:0 clamp(15px,5vw,74px);pointer-events:none}.dash-pill{justify-self:start;min-width:160px;min-height:66px;padding:9px 18px;display:flex;align-items:center;gap:14px;border:2px solid #ffffff50;border-radius:999px;background:linear-gradient(110deg,#087747dc,#3d6374e8);box-shadow:0 8px 18px #1d384747;backdrop-filter:blur(5px);font-size:clamp(22px,3vw,35px)}.dash-pill span{color:#ffd21c;font-size:30px}.dash-pill b{font-weight:850}.dash-coins{justify-self:center;min-width:120px;justify-content:center}.dash-coins span{color:#ffcc19}.dash-hearts{justify-self:end;min-width:132px;justify-content:center;background:linear-gradient(110deg,#007943dc,#253e5be8)}.dash-hearts span{color:#fb5149}.dash-sound{position:absolute;right:clamp(12px,2vw,28px);top:78px;pointer-events:auto;display:grid;place-items:center;width:41px;height:41px;border:1px solid #ffffff75;border-radius:50%;background:#1f394da8;color:white}.dash-back{position:absolute;top:max(26px,env(safe-area-inset-top));left:clamp(12px,2vw,28px);display:flex;align-items:center;gap:6px;color:white;text-shadow:0 1px 5px #183247;font-size:12px;font-weight:750}.dash-hint{position:absolute;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:16px;padding:9px 14px;border:1px solid #ffffff60;border-radius:999px;background:#183d42a8;backdrop-filter:blur(5px);font-size:10px;white-space:nowrap}.dash-hint span{display:flex;align-items:center;gap:3px}.dash-hint svg{width:13px;height:13px}.dash-overlay{position:absolute;z-index:4;inset:0;display:grid;place-items:center;padding:20px;background:#172b3e50;backdrop-filter:blur(4px)}.dash-dialog{width:min(100%,430px);padding:30px;border:1px solid #ffffffa6;border-radius:25px;background:linear-gradient(145deg,#fffefa,#f2f6ec);color:#24382d;text-align:center;box-shadow:0 24px 90px #0b26394a}.dash-dialog>small{color:#8c6b36;font-size:10px;font-weight:900;letter-spacing:.16em}.dash-dialog h1,.dash-dialog h2{margin:8px 0 7px;color:#224a36;font:800 clamp(38px,8vw,56px)/1 'DM Sans',system-ui,sans-serif}.dash-dialog p{margin:7px 0;color:#526557;font-size:13px;line-height:1.55}.dash-dialog .dash-instructions{margin:17px 0;font-size:12px}.dash-controls{display:flex;justify-content:center;gap:13px;margin:18px 0;color:#657667;font-size:10px}.dash-controls span{display:flex;align-items:center;gap:2px}.dash-controls svg{width:14px;height:14px}.dash-dialog>button{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-width:190px;min-height:49px;margin-top:6px;border:0;border-radius:999px;background:linear-gradient(110deg,#128548,#236141);color:white;font:850 15px 'DM Sans',system-ui,sans-serif;box-shadow:0 9px 19px #21694545;cursor:pointer}.dash-game-over h2{font-size:46px}.dash-results{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:19px 0}.dash-results span{padding:12px;border-radius:12px;background:#eaf0e6;color:#718071;font-size:10px}.dash-results b{display:block;margin-top:4px;color:#254c37;font-size:22px}.dash-game-over>a{display:flex;align-items:center;justify-content:center;gap:7px;margin-top:15px;color:#52725a;font-size:12px;font-weight:700}.dash-game-over>a svg{transform:rotate(180deg)}@media(max-width:560px){.modi-dash-hud{padding:0 12px;top:max(14px,env(safe-area-inset-top))}.dash-pill{min-width:0;min-height:48px;padding:6px 11px;gap:7px;font-size:21px}.dash-pill span{font-size:22px}.dash-coins{min-width:72px}.dash-hearts{min-width:75px}.dash-sound{top:70px;right:12px;width:35px;height:35px}.dash-back{top:max(25px,env(safe-area-inset-top));left:14px}.dash-back span{display:none}.dash-hint{bottom:max(12px,env(safe-area-inset-bottom));gap:9px;padding:8px 10px;font-size:9px}.dash-dialog{padding:24px 19px;border-radius:20px}.dash-controls{gap:8px}}@media(prefers-reduced-motion:reduce){.dash-dialog>button{transition:none}}`}</style>
  </main>;
}
