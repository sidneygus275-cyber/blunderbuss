// Ties it together: screens, the board, touch controls, sound and the frame loop.
{
const $ = id => document.getElementById(id), T = THREE, app = $('app'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wait = ms => new Promise(r => setTimeout(r, ms));
const store = Store;
const opt = Object.assign({ sens: 1, auto: 1, side: 0, sound: 1, music: 1, autopc: 0, quick: 0, eye: 0, vib: 1, level: 1, color: 1, nick: '' }, store.get('opt', {})), saveOpt = () => store.set('opt', opt);
const cap = s => s[0].toUpperCase()+s.slice(1), ARMY = { 1: 'Bone', '-1': 'Ink' };
const APP = /BlunderbussApp/.test(navigator.userAgent); // inside the Android app
$('load').hidden = true;

Snd.load(opt); // see sound.js
const buzz = p => { if (opt.vib && navigator.vibrate) try { navigator.vibrate(p); } catch {} };

// ---------- canvas and automatic sharpness
const gl = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance', alpha: false });
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
let W = 1, H = 1, turned = false; const maxPR = Math.min(window.devicePixelRatio || 1, 2.6); let PR = Math.min(maxPR, 2);
const sharp = () => { gl.setPixelRatio(PR); gl.setSize(W, H, false); Art.cell.value = Math.max(4, 4.4*PR); };
function size() {
  const iw = innerWidth, ih = innerHeight; turned = !!opt.side && ih > iw && !(G && G.mode === 'two') && touchy;
  app.classList.toggle('side', turned); W = turned ? ih : iw; H = turned ? iw : ih; app.style.width = W+'px'; app.style.height = H+'px'; app.style.setProperty('--z', touchy ? 1 : clamp(Math.min(W/1250, H/700), 1, 2.4).toFixed(3)); app.style.transform = turned ? `translateX(${iw}px) rotate(90deg)` : '';
  sharp(); if (huds.length) layout(); fit(); if (!$('war').hidden) warMap(); if (scr === 'forge') smith();
}
const local = e => turned ? [e.clientY, innerWidth-e.clientX] : [e.clientX, e.clientY];
let fq = [], best = 16.9, calm = 0; // aims for the phone's own refresh rate (120 on an S24 Ultra), trading sharpness for speed
function govern(ms) {
  if (ms > 100) return; fq.push(ms); if (fq.length < 50) return; fq.sort((a, b) => a-b); const m = fq.slice(5, 45).reduce((a, b) => a+b)/40; fq = []; best = Math.max(6.5, Math.min(best, m));
  if (m > best*1.28 && PR > 1) { PR = Math.max(1, PR*.87); calm = -6; sharp(); } else if (m < best*1.07 && ++calm > 4 && PR < maxPR) { PR = Math.min(maxPR, PR*1.07); calm = 0; sharp(); }
}

// ---------- the board
let G = null, scr = 'title', paused = false, busy = false, huds = [], sel = -1, opts = [], clock = 0;
const bs = new T.Scene(), bsky = Art.sky(), blamp = Art.lamp(bs, 7.5, 1536), bbits = Art.bits(bs, 200), bcam = new T.PerspectiveCamera(36, 1, .5, 200), pieces = new T.Group(), marks = new T.Group();
const pal0 = Art.PAL[0], topM = Art.toon('#fff1dc', pal0.shade, 'check', { lit2: '#f0643c', tile: 1, line: .012 }), rimM = Art.toon('#2338ff', '#101566'); let boardPal = 0;
function dress(i) { // the board wears the colours of its era
  boardPal = i; const p = Art.setPal(i), first = i === 0, t = topM.userData.u, r = rimM.userData.u; bsky.userData.set(p); bsky.userData.u.sh.value.set(first ? '#e0361c' : p.sky); { const d = deepM.userData.u, c = Art.C(p.sky); d.uLit.value.copy(c); d.uLit2.value.copy(c).lerp(Art.C(p.shade), .2); d.uShade.value.copy(c).lerp(Art.C(p.shade), .45); } t.uLit.value.set(p.a); t.uLit2.value.set(p.b); t.uShade.value.set(p.shade); r.uLit.value.set(p.acc); r.uShade.value.set(first ? '#101566' : p.shade); r.uMin.value = i > 7 ? 1 : 0; } bs.add(bsky, pieces, marks);
{
  var slabs = new T.Group(), lineM = Art.outline(Art.INK, 3); bs.add(slabs);
}
// Far below the board, a much bigger board: depth instead of a flat backdrop.
const deepM = Art.toon('#fff', '#000', 'check', { tile: 4.2, line: .05 }), deep = new T.Mesh(new T.PlaneGeometry(160, 160).rotateX(-Math.PI/2), deepM); deep.position.y = -9; const holder = new T.Group(), props = new T.Group(); bs.add(deep, holder, props, Stage.touch);
// Set the scene for a battle of the Long War, or clear it away.
function place() { holder.clear(); const on = G && G.war >= 0; if (on) { const g = Stage.board(G.war); g.scale.setScalar(1); g.position.set(MID.x, 0, MID.z-rows/2); holder.add(g); } deep.visible = !on || G.war !== 8; }
// The board can be any size up to 8x8. MID is its middle.
const MID = new T.Vector3(); let cols = 8, rows = 8, shape = '';
function carve(box) {
  const [a, b, c, d] = box || [0, 7, 0, 7], key = [a, b, c, d].join(); if (key === shape) return; shape = key; cols = b-a+1; rows = d-c+1; MID.set((a+b)/2-3.5, 0, 3.5-(c+d)/2);
  slabs.children.forEach(m => m.geometry.dispose()); slabs.clear(); const top = new T.Mesh(new T.BoxGeometry(cols, .3, rows), topM), g = Art.merge([Art.box(cols+.5, .6, rows+.5, 0, -.42, 0), Art.box(cols+.9, .3, rows+.9, 0, -.85, 0)]); top.position.y = -.15; top.receiveShadow = true; slabs.add(top, new T.Mesh(g, rimM), new T.Mesh(g, lineM)); slabs.position.copy(MID);
}
carve(null);
const boardSet = Art.mats.army, disc = new T.CircleGeometry(.17, 20).rotateX(-Math.PI/2), plate = new T.PlaneGeometry(1, 1).rotateX(-Math.PI/2), ringG = new T.RingGeometry(.4, .5, 28).rotateX(-Math.PI/2), bossG = new T.RingGeometry(.42, .6, 9, 1).rotateX(-Math.PI/2);
const flatM = (c, o = 1) => new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o }), K = { dot: flatM('#2338ff'), cap: flatM('#17121f'), sel: flatM('#ffd23a'), last: flatM('#ffd23a', .55), king: flatM('#2338ff'), hot: flatM('#ff3b30', .7), gone: flatM('#0b0512', .92) };
const at = sq => [(sq & 7)-3.5, 3.5-(sq >> 3)];
const mark = (g, m, sq, y = .012) => { const o = new T.Mesh(g, m); o.position.set(at(sq)[0], y, at(sq)[1]); marks.add(o); return o; };
const PS = .74, meshes = new Map();
// A health bar over every piece, all in one draw call. They always face you and slide to their new length.
const HB = (() => {
  const g = new T.InstancedBufferGeometry(), N = 32; g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5,-.5,0, .5,-.5,0, .5,.5,0, -.5,.5,0]), 3)); g.setIndex([0,1,2,0,2,3]);
  const at3 = new T.InstancedBufferAttribute(new Float32Array(N*4), 4), army = new T.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('spot', at3); g.setAttribute('army', army); g.instanceCount = 0;
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { flip: { value: 1 }, size: { value: new T.Vector2(.66, .17) } },
    vertexShader: 'attribute vec4 spot; attribute float army; uniform float flip; uniform vec2 size; varying vec2 q; varying float k,s; void main(){ q=position.xy+.5; k=spot.w; s=army; vec4 v=viewMatrix*vec4(spot.xyz,1.); v.xy+=position.xy*size*flip; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform vec2 size; varying vec2 q; varying float k,s; void main(){ vec2 p=q*size, e=min(p,size-p); float r=.05; vec2 c=max(vec2(r)-e,0.); if(length(c)>r) discard; vec3 ink=vec3(.09,.07,.12), col=ink; if(min(e.x,e.y)>.034){ float x=(p.x-.034)/(size.x-.068); vec3 f=k>.6?vec3(.21,.77,.42):k>.3?vec3(1.,.76,.12):vec3(1.,.23,.19); col=x<k?f*(q.y<.42?.82:1.):(s>0.?vec3(1.,.95,.85):vec3(.42,.36,.5)); } gl_FragColor=vec4(col,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 50; const shown = new Map();
  return { m, clear() { shown.clear(); }, update(dt, flip) { m.material.uniforms.flip.value = flip; let i = 0; for (const [sq, p] of meshes) { if (!p.visible || i >= N) continue; const want = 1-G.worn[sq]/100, key = p.userData.t*p.userData.c+':'+sq; let k = shown.has(key) ? shown.get(key) : want; k += (want-k)*Math.min(1, dt*4); shown.set(key, k); at3.setXYZW(i, p.position.x, p.position.y+(Art.H[p.userData.t]+.2)*PS, p.position.z, k); army.setX(i++, p.userData.c); } g.instanceCount = i; at3.needsUpdate = army.needsUpdate = true; } };
})(); bs.add(HB.m);
const veiled = sq => !!G.tw && G.tw.veil.includes(sq), ghost = { '-1': { body: Art.toon('#2ff3ff', '#0a3a6a', 'plain'), rig: Art.toon('#2ff3ff', '#0a3a6a', 'plain'), line: Art.outline(Art.INK, 3), eye: Art.flat(Art.INK) } };
const shade = () => { const m = Art.piece(1, -1, { set: ghost }); m.userData.rig.visible = false; m.userData.veil = 1; return m; };
function drawPieces() {
  pieces.clear(); meshes.clear();
  G.st.b.forEach((p, sq) => { if (!p) return; const m = veiled(sq) ? shade() : Art.piece(Math.abs(p), Math.sign(p), { stars: G.stars[sq], set: boardSet, mk: G.load[Math.sign(p)].look[Math.abs(p)] }); m.scale.setScalar(isBoss(sq) ? PS*1.2 : PS); m.position.set(at(sq)[0], 0, at(sq)[1]); m.userData.phase = sq; m.userData.home = m.rotation.y; m.userData.s = m.scale.x; pieces.add(m); meshes.set(sq, m); });
}
const pinG = new T.ConeGeometry(.15, .3, 6).rotateX(Math.PI), pinM = [Art.toon('#ffd23a', '#d9421c'), Art.toon('#ff3b30', '#6d0a1a')], pinL = Art.outline(Art.INK, 3); pinG.setAttribute('sn', pinG.attributes.normal);
function drawMarks() {
  marks.clear(); if (!G) return; if (sel >= 0 && G.eye && eye.k > .3) for (const s of new Set(opts.map(m => m.to))) { const hot = opts.some(m => m.to === s && m.cap >= 0), o = new T.Group(); o.add(new T.Mesh(pinG, pinM[+hot]), new T.Mesh(pinG, pinL)); o.position.set(at(s)[0], hot ? Art.H[abs(G.st.b[opts.find(m => m.to === s).cap])]*PS+.55 : .5, at(s)[1]); o.userData.pin = o.position.y; marks.add(o); }
  props.clear(); if (G.tw) { const w = G.tw; for (const s of w.gone) mark(plate, K.gone, s, .004); for (const s of w.hot) { mark(plate, K.hot, s, .016).userData.hot = 1; mark(ringG, K.cap, s, .02).userData.spin = 1; } for (const s of w.kegs) { const k = Stage.kegs(); k.position.set(at(s)[0]+.27, 0, at(s)[1]-.27); props.add(k); } if (w.boss >= 0) mark(bossG, K.sel, w.boss, .018).userData.spin = 1; const t = $('rule'); t.hidden = false; t.textContent = War.chip(G); t.className = w.hot.length ? 'hot' : ''; } else $('rule').hidden = true;
  if (G.last) for (const s of G.last) mark(plate, K.last, s, .006);
  if (sel >= 0) { mark(plate, K.sel, sel, .009); const seen = new Set(); for (const m of opts) if (!seen.has(m.to)) { seen.add(m.to); if (m.cap >= 0) mark(ringG, K.cap, m.to, .014).userData.spin = 1; else mark(disc, K.dot, m.to); } }
  for (const c of [1, -1]) { const k = Rules.king(G.st, c); if (k >= 0 && Rules.attacked(G.st.b, k, -c)) mark(ringG, K.king, k, .016).userData.pulse = 1; }
}
// Camera: sit behind whoever is playing and back off until the whole board fits.
const view = { yaw: 0, off: 0, want: 0, dist: 14, tilt: 1, roll: 0, wr: 0, dip: 0, focus: new T.Vector3() };
function aimCam(yaw, dist, tilt, roll) { bcam.up.set(0, 1, 0); bcam.position.set(MID.x+Math.sin(yaw)*Math.cos(tilt)*dist, Math.sin(tilt)*dist, MID.z+Math.cos(yaw)*Math.cos(tilt)*dist); bcam.lookAt(MID.x, .1, MID.z); bcam.rotateZ(roll); }
// Fill the space between the top row and the message card, whatever the screen's shape.
function fit() {
  const tall = H > W*.83, L = tall ? 6 : 300, R = W-(tall ? 6 : 20), war = !!(G && G.war >= 0), top = tall ? war ? 116 : 74 : 44, bot = H-(tall ? 128 : 16), x = cols/2+.28, z = rows/2+.28, v = new T.Vector3(), pts = [[-x,-.3,-z],[x,-.3,-z],[-x,-.3,z],[x,-.3,z],[-x+.6,1.45,-z+.6],[x-.6,1.45,-z+.6]];
  bcam.aspect = W/H; bcam.fov = tall ? 27 : 26; bcam.clearViewOffset(); bcam.updateProjectionMatrix(); let best = null;
  for (const tilt of war ? [tall ? .8 : .74] : tall ? [.95, .88, .8] : [.92, .82]) for (let d = 9; d < 60; d += .25) {
    aimCam(0, d, tilt, 0); bcam.updateMatrixWorld(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { v.set(p[0]+MID.x, p[1], p[2]+MID.z).project(bcam); const X = (v.x*.5+.5)*W, Y = (.5-v.y*.5)*H; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    if (x1-x0 <= R-L && y1-y0 <= bot-top) { const score = (y1-y0)*(x1-x0); if (!best || score > best.score*1.04) best = { score, d, tilt, ox: (x0+x1)/2-(L+R)/2, oy: war && tall ? y1-bot+14 : (y0+y1)/2-(top+bot)/2 }; break; }
  }
  view.fov = bcam.fov; Object.assign(view, best ? { dist: best.d, tilt: best.tilt, ox: best.ox, oy: best.oy } : { dist: 30, tilt: 1, ox: 0, oy: 0 });
}
const rc = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), -.35);
function pick(x, y) { rc.setFromCamera({ x: x/W*2-1, y: 1-y/H*2 }, bcam); let bestSq = -1, bd = 1e9; const v = new T.Vector3(); // prefer the piece whose body is under the thumb
  for (const [sq, m] of meshes) { const t = m.userData.t; for (const k of [.15, .5, .85]) { v.set(m.position.x, Art.H[t]*PS*k, m.position.z).project(bcam); if (v.z > 1) continue; const d = Math.hypot((v.x*.5+.5)*W-x, (.5-v.y*.5)*H-y); if (d < bd) { bd = d; bestSq = sq; } } }
  ground.constant = 0; const g = rc.ray.intersectPlane(ground, v); let sq = -1; if (g) { const f = Math.floor(g.x+4), r = Math.floor(4-g.z); if (f >= 0 && f < 8 && r >= 0 && r < 8) sq = r*8+f; } return { sq, near: bd < Math.min(W, H)/22 ? bestSq : -1 }; }

const abs = Math.abs;
// ---------- small animation helper
const anims = new Set(), anim = (sec, fn) => new Promise(r => anims.add({ t: 0, sec, fn, r })), ease = t => t < .5 ? 2*t*t : 1-(-2*t+2)**2/2;
const wait0 = ms => anim(ms/1000, () => {}); // waits on the game's clock, so pausing holds it
const alive = Alive({ scene: bs, anim, wait: wait0, bits: bbits, PS, colours: c => c > 0 ? [Art.BONE, Art.PAL[boardPal].shade] : [Art.PAL[boardPal].ink, Art.INK], floor: (x, z) => abs(x-MID.x) < cols/2+.4 && abs(z-MID.z) < rows/2+.4 ? 0 : -9 });
const walkTo = (m, sq, o) => alive.walk(m, at(sq)[0], at(sq)[1], o);
const wipe = async open => { const f = ['circle(0 at 50% 50%)', 'circle(75% at 50% 50%)'], w = $('wipe'); if (open) Snd.wipe(); w.style.clipPath = f[open ? 1 : 0]; await w.animate({ clipPath: open ? f : [f[1], f[0]] }, { duration: 260, easing: 'ease-in-out' }).finished.catch(() => {}); };

// ---------- game flow
const human = c => G.mode === 'two' || c === G.side;
const name = p => Rules.name[Math.abs(p)];
function say(a, b, p) { $('sayA').textContent = a; $('sayB').textContent = word(b) || ''; $('sayIcon').innerHTML = p ? Art.icon(Math.abs(p), Math.sign(p)) : ''; }
function tray() {
  const low = G.mode === 'two' ? G.st.turn : G.side, full = [0, 8, 2, 2, 2, 1, 1]; if (G.war >= 0) { const s0 = Rules.fromFen(Lore.war[G.war].fen).b; var base = c => [1,2,3,4,5,6].reduce((a, t) => (a[t] = s0.filter(p => p === t*c).length, a), [0]); }
  for (const [el, c] of [['lostTop', low], ['lostBot', -low]]) { const n = [0,0,0,0,0,0,0]; for (const p of G.st.b) if (p*c > 0) n[p*c]++; let h = ''; for (let t = 5; t; t--) for (let i = n[t]; i < (base ? base(c) : full)[t]; i++) h += Art.icon(t, c); $(el).innerHTML = h; }
  $('scB').textContent = Forge.p.scrap; $('scB').hidden = G.mode === 'two';
}
const isBoss = sq => !!G.tw && G.tw.boss === sq, tough = sq => (isBoss(sq) ? 1.4 : 1)*(G.war === 5 && Math.abs(G.st.b[sq]) === 5 ? .5 : 1);
const HEAL = 3, FLOOR = 85; // percent of full health back per move, and the most hurt a survivor stays
const full1 = sq => { const p = G.st.b[sq], L = G.load[Math.sign(p)]; return Math.round((Forge.fit(Duel.KIT[Math.abs(p)], L.parts[Math.abs(p)] || undefined).hp+G.stars[sq]*10)*tough(sq)); }, life = sq => Math.max(1, Math.round(full1(sq)*(1-G.worn[sq]/100)));
const snap = () => ({ arms: G.arms || null, tw: G.tw || null, quick: G.quick, eye: G.eye, me: G.me, seen: G.seen, still: G.still, worn: G.worn.slice(), b: Array.from(G.st.b), turn: G.st.turn, castle: G.st.castle, ep: G.st.ep, stars: G.stars, mode: G.mode, level: G.level, side: G.side, last: G.last, won: G.won, n: G.n, gid: G.gid, war: G.war, fen: G.war >= 0 && (G.st.box || G.war === 9) ? Lore.war[G.war].fen : '', era: G.era });
const save = () => { if (G.mode === 'net') { store.set('net', G.done ? null : { code: online.code, host: Net.host, g: snap() }); Net.set({ sn: snap() }); } else store.set('game', G.done ? null : snap()); };
// What each army carries. Online and two-player are even: you see the weapons, but upgrades and perks stay out of it.
function loads() {
  const none = [0,1,1,1,1,1,1], zero = none.map(() => [0,0,0]), look = Forge.looks(), all = n => none.map((v, i) => i ? n : 0), own = { look, mk: look.map((v, i) => i ? Forge.parts(i)[2]+1 : 0), parts: look.map((v, i) => i ? Forge.full(i) : 0) }, even = l => l.map(v => { const d = v ? Art.digits(v) : [0,0,0,0,0,0,0]; return [0, 0, 0, d[3], 0, d[5], 0]; }); // even games: which weapon and trick counts, levels and items don't
  if (G.mode === 'two') return { 1: { look, mk: none, parts: even(look) }, '-1': { look, mk: none, parts: even(look) } };
  if (G.mode === 'net') { const f = Net.friend && Net.friend.p.look, ok = Array.isArray(f) && f.length === 7 && f.slice(1).every(v => Number.isInteger(v) && (v > 0 && v < 6 || v > 110 && v < 2e6 && Art.digits(v).every((q, i) => q >= (i < 3 ? 1 : 0) && q <= [5,5,5,2,8,1,1][i]))); return { [G.side]: { look, mk: none, parts: even(look) }, [-G.side]: { look: ok ? f.slice() : none, mk: none, parts: ok ? even(f) : zero } }; }
  const e = G.war >= 0 ? Lore.war[G.war].mk : Forge.level(), arms = G.war >= 0 ? Lore.war[G.war].arms || [] : G.arms || [], theirs = none.map((v, i) => i ? [e-1, e-1, e-1, arms[i] || 0, 0, 0, 0] : 0); return { [G.side]: own, [-G.side]: { look: theirs.map(v => v ? Forge.code(v) : 0), mk: all(e), parts: theirs } };
}
function start(mode, old, net, war = -1) {
  Snd.on(); full();
  G = old ? { st: { b: old.b, turn: old.turn, castle: old.castle, ep: old.ep, box: old.war >= 0 && old.fen === Lore.war[old.war].fen ? Rules.fromFen(old.fen).box : null }, stars: old.stars, worn: old.worn ? old.worn.slice() : new Array(64).fill(0), mode: old.mode, level: old.level, side: old.side, last: old.last, won: old.won, n: old.n, gid: old.gid || '', war: old.war ?? -1 } : { st: Rules.start(), stars: new Array(64).fill(0), worn: new Array(64).fill(0), mode, level: opt.level, side: mode === 'two' ? 1 : net ? net.side : opt.color, gid: net ? net.gid : '', last: null, won: { 1: 0, '-1': 0 }, n: 0, war };
  const B = G.war >= 0 && Lore.war[G.war]; if (B && !old) { G.st = Rules.fromFen(B.fen); G.side = 1; G.level = B.deep; }
  G.tw = !B ? null : old && War.fair(old.tw, G.war) ? old.tw : War.begin(G, B.boss); touching = false; intro = null; $('intro').hidden = true;
  { const solo = G.mode === 'bot', from = old || { quick: opt.quick, eye: opt.eye }; G.quick = G.mode === 'net' || G.war >= 0 ? 0 : +!!from.quick; G.eye = solo ? +!!from.eye : 0; G.me = old && G.eye && Number.isInteger(old.me) && G.st.b[old.me]*G.side > 0 ? old.me : -1; G.seen = old && Array.isArray(old.seen) ? old.seen : []; G.still = old && old.still || 0; eye.k = eye.fall = 0; eye.map = false; eye.gaze = null; cine = null; foeSq = -1; alive.clear(); }
  { const a = old && old.arms; G.arms = Array.isArray(a) && a.length === 7 && a.every(v => v === 0 || v === 1 || v === 2) ? a : mode === 'bot' && war < 0 ? [0,1,2,3,4,5,6].map(t => t && Math.random() < [0, .25, .4, .55, .65, .7][Forge.level()] ? 1+(Math.random()*2|0) : 0) : null; } // some of the enemy pick other weapons
  carve(G.st.box); G.load = loads(); G.era = B ? B.era : Forge.level()-1; if (mode === 'net') G.era = 0; G.count0 = G.count0 || 0; dress(B ? B.pal : Art.ERA_PALS[G.era][0]);
  if (scr === 'title') Menu.leave(); $('cut').getAnimations().forEach(a => a.cancel()); if (Duel.state) leave(); game++; for (const v of ['title', 'over', 'solo', 'duo', 'net', 'war', 'brief', 'forge', 'pause', 'promo', 'vs']) $(v).hidden = true; aimer = -1; $('bui').hidden = false; scr = 'board'; sel = -1; busy = false; paused = false; place(); size(); drawPieces(); view.yaw += Math.round(-view.yaw/6.2832)*6.2832; if (B && !old) entrance(); else ready();
}
let game = 0, aimer = -1;
// ---------- how a battle opens: the place, the enemy, then the board
let intro = null, touching = false;
function entrance() {
  const id = ++game, B = Lore.war[G.war], E = War.BOSS[G.war], q = G.tw.boss, el = $('intro'); busy = true; $('bui').hidden = true; drawMarks(); $('rule').hidden = true;
  intro = { t: 0, q }; el.hidden = false; const card = (a, b, c) => { el.innerHTML = `<small>${a}</small><h2 class="pop">${b}</h2>${c ? `<p>${c}</p>` : ''}`; el.animate([{ transform: 'translateX(-105%)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' }); };
  card(`Battle ${G.war+1}, ${Lore.eras[B.era]}`, B.name); Snd.cast({ t: B.boss, look: G.load[-1].look[B.boss] }); Snd.sting();
  intro.boss = () => { card(`${cap(Rules.name[B.boss])}, 40% more health`, E.name, `"${E.say}"`); Snd.laugh(B.boss); }; intro.end = () => { intro = null; if (id !== game) return; el.hidden = true; $('bui').hidden = false; busy = false; ready(); };
}
const A3 = new T.Vector3(), B3 = new T.Vector3(), Q3 = new T.Quaternion();
function introCam(dt) { // 0 to 2.6s: along the scenery. To 5.4s: their champion. To 6.3s: up to your seat.
  const I = intro, t0 = I.t; I.t += dt; const t = I.t, back = MID.z-rows/2; if (t0 < 2.6 && t >= 2.6) I.boss(); if (t0 < 5.4 && t >= 5.4) $('intro').hidden = true;
  for (const [sq, m] of meshes) m.visible = t < 2.6 || t >= 5.4 || sq === I.q; bcam.up.set(0, 1, 0); const wide = W > H;
  if (t < 2.6) { const k = t/2.6; bcam.fov = wide ? 40 : 60; bcam.clearViewOffset(); bcam.position.set(MID.x-2.6+k*5.2, 2.1+k*.7, back+5.4); bcam.lookAt(MID.x-1.6+k*3.2, .2, back-7); bcam.updateProjectionMatrix(); return; }
  const [x, z] = at(I.q), k = Math.min(1, (t-2.6)/2.8), h = Art.H[Math.abs(G.st.b[I.q])]*PS*1.2; A3.set(x+1.5-k*.8, h*.62, z+3.6-k*.5);
  if (t < 5.4) { bcam.fov = wide ? 34 : 44; bcam.clearViewOffset(); bcam.position.copy(A3); bcam.lookAt(x, h*(wide ? .55 : .42), z); bcam.updateProjectionMatrix(); return; }
  bcam.position.copy(A3); bcam.lookAt(x, h*.42, z); Q3.copy(bcam.quaternion); aimCam(0, view.dist, view.tilt, 0); const e = ease(Math.min(1, (t-5.4)/.9)); B3.copy(bcam.position); const Q = bcam.quaternion.clone(); bcam.position.lerpVectors(A3, B3, e); bcam.quaternion.slerpQuaternions(Q3, Q, e); bcam.fov = (wide ? 34 : 44)*(1-e)+view.fov*e; bcam.setViewOffset(W, H, view.ox*e, view.oy*e, W, H); if (t >= 6.3) I.end();
}
// Show what the battlefield just did.
async function happen(list) {
  const id = game; for (const e of list) {
    drawPieces(); drawMarks(); say(e.say, e.sub); const P = Art.PAL[boardPal], spots = e.at.map(q => new T.Vector3(at(q)[0], .2, at(q)[1])), col = { boom: ['#ffd23a', '#ff6a4d', '#fff2b0'], steam: ['#fff', '#e8f4ff', '#cfe4f0'], beam: ['#2ff3ff', '#fff', '#ff3dbb'], mirror: ['#e9f0ff', '#fff', P.acc], fall: [P.a, P.b, Art.INK], warn: ['#ff3b30', '#ffd23a'] }[e.k];
    for (const v of spots) bbits.burst(v, col, e.k === 'warn' ? 8 : 36, e.k === 'steam' || e.k === 'beam' ? 4.4 : 3, .12, e.k === 'steam' ? 9 : 5, 1.1);
    ({ boom: () => Snd.boom(), steam: () => Snd.steam(), beam: () => Snd.beam(), mirror: () => Snd.crown(), fall: () => Snd.smash(), warn: () => Snd.warn() })[e.k](); buzz(e.k === 'warn' ? 12 : [30, 40, 60]); await wait(e.k === 'warn' ? 1100 : 1500); if (id !== game) return; } }
// The last battle: you are the Hand.
async function reach(sq) {
  touching = false; busy = true; const id = game, m = meshes.get(sq), h = Stage.touch, [x, z] = at(sq), top = Art.H[m.userData.t]*PS+.75; h.visible = true; h.scale.setScalar(.95); h.rotation.set(-.15, Math.PI, 0); say('You reach down.', '', G.st.b[sq]);
  await anim(.55, t => h.position.set(x+.4*(1-t), top+(1-ease(t))*6, z+.5+(1-t)*3)); Snd.heal(); buzz(40); G.worn[sq] = 0; G.tw.touch--; bbits.burst(new T.Vector3(x, .9, z), ['#ffc21a', '#fff', '#c8a8ff'], 40, 3, .1, 4, 1.2); await wait(350); await anim(.5, t => h.position.set(x, top+ease(t)*7, z+.5+t*3)); h.visible = false; if (id !== game) return; busy = false; save(); drawMarks(); say('Your move', 'It remembers you.', 6);
}
$('rule').onclick = () => { if (!G || !G.tw) return; Snd.on(); const r = War.RULE[G.war]; if (G.war === 9 && G.tw.touch > 0 && !busy && human(G.st.turn)) { if (!G.worn.some((w, i) => w && G.st.b[i] > 0)) { say('The Hand', 'None of your pieces are hurt yet.'); return; } touching = !touching; say(touching ? 'Reach down' : 'Your move', touching ? 'Tap one of your hurt pieces to heal it.' : 'Tap a piece to see where it can go.', 6); return; } say(r.name, r.text); };
// ---------- being a piece: the camera sits behind its eyes
const eye = { k: 0, map: false, yaw: 0, off: 0, pitch: 0, gaze: null, fall: 0, bob: 0 }; let choosing = false, foeSq = -1, cine = null, arm = null, armKey = '';
function ready() { choosing = !!G.eye && G.me < 0; if (!choosing) return turn(); ++game; busy = false; drawMarks(); tray(); eyeUI(); for (const [q] of meshes) if (G.st.b[q]*G.side > 0) mark(ringG, K.sel, q, .014).userData.spin = 1; view.want = view.yaw = G.side < 0 ? Math.PI : 0; view.off = 0; say('Who are you?', 'Tap one of your pieces. You fight as that piece. If it falls, the battle is over.', 6*G.side); }
function become(q) { choosing = false; G.me = q; Snd.crown(); buzz(30); alive.stir(...at(q), .6); turn(); }
function eyeUI() { const on = !!G && G.eye && !choosing && G.me >= 0; $('eyeRow').hidden = !on; if (on) { $('eyeMap').textContent = eye.map ? 'Back to your eyes' : 'From above'; $('eyeMe').innerHTML = Art.icon(abs(G.st.b[G.me]), G.side)+'Move me'; } }
$('eyeMap').onclick = () => { eye.map = !eye.map; eyeUI(); }; $('eyeMe').onclick = () => { if (!busy && human(G.st.turn)) choose(G.me); };
const E1 = new T.Vector3(), E2 = new T.Vector3(), EQ = new T.Quaternion(), EE = new T.Euler(0, 0, 0, 'YXZ'), turnTo = (a, b) => { let d = (b-a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return d; };
function eyeCam(dt) { // blends from the seat above into the piece, and into close-ups of finishing moves
  const m = G && G.eye && G.me >= 0 && meshes.get(eye.sq ?? G.me) || meshes.get(G ? G.me : -1), want = m && !choosing && !eye.map && scr === 'board' ? 1 : 0; eye.k = clamp(eye.k+(want ? dt : -dt)*1.7, 0, 1); const k = ease(eye.k); let on = 0;
  if (m) { m.userData.mine = 1; on = k > .55; m.visible = !on && !eye.fall; }
  if (k > 0 && m) {
    const home = G.side > 0 ? 0 : Math.PI, h = Math.max(1.92, Art.H[m.userData.t])*PS+.1; let goal = home+eye.off, tip = -.27+eye.pitch, fov = W > H ? 58 : 80;
    if (eye.gaze) { const g = eye.gaze.position || eye.gaze, x = g.x-m.position.x, z = g.z-m.position.z, d = Math.hypot(x, z); if (d > .25) { goal = Math.atan2(-x, -z); tip = Math.atan2((g.y || 0)+.55-h, d); fov = clamp(fov-(d-1.4)*7, W > H ? 26 : 38, fov); } }
    eye.yaw += turnTo(eye.yaw, goal)*Math.min(1, dt*6); eye.tip = (eye.tip ?? tip)+(tip-(eye.tip ?? tip))*Math.min(1, dt*6); eye.fov = (eye.fov || fov)+(fov-(eye.fov || fov))*Math.min(1, dt*5); if (eye.k < .15) { eye.yaw = home; }
    const f = eye.fall; E1.set(m.position.x+Math.sin(eye.yaw)*f*1.05, (m.position.y*.75+h)*(1-f)+.16*f+Math.sin(clock*1.9)*.008, m.position.z+Math.cos(eye.yaw)*f*1.05); EQ.setFromEuler(EE.set(eye.tip*(1-f)+.12*f, eye.yaw, f*1.35+(m.userData.busy ? m.rotation.z*.5 : 0)));
    bcam.position.lerp(E1, k); bcam.quaternion.slerp(EQ, k); bcam.fov = view.fov+(eye.fov-view.fov)*k; bcam.near = k > .5 ? .05 : .5; const o = 1-k; bcam.setViewOffset(W, H, view.ox*o, view.oy*o, W, H);
  } else if (bcam.fov !== view.fov || bcam.near !== .5) { bcam.fov = view.fov; bcam.near = .5; bcam.updateProjectionMatrix(); }
  if (cine) { cine.k = clamp(cine.k+(cine.out ? -dt : dt)*2.6, 0, 1); const c = ease(cine.k), v = cine.v, d = cine.d, sx = -d.z, sz = d.x, side = (sx*Math.sin(view.yaw)+sz*Math.cos(view.yaw)) >= 0 ? 1 : -1, tall = H > W; // a low shot from the side
    E2.set(cine.at.x+sx*side*3.5+d.x*1.5, 1.8, cine.at.z+sz*side*3.5+d.z*1.5); LK.set(cine.at.x-d.x*.2, .68, cine.at.z-d.z*.2); bcam.position.lerp(E2, c); LK2.set(MID.x, .1, MID.z).lerp(LK, c); bcam.up.set(0, 1, 0); bcam.lookAt(LK2); if (view.wr) bcam.rotateZ(Math.PI); bcam.fov = view.fov+((tall ? 60 : 38)-view.fov)*c; bcam.setViewOffset(W, H, view.ox*(1-c), view.oy*(1-c), W, H); if (cine.out && !cine.k) { cine = null; bcam.fov = view.fov; bcam.updateProjectionMatrix(); } }
  // your own weapon, in your own hands
  const key = m ? G.me+'.'+G.st.b[G.me]+'.'+G.load[G.side].look[abs(G.st.b[G.me])] : ''; if (on && !eye.fall && !cine) { if (key !== armKey) { if (arm) bcam.remove(arm); armKey = key; const t = m.userData.t; arm = new T.Group(); (t === 5 ? [1, -1] : [1]).forEach(q => { const h = Art.held(t, G.side, Art.mats.view, G.load[G.side].look[t]); const tall = H > W; h.scale.setScalar((t === 4 ? .8 : 1)*(tall ? .67 : .9)); h.position.set(q*(tall ? .26 : .5), tall ? -.56 : -.44, tall ? -1.32 : -1.05); h.rotation.set(.1, q*.13, 0); arm.add(h); }); arm.scale.setScalar(.12); bcam.add(arm); } arm.visible = true; arm.position.set(0, -.012+Math.sin(clock*1.9)*.0012+(m.userData.busy ? Math.sin(clock*15)*.003 : 0), eye.kick*.02); arm.rotation.x = eye.kick*.25; eye.kick = Math.max(0, (eye.kick || 0)-dt*5); } else if (arm) arm.visible = false;
}
// Before a duel the attacker moves in: halfway if it's far away, a step if it's close.
async function squareUp(a, v, m) {
  const A = a.position, X = v.position, D = Math.hypot(X.x-A.x, X.z-A.z), d = new T.Vector3(X.x-A.x, 0, X.z-A.z).normalize(), far = D > 1.6, t = a.userData.t, inside = G.eye && eye.k > .4 && (a.userData.mine || v.userData.mine || G.me >= 0);
  if (inside) eye.gaze = v.userData.mine ? a : v;
  v.rotation.order = 'YXZ'; const f0 = v.rotation.y, f1 = f0+turnTo(f0, Math.atan2(-d.x, -d.z)), look = anim(.3, k => { v.rotation.y = f0+(f1-f0)*ease(k); }); aimer = m.from; foeSq = m.cap; if (inside) await wait0(250);
  if (t === 2) { // knights are caught in mid-leap
    const x = A.x, z = A.z, r0 = a.rotation.y, r1 = r0+turnTo(r0, Math.atan2(d.x, d.z)), go = far ? .42 : .2; a.rotation.order = 'YXZ'; Snd.jump(); await anim(.5, k => { const e = 1-(1-k)**2; a.position.set(x+(X.x-x)*go*e, e*(far ? .8 : .45), z+(X.z-z)*go*e); a.rotation.set(-.42*e, r0+(r1-r0)*Math.min(1, k*2.5), .06*e); });
  } else if (far) await alive.walk(a, A.x+d.x*D*.5, A.z+d.z*D*.5, { back: false, quick: .9 });
  else { const x = A.x, z = A.z, r0 = a.rotation.y, r1 = r0+turnTo(r0, Math.atan2(d.x, d.z)); a.rotation.order = 'YXZ'; await anim(.16, k => { a.rotation.y = r0+(r1-r0)*k; }); Snd.step(); await anim(.24, k => { a.position.x = x+d.x*.24*ease(k); a.position.z = z+d.z*.24*ease(k); a.position.y = Math.sin(k*Math.PI)*.1; a.rotation.x = .12*k; }); Snd.place(1); alive.dust(a.position.x, a.position.z, 5); }
  await look; alive.stir(X.x, X.z, .5); Snd.ready(); buzz([20, 30, 40]); await wait0(220); hurry = 1;
}
const LK = new T.Vector3(), LK2 = new T.Vector3(); bs.add(bcam);
// Watch one piece deal with another: from the side, or with your own eyes if you're on the board.
async function watch(kind, a, v, look, sq) {
    const X = v.position, d = new T.Vector3(X.x-a.position.x, 0, X.z-a.position.z).normalize(), mine = G.me >= 0 && G.eye ? meshes.get(G.me) : null, inside = mine && eye.k > .4; $('sayB').textContent = word('Tap to skip');
  if (inside) eye.gaze = v === mine ? a : v; else cine = { k: 0, at: X.clone(), d, v }; const hit = () => { buzz([30, 30, 50]); if (a === mine) eye.kick = 1; if (cine) cine.hit = 1; };
  if (mine === (kind === 'finish' ? v : a) && inside) { const p = alive[kind](a, v, look, hit), me = mine; await Promise.race([p, new Promise(r => { me.userData.onGone = r; })]); eye.fall = .01; $('hurt').animate([{ opacity: .9 }, { opacity: 0 }], 900); await anim(.6, k => { eye.fall = Math.min(1, k*k*1.15); }); await p; await wait0(500); return; }
  await alive[kind](a, v, look, hit); eye.gaze = null; if (cine) cine.out = 1; hurry = 1;
}
let hurry = 1;
async function turn() {
  hov.visible = false; const id = ++game, c = G.st.turn, mv = G.quick ? Rules.legal(G.st) : Rules.moves(G.st); eye.sq = undefined; eye.gaze = null; eye.off = 0; eye.pitch = 0; hurry = 1; eyeUI(); sel = -1; opts = []; save(); drawMarks(); tray();
  const two = G.mode === 'two', face = two && touchy && H > W && c < 0; view.want = (two ? c : G.side) < 0 ? Math.PI : 0; view.wr = face ? Math.PI : 0; view.off = 0; $('bui').classList.toggle('flip', face);
  if (G.quick) { const key = G.st.b.join('')+c; if (!G.still) G.seen = []; if (G.seen[G.seen.length-1] !== key) G.seen.push(key);
    if (!mv.length) { if (!Rules.check(G.st)) return over(0, 'Stalemate: no legal moves'); const k = Rules.king(G.st, c), by = Rules.moves({ ...G.st, turn: -c }).find(m => m.cap === k); busy = true; Snd.sting(); say('Checkmate', '', -6*c); await wait(900); if (id !== game) return; if (by) { await watch('finish', meshes.get(by.from), meshes.get(k), G.load[-c].look[abs(G.st.b[by.from])]); if (id !== game) return; await wait(900); if (id !== game) return; } return over(-c, 'Checkmate'); }
    if (G.still >= 100) return over(0, 'Fifty turns without a capture'); if (G.seen.filter(k => k === key).length > 2) return over(0, 'The same position three times'); if (G.st.b.filter(p => p).length < 3) return over(0, 'Only the kings are left');
  } else if (!mv.length) return over(0, 'Nobody can move');
  const k = Rules.king(G.st, c), dang = Rules.attacked(G.st.b, k, -c), aim = Rules.attacked(G.st.b, Rules.king(G.st, -c), c) && !veiled(Rules.king(G.st, -c));
  if (human(c)) { say(two ? `${ARMY[c]} to move` : 'Your move', G.quick ? dang ? 'Check! Your king is under attack.' : 'Tap a piece to see where it can go.' : dang ? 'Your king can be attacked next turn. Move it, or let it fight.' : aim ? 'You can attack their king right now.' : 'Tap a piece to see where it can go.', 6*c); return; }
  if (G.mode === 'net') { say(`${online.name()}'s move`, dang ? 'Their king is under threat.' : 'Waiting for them to play.', 6*c); setTimeout(hearFriend); return; }
  busy = true; say(`${ARMY[c]} is thinking`, dang && !veiled(k) ? 'Their king is under threat.' : '', 6*c); const [m] = await Promise.all([Rules.think(G.st, G.level, () => new Promise(r => setTimeout(r)), G.n, G.mine, G.worn, G.tw && G.tw.hot.concat(G.tw.gone), !!G.quick, G.me), wait(550)]);
  while (paused) await wait(100); if (id !== game || scr !== 'board') return; G.mine = [m.from, m.to]; await play(m);
}
function tap(x, y) {
  if (busy && (cine || eye.gaze)) { hurry = 5; return; }
  if (choosing) { const { sq, near } = pick(x, y), q = near >= 0 && G.st.b[near]*G.side > 0 ? near : sq; if (q >= 0 && G.st.b[q]*G.side > 0) become(q); return; }
  if (busy || !G || !human(G.st.turn)) return; const { sq, near } = pick(x, y), b = G.st.b, c = G.st.turn;
  if (touching) { let s = -1, bd = Math.min(W, H)/6; for (const [q, m] of meshes) if (b[q] > 0 && G.worn[q]) { const v = new T.Vector3(m.position.x, Art.H[m.userData.t]*PS*.5, m.position.z).project(bcam), d = Math.hypot((v.x*.5+.5)*W-x, (.5-v.y*.5)*H-y); if (d < bd) { bd = d; s = q; } } if (s >= 0) reach(s); else { touching = false; say('Your move', 'Tap a piece to see where it can go.', 6); } return; }
  if (eye.k > .6) { // from the ground, squares are thin: take the nearest marker or piece to the thumb
    const far = (px, py, pz) => { const v = new T.Vector3(px, py, pz).project(bcam); return v.z > 1 ? 1e9 : Math.hypot((v.x*.5+.5)*W-x, (.5-v.y*.5)*H-y); }, best = (list, f, r) => { let o = null, d = r; for (const q of list) { const e = f(q); if (e < d) { d = e; o = q; } } return [o, d]; }, R0 = Math.min(W, H)/7;
    const [mv, d1] = sel >= 0 ? best(opts, m => Math.min(far(at(m.to)[0], m.cap >= 0 ? .9 : .5, at(m.to)[1]), far(at(m.to)[0], .05, at(m.to)[1])), R0) : [null, 1e9], [q, d2] = best([...meshes.keys()].filter(q => b[q]*c > 0 && q !== G.me), q => Math.min(...[.35, .7, .95].map(k => far(at(q)[0], Art.H[abs(b[q])]*PS*k, at(q)[1]))), R0);
    if (mv && d1 <= d2+6) play(mv); else if (q !== null && q !== sel) choose(q); else { sel = -1; opts = []; drawMarks(); } return;
  }
  const cand = sel >= 0 ? opts.find(m => m.to === near && m.cap >= 0) || opts.find(m => m.to === sq) : null;
  if (cand && !(near >= 0 && b[near]*c > 0 && near !== sel && b[sq]*c > 0)) { play(cand); return; }
  const s = near >= 0 && b[near]*c > 0 ? near : sq >= 0 && b[sq]*c > 0 ? sq : -1; if (s < 0 || s === sel) { sel = -1; opts = []; drawMarks(); return; }
  choose(s);
}
function choose(s) {
  const b = G.st.b, c = G.st.turn; sel = s; opts = (G.quick ? Rules.legal(G.st) : Rules.moves(G.st)).filter(m => m.from === s); const k = Duel.KIT[Math.abs(b[s])], n = new Set(opts.filter(m => m.cap >= 0).map(m => m.to)).size; Snd.tap(k ? Math.abs(b[s]) : 0); buzz(8); drawMarks(); if (G.quick) { say(cap(name(b[s])), opts.length ? n ? `${n} ${n > 1 ? 'captures' : 'capture'} in reach.` : 'Tap a marked square.' : 'No legal moves from here.', b[s]); return; }
  say(`${cap(name(b[s]))}: ${Forge.gun(Math.abs(b[s]), G.load[c].look[Math.abs(b[s])])}`, opts.length ? n ? `${life(s)} of ${full1(s)} health. ${n} ${n > 1 ? 'duels' : 'duel'} in reach.` : `${life(s)} of ${full1(s)} health. ${G.worn[s] ? 'Heals a little every move.' : k.info+'.'}` : `${life(s)} of ${full1(s)} health. No moves from here.`, b[s]);
}
async function play(m) {
  busy = true; const id = game, s = G.st, p = s.b[m.from], c = s.turn, d = m.cap >= 0 ? s.b[m.cap] : 0, a = meshes.get(m.from), v = meshes.get(m.cap); sel = -1; opts = []; marks.clear(); aimer = d ? m.from : -1;
  if (G.mode === 'net' && c === G.side) Net.set({ mv: { g: G.gid, n: G.n, from: m.from, to: m.to, w: Net.friend && Net.friend.peer }, pr: null });
  let won = true; const hid = d && veiled(m.cap), seen = veiled(m.from);
  if (seen) { Snd.crown(); bbits.burst(a.position.clone().setY(.7), ['#2ff3ff', '#fff'], 24, 3, .1, 5, 1); }
  if (d) {
    const L = G.load[c].look[abs(p)], LV = G.load[-c].look[abs(d)], mine = G.eye && (m.from === G.me || m.cap === G.me), auto = G.quick || G.eye && !mine; a.userData.busy = v.userData.busy = 1; alive.stir(...at(m.cap), .3);
    say(hid ? 'Something in the static' : `${cap(name(p))} attacks ${name(d)}`, G.quick ? '' : `Fighting for ${Rules.sq(m.to)}`, p);
    if (auto) { // nobody here needs a gun but them
      if (!G.quick) { const w = q => q === m.cap ? G.worn[m.cap] : G.worn[m.from]; won = Math.random() < clamp(Rules.odds(p, d, w(m.from), w(m.cap)), .06, .94); G.left = clamp((won ? w(m.from) : w(m.cap))+12+Math.random()*48|0, 0, 99); } else G.left = 0;
      await wait(350); if (id !== game) return; await watch(won ? 'finish' : 'answer', a, v, won ? L : LV); if (id !== game) return; G.won[won ? c : -c]++; if (won) a.position.set(at(m.to)[0], 0, at(m.to)[1]);
    } else {
      await squareUp(a, v, m); if (id !== game) return; won = await fight(m, p, d) === c; if (id !== game) return; aimer = foeSq = -1;
      G.won[won ? c : -c]++; await wait0(320); if (id !== game) return; const D = new T.Vector3(at(m.cap)[0]-a.position.x, 0, at(m.cap)[1]-a.position.z).normalize();
      if (won) { if (G.eye && m.cap === G.me) eye.gaze = a; else eye.gaze = null; v.userData.dead = 1; alive.smash(v, D, 2); await wait0(350); await walkTo(a, m.to); } else { if (G.eye && m.cap === G.me) eye.gaze = a; const z0 = a.position.y; await anim(.14, t => { a.position.y = z0*(1-t); }); a.userData.dead = 1; alive.smash(a, D.negate(), 2.4); buzz(30); await wait0(700); }
      eye.gaze = null; if (id !== game) return;
    }
  } else { const r = m.rook && meshes.get(m.rook[0]); if (G.eye && eye.k > .4 && m.from !== G.me) eye.gaze = a; await Promise.all([walkTo(a, m.to), r && wait(160).then(() => walkTo(r, m.rook[1]))]); if (seen || eye.gaze) await wait(180); eye.gaze = null; }
  if (id !== game) return; const youFell = G.eye && G.me >= 0 && (won ? m.cap : d ? m.from : -1) === G.me; if (youFell) G.was = abs(s.b[G.me]);
  if (G.eye && G.me >= 0) { if (m.from === G.me && won) { eye.sq = m.from; G.me = m.to; } else if (m.rook && m.rook[0] === G.me) { eye.sq = G.me; G.me = m.rook[1]; } }
  if (m.promo && won && human(c)) { m = Object.assign({}, m, { promo: await askPromo(c) }); if (G.mode === 'net') Net.set({ pr: { g: G.gid, n: G.n, t: m.promo } }); }
  else if (m.promo && won && G.mode === 'net') { say(`${online.name()} is promoting a pawn`, '', p); let q; while (!(q = Net.friend && Net.friend.p.pr) || q.n !== G.n || q.g !== G.gid) { await wait(120); if (id !== game) return; } m = Object.assign({}, m, { promo: [2,3,4,5].includes(q.t) ? q.t : 5 }); }
  if (id !== game) return;
  const left0 = d ? 100-Math.min(FLOOR, G.left) : 0, st = G.stars, star = d ? Math.min(3, st[won ? m.from : m.cap]+1) : st[m.from]; if (won) { if (m.cap >= 0) st[m.cap] = 0; if (m.rook) { st[m.rook[1]] = st[m.rook[0]]; st[m.rook[0]] = 0; } } st[m.from] = 0; st[won ? m.to : m.cap] = star;
  { const w = G.worn, stay = won ? m.to : m.cap, mine = w[m.from]; if (won) { if (m.cap >= 0) w[m.cap] = 0; if (m.rook) { w[m.rook[1]] = w[m.rook[0]]; w[m.rook[0]] = 0; } } w[m.from] = 0; w[stay] = d ? Math.min(FLOOR, G.left) : mine; for (let i = 0; i < 64; i++) if (w[i] && !(d && i === stay)) w[i] = Math.max(0, w[i]-HEAL); } // wounds travel with the piece and close a little every move
  G.still = d || abs(p) === 1 ? 0 : G.still+1; if (G.quick) G.worn.fill(0);
  const fell = d ? won ? d : p : 0, bossDown = !!G.tw && d && G.tw.boss === (won ? m.cap : m.from); if (G.tw) War.track(G, m, won);
  aimer = -1; G.n++; G.st = Rules.apply(s, m, won); G.last = [m.from, m.to]; drawPieces(); drawMarks(); tray();
  if (d) { const w = won ? p : d, l = won ? d : p, got = scrap(l, bossDown); if (bossDown) { Snd.win(); bbits.burst(new T.Vector3(at(m.cap)[0], 1, at(m.cap)[1]), ['#ffd23a', '#fff', Art.PAL[boardPal].acc], 90, 5, .14, 8, 1.8); } say(bossDown ? `${War.BOSS[G.war].name} is broken!` : `${ARMY[Math.sign(w)]}'s ${name(w)} ${G.quick ? 'takes the '+name(l) : `survives with ${left0}% health`}`, G.quick ? got.trim() : won ? `The ${name(l)} is gone and ${Rules.sq(m.to)} is taken.${got}` : `It keeps ${Rules.sq(m.cap)}. The attacking ${name(l)} is gone.${got}`, w); if (youFell) return over(-G.side, 'You fell'); save(); await wait(G.quick ? 500 : 1500); if (id !== game) return; }
  if (Math.abs(d) === 6 && won || Math.abs(p) === 6 && !won) return over(won ? c : -c);
  if (G.tw) { const was = G.st, ev = War.after(G, fell, d ? m.cap : -1); await happen(ev); if (id !== game) return; if (G.st !== was) { drawPieces(); tray(); } }
  busy = false; turn();
}
// Scrap: full price for theirs, a third for salvaging your own.
function scrap(l, boss) { if (G.mode === 'two') return ''; const mine = Math.sign(l) === G.side, n = Forge.earn(Forge.DROP[Math.abs(l)]*(G.war >= 0 ? 1+G.era*.45 : 1+G.era*.25)*(mine ? .33 : 1)*(G.quick ? .5 : 1)+(boss ? 40+20*G.war : 0)); $('scB').textContent = Forge.p.scrap; if (n) setTimeout(Snd.scrap, 420); $('scB').animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 320); return ` +${n} scrap.`; }
const askPromo = c => new Promise(r => { $('promoRow').innerHTML = [5,4,3,2].map(t => `<button data-t="${t}" aria-label="${Rules.name[t]}">${Art.icon(t, c)}</button>`).join(''); $('promo').hidden = false; $('promo').firstElementChild.style.transform = view.wr ? 'rotate(180deg)' : ''; $('promoRow').onclick = e => { const b = e.target.closest('button'); if (!b) return; $('promo').hidden = true; r(+b.dataset.t); }; });
function over(w, why) {
  G.done = true; save(); busy = true; $('ovGo').textContent = 'Play again'; $('ovGo').disabled = false; const two = G.mode === 'two', me = w === G.side; $('eyeRow').hidden = true; $('ovA').textContent = !w ? 'Draw' : why === 'You fell' ? why : two ? `${ARMY[w]} wins` : me ? 'You win' : 'You lost'; $('ovB').textContent = !w ? why+'.' : why === 'You fell' ? `The ${name(G.was || 1)} you were is gone. It all goes dark after ${Math.ceil(G.n/2)} ${G.n > 2 ? 'turns' : 'turn'}.` : why ? `${why} after ${Math.ceil(G.n/2)} ${G.n > 2 ? 'turns' : 'turn'}.` : `${ARMY[-w]}'s king fell in a duel after ${Math.ceil(G.n/2)} ${G.n > 2 ? 'turns' : 'turn'}.`;
  $('ovC').textContent = G.quick ? (two ? `Captures: Bone ${G.won[1]}, Ink ${G.won[-1]}` : `You took ${G.won[G.side]}. You lost ${G.won[-G.side]}.`) : two ? `Duels won: Bone ${G.won[1]}, Ink ${G.won[-1]}` : `Duels won: ${G.won[G.side]}. Duels lost: ${G.won[-G.side]}.`; after(w, me); $('over').hidden = false; (w && (two || me) ? Snd.win : Snd.lose)(); refresh();
}

// ---------- after a game: pay, stars and the next page of the story
function after(w, me) {
  for (const i of ['ovL', 'ovS', 'ovNext']) $(i).hidden = true; $('ovP').hidden = G.mode === 'two'; let pay = 0;
  if (G.war >= 0) {
    const B = Lore.war[G.war], lost = Rules.fromFen(B.fen).b.filter(p => p > 0).length-G.st.b.filter(p => p > 0).length, t = Math.ceil(G.n/2), P = Forge.p;
    if (me && w) { const got = [true, lost <= B.max, t <= B.turns], had = P.stars[G.war] || 0, n = got.filter(Boolean).length; pay = Math.round(B.pay*(had ? .4 : 1))+Math.max(0, n-had)*Math.round(B.pay*.2); P.stars[G.war] = Math.max(had, n); P.war = Math.max(P.war, G.war+1); $('ovA').textContent = B.name; $('ovB').textContent = 'You won the battle.'; $('ovL').textContent = B.after; $('ovL').hidden = false; $('ovS').innerHTML = goals(B, got); $('ovS').hidden = false; if (Lore.war[G.war+1]) { $('ovNext').hidden = false; $('ovNext').textContent = `Next: ${Lore.war[G.war+1].name}`; } }
    else { $('ovA').textContent = 'The line broke'; $('ovB').textContent = `${G.eye && Rules.king(G.st, 1) >= 0 ? 'You' : 'Oswin'} fell on turn ${t}. You keep your scrap. Forge something and come back.`; }
  } else if (w && me) pay = G.mode === 'net' ? 100 : 40+20*G.level;
  if (pay) Forge.earn(pay); else Forge.save(); $('ovForge').hidden = G.mode === 'two' || ![1,2,3,4,5,6].some(Forge.can); $('ovP').textContent = pay ? `+${pay} for the win, ${Forge.p.scrap} in all` : Forge.p.scrap;
}
const goals = (B, got) => ['Win the battle', `Lose ${B.max} pieces or fewer`, `Finish within ${B.turns} turns`].map((t, i) => `<li><span class="pips"><s class="${got && got[i] ? 'y' : ''}"></s></span>${t}</li>`).join('');
// The war map climbs: Powder at the bottom, the Void at the top. Two battles to an era.
function warMap() {
  const P = Forge.p, step = 168, base = P.war ? 120 : 330, tall = 10*step+base+190, X = [.5,.27,.7,.33,.73,.3,.68,.28,.7,.5], y = i => tall-base-70-i*step, map = $('wmap'), wide = Math.min(W, 620); map.style.height = tall+'px';
  let h = ''; for (let e = 4; e >= 0; e--) { const p = Art.PAL[Lore.war[e*2].pal], top = e === 4 ? 0 : y(e*2+1)-step/2, end = e ? y(e*2)+step/2 : tall; h += `<div class="band" style="top:${top}px;height:${end-top}px;background:${p.sky};--sun:${p.sun};--dot:${p.shade}"><h3 class="pop">${Lore.eras[e]}</h3></div>`; }
  const pt = i => [X[i]*wide, y(i)], line = (a, b) => { let d = `M${pt(a)}`; for (let i = a+1; i <= b; i++) { const [x0, y0] = pt(i-1), [x1, y1] = pt(i); d += `C${x0} ${(y0+y1)/2} ${x1} ${(y0+y1)/2} ${x1} ${y1}`; } return d; };
  h += `<svg class="path" viewBox="0 0 ${wide} ${tall}" width="${wide}" height="${tall}" fill="none" stroke-linecap="round"><path d="${line(0, 9)}" stroke="#17121f" stroke-width="20"/><path d="${line(0, 9)}" stroke="#fff6e6" stroke-width="9" stroke-dasharray="1 19"/>${P.war ? `<path d="${line(0, Math.min(9, P.war))}" stroke="#ffd23a" stroke-width="10"/>` : ''}</svg>`;
  Lore.war.forEach((B, i) => { const on = i <= P.war; h += `<button class="node ${i === P.war ? 'next' : ''}" data-i="${i}" style="left:calc(50% + ${(X[i]-.5)*wide}px);top:${y(i)}px" ${on ? '' : 'disabled'} aria-label="Battle ${i+1}${on ? ', '+B.name : ', locked'}">${on ? '<canvas></canvas>' : ''}<b>${i+1}</b>${on ? `<span class="nm">${B.name}</span>` : ''}${i < P.war ? `<span class="pips">${[0,1,2].map(k => `<s class="${(P.stars[i] || 0) > k ? 'y' : ''}"></s>`).join('')}</span>` : ''}</button>`; });
  if (!P.war) h += `<p id="story" style="top:${tall-base+52}px">${Lore.opening}</p>`; map.innerHTML = h; $('scW').textContent = P.scrap;
  map.querySelectorAll('.node canvas').forEach(c => boss(c, +c.parentNode.dataset.i)); $('war').hidden = false; $('war').scrollTop = Math.max(0, y(Math.min(9, P.war))-H*(P.war ? .52 : .36));
}
const boss = (cv, i) => { const B = Lore.war[i]; Art.setPal(B.pal); Faceoff.portrait(gl, cv, { t: B.boss, c: -1, mk: Forge.code([B.mk-1, B.mk-1, B.mk-1, B.arms ? B.arms[B.boss] : 0]) }, Art.PAL[B.pal].b, H); Art.setPal(boardPal); };
let picked = 0;
function brief(i) { picked = i; const B = Lore.war[i]; $('brA').textContent = B.name; $('brE').textContent = `Battle ${i+1}, ${Lore.eras[B.era]}`; boss($('brP'), i); $('brB').textContent = B.before; { const E = War.BOSS[i], r = War.RULE[i]; $('brR').innerHTML = `<b>${r.name}</b>${r.text}`; $('brN').textContent = `Led by ${E.name}, the ${Rules.name[B.boss]}`; } $('brC').innerHTML = goals(B)+`<li><b class="sc">${Math.round(B.pay*(Forge.p.stars[i] ? .4 : 1))}</b> for winning. They carry ${Lore.eras[B.mk-1].toLowerCase()} weapons.</li>${B.arms ? `<li><b>New to face:</b> ${B.arms.map((w, t) => w ? Arsenal.TREE[t][w].name : '').filter(Boolean).join(', ')}</li>` : ''}`; show('brief'); }

// ---------- the Forge
let fp = 1, fs = 0, pick1 = '', busyForge = false, trying = false; // the piece, the tab, the chosen node. trying: the next level is on show but not paid for yet
let toMap = false; // the Forge returns to wherever it was opened from
function forge(fromMap) { toMap = fromMap === true; if (scr === 'title') Menu.leave(); scr = 'forge'; $('title').hidden = true; $('forge').hidden = false; busyForge = trying = false; pick1 = ''; smith(); }
// bars run from the untouched piece (a sliver) to the fully upgraded one (full)
const bar = (n, first, now, next, max, unit = '') => { const pc = v => max === first ? 100 : 12+Math.min(1, (v-first)/(max-first))*88, a = pc(now), b = pc(next), f = v => (v < 10 && v % 1 ? v.toFixed(1) : Math.round(v))+unit; return `<div class="stat">${n}<i><u style="width:${a}%"></u>${b > a+.4 ? `<u style="left:${a}%;width:${b-a}%"></u>` : ''}</i><span>${f(now) === f(next) ? f(now) : `${f(now)} <em>to ${f(next)}</em>`}</span></div>`; };
const TABS = ['Weapons', 'Trick', 'Armor', 'Items'], PART = [0, 2, 1, -1], home = () => fs === 0 ? 'w'+Forge.full(fp)[3] : fs === 1 ? 't'+Forge.full(fp)[5] : fs === 2 ? 'lv' : 'i'+(Forge.full(fp)[4] || 1);
const dots = (n, of) => `<span class="pips">${Array.from({ length: of }, (_, q) => `<s class="${n > q ? 'y' : ''}"></s>`).join('')}</span>`;
function nodeName(n) { const k = +n[1], T1 = Arsenal.TREE[fp]; return n[0] === 'w' ? T1[k].name : n[0] === 'f' ? T1[k].final[0] : n[0] === 't' ? Arsenal.TRICKS[fp][k][0] : Arsenal.ITEMS[k][0]; }
function twig(n) { // one node on the tree
  const own = Forge.owns(fp, n), use = own && Forge.uses(fp, n), need = Forge.needs(fp, n), v = Forge.withNode(fp, n), pic = n[0] === 't' ? svg((n === 't1' ? 'b' : 'a')+fp) : `<img alt="" src="${Showcase.thumb(gl, H, n[0] === 'i' ? -n[1] : fp, Forge.code(n[0] === 'f' ? v : [v[0], v[1], 0, v[3], 0, 0, 0]))}">`;
  return `<button class="twig ${use ? 'use' : own ? 'own' : 'shut'} ${Forge.ready(fp, n) ? 'up' : ''} k${n[0]}" data-n="${n}" aria-pressed="${pick1 === n}">${pic}<b>${nodeName(n)}</b>${own ? `<i>${use ? 'In use' : 'Unlocked'}</i>` : need ? '<i>Locked</i>' : `<i class="sc">${Forge.tag(fp, n)}</i>`}</button>`;
}
function smith() {
  const P = Forge.p, full = Forge.full(fp), part = PART[fs], base = Duel.KIT[fp], who = Lore.who[fp], mk = Forge.mark(fp); if (!pick1) pick1 = home(); const lvl = pick1 === 'lv', lv = full[part], more = lvl && lv < 4; trying = trying && more; $('scF').textContent = P.scrap;
  $('ftabs').innerHTML = [1,2,3,4,5,6].map(t => `<button data-t="${t}" aria-pressed="${t === fp}" aria-label="${Lore.who[t].name}, ${Lore.who[t].role}" class="${Forge.can(t) ? 'up' : ''}">${Art.icon(t, 1)}</button>`).join('');
  $('fname').firstChild.textContent = who.name; $('fname').lastChild.textContent = who.role; const some = [Forge.canPart(fp, 0) || ['w1','w2','f0','f1','f2'].some(n => Forge.ready(fp, n)), Forge.canPart(fp, 2) || Forge.ready(fp, 't1'), Forge.canPart(fp, 1), Forge.itemsReady()];
  $('fslots').innerHTML = TABS.map((t, i) => `<button data-i="${i}" aria-pressed="${i === fs}" class="${some[i] ? 'up' : ''}">${t}</button>`).join('');
  const trunk = fs < 3 ? `<button class="twig trunk ${Forge.canPart(fp, part) ? 'up' : ''}" data-n="lv" aria-pressed="${lvl}"><b>${['Gun', 'Trick', 'Armor'][fs]} level</b>${dots(lv, 4)}</button>` : '';
  $('ftree').className = 't'+fs; $('ftree').innerHTML = trunk+(fs === 0 ? ['w1','w0','w2','f1','f0','f2'] : fs === 1 ? ['t0','t1'] : fs === 3 ? [1,2,3,4,5,6,7,8].map(i => 'i'+i) : []).map(twig).join('');
  let title, text, extra = '', cost = 0;
  if (lvl) { const n = full.slice(); if (more) n[part]++; cost = Forge.cost(fp, part); const A = Forge.fit(base, full), B = Forge.fit(base, n), at = l => { const q = full.slice(); q[part] = l; return Forge.fit(base, q); }, Z = at(4), O = at(0), pel = A.pel || 1, alt = fs === 1 && full[5];
    title = Forge.name(fp, part, trying ? lv+1 : lv); if (fs === 0 && full[3]) title = `${Arsenal.TREE[fp][full[3]].name}, ${Lore.eras[trying ? lv+1 : lv].toLowerCase()} made`; text = more ? (trying ? '' : '<b>Next level:</b> ')+(alt ? Arsenal.TWIST[n[part]] || `${A.abil} is ready again sooner` : Forge.news(fp, part, n[part]) || `${A.abil} is ready again sooner`) : 'Fully upgraded.';
    extra = fs === 0 ? bar('Damage', O.dmg*pel, A.dmg*pel, B.dmg*pel, Z.dmg*pel)+bar('Rounds', O.mag, A.mag, B.mag, Z.mag)+bar('Reload', O.rel, A.rel, B.rel, Z.rel, 's')+bar('Shots/sec', 1/O.gap, 1/A.gap, 1/B.gap, 1/Z.gap) : fs === 2 ? bar('Health', O.hp, A.hp, B.hp, Z.hp) : bar('Recharge', O.cd, A.cd, B.cd, Z.cd, 's'); Showcase.set(fp, part, Forge.code(trying ? n : full)); }
  else { const k = +pick1[1], T1 = Arsenal.TREE[fp][k]; title = nodeName(pick1); cost = Forge.tag(fp, pick1); text = pick1[0] === 'w' ? T1.info : pick1[0] === 'f' ? `<b>${T1.name}, final form.</b> ${T1.final[1]}` : pick1[0] === 't' ? Arsenal.TRICKS[fp][k][1] : Arsenal.ITEMS[k][1]; if (pick1[0] === 'w') extra = `<div class="rate">${['Power', 'Reach', 'Speed'].map((q, i) => `<span>${q}${dots(T1.rate[i], 5)}</span>`).join('')}</div>`; if (fs === 3) extra = '<p class="fine">Buy an item once and any piece can carry it. One item each.</p>'; if (pick1[0] === 'i') Showcase.set(k, 3, 0); else Showcase.set(fp, fs === 1 ? 2 : 0, Forge.code(Forge.withNode(fp, pick1))); }
  $('fcard').innerHTML = `<div><h2>${trying ? '<small>Trying on</small>' : ''}${title}</h2><p>${text}</p></div>${extra}`;
  const own = !lvl && Forge.owns(fp, pick1), use = own && Forge.uses(fp, pick1), need = lvl ? '' : Forge.needs(fp, pick1), can = P.scrap >= cost, buy = $('fbuy'); $('fno').hidden = !trying; $('ftry').hidden = trying || fs === 2; buy.disabled = lvl ? !more || trying && !can : use && fs !== 3 || !own && (!!need || !can); buy.className = lvl ? trying && can ? 'go ok' : more && !trying ? 'go' : '' : own ? use ? '' : 'go' : 'go ok';
  buy.innerHTML = lvl ? !more ? 'Finished' : !trying ? `Upgrade <b class="sc">${cost}</b>` : can ? `OK <b class="sc">${cost}</b>` : `Need <b class="sc">${cost-P.scrap}</b> more` : own ? use ? fs === 3 ? 'Take it off' : 'In use' : fs === 3 ? `Give to the ${who.role.toLowerCase()}` : 'Use this' : need ? need : can ? `Unlock <b class="sc">${cost}</b>` : `Need <b class="sc">${cost-P.scrap}</b> more`;
  $('ftale').innerHTML = who.tale.slice(0, mk).map(t => `<p>${t}</p>`).reverse().join('')+(mk < 5 ? `<p style="opacity:.65">To open the next page, bring the gun, armor and trick to level ${mk}.</p>` : '');
}
const pop1 = t => { $('fpop').getAnimations().forEach(a => a.cancel()); $('fpop').textContent = t; $('fpop').animate([{ opacity: 0, transform: 'scale(2) rotate(-6deg)' }, { opacity: 1, transform: 'scale(1) rotate(-3deg)', offset: .14 }, { opacity: 1, transform: 'scale(1) rotate(-3deg)', offset: .85 }, { opacity: 0, transform: 'scale(1) rotate(-3deg)' }], 1700); };
$('ftabs').onclick = e => { const b = e.target.closest('button'); if (!b || busyForge) return; trying = false; fp = +b.dataset.t; pick1 = ''; Snd.on(); Snd.tap(); smith(); $('fpan').scrollTop = 0; };
$('fslots').onclick = e => { const b = e.target.closest('button'); if (!b || busyForge) return; trying = false; fs = +b.dataset.i; pick1 = ''; Snd.on(); Snd.tap(); smith(); };
$('ftree').onclick = e => { const b = e.target.closest('button'); if (!b || busyForge) return; trying = false; pick1 = b.dataset.n; Snd.on(); Snd.tap(); smith(); Showcase.nudge(); };
$('fno').onclick = () => { trying = false; smith(); Showcase.nudge(); };
$('fbuy').onclick = () => { // for a level, the first tap tries it on and OK pays. A node is already on show, so its button pays straight away
  if (busyForge) return; const hold = ms => { busyForge = true; setTimeout(() => busyForge = false, ms); }, lvl = pick1 === 'lv'; Snd.on();
  if (!lvl && Forge.owns(fp, pick1)) { if (pick1[0] === 'i' && Forge.uses(fp, pick1)) Forge.use(fp, 'i0'); else Forge.use(fp, pick1); Snd.ready(); buzz(12); smith(); Showcase.nudge(); return; }
  if (lvl && !trying) { trying = true; hold(300); Snd.ready(); buzz(10); smith(); Showcase.nudge(); return; }
  const r = lvl ? Forge.buy(fp, PART[fs]) : Forge.unlock(fp, pick1); if (!r) return; trying = false; hold(380); Snd.clang(); buzz([40, 50, 90]); const v = Forge.full(fp); smith(); if (pick1[0] === 'i') Showcase.hit(+pick1[1], 3, 0); else Showcase.hit(fp, lvl ? PART[fs] : fs === 1 ? 2 : 0, Forge.code(v));
  pop1(lvl ? fs === 0 && v[3] ? `${Lore.eras[v[0]]} made` : Forge.name(fp, PART[fs], v[PART[fs]]) : nodeName(pick1)); if (r === 'page') $('ftale').firstChild.animate([{ background: '#ffd23a' }, { background: 'transparent' }], 2500);
};
// Try anything in the Forge on a sparring partner, bought or not. Nothing here counts.
$('ftry').onclick = async () => {
  if (busyForge) return; busyForge = true; Snd.on(); grab(); const v = pick1 === 'lv' ? Forge.full(fp) : Forge.withNode(fp, pick1), look = Forge.code(v), id = ++game; Snd.cast({ t: fp, look }, { t: 3, look: 1 }); await wipe(true); if (id !== game) return;
  $('forge').hidden = true; G = { mode: 'bot', drill: true, war: -1, side: 1 }; paused = false; const st = Duel.begin({ sq: 27, map: 2, pal: Art.ERA_PALS[v[0]][0], bone: { t: fp, c: 1, stars: 0, mk: v[2]+1, look, parts: v }, inkp: { t: 3, c: -1, stars: 0, mk: 1, look: 111, parts: [0,0,0,0,0,0,0], tough: 2.4, title: 'Sparring partner' }, attacker: 1, ctrl: { 1: 'human', '-1': 'bot' }, level: 0, fx, freeze: .5, statues: [] });
  const foe = st.f[1]; foe.bot = { ...foe.bot, dmg: .2, duty: .35 }; foe.cd = 1e4; huds = [new Hud(st.f[0], false, false)]; $('huds').hidden = false; scr = 'duel'; size(); layout(); pzBtn(); drawDuel(0); await wipe(false); huds[0] && huds[0].text(nodeName(pick1 === 'lv' ? 'w'+v[3] : pick1), 'Pause to stop', 1300);
  await new Promise(r => fightDone = r); if (id !== game) return; await wipe(true); if (id !== game) return; undrill(); await wipe(false);
};
function undrill() { if (Duel.state) leave(); G = null; paused = false; $('pause').hidden = $('huds').hidden = true; scr = 'forge'; $('forge').hidden = false; busyForge = trying = false; size(); smith(); }

// ---------- duel screens and controls
const ICON = { dash: '<path d="M13 5l7 7-7 7M5 5l7 7-7 7"/>', aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>', reload: '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 3v5h-5"/>', a1: '<path d="M3 8h10l-3-4M21 16H11l3 4"/>', a2: '<path d="M6 20V8h9M11 3l5 5-5 5"/>', a3: '<path d="M2 12c4-6 16-6 20 0-4 6-16 6-20 0zM4 20L20 4"/>', a4: '<path d="M3 20V7h4v3h3V7h4v3h3V7h4v13zM3 15h18"/>', a5: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.500 3.500M15.500 15.500L19 19M19 5l-3.500 3.500M8.500 15.500L5 19"/>', a6: '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>', b1: '<path d="M12 2v11a4 4 0 1 1-8 0v-2l3 2M9 2h6"/>', b2: '<path d="M6 20c-4-9 0-17 6-17s10 8 6 17M4 20h4M16 20h4"/>', b3: '<path d="M4 7h2M4 12h2M4 17h2M10 7h2M10 12h2M10 17h2M16 4v16M16 4l4 4M16 20l4-4"/>', b4: '<path d="M7 21V11H5V6h3v2h2V6h4v2h2V6h3v5h-2v10zM12 2v2M18 14h4"/>', b5: '<path d="M4 5l7 7-7 7zM13 5l7 7-7 7z"/>', b6: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>' };
const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="#17121f" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
let touchy = APP || matchMedia('(pointer:coarse)').matches;
// Which kind of player holds each half: thumbs, a mouse, keys alone, or a gamepad. Mice get no aim help.
const AID = { touch: 1, mouse: 0, keys: 2, pad: 1 }, trig = h => h.kind === 'touch' ? opt.auto : h.kind === 'mouse' ? opt.autopc : 1;
const word = t => touchy || !t ? t : t.replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click');
function setInput(t) { touchy = t; app.classList.toggle('pc', !t); document.querySelectorAll('[data-opt="auto"],[data-opt="autopc"]').forEach(e => e.dataset.opt = t ? 'auto' : 'autopc'); refresh(); size(); }
class Hud {
  constructor(f, flip, half, kind = touchy ? 'touch' : 'mouse') {
    this.kind = kind; this.f = f; this.flip = flip; this.half = half; const e = this.el = document.createElement('div'); e.className = 'hud'+(half ? ' half' : '')+(kind === 'touch' ? '' : ' mouse');
    e.innerHTML = `<div class="pain"></div><div class="foe"><span></span><div class="bar"><i></i></div></div><div class="x"><i></i><i></i><i></i><i></i><svg viewBox="0 0 40 40" stroke="#fff6e6" stroke-width="4" stroke-linecap="round"><path d="M6 6l8 8M34 6l-8 8M6 34l8-8M34 34l-8-8"/></svg></div><div class="num"></div><div class="from"><i></i></div><div class="msg pop"></div><div class="tip"><span></span></div><div class="stick"><i></i></div>
      <div class="btn fire" data-k="fire"><b class="am"></b></div><div class="btn dash" data-k="dash">${svg('dash')}<b class="cd dcd"></b></div><div class="btn abil" data-k="abil">${svg((f.alt ? 'b' : 'a')+f.t)}<b class="cd"></b></div><div class="btn aim" data-k="aim">${svg('aim')}</div><div class="btn reload" data-k="reload">${svg('reload')}<b class="am"></b></div><div class="me"><b></b><div class="bar"><i></i></div></div>`;
    const q = s => e.querySelector(s); this.q = { pain: q('.pain'), foe: q('.foe .bar i'), x: q('.x'), mk: q('.x svg'), num: q('.num'), from: q('.from'), msg: q('.msg'), tip: q('.tip'), tipS: q('.tip span'), stick: q('.stick'), nub: q('.stick i'), hp: q('.me b'), bar: q('.me .bar i'), am: e.querySelectorAll('.am'), cd: q('.abil .cd'), dcd: q('.dcd') }; q('.foe span').textContent = f.foe.title || `${ARMY[f.foe.c]} ${name(f.foe.t)}`;
    this.b = {}; e.querySelectorAll('.btn').forEach(b => this.b[b.dataset.k] = { el: b }); this.ptr = new Map(); this.was = {}; if (kind !== 'touch') { const K = kind === 'keys' ? { dash: 'Enter', abil: 'R Shift', reload: '/' } : { dash: 'Space', abil: 'E', reload: 'R' }; for (const k in K) this.b[k].el.dataset.key = K[k]; } $('huds').append(e);
  }
  place(x, y, w, h) {
    Object.assign(this, { x, y, w, h }); this.el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;${this.flip ? 'transform:rotate(180deg)' : ''}`; const s = this.s = Math.min(w, h) < 380 && !this.half ? .94 : this.half ? .84 : 1.04, b0 = this.half ? 34 : 40;
    this.f.aid = AID[this.kind]; this.f.trig = trig(this); this.el.classList.toggle('auto', this.kind !== 'touch' || !!opt.auto); // the gun fires itself, so its button goes and the rest move under the thumb
    const P = trig(this) ? { fire: [82, 112, 0], dash: [74, 106, 43], abil: [172, 84, 38], reload: [60, 206, 31], aim: [146, 180, 28] } : { fire: [82, 112, 45], dash: [52, 210, 32], abil: [182, 84, 35], aim: [160, 172, 27], reload: [128, 236, 21] }; for (const k in P) { const [a, b, r] = P[k], o = this.b[k]; o.cx = w-a*s-(w > h ? 26 : 0); o.cy = h-(b+b0-30)*s; o.r = r*s; Object.assign(o.el.style, { left: o.cx+'px', top: o.cy+'px', width: r*2*s+'px', height: r*2*s+'px' }); }
    this.home = [(w > h ? 118 : 88)*s, h-(130+b0-30)*s]; this.stick(this.home, 0, 0);
  }
  stick(p, dx, dy) { this.q.stick.style.left = p[0]+'px'; this.q.stick.style.top = p[1]+'px'; this.q.nub.style.transform = `translate(${dx}px,${dy}px)`; }
  has(x, y) { return x >= this.x && x < this.x+this.w && y >= this.y && y < this.y+this.h; }
  to(x, y) { x -= this.x; y -= this.y; return this.flip ? [this.w-x, this.h-y] : [x, y]; }
  down(id, x, y) {
    const i = this.f.in; let hit = null; for (const k in this.b) { if (k === 'fire' && trig(this)) continue; const o = this.b[k]; if (Math.hypot(x-o.cx, y-o.cy) < o.r+7) { hit = k; break; } }
    if (hit) { this.b[hit].el.classList.add('dn'); buzz(6); if (hit === 'fire') i.fire = true; else if (hit === 'aim') i.aim = !i.aim; else i[hit] = true; this.ptr.set(id, { k: hit, x, y }); return; }
    if (x < this.w*.44 && ![...this.ptr.values()].some(p => p.k === 'stick')) { const o = [clamp(x, 60, this.w), clamp(y, 60, this.h-50)]; this.ptr.set(id, { k: 'stick', o }); this.stick(o, 0, 0); } else this.ptr.set(id, { k: 'look', x, y });
  }
  move(id, x, y) {
    const p = this.ptr.get(id); if (!p) return; const i = this.f.in;
    if (p.k === 'stick') { let dx = x-p.o[0], dy = y-p.o[1]; const l = Math.hypot(dx, dy), m = 50*this.s; if (l > m*1.5) { p.o[0] += dx/l*(l-m*1.5); p.o[1] += dy/l*(l-m*1.5); } const k = l > m ? m/l : 1; dx *= k; dy *= k; const dead = l < 6 ? 0 : 1; i.mx = dx/m*dead; i.my = dy/m*dead; this.stick(p.o, dx, dy); return; }
    const dx = x-p.x, dy = y-p.y; p.x = x; p.y = y; const f = this.f, g = .0068*opt.sens*(this.half ? 1.2 : 1)*(1-f.zoom*(f.k.scope > .5 ? .66 : .35))*(f.sticky || 1)*(1+Math.min(.7, Math.hypot(dx, dy)/45)); i.dy -= dx*g; i.dp -= dy*g*.8;
  }
  up(id) { const p = this.ptr.get(id); if (!p) return; this.ptr.delete(id); if (p.k === 'stick') { this.f.in.mx = this.f.in.my = 0; this.stick(this.home, 0, 0); } else if (p.k !== 'look') { if (p.k !== 'aim' || !this.f.in.aim) this.b[p.k].el.classList.remove('dn'); if (p.k === 'fire') this.f.in.fire = false; } }
  text(a, b, ms = 900) { this.q.msg.textContent = a; this.q.msg.animate([{ opacity: 1, transform: 'scale(1.35) rotate(-4deg)' }, { opacity: 1, transform: 'scale(1) rotate(-3deg)', offset: .15 }, { opacity: 1, offset: .8, transform: 'scale(1) rotate(-3deg)' }, { opacity: 0, transform: 'scale(1) rotate(-3deg)' }], ms); if (b) { this.q.tipS.textContent = b; this.q.tip.animate([{ opacity: 1 }, { opacity: 1, offset: .85 }, { opacity: 0 }], ms+900); } }
  tick() {
    const f = this.f, w = this.was, q = this.q, set = (k, v, fn) => { if (w[k] !== v) { w[k] = v; fn(v); } };
    set('hp', Math.ceil(f.hp), v => { q.hp.textContent = v; q.bar.style.transform = `scaleX(${v/f.max})`; }); set('foe', Math.ceil(f.foe.hp), v => q.foe.style.transform = `scaleX(${v/f.foe.max})`); set('am', f.rel > 0 ? '...' : f.mag, v => q.am.forEach(a => a.textContent = v)); set('dcd', Math.ceil(f.rushCd), v => { q.dcd.textContent = v; q.dcd.style.display = v ? '' : 'none'; }); set('cd', Math.ceil(f.cd), v => { q.cd.textContent = v; q.cd.style.display = v ? '' : 'none'; });
    set('g', Math.round(5+f.k.spread*90*(1-f.zoom*.5)+f.recoil*2), v => q.x.style.setProperty('--g', v+'px')); set('on', !!f.auto, v => q.x.classList.toggle('on', v)); set('aim', f.in.aim, v => this.b.aim.el.classList.toggle('dn', v));
  }
}
function layout() { const two = huds.length > 1; if (!two) huds[0].place(0, 0, W, H); else if (H > W) { huds[0].place(0, H/2, W, H/2); huds[1].place(0, 0, W, H/2); } else { huds[0].place(0, 0, W/2, H); huds[1].place(W/2, 0, W/2, H); } }
const hudOf = f => huds.find(h => h.f === f);
function fx(k, f, d) {
  const h = f && hudOf(f), me = huds[0] && huds[0].f, far = f && !h ? clamp(1.1-f.pos.distanceTo(me.pos)/34, .25, 1)*.7 : 1;
  if (k === 'shot') { Snd.shot(f.t, far, f.code); if (h) { Duel.shake(f.c, f.k.kick*14); buzz(f.k.dmg > 30 || f.k.pel ? 22 : 7); } }
  else if (k === 'hit' && h) { Snd.hit(d.head, huds.length < 2 && f.foe.t); h.q.mk.animate([{ opacity: 1, transform: `scale(${d.head ? 1.5 : 1.1})` }, { opacity: 0, transform: 'scale(.8)' }], 220); h.q.num.textContent = d.amt; h.q.num.style.color = d.head ? '#ffd23a' : ''; h.q.num.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-34px)' }], 520); }
  else if (k === 'hurt' && h) { Snd.hurt(f.t); buzz(28); Duel.shake(f.c, 1); h.q.pain.animate([{ opacity: .8 }, { opacity: 0 }], 320); if (d.from) { h.q.from.style.transform = `rotate(${-Duel.yawTo(f, d.from)}rad)`; h.q.from.animate([{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }], 900); } }
  else if (k === 'step') { if (h) Snd.step(); } else if (k === 'spare') { Snd.heal(); if (h) h.text('Spare heart', '', 1000); } else if (k === 'pet') Snd.pet(far); else if (k === 'zap') Snd.zap(far); else if (k === 'bounce') Snd.clink(clamp(1-me.pos.distanceTo(d.p)/26, .15, .7)); else if (k === 'pin') { if (h) Snd.pin(d.n); }
  else if (k === 'boom') { Snd.boom((me ? clamp(1.35-me.pos.distanceTo(d.p)/26, .3, 1) : 1)*(d.small ? .55 : 1)); huds.forEach(x => Duel.shake(x.f.c, clamp(1.6-x.f.pos.distanceTo(d.p)/9, 0, 1.4))); }
  else if (k === 'slam') Snd.boom(far*.7); else if (k === 'dash' || k === 'reload' || k === 'ready') { if (h) Snd[k](); } else if (k === 'abil') { Snd.abil(f.t, far, f.alt); if (h) buzz(18); } else if (k === 'heal') { Snd.heal(); if (h) h.text('+35', '', 700); else huds[0].text('Ink pot taken', '', 700); }
  else if (k === 'crown') { Snd.crown(); if (h) h.text('The crown holds', '', 1200); } else if (k === 'block') Snd.block(); else if (k === 'pot') { Snd.pot(); huds.forEach(x => x.text('Health!', 'It spawned in the middle', 900)); } else if (k === 'tide') { Snd.tide(); huds.forEach(x => x.text('Ink is rising', 'Stay near the middle', 1200)); }
  else if (k === 'kill') { buzz([40, 60, 90]); (h ? Snd.kill : Snd.fall)(f.t, f.foe.t); huds.forEach(x => { x.el.classList.add('done'); for (const n of ['stick', 'x']) x.q[n].style.display = 'none'; for (const b in x.b) x.b[b].el.style.display = 'none'; x.text(x.f === f ? `${cap(name(f.t))} lives` : 'Shattered', '', 3000); }); }
}
let freshDuel = store.get('taught', 0);
async function fight(m, p, d) {
  const id = game, net = G.mode === 'net', never = new Promise(() => {});
  const sq = m.cap, c = Math.sign(p), two = G.mode === 'two', stars = G.stars, info = (v, s) => { const t = Math.abs(v), c = Math.sign(v), L = v ? G.load[c] : null; if (!v) return { t: 0 }; return { t, c, tough: tough(s), sharp: G.war === 5 && t === 5 ? 1.6 : 0, green: G.war === 0 && c < 0, title: isBoss(s) ? War.BOSS[G.war].name : '', stars: stars[s], worn: G.worn[s], hp: life(s), max: full1(s), look: L ? L.look[t] : 1, mk: L ? L.mk[t] : 1, parts: L ? L.parts[t] : null }; }, pool = Art.ERA_PALS[G.era], A = info(p, m.from), B = info(d, sq), low = two ? 1 : G.side, mine = A.c === low ? A : B, foe = mine === A ? B : A, f = sq & 7, r = sq >> 3;
  const pan = (x, cls) => { const w = Art.digits(x.look)[3], k = w ? Arsenal.TREE[x.t][w] : Duel.KIT[x.t]; return `<div class="${cls}"><h2 class="pop">${x.title ? x.title : x.c === low || two ? Lore.who[x.t].role : cap(Rules.name[x.t])}</h2><p>${k.info}</p><em class="hpv"><i style="width:${x.hp/x.max*100}%;background:${tint(x.hp/x.max)}"></i><b>${x.hp} of ${x.max} health</b></em><em>${x === A ? 'Attacking</em><em class="up">'+(x.green ? 'Hits 20% harder, but starts reloading' : 'Shoots first, hits 20% harder') : 'Defending '+Rules.sq(sq)+', caught reloading'}</em><em>${Forge.gun(x.t, x.look)}</em>${x.stars ? ` <em>${x.stars} ${x.stars > 1 ? 'rings' : 'ring'}, +${x.stars*10}</em>` : ''}</div>`; };
  Snd.cast(A, B); await wipe(true); if (id !== game) return never; const vs = $('vs'); vs.innerHTML = pan(foe, 'f'+(two && H > W ? ' turn' : ''))+pan(mine, 'm')+`<svg class="rip" viewBox="0 0 400 40" preserveAspectRatio="none"><path d="M0 14L34 24 62 8 104 27 140 10 178 25 214 9 252 26 290 9 330 25 362 10 400 22V32L364 21 332 36 292 20 254 37 216 20 180 36 142 21 106 38 64 19 36 35 0 25z"/></svg><b class="vsb pop">VS</b>`; setTimeout(() => { if (!vs.hidden) { Snd.boom(.55); Snd.block(); buzz([50, 30, 30]); } }, 560); vs.hidden = false; $('bui').hidden = true; Faceoff.set(foe, mine); Faceoff.render(gl, W, H, 0, two && H > W); Snd.sting(); await wipe(false); if (id !== game) return never;
  const scene = G.war >= 0 ? Stage.arena(G.war) : null; const st = Duel.begin({ place: scene, sq, map: (f+2*r) % 4, pal: G.war >= 0 ? Lore.war[G.war].pal : pool[(f*3+r+1) % pool.length], box: G.st.box, bone: A.c > 0 ? A : B, inkp: A.c < 0 ? A : B, attacker: c, ctrl: { 1: two || G.side > 0 ? 'human' : 'bot', '-1': two || G.side < 0 ? 'human' : 'bot' }, level: G.war >= 0 ? Lore.war[G.war].bot : G.level, fx, freeze: 1.1, net: net ? { me: G.side, died: c => online.died(c) } : null, statues: Array.from(G.st.b).map((v, s) => ({ ...info(v, s), mk: G.load[Math.sign(v) || 1].look[Math.abs(v)] || 1, sq: s })).filter(x => x.t && x.sq !== m.from && x.sq !== m.cap) });
  huds = two ? [new Hud(st.f[0], false, true), new Hud(st.f[1], touchy && H > W, true, touchy ? 'touch' : 'keys')] : [new Hud(st.f.find(x => x.c === G.side), false, false)]; $('huds').hidden = true; layout(); drawDuel(0); Faceoff.render(gl, W, H, 0, two && H > W); // first draw behind the splash, so shaders are ready
  const t0 = clock; await new Promise(r => { const go = () => { vs.removeEventListener('pointerdown', early); r(); }, early = () => { grab(); if (clock-t0 > .5) go(); }; vs.addEventListener('pointerdown', early); setTimeout(go, 2300); }); if (id !== game) return never;
  if (net) { Net.set({ rd: G.gid+G.n, r: null, d: null }); online.bar(`Waiting for ${online.name()}`); while (!Net.friend || Net.friend.away || Net.friend.p.rd !== G.gid+G.n) { await wait(40); if (id !== game) return never; if (c !== G.side && Net.friend && !Net.friend.away && !Net.friend.p.mv) { undo(); return never; } } online.bar(''); online.heard = performance.now(); }
  await wipe(true); if (id !== game) return never; vs.hidden = true; $('bui').hidden = true; $('huds').hidden = false; scr = 'duel'; size(); if (!two) pzBtn(); st.freeze = 1.1; await wipe(false);
  Snd.bell(); huds.forEach(h => h.text(h.f.attacker ? 'Attack!' : h.f.foe.green ? 'Fight!' : 'Ambushed!', freshDuel || !touchy ? h.f.attacker || h.f.foe.green ? 'They are still reloading' : 'Dodge while you reload' : 'Left thumb moves, right thumb aims', 1300)); if (!freshDuel) { freshDuel = 1; store.set('taught', 1); }
  const win = await new Promise(r => fightDone = r); if (win === null) return never; { const w = st.winner, h = net && Net.host ? Net.data.r : net ? Net.friend && Net.friend.p.r : null; G.left = h && h.n === G.n && Number.isInteger(h.h) ? clamp(h.h, 0, 99) : online.hurt(w); } await wipe(true); if (id !== game) return never; leave(); scr = 'board'; $('bui').hidden = false; fit(); await wipe(false); return win;
}
let fightDone = null;
function pzBtn() { const b = document.createElement('button'); b.className = 'pz'; b.setAttribute('aria-label', 'Pause'); b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" stroke="#17121f" stroke-width="5" stroke-linecap="round"><path d="M7 5v14M17 5v14"/></svg>'; b.onclick = () => pause(true); huds[0].el.append(b); }
function leave() { $('grab').hidden = true; Duel.end(); huds.forEach(h => h.el.remove()); huds = []; Art.setPal(boardPal); Art.fogR.value.set(60, 320); drop(); }
const tint = k => k > .6 ? '#35c46a' : k > .3 ? '#ffc21f' : '#ff3b30';
const drawDuel = dt => Duel.render(gl, huds.map(h => ({ f: h.f, x: h.x, y: H-h.y-h.h, w: h.w, h: h.h, flip: h.flip })), W, H, PR, dt);

// ---------- pointer, mouse and keyboard
const keys = {}, drag = new Map(); let tap0 = null;
app.addEventListener('pointerdown', e => {
  Snd.on(); const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen'; if (isTouch !== touchy && !huds.length && !APP) setInput(isTouch);
  if (scr === 'title' && !e.target.closest('button,input,.veil,#war')) { const [x, y] = local(e), b = Logo.box(W, H); if (x < b[0]+b[2] && y < b[1]+b[3]+topPad && Logo.bang()) { Snd.shot(2, 1, 1); buzz(30); } }
  if (intro) { if (intro.t > .4 && intro.t < 5.4) intro.t = intro.t < 2.6 ? 2.59 : 5.39; return; } if (e.target.closest('button,input,.veil,.scr,#vs')) return; const [x, y] = local(e);
  if (scr === 'duel' && !paused) { const h = huds.find(h => h.kind === 'touch' && h.has(x, y)); if (h) { e.preventDefault(); drag.set(e.pointerId, h); h.down(e.pointerId, ...h.to(x, y)); } }
  else if (scr === 'board' && !paused) { if (e.button === 2) { if (sel >= 0 && !busy) { sel = -1; opts = []; drawMarks(); } return; } tap0 = { x, y, id: e.pointerId, off: eye.k > .6 ? eye.off : view.off, tip: eye.pitch, far: 0 }; } });
addEventListener('pointermove', e => {
  const [x, y] = local(e); if (scr === 'duel') { const h = drag.get(e.pointerId); if (h && !paused) h.move(e.pointerId, ...h.to(x, y)); return; }
  if (scr === 'title' || scr === 'forge') { if (e.buttons || e.pointerType === 'touch') (scr === 'title' ? Menu : Showcase).look(e.movementX || 0); }
  else if (tap0 && tap0.id === e.pointerId) { const dx = x-tap0.x; tap0.far = Math.max(tap0.far, Math.hypot(dx, y-tap0.y)); if (tap0.far > 14) if (eye.k > .6) { eye.off = tap0.off+dx*.0058*opt.sens; eye.pitch = clamp(tap0.tip+(y-tap0.y)*.004*opt.sens, -.75, .6); } else view.off = clamp(tap0.off-dx*.006*(view.wr ? -1 : 1), -.9, .9); }
  else if (e.pointerType === 'mouse' && scr === 'board') point(e, x, y); });
const lift = e => { const h = drag.get(e.pointerId); if (h) { h.up(e.pointerId); drag.delete(e.pointerId); } if (tap0 && tap0.id === e.pointerId) { const t = tap0; tap0 = null; if (e.type === 'pointerup' && t.far <= 14 && scr === 'board') tap(t.x, t.y); } };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('contextmenu', e => e.preventDefault()); app.addEventListener('touchmove', e => { if (!e.target.closest('.veil,.scr,input')) e.preventDefault(); }, { passive: false });
// ---------- mouse, keys and gamepads
// The mouse is captured during a duel so it can turn for ever. Where a browser won't allow that, the pointer
// still aims, and resting it on the edge of the window keeps turning.
const mouse = { x: 0, y: 0, loose: false, held: false, let: 0 }, locked = () => !!document.pointerLockElement, mine = () => huds.find(h => h.kind === 'mouse');
function grab() { if (touchy || locked() || !app.requestPointerLock) return; try { const p = app.requestPointerLock(); if (p && p.catch) p.catch(() => { if (!mouse.held) mouse.loose = true; }); } catch { mouse.loose = true; } }
function drop() { mouse.let = performance.now(); if (locked()) document.exitPointerLock(); }
document.addEventListener('pointerlockerror', () => { if (!mouse.held) mouse.loose = true; });
document.addEventListener('pointerlockchange', () => { if (locked()) { mouse.held = true; mouse.loose = false; if (scr !== 'duel' && $('vs').hidden && $('huds').hidden && !busyForge) drop(); return; } const h = mine(); if (h) h.f.in.fire = h.f.in.aim = false; if (performance.now()-mouse.let > 400 && scr === 'duel' && !paused && !(Duel.state && Duel.state.over)) { mouse.esc = performance.now(); pause(true); } });
addEventListener('mousemove', e => { [mouse.x, mouse.y] = local(e); const h = scr === 'duel' && !paused && mine(); if (!h) return; const f = h.f, g = .0022*opt.sens*(1-f.zoom*(f.k.scope > .5 ? .66 : .45)), lim = 260; f.in.dy -= clamp(e.movementX || 0, -lim, lim)*g; f.in.dp -= clamp(e.movementY || 0, -lim, lim)*g; lastPad = 0; });
app.addEventListener('mousedown', e => { const h = scr === 'duel' && !paused && mine(); if (!h || e.target.closest('button,.veil')) return; e.preventDefault(); if (!locked() && !mouse.loose) { grab(); return; } if (e.button === 2) h.f.in.aim = true; else if (e.button === 0) h.f.in.fire = true; });
addEventListener('mouseup', e => { const h = mine(); if (!h) return; if (e.button === 2) h.f.in.aim = false; else if (e.button === 0) h.f.in.fire = false; });
const typing = e => e.target.closest && e.target.closest('input:not([type=range]),textarea');
addEventListener('keydown', e => {
  if (typing(e)) return; if (!e.repeat) keys[e.code] = true; if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code;
  if (/^Arrow|^Space$|^Slash$/.test(c) && (scr === 'duel' || scr === 'board' || !$('vs').hidden) && !document.querySelector('.veil:not([hidden])')) e.preventDefault(); if (e.repeat) return;
  if (c === 'Escape') { if (performance.now()-(mouse.esc || 0) > 300) { const was = paused; back(); if (was && !paused) grab(); } return; }
  if (c === 'KeyF') { screenFull(); return; }
  if (!$('vs').hidden) { if (c === 'Space' || c === 'Enter') $('vs').dispatchEvent(new Event('pointerdown')); return; }
  if (scr === 'duel') { if (c === 'KeyP') { pause(!paused); if (!paused) grab(); return; } if (paused) return; const a = mine(), b = huds.find(h => h.kind === 'keys'); if (a) { const i = a.f.in; if (c === 'Space') i.dash = true; if (c === 'KeyR') i.reload = true; if (c === 'KeyE' || c === 'ShiftLeft' || c === 'KeyQ') i.abil = true; } if (b) { const i = b.f.in; if (c === 'Enter' || c === 'NumpadEnter') i.dash = true; if (c === 'Slash') i.reload = true; if (c === 'ShiftRight') i.abil = true; } return; }
  if (scr === 'board' && !paused) { if (intro) { if (c === 'Space' || c === 'Enter') { if (intro.t < 5.4) intro.t = intro.t < 2.6 ? 2.59 : 5.39; } return; } if (c === 'Space' && busy) hurry = 5; if (c === 'KeyV' && !$('eyeRow').hidden) $('eyeMap').onclick(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const h of huds) if (h.kind !== 'touch') { h.f.in.fire = h.f.in.aim = false; h.f.in.mx = h.f.in.my = 0; } });
const screenFull = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else { const p = document.documentElement.requestFullscreen(); p && p.catch && p.catch(() => {}); } } catch { /* not allowed here */ } };
let lastPad = 0; const padWas = [];
const pads = () => { try { return [...navigator.getGamepads()].filter(p => p && p.connected && p.mapping === 'standard'); } catch { return []; } };
function poll(dt) { // once a frame in a duel: turn whatever is held down into movement
  const P = touchy ? [] : pads(), a = mine(), b = huds.find(h => h.kind === 'keys'), k = (...c) => c.some(x => keys[x]) ? 1 : 0;
  if (a) { const i = a.f.in, solo = !b; i.mx = k('KeyD', solo && 'ArrowRight')-k('KeyA', solo && 'ArrowLeft'); i.my = k('KeyS', solo && 'ArrowDown')-k('KeyW', solo && 'ArrowUp'); if (i.mx && i.my) { i.mx *= .707; i.my *= .707; }
    if (mouse.loose && !locked()) { const e = v => v > .9 ? (v-.9)*10 : v < .1 ? (v-.1)*10 : 0; i.dy -= clamp(e(mouse.x/a.w), -1, 1)*2.6*opt.sens*dt; }
    const show = !locked() && !mouse.loose && !lastPad; if ($('grab').hidden === show) { $('grab').hidden = !show; $('grab').style.left = b ? '25%' : '50%'; } }
  if (b) { const i = b.f.in; i.mx = k('Period')-k('Comma'); i.my = k('ArrowDown')-k('ArrowUp'); i.dy += (k('ArrowLeft')-k('ArrowRight'))*2.7*opt.sens*dt; }
  const seats = b ? P.length > 1 ? [a, b] : [b] : [a]; seats.forEach((h, n) => { const p = P[n]; if (!p || !h) return; const i = h.f.in, was = padWas[n] || [], now = p.buttons.map(q => q.pressed || q.value > .4), hit = q => now[q] && !was[q], dz = (x, y) => { const l = Math.hypot(x, y); if (l < .16) return [0, 0]; const m = Math.min(1, (l-.16)/.8)/l; return [x*m, y*m]; }, [mx, my] = dz(p.axes[0], p.axes[1]), [lx, ly] = dz(p.axes[2], p.axes[3]);
    if (now.some(q => q) || mx || my || lx || ly) { if (!lastPad) lastPad = 1; h.pad = 1; } if (h.pad && (lastPad || b)) h.f.aid = 1; if (mx || my) { i.mx = mx; i.my = my; } const s = (1-h.f.zoom*.55)*opt.sens*dt*(h.f.sticky || 1); i.dy -= lx*Math.abs(lx)*3.6*s; i.dp -= ly*Math.abs(ly)*2.4*s;
    if (now[7] !== !!was[7]) i.fire = now[7]; if (now[6] !== !!was[6]) i.aim = now[6]; if (hit(0) || hit(1)) i.dash = true; if (hit(2)) i.reload = true; if (hit(4) || hit(5) || hit(3)) i.abil = true; if (hit(9)) pause(true); padWas[n] = now; });
  if (a && !lastPad) a.f.aid = 0;
}
// Hovering over the board shows what a click would pick.
const hov = new T.Mesh(plate, flatM('#fff6e6', .55)); hov.visible = false; hov.position.y = .011; bs.add(hov);
function point(e, x, y) {
  let q = -1; if (!busy && !paused && G && !intro && eye.k < .3 && e.target === gl.domElement && (choosing || human(G.st.turn))) { const p = pick(x, y), b = G.st.b, c = choosing ? G.side : G.st.turn, to = sq => sel >= 0 && opts.some(m => m.to === sq); q = p.near >= 0 && (b[p.near]*c > 0 || to(p.near)) ? p.near : p.sq >= 0 && (b[p.sq]*c > 0 || to(p.sq)) ? p.sq : -1; }
  hov.visible = q >= 0; if (q >= 0) { hov.position.x = at(q)[0]; hov.position.z = at(q)[1]; } gl.domElement.style.cursor = q >= 0 ? 'pointer' : '';
}
function pause(on) { if (on && G && G.mode === 'net') { $('pzNote').textContent = 'The game keeps going while this is open. If you quit, you can rejoin from Play online.'; $('pause').hidden = false; for (const h of huds) for (const id of [...h.ptr.keys()]) h.up(id); drag.clear(); drop(); return; } if (on && scr !== 'duel' && scr !== 'board') return; paused = on; $('pause').hidden = !on; $('pzQuit').textContent = G && G.drill ? 'Back to the Forge' : 'Quit to title'; $('pzNote').textContent = G && G.drill ? 'This is only practice. Nothing here counts.' : scr === 'duel' ? 'Quitting mid-duel saves the board from just before this capture.' : 'Your board is saved in this browser.'; if (on) { drop(); for (const h of huds) for (const id of [...h.ptr.keys()]) h.up(id); drag.clear(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden && scr === 'duel' && G.mode !== 'net') pause(true); });
function full() { if (APP || !touchy || document.fullscreenElement) return; try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); p && p.catch(() => {}); } catch {} }

// ---------- menus
function refresh() { document.querySelectorAll('[data-hint]').forEach(h => { const solo = h.closest('#solo'); h.textContent = (opt.quick ? 'Smash: real chess with check and checkmate. No duels, every capture is a finishing move.' : 'Duels: every capture is a shootout, and either side can win it.')+(solo && opt.eye ? ' You play from one piece\'s eyes. If it falls, you lose.' : ''); }); document.querySelectorAll('[data-pc]').forEach(e => e.hidden = touchy); document.querySelectorAll('[data-touch]').forEach(e => e.hidden = !touchy); $('scT').textContent = Forge.p.scrap; $('resume').hidden = !store.get('game', null); const seg = (el, v) => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v)); seg($('segLevel'), opt.level); document.querySelectorAll('[data-opt]').forEach(s => seg(s, +opt[s.dataset.opt])); $('sens').value = opt.sens; }
const pickSeg = (el, key0) => el.addEventListener('click', e => { const key = el.dataset.opt || key0, b = e.target.closest('button'); if (!b) return; opt[key] = +b.dataset.v; saveOpt(); refresh(); Snd.on(); Snd.tap(); if (key === 'side') size(); if (key.startsWith('auto') && huds.length) { huds.forEach(h => h.f.in.fire = false); layout(); } });
pickSeg($('segLevel'), 'level'); document.querySelectorAll('[data-opt]').forEach(s => pickSeg(s, s.dataset.opt)); $('sens').addEventListener('input', e => { opt.sens = +e.target.value; saveOpt(); });
$('kits').innerHTML = Duel.KIT.slice(1).map((k, i) => `<div>${Art.icon(i+1, 1)}<span><b>${cap(Rules.name[i+1])}</b>, ${k.hp} health. ${k.gun} and ${k.abil}. ${k.info}.</span></div>`).join('');
const show = id => { $(id).hidden = false; $(id).firstElementChild.scrollTop = 0; }; document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('.veil').hidden = true);
$('openHow').onclick = $('pzHow').onclick = () => show('how'); $('openSet').onclick = $('pzSet').onclick = () => show('set'); $('playBot').onclick = () => show('solo'); $('soloGo').onclick = () => start('bot'); $('playTwo').onclick = () => show('duo'); $('duoGo').onclick = () => start('two'); $('resume').onclick = () => { const g = store.get('game', null); if (g) start(g.mode, g); };
$('fullBtn').onclick = screenFull; $('menuBtn').onclick = () => pause(true); $('pzGo').onclick = () => { pause(false); grab(); }; $('ovGo').onclick = () => G.mode === 'net' ? online.again() : start(G.mode, null, null, G.war); const quit = () => { game++; if (G && G.drill) { fightDone = null; undrill(); return; } if (G && G.mode === 'net') { Net.leave(); online.bar(''); } if (scr === 'duel') fightDone && fightDone(null); fightDone = null; if (Duel.state) leave(); paused = false; busy = false; $('pause').hidden = $('over').hidden = $('promo').hidden = $('vs').hidden = $('bui').hidden = true; title(); }; $('pzQuit').onclick = $('ovQuit').onclick = quit;
let topPad = 0; const pad = () => { topPad = parseFloat(getComputedStyle(app).getPropertyValue('--st')) || 0; const d = document.createElement('i'); d.style.cssText = 'position:absolute;height:var(--st)'; app.append(d); topPad = d.offsetHeight; d.remove(); }; pad(); addEventListener('resize', pad);
function title() { scr = 'title'; cine = null; eye.k = 0; if (arm) arm.visible = false; bcam.near = .5; intro = null; $('intro').hidden = true; $('over').hidden = true; $('title').hidden = false; $('forge').hidden = true; dress(0); Menu.muster(Forge.looks()); $('bui').classList.remove('flip'); view.wr = 0; G = null; refresh(); size(); Menu.enter(0); Logo.enter(); }
Menu.oncut = () => { if (scr === 'title') $('cut').animate([{ transform: 'translateX(-130%) skewX(-14deg)' }, { transform: 'translateX(0) skewX(-14deg)', offset: .5 }, { transform: 'translateX(130%) skewX(-14deg)' }], { duration: 340, easing: 'linear' }); };

// ---------- online games
const online = {
  code: '', heard: 0, sent: 0,
  name: () => (Net.friend && Net.friend.name) || 'Your friend',
  bar(t) { $('netBar').textContent = t; $('netBar').hidden = !t; },
  msg(t) { $('netMsg').textContent = t || ''; },
  async sheet() {
    show('net'); $('netPick').hidden = false; $('netWait').hidden = true; $('nick').value = opt.nick; this.msg('Connecting'); $('netHost').disabled = $('netJoin').disabled = true; this.list([]);
    const old = store.get('net', null); $('netBack').hidden = !old; if (old) $('netBack').textContent = `Rejoin game ${old.code.toUpperCase()}`;
    const r = await Net.open(); if ($('net').hidden) return; if (r !== 'ok') { this.msg(window.claude ? "Can't connect. Online play needs this page opened on claude.ai or in the Claude app, signed in." : "Can't connect. Check your internet and try again."); return; }
    if (Net.direct) { $('netHow').textContent = 'Your friend opens Blunderbuss in the app, taps Play online and types this code. The two phones then connect straight to each other.'; document.querySelector('claude-share').hidden = true; }
    this.msg(''); $('netHost').disabled = $('netJoin').disabled = false; this.list(Net.games());
  },
  list(g) { const el = $('open'); el.textContent = ''; const old = store.get('net', null); for (const x of g.slice(0, 4)) { const b = document.createElement('button'); b.className = 'hot'; b.textContent = `Join ${x.name}'s game (${x.code.toUpperCase()})`; b.onclick = () => this.join(x.code, old && old.code === x.code && !old.host ? old : null); el.append(b); } },
  why(e) { return e && e.code === 'taken' ? 'That game code is busy. Try again in a moment.' : e && e.code === 'not_permitted' ? "Your account isn't allowed to join online games here. Ask the owner to share the game with you directly." : e && e.code === 'limit_reached' ? 'Too many games are open right now. Try again in a minute.' : "Couldn't connect. Check your internet and try again."; },
  keep() { opt.nick = Net.clean($('nick').value); saveOpt(); },
  async host(old) {
    this.keep(); Snd.on(); this.code = old ? old.code : Net.code(); this.mode = 'host'; this.old = old ? old.g : null; this.msg('Opening your game');
    try { await Net.enter(this.code, 'h', opt.nick, { look: Forge.looks(), side: old ? old.g.side : opt.color, gid: old ? old.g.gid : this.gid(), sn: this.old }); } catch (e) { this.msg(this.why(e)); return; }
    this.msg(''); $('netPick').hidden = true; $('netWait').hidden = false; $('big').textContent = this.code;
  },
  async join(code, old) {
    this.keep(); Snd.on(); code = String(code).toLowerCase().trim(); if (!/^[a-z]{4}$/.test(code)) { this.msg('Codes are four letters.'); return; } this.code = code; this.mode = 'join'; this.old = old ? old.g : null; this.msg('Looking for the game');
    try { await Net.enter(code, 'g', opt.nick, { look: Forge.looks(), sn: this.old }); } catch (e) { this.msg(this.why(e)); return; }
    setTimeout(() => { if (Net.live && !Net.friend && scr === 'title' && this.code === code) this.msg(Net.direct ? "Can't reach that game yet. Check the code and keep both games open. If it never connects, one of you can switch between Wi-Fi and mobile data." : "Nobody is in that game yet. Check the code, or wait here for them."); }, Net.direct ? 9000 : 5000);
  },
  gid: () => Math.random().toString(36).slice(2, 8),
  // The newest board wins, so whoever missed something catches up.
  begin() {
    const p = Net.friend.p, host = Net.host ? Net.data : p, gid = String(host.gid || '').slice(0, 8), side = (Net.host ? 1 : -1)*(host.side < 0 ? -1 : 1);
    const a = G && G.gid === gid ? snap() : this.old && this.old.gid === gid ? this.old : null, b = valid(p.sn) && p.sn.gid === gid ? p.sn : null, best = b && (!a || b.n > a.n || b.n === a.n && !Net.host) ? b : a; this.old = null; Net.set({ gid, mv: null, rd: null, pr: null, r: null, d: null, again: null });
    start('net', best ? { ...best, mode: 'net', side, stars: best.stars.slice(), won: { ...best.won } } : null, { side, gid });
  },
  hurt: w => clamp(Math.round((1-w.hp/w.max)*100), 0, 99),
  died(c) { if (Net.host) this.result(-c); },
  result(w) { if (!Duel.state || Duel.state.over) return; Net.set({ r: { g: G.gid, n: G.n, w, h: this.hurt(Duel.state.f.find(f => f.c === w)) } }); // the host settles how hurt the winner is, so both boards agree
    Duel.finish(w); },
  again() { this.want = G.gid; Net.set({ again: G.gid }); $('ovGo').textContent = `Waiting for ${this.name()}`; $('ovGo').disabled = true; this.rematch(); },
  rematch() { const f = Net.friend; if (!Net.host || !G || !f || this.want !== G.gid || f.p.again !== G.gid) return; const gid = this.gid(), side = -G.side; this.want = ''; Net.set({ gid, side, sn: null, mv: null, rd: null, pr: null, r: null, d: null, again: null }); start('net', null, { side, gid }); },
  tick(now) { // about 30 times a second
    if (scr === 'duel' && Duel.state && now-this.sent > 30) { this.sent = now; Net.set({ d: { g: G.gid, n: G.n, ...Duel.pack() } }); }
  },
  stale: now => now-online.heard > 1600
};
const valid = s => { const n = v => typeof v === 'number' && isFinite(v); return !!s && Array.isArray(s.b) && s.b.length === 64 && s.b.every(v => Number.isInteger(v) && Math.abs(v) <= 6) && s.b.filter(v => v === 6).length === 1 && s.b.filter(v => v === -6).length === 1 && Array.isArray(s.stars) && s.stars.length === 64 && s.stars.every(v => Number.isInteger(v) && v >= 0 && v <= 3) && Array.isArray(s.worn) && s.worn.length === 64 && s.worn.every(v => Number.isInteger(v) && v >= 0 && v <= 99) && Math.abs(s.turn) === 1 && n(s.castle) && n(s.ep) && s.ep < 64 && Number.isInteger(s.n) && s.n >= 0 && !!s.won && n(s.won[1]) && n(s.won[-1]) && typeof s.gid === 'string' && (s.last === null || Array.isArray(s.last) && s.last.length === 2 && s.last.every(v => Number.isInteger(v) && v >= 0 && v < 64)); };
function hearFriend() {
  const f = Net.friend; if (!f || !G || G.mode !== 'net') return; const p = f.p;
  if (!Net.host && typeof p.gid === 'string' && p.gid && p.gid !== G.gid) { online.begin(); return; }
  online.rematch(); if (G.done) return;
  if (Duel.state) { // mid duel
    if (p.d && p.d.g === G.gid && p.d.n === G.n) { online.heard = performance.now(); if (scr === 'duel') { const dead = Duel.hear(p.d); if (dead && Net.host) online.result(G.side); } }
    if (!Net.host && p.r && p.r.g === G.gid && p.r.n === G.n && Math.abs(p.r.w) === 1 && scr === 'duel') Duel.finish(p.r.w);
    return;
  }
  if (busy) return; const m = p.mv;
  if (G.st.turn !== G.side && m && m.g === G.gid && m.n === G.n && m.w === Net.me) { const mv = Rules.moves(G.st).find(x => x.from === m.from && x.to === m.to); if (mv) { play(mv); return; } }
  if (valid(p.sn) && p.sn.gid === G.gid && p.sn.n > G.n) start('net', { ...p.sn, mode: 'net', side: G.side, stars: p.sn.stars.slice(), won: { ...p.sn.won } });
}
Net.on({
  lobby: g => { if (!$('net').hidden && !$('netPick').hidden) online.list(g); },
  full: () => { Net.leave(); online.msg('That game already has two players.'); },
  lost: () => { if (G && G.mode === 'net' && !G.done) online.bar(`${online.name()} dropped out. Waiting for them`); else if (G && G.done) { $('ovGo').textContent = `${online.name()} left`; $('ovGo').disabled = true; } },
  friend(f, fresh) {
    if (!G) { if (Net.host || typeof f.p.gid === 'string') { online.begin(); online.bar(''); } return; }
    if (G.mode !== 'net') return;
    if (fresh || $('netBar').textContent.includes('dropped')) online.bar('');
    if (fresh && !G.done && (busy || Duel.state)) { undo(); return; }
    hearFriend();
  }
});
// Someone reloaded mid-move: step back to the last finished position on both phones.
function undo() { fightDone = null; $('wipe').getAnimations().forEach(a => a.cancel()); $('wipe').style.clipPath = ''; Net.set({ mv: null, rd: null, pr: null, r: null, d: null }); start('net', { ...snap(), mode: 'net' }); }
$('playWar').onclick = () => warMap(); $('wback').onclick = () => { $('war').hidden = true; }; $('wforge').onclick = () => { $('war').hidden = true; forge(true); }; $('wmap').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) brief(+b.dataset.i); }; $('brGo').onclick = () => start('bot', null, null, picked); $('ovNext').onclick = () => { $('over').hidden = true; const i = G.war+1; quit(); warMap(); brief(i); }; $('ovForge').onclick = () => { const w = G.war >= 0; if (G.mode === 'net') { Net.leave(); online.bar(''); } quit(); forge(w); }; $('openForge').onclick = () => forge(); $('fback').onclick = () => { title(); if (toMap) warMap(); };
$('playNet').onclick = () => online.sheet(); $('netHost').onclick = () => online.host(); $('netJoin').onclick = () => { const o = store.get('net', null), c = $('code').value.toLowerCase().trim(); online.join(c, o && o.code === c && !o.host ? o : null); }; $('netBack').onclick = () => { const o = store.get('net', null); if (o) o.host ? online.host(o) : online.join(o.code, o); }; $('netClose').onclick = () => { Net.leave(); $('net').hidden = true; }; $('nick').addEventListener('input', () => online.keep());

// The Android back button: close what's on top, then pause, then leave. Returns false when there's nothing left to close.
function back() {
  const open = ['set', 'how', 'brief', 'war', 'net', 'solo', 'duo'].find(v => !$(v).hidden); if (open) { if (open === 'net') Net.leave(); $(open).hidden = true; return true; }
  if (!$('promo').hidden || !$('vs').hidden) return true; if (!$('over').hidden) { quit(); return true; }
  if (scr === 'forge') { $('fback').onclick(); return true; } if (scr === 'title') return false; if (!$('pause').hidden) { paused = false; $('pause').hidden = true; } else pause(true); return true;
}

// ---------- frame loop
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now-prev; prev = now; step(ms);
}
function step(ms) {
  const dt = Math.min(ms/1000, .05); clock += dt;
  if (!paused) for (const a of [...anims]) { a.t += dt*(scr === 'board' ? hurry : 1); const k = Math.min(1, a.t/a.sec); a.fn(k); if (k >= 1) { anims.delete(a); a.r(); } }
  { const D = scr === 'duel' && Duel.state; Snd.music(D ? !paused && !D.over && D.freeze <= .9 ? 'duel' : 0 : scr === 'title' ? 'title' : 0, D && D.f.some(f => f.hp < f.max*.3)); }
  if (scr === 'duel') {
    const net = G.mode === 'net', hold = net && online.stale(performance.now()) && !(Duel.state && Duel.state.over); if (net) { online.tick(performance.now()); if (!Net.friend || !Net.friend.away) online.bar(hold ? `Waiting for ${online.name()}` : ''); }
    if (!paused && !hold) { poll(dt); Duel.update(dt, { auto: false }); const D = Duel.state; if (D) { huds.forEach(h => h.tick()); if (D.over && D.endT > 3 && fightDone) { const r = fightDone; fightDone = null; r(D.winner.c); } } }
    if (Duel.state && Duel.state.place) Stage.tick(Duel.state.place, clock);
    if (Duel.state) { drawDuel(dt); govern(ms); } return;
  }
  if (!$('vs').hidden) { Faceoff.render(gl, W, H, dt, G && G.mode === 'two' && H > W); return; }
  if (scr === 'forge') { Showcase.update(dt); Showcase.render(gl, W, H); govern(ms); return; }
  if (scr === 'title') { if (!$('war').hidden) return; Menu.update(dt); Menu.render(gl, W, H, PR); Logo.render(gl, W, H, PR, dt, topPad); govern(ms); return; }
  { view.yaw += (view.want+view.off-view.yaw)*Math.min(1, dt*5); view.roll += (view.wr-view.roll)*Math.min(1, dt*5); }
  if (holder.children[0]) Stage.tick(holder.children[0], clock);
  if (intro) introCam(dt); else { aimCam(view.yaw, view.dist, view.tilt, view.roll); const c = Math.cos(view.roll); bcam.setViewOffset(W, H, view.ox*c, view.oy*c, W, H); eyeCam(dt); }
  alive.update(dt);
  bsky.position.copy(bcam.position); blamp.target.position.copy(MID); blamp.position.copy(MID).addScaledVector(blamp.userData.dir, 22); blamp.target.updateMatrixWorld(); bsky.userData.u.tm.value = clock;
  HB.m.visible = !intro && !cine && !(G && G.quick); HB.update(dt, Math.cos(view.roll) < 0 ? -1 : 1);
  for (const [sq, m] of meshes) if (!m.userData.busy) { const on = sq === sel, y = alive.idle(m, sq, on, clock); m.position.y += ((on ? .28+Math.sin(clock*6)*.05 : y)-m.position.y)*Math.min(1, dt*(on ? 14 : 24)); }
  for (const [sq, m] of meshes) { const r = m.userData.rig, t = m.userData.t, want = sq === sel || sq === aimer || sq === foeSq ? 0 : -Art.REST[t]+Math.sin(clock*1.6+sq)*.035; r.rotation.x += (want-r.rotation.x)*Math.min(1, dt*12); } // picking a piece makes it take aim
  for (const m of marks.children) { if (m.userData.pin) { m.position.y = m.userData.pin+Math.sin(clock*5+m.position.x)*.06; m.rotation.y = clock*2; } if (m.userData.spin) m.scale.setScalar(1+Math.sin(clock*7)*.07); if (m.userData.pulse) m.scale.setScalar(.95+Math.sin(clock*9)*.1); }
  bbits.update(dt); gl.shadowMap.autoUpdate = true; gl.autoClear = true; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); Art.res.value.set(W*PR, H*PR); gl.render(bs, bcam); govern(ms);
}
addEventListener('resize', () => size()); title(); setInput(touchy); requestAnimationFrame(frame);
window.Blunderbuss = { become, where: (q, h = .35) => { const v = new T.Vector3(at(q)[0], h, at(q)[1]).project(bcam); return [(v.x*.5+.5)*W, (.5-v.y*.5)*H]; }, back, forge, warMap, brief, over, title, step, start, play, get G() { return G; }, get huds() { return huds; }, opt, get scr() { return scr; }, online, get pr() { return PR; } };
}
app.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.id !== 'fbuy' && !b.disabled) { Snd.on(); Snd.tap(); } }, true);
