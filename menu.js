// The title screen: both armies charging in extreme slow motion, filmed in six shots.
// Unit poses are plain functions of time, so every shot plays the same way each time round.
const Menu = (() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, k) => a+(b-a)*k, lerp = (a, b, k) => V(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)), ease = k => k*k*(3-2*k);
  const scene = new T.Scene(), sky = Art.sky(), sun = Art.lamp(scene, 15, 1536), bits = Art.bits(scene, 300), cam = new T.PerspectiveCamera(50, 1, .05, 400), units = [], root = new T.Group();
  const ground = Art.toon('#fff', '#000', 'check', { tile: 3, line: .03 }), floor = new T.Mesh(new T.PlaneGeometry(240, 240).rotateX(-Math.PI/2), ground); floor.receiveShadow = true; scene.add(sky, floor, root);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // [piece, x, z, flag]. Bone runs toward -z; Ink is the same army turned round.
  const LINE = [[1,-6.4,3.6],[1,-3.9,2.7],[1,-1.5,3.1,1],[1,1.7,2.6],[1,4.2,3.3],[1,6.7,3.9,1],[2,-2.7,5.1],[2,3.1,5.4],[3,-5.3,5.9],[3,5.6,6.2],[4,-7.9,7],[4,7.9,7.2],[5,.2,5.6],[6,-.9,8,1],[1,-3.4,8.4],[1,2.4,8.1,1]];
  // Flags are strapped to a pole on the bearer's back.
  const flagG = (() => { const g = new T.PlaneGeometry(1.5, .85, 14, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i)+.75; p.setZ(i, Math.sin(x*4.2)*.12*x); p.setY(i, p.getY(i)-x*.06); p.setX(i, x); } g.computeVertexNormals(); return g; })();
  const poleG = Art.merge([Art.cyl(.03, .03, 2.7, 0, 1.35, 0), Art.ball(.07, 0, 2.74, 0)]), clothM = { 1: Art.toon('#2338ff', '#101566', 'plain', { side: T.DoubleSide, min: .3 }), '-1': Art.toon('#ffd23a', '#a83a00', 'plain', { side: T.DoubleSide, min: .3 }) }, poleM = Art.toon('#ffd23a', '#a83a00'), lineM = Art.outline(Art.INK, 2);
  let built = ''; // the menu's armies carry whatever you have forged, so they're rebuilt when that changes
  function muster(marks) { const key = marks.join(); if (key === built) return; built = key; root.clear(); units.length = 0; const top = Math.max(1, ...marks.map(m => Art.digits(m)[0]));
  for (const c of [1, -1]) LINE.forEach(([t, x, z, flag], i) => { const m = Art.piece(t, c, { stars: t === 5 ? 2 : t === 2 && i === 6 ? 1 : 0, mk: c > 0 ? marks[t] : Math.max(1, Math.min(top, 1+(i*7 % top))) }); if (flag) { const f = new T.Group(), cloth = new T.Mesh(flagG, clothM[c]); cloth.position.y = 2.2; cloth.rotation.y = -Math.PI/2+.5; cloth.castShadow = true; f.add(new T.Mesh(poleG, poleM), new T.Mesh(poleG, lineM), cloth); f.position.set(0, .35, -.3); f.rotation.x = -.16; m.add(f); m.userData.flag = cloth; } root.add(m); units.push({ m, t, c, x: x*c, z: z*c, id: i+(c > 0 ? 0 : 7.3), h: Art.H[t], r: m.userData.rig }); }); }
  muster([1,1,1,1,1,1,1]);
  const bone = i => units[i], ink = i => units[LINE.length+i];
  const puffG = new T.IcosahedronGeometry(1, 2), puffs = Array.from({ length: 14 }, () => { const m = new T.Mesh(puffG, Art.dots('#fff')); m.visible = false; scene.add(m); return m; });
  const shotG = Art.merge([Art.cyl(.05, .05, .2, 0, 0, 0, Math.PI/2, 0, 12), Art.ball(.05, 0, 0, .1)]), shot = new T.Group(); shot.add(new T.Mesh(shotG, poleM), new T.Mesh(shotG, lineM)); const ironG = Art.merge([Art.ball(.17, 0, 0, 0)]), iron = new T.Group(), ironM = Art.toon('#4a5a94', '#1a1838'); iron.add(new T.Mesh(ironG, ironM), new T.Mesh(ironG, lineM)); iron.children[0].castShadow = true; shot.scale.setScalar(.75); scene.add(shot, iron);
  let np = 0; const puff = (p, r0, r1, c, t0 = 0, life = 1) => { const m = puffs[np++ % puffs.length]; m.userData = { p, r0, r1, t0, life }; m.material.uniforms.c.value.set(c); };
  const muzzle = u => { u.m.updateMatrixWorld(true); return u.r.localToWorld(V(u.t === 5 ? -.33 : u.t === 2 ? -.37 : u.t === 1 ? -.05 : u.t === 3 ? -.13 : u.t === 6 ? -.28 : 0, .1, u.t === 4 ? 1.06 : u.t === 3 ? 1.56 : u.t === 2 ? .85 : 1)); };
  const volley = (from, n, dir, c) => { for (let i = 0; i < n; i++) { const p = V(from.x+(Math.random()-.5)*10, .7+Math.random()*1.3, from.z+(Math.random()-.5)*8); bits.line(p, p.clone().add(V((Math.random()-.5)*.25, (Math.random()-.5)*.12, dir*(.7+Math.random()*1.1))), c, .035, 9); } };
  const dust = (list, p) => { for (const u of list) bits.burst(V(u.m.position.x, .05, u.m.position.z), [p.a, p.b], 5, 2.2, .1, 5, 5); };

  // Each shot: palette, length in seconds, how slow time runs, where units start, and a camera path.
  const SHOTS = [
    { pal: 0, len: 7.5, slow: .085, off: 0, front: 1, begin(p) { volley(V(0, 0, 0), 26, 1, p.sun); dust(units.slice(0, 7), p); puff(V(-4.5, .6, 7), .6, 2.6, p.sun); puff(V(4.6, .8, 9), .4, 2.2, p.acc, .2); bits.burst(V(4.6, .8, 8.5), [p.acc, p.b, Art.INK], 26, 6, .22, 9, 6); },
      cam: k => [lerp([-4.4,.75,-1.5], [2.6,.95,-1.9], ease(k)), lerp([-2.7,1.25,4], [.7,1.45,4.6], ease(k)), 50, .05-.1*k] },
    { pal: 1, len: 6.5, slow: .06, off: .5, front: 1, begin(p) { const u = bone(6); this.pose(0); const m = muzzle(u); puff(m, .05, .34, '#fff6c8', 0, .7); puff(m.clone().add(V(.1,.12,-.3)), .04, .26, p.sun, .1, .9); for (let i = 0; i < 22; i++) bits.add({ x: m.x+(Math.random()-.5)*.2, y: m.y+(Math.random()-.5)*.2, z: m.z-Math.random()*.7, vx: (Math.random()-.5)*2.4, vy: (Math.random()-.4)*2, vz: -7-Math.random()*6, sx: .055, sy: .055, sz: .055, life: 5, c: i % 3 ? '#ffd23a' : '#fff' }); bits.burst(V(-1, .1, 2.4), [p.a, p.b], 24, 4, .14, 6, 6); volley(V(0, 0, 0), 12, 1, p.acc); },
      pose(k) { const u = bone(6); u.m.position.set(-.6-.1*k, 1.55+.5*Math.sin(k*2.2+.5), 2.1-1.1*k); u.m.rotation.set(.12-.3*k, Math.PI+.12, -.1+.16*k); u.r.rotation.x = .1; },
      cam: k => [lerp([2.7,1.5,.6], [.5,1.15,-2.3], ease(k)), lerp([-.7,2.75,1.7], [-.75,2.85,1], k), 52, .12-.2*k] },
    { pal: 3, len: 6.5, slow: .05, off: 1.2, front: 1, m: V(-2, .8, 2), begin(p) { const u = bone(10); this.pose(0); const m = muzzle(u); this.m = m; puff(m, .1, .42, p.sun, 0, .8); for (let i = 0; i < 7; i++) { const a = i*.9; puff(m.clone().add(V(Math.cos(a)*.36, Math.sin(a)*.36, -.05)), .06, .3, i % 2 ? '#fff6e6' : '#ffd9b0', i*.03, 1); } bits.burst(m, ['#ffd23a', '#ff5533', '#fff6e6'], 34, 4.5, .07, 2, 6); },
      pose(k) { const u = bone(10); u.m.position.set(-2, 0, 2.6+.25*Math.min(1, k*3)); u.m.rotation.set(-.07*Math.min(1, k*4), Math.PI, 0); u.r.rotation.x = -.1; },
      iron(k) { return V(this.m.x, this.m.y+.35*k-.1*k*k, this.m.z-.35-2.1*k); }, cam: k => [lerp([-4.6,.9,-.5], [.5,1.3,-1.6], ease(k)), lerp([-2,1,2], [-1.9,1,1.2], k), 48, -.05+.1*k] },
    { pal: 2, len: 7, slow: .04, off: 1.2, begin(p) { volley(V(0, 0, 1), 16, -1, p.acc); volley(V(0, 0, -2), 12, 1, p.block); dust(units, p); puff(V(3.5, .7, -3), .5, 2.4, p.acc); bits.burst(V(3.5, .7, -3), [p.acc, p.block, Art.INK], 24, 6, .2, 9, 6); },
      bullet: k => V(1.35-1.5*k, 1.3+.05*Math.sin(k*3), 2.2-5.2*k), trail: true,
      cam(k) { const b = this.bullet(k), a = mix(.5, 2.55, ease(k)), r = mix(1.25, 2.1, k); return [V(b.x+Math.sin(a)*r, b.y+.22+.15*k, b.z+Math.cos(a)*r), V(b.x-.05, b.y+.12, b.z-.15), 52, .08*Math.sin(k*4)]; } },
    { pal: 0, len: 7.5, slow: .07, off: -3.1, begin(p) { for (const [x, z, c] of [[-3.5,.3,p.acc],[2.6,-.6,p.sun],[.2,.6,p.b]]) { puff(V(x, .6, z), .5, 2.3, c, Math.random()*.25); bits.burst(V(x, .5, z), [c, Art.INK, Art.BONE, '#6a4fd0'], 26, 7, .2, 9, 7); } volley(V(0, 0, 2), 18, -1, p.sun); volley(V(0, 0, -2), 18, 1, p.acc); },
      cam: k => { const a = mix(1.15, 2.2, k); return [V(Math.sin(a)*mix(10.5, 8, k), mix(1.7, 4.4, ease(k)), Math.cos(a)*mix(10.5, 8, k)), V(0, 1, 0), 50, .03]; } },
    { pal: 1, len: 6.5, slow: .06, off: 0, begin(p) { volley(V(0, 0, 1), 18, -1, p.acc); puff(V(-2.4, .8, -8.6), .5, 2.6, p.acc, .1); bits.burst(V(-2.4, .6, -8), [p.acc, p.block, Art.INK], 24, 6, .2, 8, 6); },
      pose(k) { const u = ink(13); u.m.position.set(.4, 0, -4.9+.25*k); u.m.rotation.set(.04, -.35+.6*ease(k), 0); u.r.rotation.x = -.35+.38*ease(k); },
      cam: k => [lerp([-1.9,.8,-2.5], [1.7,1.35,-2.3], ease(k)), lerp([.3,1.35,-4.9], [.35,1.6,-4.8], k), 48, -.06+.12*k] }
  ];
  let n = 0, t = 0, clock = 0, drag = 0, dragV = 0, cutAt = null;
  function stage(k) {
    const s = SHOTS[n], tau = k*s.len*s.slow; iron.visible = shot.visible = false;
    for (const u of units) { const z = u.z+(s.off-3.6*tau)*u.c, ph = tau*8+u.id*1.7, run = u.t === 4 ? .35 : 1; u.m.visible = u.c > 0 || !s.front; u.m.position.set(u.x+Math.sin(ph*.5)*.08, Math.abs(Math.sin(ph))*.42*run, z); u.m.rotation.set(.16*run+.06*Math.cos(ph*2), (u.c > 0 ? Math.PI : 0)+Math.sin(u.id*5)*.12, Math.sin(ph)*.13*run); u.r.rotation.x = -.05-.1*Math.sin(u.id*3); if (u.m.userData.flag) u.m.userData.flag.rotation.y = -Math.PI/2+.5+Math.sin(tau*9+u.id)*.25; }
    if (s.pose) s.pose(k); if (s.iron) { iron.visible = true; iron.position.copy(s.iron(k)); } if (s.bullet) { shot.visible = true; shot.position.copy(s.bullet(k)); const b = s.bullet(k+.01); shot.lookAt(b); shot.rotateZ(clock*5); }
  }
  function enter(i) { n = i % SHOTS.length; t = 0; const s = SHOTS[n], p = Art.setPal(s.pal); sky.userData.set(p); sky.userData.u.sd.value.set(s.front ? -.25 : .35, .3, s.front ? 1 : -1).normalize(); sun.userData.dir.set(s.front ? -.55 : .5, 1, s.front ? -.75 : .42).normalize(); for (const [k, c] of [['uLit', p.a], ['uLit2', p.b], ['uShade', p.shade]]) ground.userData.u[k].value.set(c); bits.clear(); for (const m of puffs) { m.userData = {}; m.visible = false; } stage(0); s.begin(p); bits.update(.09); }
  function update(dt) {
    clock += dt; const s = SHOTS[n]; if (!still) t += dt; const k = Math.min(1, t/s.len); stage(k);
    const sdt = still ? 0 : dt*s.slow; bits.update(sdt); if (s.trail && Math.random() < dt*26) { const b = s.bullet(k); bits.add({ x: b.x, y: b.y, z: b.z+.12, vx: (Math.random()-.5)*.5, vy: (Math.random()-.5)*.5, vz: 1, sx: .045, sy: .045, sz: .045, life: .09, c: '#ffd23a', spin: 20 }); }
    for (const m of puffs) { const u = m.userData; if (!u.p) continue; const q = Math.min(1, (u.t0+k*(1-u.t0)*.8+.06)/u.life); m.visible = q < .98; m.position.copy(u.p); m.position.y += q*.25; m.scale.setScalar(mix(u.r0, u.r1, Math.sqrt(q))); m.material.uniforms.k.value = q*.9; }
    sky.userData.u.tm.value = clock*.4; drag += dragV; dragV *= Math.exp(-dt*5); drag *= Math.exp(-dt*.9);
    if (!still && !cutAt && t > s.len-.16) { cutAt = n+1; if (api.oncut) api.oncut(); setTimeout(() => { if (cutAt !== null) enter(cutAt); cutAt = null; }, 160); }
  }
  function render(gl, W, H, PR) {
    const s = SHOTS[n], k = Math.min(1, t/s.len), [p, l, fov, roll] = s.cam(k), tall = H > W, d = l.clone().sub(p), sway = .05; // a hand-held drift on top of the path, plus whatever the player drags
    const yaw = Math.sin(clock*.55)*sway+Math.sin(clock*.23+1)*sway*.8+drag, pit = Math.sin(clock*.41+2)*sway*.6; d.applyAxisAngle(V(0, 1, 0), yaw); d.y += pit*d.length();
    cam.position.copy(p); cam.position.y = Math.max(.25, p.y+Math.sin(clock*.7)*.03); cam.up.set(0, 1, 0); cam.lookAt(p.clone().add(d)); cam.rotateZ(roll); cam.fov = tall ? fov+16 : fov-4; cam.aspect = W/H; cam.clearViewOffset(); if (tall) cam.setViewOffset(W, H, 0, H*.03, W, H); else cam.setViewOffset(W, H, W*.05, -H*.05, W, H); cam.updateProjectionMatrix();
    sky.position.copy(cam.position); const f = p.clone().add(l).multiplyScalar(.5); sun.target.position.set(f.x, 0, f.z); sun.position.copy(sun.target.position).addScaledVector(sun.userData.dir, 45); sun.target.updateMatrixWorld();
    Art.fogR.value.set(9, 60); gl.shadowMap.autoUpdate = true; gl.autoClear = true; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); Art.res.value.set(W*PR, H*PR); gl.render(scene, cam);
  }
  const api = { muster, enter, update, render, look: dx => { dragV = Math.max(-.05, Math.min(.05, dragV+dx*.0009)); }, get shot() { return n; }, get time() { return t; }, set time(v) { t = v; }, leave() { cutAt = null; Art.setPal(0); Art.fogR.value.set(60, 320); }, count: SHOTS.length, oncut: null };
  return api;
})();
