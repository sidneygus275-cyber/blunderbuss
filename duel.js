// The shooter. One arena, two pieces, one survivor.
const Duel = (() => {
  const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a = 1, b = 0) => b + Math.random()*(a-b);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const S = 15, SQ = 34, R = .45, GRAV = 21; // arena half-size, board square size, body radius, gravity

  // dmg per hit, gap between shots, range where damage starts falling, and so on. Tune balance here.
  const KIT = [null,
    { hp: 100, spd: 7.6, gun: 'Pocket pistol', dmg: 17, gap: .17, mag: 12, rel: 1, spread: .012, near: 16, far: 34, kick: .012, abil: 'Sidestep', cd: 3.5, info: 'Small target, quick dodge', like: 9 },
    { hp: 120, spd: 7.3, gun: 'Double barrel', dmg: 7, pel: 9, gap: .72, mag: 6, rel: 1.4, spread: .062, near: 7, far: 18, kick: .05, abil: 'L-charge', cd: 4.5, info: 'Charges in, brutal up close', like: 5 },
    { hp: 110, spd: 7, gun: 'Long diagonal', dmg: 58, gap: 1.05, mag: 4, rel: 1.6, spread: .003, near: 60, far: 90, kick: .06, abil: 'Vanish', cd: 9, info: 'One heavy shot, turns invisible', like: 14 },
    { hp: 170, spd: 5.9, gun: 'Tower mortar', dmg: 72, gap: .9, mag: 4, rel: 1.5, spread: .006, rocket: 26, near: 60, far: 90, kick: .05, abil: 'Castle', cd: 9, info: 'Rockets and an instant wall', like: 10 },
    { hp: 160, spd: 7.1, gun: 'Crown repeater', dmg: 10, gap: .08, mag: 38, rel: 1.4, spread: .024, near: 14, far: 34, kick: .007, abil: 'Nova', cd: 8, info: 'Bullet hose, blades in every direction', like: 8 },
    { hp: 140, spd: 6.5, gun: 'Royal revolver', dmg: 29, gap: .46, mag: 6, rel: 1.3, spread: .008, near: 22, far: 45, kick: .04, abil: 'Decree', cd: 10, info: 'Hits hard, shields and heals', like: 10 }];
  const LEVEL = [{ err: .085, turn: 3.6, react: .55, duty: .55, dmg: .7 }, { err: .052, turn: 5.5, react: .34, duty: .75, dmg: .88 }, { err: .028, turn: 9, react: .2, duty: .95, dmg: 1 }];

  // Layouts list one half; the other half is the same thing turned half way round, so both sides are equal.
  // [x, z, width, depth, height] is a block, [x, z, radius, height] a column. Edges sit on whole metres for the bots.
  const MAPS = [
    { name: 'The Dais', boxes: [[0,0,10,6,.5],[0,0,6,4,1],[-7,8,4,1,1.2],[8,6,2,2,3],[-10,1,1,6,2.4]], cols: [[5,3.5,.7,5],[-5,3.5,.7,5]] },
    { name: 'Twin Towers', boxes: [[9,6,6,6,2],[5.5,6,1,4,1.5],[4.5,6,1,4,1],[3.5,6,1,4,.5],[-6,9,5,1,1.2],[-3,3,2,2,2.4],[-10,3,1,5,2.4]], cols: [[0,0,1.1,4]] },
    { name: 'Fallen Grove', boxes: [[-8,8,4,1,1.2],[7,9,1,4,1.2],[1,5,4,1,1.2],[11,3,3,1,2.4]], cols: [[-4,4,.8,5],[4,2,.8,5],[-10,3,.8,5],[8,6,.8,5],[0,0,1,2.2],[-1,9,.7,1.4]] },
    { name: 'The Spine', boxes: [[0,0,12,2,2],[-6.5,0,1,2,1.5],[-7.5,0,1,2,1],[-8.5,0,1,2,.5],[-4,6,2,2,2.4],[5,7,5,1,1.2],[11,5,1,5,2.4],[-10,9,1,4,1.2]], cols: [[1,4,.7,5]] }
  ];

  const scene = new T.Scene(), sky = Art.sky(), sun = Art.lamp(scene, 23, 1536), bits = Art.bits(scene);
  const M = { floor: Art.toon('#fff', '#000', 'check', { tile: 3.75, line: .035 }), board: Art.toon('#fff', '#000', 'check', { tile: SQ, line: .25 }), block: Art.toon('#fff', '#000', 'brick'), acc: Art.toon('#fff', '#000'), line: Art.outline(Art.INK, 2.5) };
  const WALL = [M.block, M.block, Art.toon('#fff', '#000', 'plate'), Art.toon('#fff', '#000', 'trace'), Art.toon('#fff', '#000', 'trace')];
  M.floor.userData.u.uOff.value.set(4, 4);
  const root = new T.Group(); scene.add(sky, root);
  const board = new T.Mesh(new T.BoxGeometry(SQ*8, 3, SQ*8), M.board); board.position.y = -1.72; scene.add(board);
  const slab = new T.Mesh(new T.BoxGeometry(S*2, .4, S*2), M.floor); slab.position.y = -.2; slab.receiveShadow = true; scene.add(slab);
  const tide = new T.Mesh(new T.CylinderGeometry(1, 1, 14, 64, 1, true).translate(0, 7, 0), Art.dots(Art.INK, .45)); scene.add(tide);
  const pot = new T.Group(); { const g = Art.merge([Art.box(.62, .2, .2, 0, 0, 0), Art.box(.2, .62, .2, 0, 0, 0)]); pot.add(new T.Mesh(g, M.acc), new T.Mesh(g, M.line)); scene.add(pot); }
  const boomG = new T.IcosahedronGeometry(1, 2), booms = Array.from({ length: 8 }, () => { const m = new T.Mesh(boomG, Art.dots('#fff')); m.visible = false; scene.add(m); return m; });
  const shellG = Art.merge([Art.cyl(.12, .12, .4, 0, 0, 0, Math.PI/2), Art.ball(.12, 0, 0, .2)]), bladeG = Art.merge([Art.box(.5, .06, .16), Art.box(.16, .06, .5)]);

  // View models get their own scene so a gun never pokes through a wall.
  const vm = new T.Scene(); { const l = new T.DirectionalLight(0xffffff, 1); l.position.set(.6, 1, .5); vm.add(l); }
  const flashM = new T.MeshBasicMaterial({ color: 0xfff2b0, side: T.DoubleSide });
  const starG = (() => { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i*Math.PI/8, r = i % 2 ? .06 : .16 + (i % 4 ? .05 : 0); i ? s.lineTo(Math.cos(a)*r, Math.sin(a)*r) : s.moveTo(r, 0); } return new T.ShapeGeometry(s); })();

  let D = null, pal = Art.PAL[0], fx = () => {};

  const disposeGroup = g => { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse(o => o.userData.own && o.geometry.dispose()); } };

  function buildMap(map, era) {
    const wallM = WALL[era], sides = era > 1 ? 6 : 20, light = []; // later eras have six-sided pillars with light in them
    disposeGroup(root); D.solids = [];
    const parts = [];
    const both = (a, f) => { f(...a); const n = a.slice(); n[0] = -n[0]; n[1] = -n[1]; if (a[0] || a[1]) f(...n); };
    for (const b of map.boxes) both(b, (x, z, w, d, h) => { D.solids.push({ x0: x-w/2, x1: x+w/2, z0: z-d/2, z1: z+d/2, y1: h }); parts.push(Art.box(w, h, d, x, h/2, z)); if (era > 2 && h > 1) light.push(Art.box(w+.04, .06, d+.04, x, h-.12, z)); });
    for (const c of map.cols) both(c, (x, z, r, h) => { D.solids.push({ cx: x, cz: z, r, x0: x-r, x1: x+r, z0: z-r, z1: z+r, y1: h }); parts.push(Art.cyl(r, r, h, x, h/2, z, 0, 0, sides), Art.cyl(r*1.25, r*1.25, .3, x, .15, z, 0, 0, sides), Art.cyl(r*1.25, r*1.1, .3, x, h-.13, z, 0, 0, sides)); if (era > 1) for (const q of era > 2 ? [.3, .5, .7] : [.5]) light.push(Art.cyl(r*1.04, r*1.04, .1, x, h*q, z, 0, 0, sides)); });
    for (const [x, z, w, d] of [[0, S+.25, S*2+1, .5], [0, -S-.25, S*2+1, .5], [S+.25, 0, .5, S*2], [-S-.25, 0, .5, S*2]]) parts.push(Art.box(w, .9, d, x, .25, z));
    const g = Art.merge(parts), m = new T.Mesh(g, wallM), l = new T.Mesh(g, M.line); m.castShadow = m.receiveShadow = true; m.userData.own = 1; root.add(m, l);
    if (light.length) { const q = Art.merge(light), pm = new T.Mesh(q, M.acc); pm.receiveShadow = true; pm.userData.own = 1; root.add(pm, new T.Mesh(q, M.line)); }
    grid();
  }
  // Height of every square metre, so bots can walk round things and up stairs.
  const N = S*2;
  function grid() {
    D.h = new Float32Array(N*N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i-S+.5, z = j-S+.5; let h = 0; for (const s of D.solids) if (x > s.x0-.35 && x < s.x1+.35 && z > s.z0-.35 && z < s.z1+.35) h = Math.max(h, s.y1); D.h[j*N+i] = h; }
  }
  const cellOf = p => clamp(Math.floor(p.z+S), 0, N-1)*N + clamp(Math.floor(p.x+S), 0, N-1);
  function route(from, to) {
    const dist = new Int16Array(N*N).fill(-1), q = [cellOf(to)], a = cellOf(from); dist[q[0]] = 0;
    for (let k = 0; k < q.length && dist[a] < 0; k++) { const c = q[k], x = c % N, z = c/N|0; for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const i = x+dx, j = z+dz; if (i < 0 || j < 0 || i >= N || j >= N) continue; const n = j*N+i; if (dist[n] < 0 && D.h[c]-D.h[n] <= .55) { dist[n] = dist[c]+1; q.push(n); } } }
    if (dist[a] <= 0) return null;
    let c = a; for (let s = 0; s < 3; s++) { const x = c % N, z = c/N|0; let b = c; for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) { const i = x+dx, j = z+dz; if (i < 0 || j < 0 || i >= N || j >= N) continue; const n = j*N+i; if (dist[n] >= 0 && dist[n] < dist[b] && D.h[n]-D.h[c] <= .55) b = n; } c = b; }
    return V(c % N - S + .5, 0, (c/N|0) - S + .5);
  }

  function ray(o, d, max) { // nearest solid along a ray
    let t = max;
    if (d.y < 0) { const f = -o.y/d.y; if (f < t && Math.abs(o.x+d.x*f) < S && Math.abs(o.z+d.z*f) < S) t = f; }
    for (const s of D.solids) {
      if (s.r) {
        const x = o.x-s.cx, z = o.z-s.cz, a = d.x*d.x+d.z*d.z, b = x*d.x+z*d.z, c = x*x+z*z-s.r*s.r, q = b*b-a*c;
        if (a > 1e-6 && q > 0) { const h = (-b-Math.sqrt(q))/a; if (h > 0 && h < t) { const y = o.y+d.y*h; if (y >= 0 && y <= s.y1) t = h; } }
        continue;
      }
      let lo = 0, hi = t, ok = true;
      for (const [p, v, a, b] of [[o.x, d.x, s.x0, s.x1], [o.y, d.y, 0, s.y1], [o.z, d.z, s.z0, s.z1]]) {
        if (Math.abs(v) < 1e-7) { if (p < a || p > b) { ok = false; break; } continue; }
        let u = (a-p)/v, w = (b-p)/v; if (u > w) [u, w] = [w, u]; lo = Math.max(lo, u); hi = Math.min(hi, w); if (lo > hi) { ok = false; break; }
      }
      if (ok && lo > 0 && lo < t) t = lo;
    }
    return t;
  }
  function hitBody(o, d, f, pad = 0) { // ray against a standing cylinder
    const r = R+.05+pad, x = o.x-f.pos.x, z = o.z-f.pos.z, a = d.x*d.x+d.z*d.z, b = x*d.x+z*d.z, c = x*x+z*z-r*r, q = b*b-a*c;
    if (a < 1e-6 || q < 0) return null;
    const h = Math.max(0, (-b-Math.sqrt(q))/a); if (h === 0 && c > 0) return null;
    const y = o.y+d.y*h-f.pos.y; if (y < -pad || y > f.h+pad) return null;
    return { t: h, head: y > f.h*.74 };
  }
  const eye = f => V(f.pos.x, f.pos.y+f.eye-f.step, f.pos.z);
  const look = (yaw, pitch) => V(-Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch));
  const sees = (a, b) => { const o = eye(a); for (const k of [.8, .35]) { const p = V(b.pos.x, b.pos.y+b.h*k, b.pos.z).sub(o), l = p.length(); if (ray(o, p.divideScalar(l), l) >= l-.05) return true; } return false; };

  // Attacking pays: the defender is caught reloading, and everything the attacker lands hits harder.
  const DASH = { speed: 17, time: .15, wait: 2.5 };
  const EDGE = { dmg: 1.2, caught: 1.4 };
  function fighter(p, z, attacker, wait) {
    const look1 = p.look || p.mk || 1, k = Forge.fit(KIT[p.t], p.parts), max = Math.round((k.hp + p.stars*10)*(p.tough || 1)), hp = Math.max(1, Math.round(max*(1-(p.worn || 0)/100))), mesh = Art.piece(p.t, p.c, { stars: p.stars, set: Art.mats.duel, mk: look1 }), gun = mesh.userData.rig; scene.add(mesh);
    // The queen carries a gun in each hand; everyone else has one.
    const view = new T.Group(), flash = new T.Mesh(starG, flashM), arms = [1, -1].slice(0, p.t === 5 ? 2 : 1).map(side => { const g = Art.held(p.t, p.c, Art.mats.view, look1); g.userData.side = side; view.add(g); return g; }); view.add(flash); flash.visible = false; vm.add(view);
    return { ...p, mk: p.mk || 1, look: Art.digits(look1)[0], glow: Art.GLOW[p.c][Art.digits(look1)[0]], k, hp, max, mesh, gun, view, flash, arms, shotN: 0, h: Art.H[p.t], eye: Art.H[p.t]-.28, pos: V(0, 0, z), vel: V(), yaw: z > 0 ? 0 : Math.PI, pitch: 0, ground: true, step: 0, mag: attacker && !p.green ? k.mag : 0, cool: .3, rel: attacker && !p.green ? 0 : wait+EDGE.caught, cd: 0, dash: 0, vanish: 0, shield: 0, rush: 0, rushCd: 0, charge: null, bob: 0, kick: 0, recoil: 0, zoom: 0, hurt: 0, attacker, dealt: 0,
      in: { mx: 0, my: 0, dy: 0, dp: 0, fire: false, dash: false, abil: false, aim: false, reload: false }, brain: { t: 0, see: 0, ex: 0, ey: 0, tx: 0, ty: 0, side: 1, sw: 0, burst: 0, path: null, last: null } };
  }

  function begin(cfg) {
    end(); fx = cfg.fx; pal = Art.setPal(cfg.pal);
    D = { cfg, t: 0, over: false, scale: 1, solids: [], walls: [], shots: [], shake: {}, radius: 23, potT: 8, freeze: cfg.freeze ?? 0 };
    for (const [m, a, b] of [[M.floor, pal.a, pal.b], [M.board, pal.a, pal.b], [M.block, pal.block, pal.block], [M.acc, pal.acc, pal.acc]]) { const u = m.userData.u; u.uLit.value.set(a); u.uLit2.value.set(b); u.uShade.value.set(pal.shade); }
    const era = D.era = Math.max(0, Art.ERA_PALS.findIndex(e => e.includes(cfg.pal))); for (const m of [WALL[2], WALL[3], WALL[4]]) { const u = m.userData.u; u.uLit.value.set(pal.block); u.uShade.value.set(pal.shade); u.uGlow.value.set(pal.glow || pal.acc); } M.acc.userData.u.uMin.value = era > 2 ? 1 : 0;
    sky.userData.set(pal); buildMap(MAPS[cfg.map], era);
    // The arena is one square of the real board, so the rest of the game towers around it.
    const f0 = cfg.sq & 7, r0 = cfg.sq >> 3, bx = cfg.box || [0, 7, 0, 7]; board.scale.set((bx[1]-bx[0]+1)/8, 1, (bx[3]-bx[2]+1)/8); board.position.x = ((bx[0]+bx[1])/2-f0)*SQ; board.position.z = (r0-(bx[2]+bx[3])/2)*SQ; M.board.userData.u.uOff.value.set(f0 - .5 + 1, 7 - r0 + .5);
    D.statues = new T.Group(); scene.add(D.statues);
    for (const s of cfg.statues) { const p = Art.piece(s.t, s.c, { stars: s.stars, shadow: false, mk: s.mk }); p.scale.setScalar(17); p.position.set(((s.sq & 7)-f0)*SQ, -.2, (r0-(s.sq >> 3))*SQ); D.statues.add(p); }
    if (cfg.place) { const g = D.place = cfg.place, m = [(bx[0]+bx[1])/2-3.5, 3.5-(bx[2]+bx[3])/2-(bx[3]-bx[2]+1)/2]; g.scale.setScalar(SQ); g.position.set((m[0]+3.5-f0)*SQ, -.2, (m[1]-3.5+r0)*SQ); scene.add(g); } // the battle's scenery, seen from ground level
    D.f = [fighter(cfg.bone, 12, cfg.attacker === 1, D.freeze), fighter(cfg.inkp, -12, cfg.attacker === -1, D.freeze)];
    D.f[0].foe = D.f[1]; D.f[1].foe = D.f[0];
    D.net = cfg.net || null; D.out = []; D.evN = 0; D.seen = 0; D.potN = 0;
    for (const f of D.f) { f.bot = cfg.ctrl[f.c] === 'bot' ? LEVEL[cfg.level] : null; f.remote = !!D.net && f.c !== D.net.me; f.buf = []; f.off = null; }
    Art.fogR.value.set(45, 330); pot.visible = false; tide.visible = false;
    return D;
  }
  function end() {
    if (!D) return;
    for (const f of D.f) { scene.remove(f.mesh); vm.remove(f.view); }
    if (D.place) scene.remove(D.place); scene.remove(D.statues); for (const s of D.shots) scene.remove(s.mesh); for (const w of D.walls) { scene.remove(w.mesh); w.mesh.children[0].geometry.dispose(); }
    booms.forEach(b => b.visible = false); bits.clear(); D = null;
  }

  function boom(p, r, c) { const b = booms.find(b => !b.visible) || booms[0]; b.visible = true; b.position.copy(p); b.userData = { t: 0, r }; b.material.uniforms.c.value.set(c); }
  function hurt(f, amt, by, o = {}) {
    if (D.over || f.down || f.dash > 0 && !o.tide) return;
    if (D.net && by && by.remote && !o.net) return; // their phone decides what their shots hit
    if (D.net && f.remote && o.tide) return;
    if (f.shield > 0 && !o.tide) { fx('block', f); return; }
    if (by && by.bot) amt *= by.bot.dmg; if (by && by !== f && by.attacker && !o.net) amt *= EDGE.dmg; if (by && by !== f && by.sharp && !o.net) amt *= by.sharp;
    amt = Math.max(1, Math.round(amt));
    if (f.remote) { by.dealt += amt; f.hurt = 1; fx('hit', by, { amt, head: o.head, at: f }); const q = o.push || [0, 0, 0]; tell('h', amt, o.head ? 1 : 0, ...q.map(v => +v.toFixed(1))); return; }
    if (by === f) amt = Math.min(amt, f.hp-1); // your own rocket stings but never decides the duel
    if (amt <= 0) return;
    if (amt >= f.hp && f.t === 6 && f.mk > 4 && !f.held && !o.tide) { f.held = true; amt = f.hp-1; f.shield = 1; boom(V(f.pos.x, f.pos.y+1, f.pos.z), 2.2, '#ffe14a'); fx('crown', f); }
    f.hp -= amt; f.hurt = 1;
    if (by && by !== f) { by.dealt += amt; fx('hit', by, { amt, head: o.head, at: f }); }
    fx('hurt', f, { amt, from: o.from });
    if (f.hp <= 0) { if (D.net) { f.hp = 0; f.down = true; D.net.died(f.c); } else finish(f.foe); }
  }
  function finish(w) {
    const l = w.foe; D.over = true; D.winner = w; D.endT = 0; D.scale = .22; l.hp = 0; l.mesh.visible = false; l.dead = true;
    const c = V(l.pos.x, l.pos.y+l.h*.5, l.pos.z), cols = l.c > 0 ? [Art.BONE, '#ffd9b0', pal.shade] : [Art.INK, pal.ink, '#ffe14a'];
    bits.burst(c, cols, 80, 8, .2, 14, 1.8); bits.burst(c, ['#ffd23a', '#fff2b0', '#d98a1a'], 26, 6, .15, 11, 2.6); boom(c, 2, pal.acc); fx('kill', w);
  }

  // ---- online: what we tell the other phone, and what we do with what it tells us
  const tell = (...e) => { if (D.net) { D.out.push([++D.evN, ...e]); if (D.out.length > 26) D.out.shift(); } };
  const r2 = v => Math.round(v*100)/100;
  function pack() { const f = D.f.find(f => !f.remote); return { t: Math.round(performance.now()), s: [r2(f.pos.x), r2(f.pos.y), r2(f.pos.z), Math.round(f.yaw*1000)/1000, Math.round(f.pitch*1000)/1000, Math.ceil(f.hp), (f.vanish > 0 ? 1 : 0)|(f.shield > 0 ? 2 : 0)|(f.dash > 0 ? 4 : 0)|(f.ground ? 8 : 0)|(f.rel > 0 ? 16 : 0)|(f.down ? 32 : 0)], e: D.out.slice() }; }
  function hear(d) { // d comes from someone else's phone, so check it before using it
    const f = D.f.find(f => f.remote), n = v => typeof v === 'number' && isFinite(v); if (!f || !d || !n(d.t) || !Array.isArray(d.s) || d.s.length < 7 || !d.s.every(n) || !Array.isArray(d.e)) return;
    const now = performance.now(), lag = now-d.t, last = f.buf[f.buf.length-1]; if (!last || d.t > last.t) { f.off = f.off === null || lag < f.off ? lag : f.off+(lag-f.off)*.03; const s = d.s; f.buf.push({ t: d.t, x: clamp(s[0], -S, S), y: clamp(s[1], 0, 30), z: clamp(s[2], -S, S), yaw: s[3], pitch: clamp(s[4], -1.5, 1.5), fl: s[6]|0 }); if (f.buf.length > 24) f.buf.shift(); f.hp = clamp(s[5], 0, f.max); }
    for (const e of d.e.slice(0, 30)) { if (!Array.isArray(e) || !e.every((v, i) => i === 1 || n(v)) || e[0] <= D.seen) continue; D.seen = e[0]; happen(f, e.slice(1)); }
    return !!(d.s[6] & 32);
  }
  function happen(f, [k, a, b, c, d, e, g]) {
    const me = f.foe;
    if (k === 'h' && !me.down) { me.vel.add(V(clamp(c, -12, 12), 0, clamp(e, -12, 12))); hurt(me, clamp(a, 1, 160), f, { head: !!b, from: f.pos, net: true }); }
    else if (k === 's') { f.kick = 1; f.shotN++; fx('shot', f); const o = eye(f), m = o.clone().addScaledVector(look(a, b), .8); m.y -= .2; for (let i = 0; i < (f.k.pel || 1); i++) { const q = f.k.pel ? f.k.spread : f.k.spread*.6, dir = look(a+rnd(q, -q), b+rnd(q, -q)), w = ray(o, dir, 80), h = me.dead ? null : hitBody(o, dir, me), t = h && h.t < w ? h.t : w, p = o.clone().addScaledVector(dir, t); trail(f, m, p, false); if (t < 79) bits.burst(p, [pal.block, pal.shade], 2, 3, .09, 12, .4); } }
    else if (k === 'r') { f.kick = 1; fx('shot', f); rocket(V(a, b, c), V(d, e, g), f); }
    else if (k === 'a') { fx('abil', f); if (f.t === 1 || f.t === 3) bits.burst(V(f.pos.x, f.pos.y+.8, f.pos.z), [pal.acc, Art.BONE], 14, 4, .18, 3, .5); if (f.t === 4) wall(clamp(a, -S, S), clamp(b, -S, S), c > 2 ? 5 : 1, c > 2 ? 1 : 5, clamp(d, 1, 8)); if (f.t === 5) nova(f, a, b); if (f.t === 6) boom(V(f.pos.x, f.pos.y+1, f.pos.z), 2, '#ffe14a'); }
    else if (k === 'u' && !me.down) { me.vel.add(V(clamp(a, -14, 14), 0, clamp(c, -14, 14))); }
    else if (k === 'p') { pot.visible = false; D.potT = 14; fx('heal', f); }
  }
  function ghost(f, dt) { // draw them a tenth of a second in the past, sliding smoothly between updates
    const b = f.buf; f.kick *= Math.exp(-dt*13); f.hurt = Math.max(0, f.hurt-dt*5); f.step = 0; if (!b.length) return;
    const t = performance.now()-f.off-100; let i = b.length-1; while (i > 0 && b[i].t > t) i--; const p = b[i], q = b[i+1] || p, k = q === p ? 0 : clamp((t-p.t)/(q.t-p.t), 0, 1), x = f.pos.x, z = f.pos.z;
    f.pos.set(p.x+(q.x-p.x)*k, p.y+(q.y-p.y)*k, p.z+(q.z-p.z)*k); f.yaw = p.yaw+wrap(q.yaw-p.yaw)*k; f.pitch = p.pitch+(q.pitch-p.pitch)*k;
    if (dt > .0005) { f.vel.x += ((f.pos.x-x)/dt-f.vel.x)*Math.min(1, dt*12); f.vel.z += ((f.pos.z-z)/dt-f.vel.z)*Math.min(1, dt*12); }
    const fl = p.fl; f.vanish = fl & 1; f.shield = fl & 2; f.dash = fl & 4 ? .1 : 0; f.ground = !!(fl & 8); if (f.ground) f.bob += Math.min(9, Math.hypot(f.vel.x, f.vel.z))*dt*1.35;
  }
  function rocket(p, v, by) { const m = new T.Group(); m.add(new T.Mesh(shellG, M.acc), new T.Mesh(shellG, M.line)); m.scale.setScalar(1.3); m.position.copy(p); scene.add(m); m.lookAt(p.clone().add(v)); D.shots.push({ mesh: m, p: p.clone(), v, by, dmg: by.k.dmg, blast: by.mk > 2 ? 3.8 : 3.1, life: 4 }); }
  function wall(x, z, w, d, h, life = 6) {
    const s = { x0: x-w/2, x1: x+w/2, z0: z-d/2, z1: z+d/2, y1: h }, ax = d > w, g = Art.merge([Art.box(w, h, d, x, h/2, z), ...[-2, 0, 2].map(i => Art.box(1, .4, 1, ax ? x : x+i, h+.2, ax ? z+i : z))]), m = new T.Group();
    m.add(new T.Mesh(g, M.acc), new T.Mesh(g, M.line)); m.children[0].castShadow = m.children[0].receiveShadow = true; scene.add(m); D.solids.push(s); D.walls.push({ s, mesh: m, t: life, age: 0 }); grid();
  }
  function nova(f, yaw, pitch) { const n = f.mk > 2 ? 24 : 16; for (let i = 0; i < n; i++) { const a = yaw+i*Math.PI*2/n, d = look(a, i ? 0 : pitch), m = new T.Group(); m.add(new T.Mesh(bladeG, M.acc), new T.Mesh(bladeG, M.line)); scene.add(m); const p = V(f.pos.x, f.pos.y+1.1, f.pos.z).addScaledVector(d, .7); m.position.copy(p); D.shots.push({ mesh: m, p, v: d.multiplyScalar(17), by: f, dmg: 30*f.k.boost, life: 1.4, spin: 1 }); } }

  // Powder leaves sparks; from Mark 4 on, guns fire light.
  const trail = (f, a, b, hit) => { const heavy = f.t === 3 || f.t === 6, beam = f.look > 3; bits.line(a, b, beam ? f.glow : hit ? '#fff' : pal.sun, (heavy ? .08 : .035)*(beam ? 1.7 : 1), (heavy ? .2 : .08)*(beam ? 1.5 : 1)); if (beam && heavy) bits.line(a, b, '#fff', .05, .12); };
  function shoot(f) {
    const k = f.k, o = eye(f), acc = k.spread * (f.zoom > .5 ? .45 : 1) * (f.ground ? 1 : 1.6) + f.recoil*.012;
    const edge = f.t === 3 && f.mk > 2 && f.vanish > 0 || f.t === 1 && f.mk > 4 && D.t-(f.stepT ?? -9) < 1.5 ? 1.4 : 1; f.mag--; f.shotN++; f.cool = k.gap; f.vanish = 0; f.kick = 1; f.flashT = .05; fx('shot', f);
    const right = V(Math.cos(f.yaw), 0, -Math.sin(f.yaw)), fw = look(f.yaw, f.pitch), muzzle = o.clone().addScaledVector(right, f.t === 5 && f.shotN % 2 ? -.24 : .24).addScaledVector(fw, .8); muzzle.y -= .2;
    if (k.rocket) {
      const t = Math.min(ray(o, fw, 60), 60), aim = o.clone().addScaledVector(fw, t), v = aim.sub(muzzle).normalize().multiplyScalar(k.rocket);
      rocket(muzzle, v, f); tell('r', r2(muzzle.x), r2(muzzle.y), r2(muzzle.z), r2(v.x), r2(v.y), r2(v.z));
    } else {
      tell('s', r2(f.yaw), r2(f.pitch)); let total = 0, head = false;
      for (let i = 0; i < (k.pel || 1); i++) {
        const a = Math.random()*6.283, r = Math.sqrt(Math.random())*acc, d = look(f.yaw+Math.cos(a)*r, f.pitch+Math.sin(a)*r), wall = ray(o, d, 80), h = f.foe.dead ? null : hitBody(o, d, f.foe), hit = h && h.t < wall, t = hit ? h.t : wall, p = o.clone().addScaledVector(d, t);
        if (hit) { total += k.dmg * clamp(1-(t-k.near)/(k.far-k.near)*.65, .35, 1) * (h.head ? 1.5 : 1); head = head || h.head; }
        trail(f, muzzle, p, hit);
        if (t < 79) bits.burst(p, hit ? (f.foe.c > 0 ? [Art.BONE, pal.shade] : [Art.INK, pal.ink]) : [pal.block, pal.shade], hit ? 4 : 2, hit ? 4 : 3, .09, 12, .4);
      }
      if (total) hurt(f.foe, total*edge, f, { head, from: f.pos });
    }
    f.recoil = Math.min(f.recoil+1, 5); f.pitch = clamp(f.pitch + k.kick*(f.zoom > .5 ? .6 : 1), -1.45, 1.45); f.yaw += rnd(k.kick, -k.kick)*.35;
  }
  function explode(s) {
    boom(s.p, s.blast, pal.sun); bits.burst(s.p, [pal.acc, pal.sun, Art.INK], 22, 9, .2, 16, .8); fx('boom', s.by, { p: s.p });
    for (const f of D.f) {
      if (f.dead) continue;
      const c = V(f.pos.x, f.pos.y+f.h*.5, f.pos.z), d = c.clone().sub(s.p), l = Math.max(0, d.length()-R); if (l > s.blast) continue;
      const o = s.p.clone().addScaledVector(d.clone().normalize(), .05); if (l > .6 && ray(o, d.clone().normalize(), l) < l-.3) continue;
      if (D.net && s.by.remote) continue; const k = 1-l/s.blast*.7; d.normalize(); d.y = 0; f.vel.addScaledVector(d, 8*k); // blasts shove, they never lift
      hurt(f, s.dmg*k*(f === s.by ? .35 : 1), s.by, { from: s.p, push: [d.x*7*k, d.y*7*k+3*k, d.z*7*k] });
    }
  }
  function ability(f) {
    if (f.cd > 0) return; let say = [];
    f.cd = f.k.cd; const fw = look(f.yaw, 0), rt = V(Math.cos(f.yaw), 0, -Math.sin(f.yaw)); fx('abil', f);
    if (f.t === 1) { const d = fw.clone().multiplyScalar(-f.in.my).addScaledVector(rt, f.in.mx); if (d.length() < .2) d.copy(rt).multiplyScalar(Math.random() < .5 ? 1 : -1); f.vel.copy(d.normalize().multiplyScalar(21)); f.dash = .2; f.stepT = D.t; if (f.mk > 2) { f.mag = f.k.mag; f.rel = 0; } bits.burst(V(f.pos.x, .4+f.pos.y, f.pos.z), Art.BONE, 8, 3, .15, 5, .4); }
    if (f.t === 2) { const e = V(f.foe.pos.x-f.pos.x, 0, f.foe.pos.z-f.pos.z), sd = Math.sign(e.dot(rt)) || 1; if (f.mk > 2) f.cd *= .7; f.charge = { t: 0, a: fw.clone(), b: rt.clone().multiplyScalar(sd) }; } // the long way first, then the sideways step
    if (f.t === 3) { f.vanish = 3; if (f.mk > 4) f.hp = Math.min(f.max, f.hp+25); bits.burst(V(f.pos.x, f.pos.y+1, f.pos.z), [pal.acc, Art.BONE], 18, 4, .2, 3, .6); }
    if (f.t === 4) {
      const ax = Math.abs(fw.x) > Math.abs(fw.z), w = ax ? 1 : 5, d = ax ? 5 : 1, x = clamp(f.pos.x+fw.x*2.6, -S+w/2, S-w/2), z = clamp(f.pos.z+fw.z*2.6, -S+d/2, S-d/2), h = f.pos.y+2.5, s = { x0: x-w/2, x1: x+w/2, z0: z-d/2, z1: z+d/2 };
      const e = f.foe; if (!e.remote && e.pos.x > s.x0-R && e.pos.x < s.x1+R && e.pos.z > s.z0-R && e.pos.z < s.z1+R) { e.vel.addScaledVector(fw, 12); e.pos.addScaledVector(fw, 1.2); }
      wall(x, z, w, d, h, f.mk > 4 ? 12 : 6); if (f.mk > 4) f.hp = Math.min(f.max, f.hp+25); say = [r2(x), r2(z), w, r2(h)];
    }
    if (f.t === 5) { if (f.mk > 4) { f.mag = f.k.mag; f.rel = 0; } nova(f, f.yaw, f.pitch); say = [r2(f.yaw), r2(f.pitch)]; }
    if (f.t === 6) { f.shield = 1.4; f.hp = Math.min(f.max, f.hp+16); if (f.mk > 2 && !f.foe.dead) { const e = f.foe, v = V(e.pos.x-f.pos.x, 0, e.pos.z-f.pos.z), l = v.length(); if (l < 9) { v.normalize().multiplyScalar(13); if (e.remote) tell('u', r2(v.x), 0, r2(v.z)); else e.vel.add(v); } } boom(V(f.pos.x, f.pos.y+1, f.pos.z), 2, '#ffe14a'); }
    tell('a', ...say);
  }

  function solid(f) { // push out of walls, step up small ledges, find the ground
    for (const s of D.solids) {
      if (f.pos.y >= s.y1-.01 || s.y1-f.pos.y <= .55 && f.vel.y <= .5) continue;
      if (s.r) { const x = f.pos.x-s.cx, z = f.pos.z-s.cz, l = Math.hypot(x, z) || .01, m = s.r+R; if (l < m) { f.pos.x = s.cx+x/l*m; f.pos.z = s.cz+z/l*m; } continue; }
      const a = f.pos.x-(s.x0-R), b = s.x1+R-f.pos.x, c = f.pos.z-(s.z0-R), d = s.z1+R-f.pos.z; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) continue;
      const m = Math.min(a, b, c, d); if (m === a) f.pos.x = s.x0-R; else if (m === b) f.pos.x = s.x1+R; else if (m === c) f.pos.z = s.z0-R; else f.pos.z = s.z1+R;
    }
    f.pos.x = clamp(f.pos.x, -S+R, S-R); f.pos.z = clamp(f.pos.z, -S+R, S-R);
  }
  const support = f => { let g = 0; for (const s of D.solids) if (s.y1 > g && s.y1 <= f.pos.y+.56 && (s.r ? Math.hypot(f.pos.x-s.cx, f.pos.z-s.cz) < s.r+.2 : f.pos.x > s.x0-.2 && f.pos.x < s.x1+.2 && f.pos.z > s.z0-.2 && f.pos.z < s.z1+.2)) g = s.y1; return g; };

  function move(f, dt) {
    const i = f.in, k = f.k;
    f.yaw = wrap(f.yaw + i.dy); f.pitch = clamp(f.pitch + i.dp, -1.45, 1.45); i.dy = i.dp = 0;
    f.zoom += ((i.aim ? 1 : 0) - f.zoom) * Math.min(1, dt*14);
    let mx = i.mx, my = i.my; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    const s = k.spd * (i.aim ? .72 : 1), c = Math.cos(f.yaw), n = Math.sin(f.yaw), wx = (mx*c + my*n)*s, wz = (-mx*n + my*c)*s; // my: -1 is forward
    if (f.dash > 0) { f.dash -= dt; if (f.dash <= 0) { f.vel.x *= .35; f.vel.z *= .35; } }
    else if (f.charge) { const c = f.charge, side = c.t > .28, d = side ? c.b : c.a; c.t += dt; f.vel.x = d.x*17; f.vel.z = d.z*17; const l = Math.hypot(f.pos.x-f.foe.pos.x, f.pos.z-f.foe.pos.z);
      if (c.t > .42 || l < 1.25) { f.charge = null; f.vel.x *= .25; f.vel.z *= .25; if (l < (f.mk > 4 ? 4.6 : 3.2) && Math.abs(f.pos.y-f.foe.pos.y) < 1.5) hurt(f.foe, (f.mk > 4 ? 40 : 20)*f.k.boost, f, { from: f.pos }); boom(f.pos, f.mk > 4 ? 4 : 2.4, pal.sun); fx('slam', f); } }
    else if (f.rush > 0) { f.rush -= dt; if (f.rush <= 0) { f.vel.x *= .45; f.vel.z *= .45; } }
    else { const a = Math.min(1, dt*(f.ground ? 13 : 4)); f.vel.x += (wx-f.vel.x)*a; f.vel.z += (wz-f.vel.z)*a; }
    f.rushCd = Math.max(0, f.rushCd-dt);
    if (i.dash) { i.dash = false; if (f.rushCd <= 0 && !f.charge && f.dash <= 0) { // everyone can dash: a quick step the way you're moving. Shots still hit you.
      const d = look(f.yaw, 0).multiplyScalar(-i.my).addScaledVector(V(Math.cos(f.yaw), 0, -Math.sin(f.yaw)), i.mx); if (d.length() < .2) d.copy(look(f.yaw, 0)); d.y = 0; f.vel.x = d.normalize().x*DASH.speed; f.vel.z = d.z*DASH.speed; f.rush = DASH.time; f.rushCd = DASH.wait; bits.burst(V(f.pos.x, .3+f.pos.y, f.pos.z), Art.BONE, 6, 2.4, .12, 5, .35); fx('dash', f); } }
    f.vel.y -= GRAV*dt;
    const was = f.ground, py = f.pos.y;
    f.pos.x += f.vel.x*dt; f.pos.z += f.vel.z*dt; solid(f);
    f.pos.y += f.vel.y*dt; const g = support(f);
    if (f.pos.y <= g || was && f.vel.y <= 0 && f.pos.y-g < .56) {
      const dy = g-py; if (was && Math.abs(dy) > .1) f.step = clamp(f.step+dy, -.7, .7);
      if (!was) fx('land', f);
      f.pos.y = g; f.vel.y = 0; f.ground = true;
    } else f.ground = false;
    f.step *= Math.exp(-dt*14);
    // two bodies cannot share a spot
    const e = f.foe; if (!e.dead && Math.abs(e.pos.y-f.pos.y) < 1.4) { const x = f.pos.x-e.pos.x, z = f.pos.z-e.pos.z, d = Math.hypot(x, z); if (d < .95 && d > .001) { f.pos.x += x/d*(.95-d)*.5; f.pos.z += z/d*(.95-d)*.5; solid(f); } }
    const sp = Math.hypot(f.vel.x, f.vel.z), b0 = f.bob; if (f.ground) f.bob += sp*dt*1.35; if (Math.floor(f.bob/Math.PI) !== Math.floor(b0/Math.PI) && sp > 1.5) fx('step', f);
    f.cool -= dt; f.recoil = Math.max(0, f.recoil-dt*7); f.kick *= Math.exp(-dt*13); f.cd = Math.max(0, f.cd-dt); f.vanish -= dt; f.shield -= dt; f.hurt = Math.max(0, f.hurt-dt*5); f.flashT -= dt;
    if (f.rel > 0) { f.rel -= dt; if (f.rel <= 0) { f.mag = k.mag; fx('ready', f); } }
    if ((i.reload && f.mag < k.mag || f.mag <= 0) && f.rel <= 0) { f.rel = k.rel; fx('reload', f); }
    i.reload = false;
    if (i.abil) { ability(f); i.abil = false; }
    if (i.fire && f.cool <= 0 && f.rel <= 0 && f.mag > 0 && D.freeze <= 0) shoot(f);
  }

  function assist(f, dt, auto) { // thumbs are not mice: slow near a target, follow it a little, and pull the trigger when lined up
    const e = f.foe; f.sticky = 1; if (e.dead || e.vanish > 0) { f.auto = false; return; }
    const o = eye(f), to = V(e.pos.x, e.pos.y+e.h*.58, e.pos.z).sub(o), l = to.length(), yaw = Math.atan2(-to.x, -to.z), pit = Math.asin(to.y/l), a = wrap(yaw-f.yaw), b = pit-f.pitch, off = Math.hypot(a, b);
    const vis = off < .5 && sees(f, e); f.auto = false; if (!vis) return;
    if (f.aid === 2 && off < .34) { const g = Math.min(1, dt*3.4); f.yaw += a*g*.8; f.pitch += b*g; } // keys alone can't look up and down
    if (f.aid !== 0 && off < .16) { f.sticky = .55; const g = Math.min(1, dt*(off < .09 ? 4.2 : 2.4)); f.yaw += a*g; f.pitch += b*g*.7; }
    if (auto) { const d = look(f.yaw, f.pitch), h = hitBody(o, d, e, f.k.rocket ? .5 : f.k.pel ? .25 : .03); f.auto = !!h && l < Math.min(24, f.k.far*1.05); }
  }

  function think(f, dt) {
    const b = f.brain, L = f.bot, e = f.foe, i = f.in, seen = !e.dead && e.vanish <= 0 && sees(f, e);
    b.see = seen ? b.see+dt : 0; if (seen) b.last = e.pos.clone(); if (!b.last) b.last = e.pos.clone();
    const dist = f.pos.distanceTo(e.pos), tgt = seen ? e.pos : b.last;
    // aim: chase a point that wobbles around the target, more when either side is moving fast
    b.t -= dt; if (b.t <= 0) { b.t = rnd(.5, .22); const s = L.err*(1+Math.hypot(e.vel.x, e.vel.z)*.07); b.tx = rnd(s, -s); b.ty = rnd(s, -s)*.6; }
    b.ex += (b.tx-b.ex)*Math.min(1, dt*6); b.ey += (b.ty-b.ey)*Math.min(1, dt*6);
    const lead = f.k.rocket ? dist/f.k.rocket*.8 : 0, o = eye(f), to = V(tgt.x+e.vel.x*lead, tgt.y+(f.k.rocket ? .25 : e.h*.6), tgt.z+e.vel.z*lead).sub(o), l = to.length();
    const mv = b.path && !seen ? b.path.clone().sub(f.pos) : null, wy = (mv ? Math.atan2(-mv.x, -mv.z) : Math.atan2(-to.x, -to.z)+b.ex), wp = mv ? 0 : Math.asin(clamp(to.y/l, -1, 1))+b.ey, dy = wrap(wy-f.yaw), dp = wp-f.pitch, mt = L.turn*dt;
    i.dy = clamp(dy*Math.min(1, dt*12), -mt, mt); i.dp = clamp(dp*Math.min(1, dt*12), -mt, mt);
    // legs: strafe around a favourite distance, or follow a route when the target is hidden
    b.sw -= dt; if (b.sw <= 0) { b.sw = rnd(1.3, .45); b.side = Math.random() < .5 ? -1 : 1; b.rest = Math.random() < .12; if (seen && Math.random() < .3) i.dash = true; }
    b.rt = (b.rt || 0)-dt;
    const inTide = Math.hypot(f.pos.x, f.pos.z) > D.radius-1.5, thirsty = pot.visible && f.hp < f.max*.55;
    let gx = 0, gz = 0;
    const goal = inTide ? V(0, 0, 3*Math.sign(f.pos.z || 1)) : thirsty ? pot.position : !seen ? b.last : null;
    if (goal) { if (b.rt <= 0) { b.rt = .3; b.path = route(f.pos, goal); if (!seen && !b.path && !inTide && !thirsty) b.last = e.pos.clone(); } if (b.path) { gx = b.path.x-f.pos.x; gz = b.path.z-f.pos.z; } }
    else { b.path = null; const nx = to.x/l, nz = to.z/l, w = clamp((dist-f.k.like)/3, -1, 1); gx = nx*w - nz*b.side*(b.rest ? 0 : 1); gz = nz*w + nx*b.side*(b.rest ? 0 : 1); }
    const gl = Math.hypot(gx, gz) || 1; gx /= gl; gz /= gl; const c = Math.cos(f.yaw), n = Math.sin(f.yaw); i.mx = gx*c - gz*n; i.my = gx*n + gz*c;
    if (Math.hypot(f.vel.x, f.vel.z) < 1 && !b.rest) { b.stuck = (b.stuck || 0)+dt; if (b.stuck > .4) { b.stuck = 0; b.side *= -1; i.dash = true; } } else b.stuck = 0;
    // trigger finger
    b.burst -= dt; if (b.burst < -rnd(.5, .1)*(1.4-L.duty)) b.burst = rnd(1.1, .4)*L.duty*1.4;
    i.fire = seen && b.see > L.react && b.burst > 0 && Math.hypot(wrap(Math.atan2(-to.x, -to.z)-f.yaw), dp) < .05+L.err+.5/Math.max(l, 1) && dist < f.k.far*1.1;
    if (!seen && f.mag < f.k.mag*.5) i.reload = true;
    if (f.cd <= 0 && seen && b.see > L.react && D.freeze <= 0 && Math.random() < dt*(.5+L.duty)) {
      const t = f.t; i.abil = t === 1 ? e.in.fire || f.hurt > 0 : t === 2 ? dist > 5 && dist < 12 : t === 3 ? f.hp < f.max*.7 || dist < 7 : t === 4 ? f.hp < f.max*.6 : t === 5 ? dist < 9 : f.hp < f.max*.65;
    }
  }

  function update(dtReal, opt) {
    if (!D) return; const dt = Math.min(dtReal, .04) * D.scale; sky.userData.u.tm.value += dt;
    if (D.freeze > 0) D.freeze -= dt; else if (!D.over) D.t += dt;
    for (const f of D.f) { if (f.dead) continue; if (f.remote) { ghost(f, dt); continue; } if (f.down) { f.in.fire = f.in.abil = f.in.dash = false; f.in.mx = f.in.my = 0; } if (D.freeze > 0) { f.in.mx = f.in.my = 0; f.in.abil = f.in.dash = false; } if (f.bot && !D.over && D.freeze <= 0) think(f, dt); else if (f.bot) { f.in.fire = f.in.abil = false; f.in.mx = f.in.my = 0; } if (!f.bot && !D.over && D.freeze <= 0) { assist(f, dt, f.trig ?? opt.auto); const hand = f.in.fire; if (f.auto) f.in.fire = true; move(f, dt); f.in.fire = hand; } else move(f, dt); }
    for (let n = D.shots.length; n--;) {
      const s = D.shots[n], d = s.v.clone().normalize(), l = s.v.length()*dt, w = ray(s.p, d, l), e = s.by.foe, h = !e.dead && hitBody(s.p, d, e, .15); let gone = false; s.life -= dt;
      if (h && h.t < Math.min(w, l)) { s.p.addScaledVector(d, h.t); if (s.blast) explode(s); else { hurt(e, s.dmg, s.by, { from: s.by.pos }); bits.burst(s.p, [pal.acc], 6, 4, .1); } gone = true; }
      else if (w < l || s.life < 0 || s.p.y < 0 || Math.abs(s.p.x) > 45 || Math.abs(s.p.z) > 45) { s.p.addScaledVector(d, Math.max(0, w-.05)); if (s.blast && s.life > 0 && w < l) explode(s); gone = true; }
      else { s.p.addScaledVector(d, l); s.mesh.position.copy(s.p); if (s.spin) s.mesh.rotation.y += dt*18; else if (Math.random() < .5) bits.add({ x: s.p.x, y: s.p.y, z: s.p.z, sx: .16, sy: .16, sz: .16, life: .35, c: pal.sun, spin: 5 }); }
      if (gone) { scene.remove(s.mesh); D.shots.splice(n, 1); }
    }
    for (let n = D.walls.length; n--;) { const w = D.walls[n]; w.t -= dt; w.age += dt; w.mesh.scale.y = Math.min(1, w.age*8, Math.max(.01, w.t*5)); if (w.t <= 0) { D.solids.splice(D.solids.indexOf(w.s), 1); scene.remove(w.mesh); w.mesh.children[0].geometry.dispose(); D.walls.splice(n, 1); grid(); } }
    for (const b of booms) if (b.visible) { const u = b.userData; u.t += dt*2.6; if (u.t >= 1) b.visible = false; else { b.scale.setScalar(u.r*(.3+.7*Math.sqrt(u.t))); b.material.uniforms.k.value = u.t; } }
    // healing pot in the middle
    D.potT -= dt; if (!pot.visible && D.potT <= 0 && !D.over) { pot.visible = true; const g = Math.max(0, ...D.solids.filter(s => !D.walls.some(w => w.s === s) && s.x0 < 0 && s.x1 > 0 && s.z0 < 0 && s.z1 > 0).map(s => s.y1)); pot.position.set(g > 1.2 ? 0 : 0, 0, g > 1.2 ? 2.6*(D.potN++ % 2 ? 1 : -1) : 0); pot.userData.y = (g > 1.2 ? 0 : g)+.8; fx('pot', null); }
    if (pot.visible) { pot.rotation.y += dt*2.5; pot.position.y = pot.userData.y+Math.sin(D.t*3)*.1; for (const f of D.f) if (!f.dead && !f.down && !f.remote && !D.over && f.pos.distanceTo(pot.position) < 1.7) { tell('p'); f.hp = Math.min(f.max, f.hp+35); pot.visible = false; D.potT = 14; fx('heal', f); break; } }
    // after a while the ink closes in, so nobody can hide forever
    if (D.t > 32 && !D.over) { if (!tide.visible) { tide.visible = true; fx('tide', null); } D.radius = D.t < 68 ? Math.max(3.5, 21-(D.t-32)*.62) : Math.max(0, 3.5-(D.t-68)*.5); for (const f of D.f) if (!D.over && Math.hypot(f.pos.x, f.pos.z) > D.radius) { f.soak = (f.soak || 0)+dt; if (f.soak > .5) { f.soak = 0; hurt(f, 5, null, { tide: 1 }); } } }
    tide.scale.set(D.radius, 1, D.radius);
    if (D.over) { D.endT += dtReal; D.scale = D.endT < 1.1 ? .22 : Math.min(1, D.scale+dtReal*2); }
    for (const f of D.f) pose(f, dt);
    bits.update(dt);
  }
  function pose(f, dt) {
    const m = f.mesh, sp = Math.hypot(f.vel.x, f.vel.z), w = Math.min(1, sp/5); f.sway = (f.sway || 0)+(w-(f.sway || 0))*Math.min(1, dt*8);
    m.position.set(f.pos.x, f.pos.y-f.step+Math.abs(Math.sin(f.bob))*.14*f.sway, f.pos.z); m.rotation.set(0, f.yaw+Math.PI, Math.sin(f.bob)*.1*f.sway); f.gun.rotation.x = -f.pitch; f.gun.position.z = -f.kick*.12;
    const u = m.userData, show = f.vanish <= 0 && !f.dead; u.body.visible = u.line.visible = f.gun.visible = show; m.children.forEach((c, i) => { if (i > 2 && c !== f.gun) c.visible = show; }); // only the eyes stay when a bishop vanishes
    Art.mats.duel[f.c].rig.userData.u.uFlash.value = Art.mats.duel[f.c].body.userData.u.uFlash.value = f.shield > 0 ? .35+.25*Math.sin(D.t*18) : f.hurt > .6 ? .85 : 0;
  }

  const cam = new T.PerspectiveCamera(80, 1, .06, 1200), vcam = new T.PerspectiveCamera(60, 1, .02, 20);
  // views: [{ f, x, y, w, h (canvas units, y from the bottom), flip }]
  function render(gl, views, W, H, pr, dt) {
    gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; gl.autoClear = false; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.clear();
    gl.setScissorTest(views.length > 1);
    for (const v of views) {
      const f = v.f, asp = v.w/v.h, base = asp > 1.3 ? 62 : asp > .8 ? 74 : 78, live = !f.dead; cam.fov = base*(1-f.zoom*(f.t === 3 ? .62 : .3)); cam.aspect = asp;
      const o = eye(f), sh = D.shake[f.c] = (D.shake[f.c] || 0)*Math.exp(-dt*7); cam.rotation.order = 'YXZ';
      if (D.over) { // orbit the survivor, whoever is watching
        const w = D.winner, a = w.yaw+Math.PI+.5+D.endT*.55, r = 4.4; const c = V(w.pos.x, w.pos.y+w.h*.62, w.pos.z), d = V(-Math.sin(a), .26, -Math.cos(a)).normalize(), t = Math.min(r, ray(c, d, r+.4)-.4); if (D.endT > .55 || f.dead) { cam.position.copy(c).addScaledVector(d, Math.max(1.4, t)); cam.fov = asp > 1.3 ? 48 : 62; cam.up.set(0, 1, 0); cam.lookAt(c); f.third = true; } else { cam.position.copy(o); cam.rotation.set(f.pitch, f.yaw, 0); }
      } else { cam.position.copy(o); cam.position.y += Math.sin(f.bob*2)*.025*f.sway; cam.rotation.set(f.pitch+rnd(sh, -sh)*.02, f.yaw+rnd(sh, -sh)*.02, -f.in.mx*.012); }
      if (v.flip) cam.rotateZ(Math.PI); cam.updateProjectionMatrix();
      sky.position.copy(cam.position); f.mesh.visible = !!f.third && live; f.foe.mesh.visible = !f.foe.dead;
      gl.setViewport(v.x, v.y, v.w, v.h); gl.setScissor(v.x, v.y, v.w, v.h); Art.res.value.set(v.w*pr, v.h*pr); gl.render(scene, cam); gl.shadowMap.needsUpdate = false;
      if (!f.third && live) {
        for (const g of D.f) g.view.visible = g === f; const z = f.zoom, r = f.rel > 0 ? Math.sin(Math.PI*Math.min(1, f.rel/f.k.rel)) : 0, tall = asp < .8;
        const X = (tall ? .2 : .4)*(1-z), size = (f.t === 4 ? .8 : f.t === 5 ? .95 : 1)*(tall ? .67 : 1), last = f.shotN % 2 ? 1 : 0;
        f.view.position.set(Math.cos(f.bob)*.014*f.sway*(1-z), (tall ? -.44 : -.38)+z*(f.t === 4 ? .08 : tall ? .28 : .2)+Math.abs(Math.sin(f.bob))*.014*f.sway-r*.22-clamp(f.vel.y, -6, 6)*.006, tall ? -1.32 : -.98); f.view.visible = !(f.t === 3 && z > .8);
        f.arms.forEach((a, i) => { const k = f.arms.length < 2 || i === last ? f.kick : 0, side = a.userData.side; a.position.set(f.arms.length > 1 ? side*Math.max(X, tall ? .2 : .24) : X, 0, k*.12); a.scale.setScalar(size); a.rotation.set(.1*(1-z)+k*.13-r*.7, side*.13*(1-z), r*.4*side); });
        const m = f.arms[f.arms.length > 1 ? last : 0]; const M1 = Art.MUZZLE[f.t]*size+.03; f.flash.position.set(m.position.x-Math.sin(m.rotation.y)*M1, (f.t === 4 ? 0 : .09)+Math.sin(m.rotation.x)*M1, m.position.z-M1);
        f.flash.visible = f.flashT > 0; f.flash.rotation.z = Math.random()*6; f.flash.scale.setScalar(f.k.dmg > 25 || f.k.pel ? 1.5 : .8);
        vcam.fov = tall ? 66 : 58; vcam.aspect = asp; vcam.rotation.set(0, 0, v.flip ? Math.PI : 0); vcam.updateProjectionMatrix(); gl.clearDepth(); gl.render(vm, vcam);
      }
    }
    gl.setScissorTest(false);
  }
  return { KIT, EDGE, MAPS, pack, hear, finish: c => { if (D && !D.over) finish(D.f.find(f => f.c === c)); }, begin, end, update, render, look, get state() { return D; }, shake: (c, a) => { if (D) D.shake[c] = Math.max(D.shake[c] || 0, a); }, yawTo: (f, p) => wrap(Math.atan2(-(p.x-f.pos.x), -(p.z-f.pos.z))-f.yaw) };
})();
