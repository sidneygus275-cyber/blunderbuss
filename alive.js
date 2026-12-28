// The pieces are alive: how each one walks, how each one finishes an enemy, and how they break.
// Made by game.js with the board's scene and its animation helper.
const Alive = ({ scene, anim, wait, bits, PS, floor, colours }) => {
  const T = THREE, PI = Math.PI, { sin, abs, max, min, floor: fl, hypot, atan2, random } = Math, ease = t => t < .5 ? 2*t*t : 1-(-2*t+2)**2/2, rnd = (a, b) => a+random()*(b-a), clamp = (v, a, b) => max(a, min(b, v));
  const near = (a, b) => { let d = (b-a) % (PI*2); if (d > PI) d -= PI*2; if (d < -PI) d += PI*2; return a+d; }, V = (x, y, z) => new T.Vector3(x, y, z);
  // ----- breaking: the model itself comes apart along random seams, and the weapon drops with it
  const cuts = {}, mats = {}, bitsOf = t => cuts[t] || (cuts[t] = [0, 1].map(() => {
    const g = Art.geo(t)[0], P = g.attributes.position.array, N = g.attributes.normal.array, S = g.attributes.sn.array, n = P.length/9, C = []; for (let i = 0; i < n; i++) C.push([(P[i*9]+P[i*9+3]+P[i*9+6])/3, (P[i*9+1]+P[i*9+4]+P[i*9+7])/3, (P[i*9+2]+P[i*9+5]+P[i*9+8])/3]);
    const H = Art.H[t], seeds = Array.from({ length: 11 }, (_, i) => [rnd(-.4, .4), (i+.5)/11*H, rnd(-.4, .4)]), own = seeds.map(() => []); C.forEach((c, i) => { let b = 0, bd = 9; seeds.forEach((s, k) => { const d = hypot(c[0]-s[0], (c[1]-s[1])*1.2, c[2]-s[2]); if (d < bd) { bd = d; b = k; } }); own[b].push(i); });
    return own.filter(o => o.length > 2).map(o => { const m = [0, 0, 0]; o.forEach(i => C[i].forEach((v, k) => m[k] += v/o.length)); const p = [], q = [], s = []; for (const i of o) for (let k = 0; k < 9; k++) { p.push(P[i*9+k]-m[k % 3]); q.push(N[i*9+k]); s.push(S[i*9+k]); } const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(p, 3)); e.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); e.setAttribute('sn', new T.Float32BufferAttribute(s, 3)); return [e, m]; }); }));
  for (const c of [1, -1]) mats[c] = Art.toon('#fff', '#000', 'plain', { side: T.DoubleSide });
  const rubble = new T.Group(), falling = []; scene.add(rubble);
  // dir: which way the blow came from. push: how hard. up: how high it all goes.
  function smash(m, dir = V(0, 0, 0), push = 2, up = 2.4) {
    const { t, c } = m.userData, k = colours(c), u = mats[c].userData.u; u.uLit.value.set(k[0]); u.uShade.value.set(k[1]); m.updateMatrixWorld(true); const s = m.scale.y;
    for (const [g, at] of bitsOf(t)[random()*2|0]) { const o = new T.Group(); o.add(new T.Mesh(g, mats[c]), new T.Mesh(g, Art.mats.army[c].line)); o.children[0].castShadow = true; o.position.set(...at).applyMatrix4(m.matrixWorld); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); drop(o, dir, push, up, m.userData.mine ? .3 : 0); }
    if (m.userData.rig && m.userData.rig.visible) { const r = m.userData.rig; r.getWorldPosition(P1); r.getWorldQuaternion(Q1); m.remove(r); r.position.copy(P1); r.quaternion.copy(Q1); r.scale.setScalar(s); drop(r, dir, push*.7, up*1.5, m.userData.mine ? .3 : 0); }
    m.visible = false; const mine = m.userData.mine, e = m.position.clone().setY(m.position.y+.6); if (!mine) bits.burst(e, [k[0], k[1], k[0]], 30, 3.2, .1, 9, 1.1); bits.burst(e, ['#ffd23a', '#fff2b0'], 14, 2.6, .1, 7, 1.6); dust(e.x, e.z, 10); stir(e.x, e.z, 1); Snd.smash(); if (m.userData.onGone) m.userData.onGone();
  }
  const P1 = V(0, 0, 0), Q1 = new T.Quaternion();
  function drop(o, dir, push, up, late) { // late: your own pieces stay out of your eyes at first
    o.visible = !late; rubble.add(o); falling.push({ o, v: V(dir.x*push*rnd(.5, 1.3)+rnd(-.9, .9), rnd(.4, 1)*up, dir.z*push*rnd(.5, 1.3)+rnd(-.9, .9)), w: V(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7)), t: 0, late, life: rnd(2.4, 3.4), s: o.scale.x }); while (falling.length > 72) rubble.remove(falling.shift().o); }
  function update(dt) {
    for (let i = falling.length; i--;) { const f = falling[i], o = f.o; f.t += dt; if (f.t > f.late) o.visible = true; f.v.y -= 9.5*dt; o.position.addScaledVector(f.v, dt); o.rotation.x += f.w.x*dt; o.rotation.y += f.w.y*dt; o.rotation.z += f.w.z*dt; const y = floor(o.position.x, o.position.z)+.07;
      if (o.position.y < y && y-o.position.y < .6) { o.position.y = y; if (f.v.y < -1.6 && random() < .25) Snd.step(); f.v.y *= -.34; f.v.x *= .62; f.v.z *= .62; f.w.multiplyScalar(.5); } if (f.t > f.life) { const k = 1-(f.t-f.life)/.35; if (k <= 0) { rubble.remove(o); falling.splice(i, 1); } else o.scale.setScalar(f.s*k); } }
  }
  const dust = (x, z, n = 5) => { for (let i = 0; i < n; i++) { const a = random()*6.28, s = rnd(.05, .12); bits.add({ x: x+Math.cos(a)*.3, y: .06, z: z+sin(a)*.3, vx: Math.cos(a)*rnd(.4, 1.3), vz: sin(a)*rnd(.4, 1.3), vy: rnd(.2, .9), g: 1.4, spin: 2, sx: s, sy: s, sz: s, life: rnd(.35, .7), c: i % 2 ? '#fff6e6' : '#e8d2b4' }); } };
  // ----- everyone else notices
  const events = []; let clock = 0; const stir = (x, z, k) => { events.push({ x, z, k, t: clock }); if (events.length > 6) events.shift(); };
  // Breathing, glancing about, and jumping when something breaks close by. Worked out from the clock, so pieces never pop.
  function idle(m, seed, on, T0) {
    clock = T0; const u = m.userData, home = u.home, s = u.s; let y = 0, yaw = home+sin(T0*.6+seed*1.9)**7*.5, lean = 0;
    for (const e of events) { const a = T0-e.t, d = hypot(m.position.x-e.x, m.position.z-e.z); if (a < 1.7 && d < 3.4 && d > .3) { const w = max(0, a-d*.07); if (w < .32) y = max(y, sin(w/.32*PI)*.26*e.k*(1-d/3.6)); const k = min(1, w*6)*min(1, (1.7-a)*3); yaw += (near(yaw, atan2(e.x-m.position.x, e.z-m.position.z))-yaw)*k*.75; lean = -.1*k*(1-d/3.4)*e.k; } }
    m.rotation.order = 'YXZ'; m.rotation.x = lean; m.rotation.y = yaw; m.rotation.z = on ? sin(T0*7)*.05 : sin(T0*1.3+seed)*.012; if (s) m.scale.set(s*(1-sin(T0*2.1+seed)*.006), s*(1+sin(T0*2.1+seed)*.012), s*(1-sin(T0*2.1+seed)*.006)); return y;
  }
  const turn = (m, to, sec = .14) => { const a = m.rotation.y, b = near(a, to); return abs(a-b) < .02 ? null : anim(sec, k => { m.rotation.y = a+(b-a)*ease(k); }); };
  const head = (a, x, z) => atan2(x-a.position.x, z-a.position.z);
  // ----- walking. Pawns waddle, bishops glide, rooks grind, queens dash, kings take one heavy step. Knights jump.
  async function walk(m, x, z, { back = true, quick = 1 } = {}) {
    const t = m.userData.t, a = m.position.clone(), D = hypot(x-a.x, z-a.z); m.userData.busy = 1; m.rotation.order = 'YXZ'; if (D < .02) { m.position.set(x, 0, z); return; }
    const h = head(m, x, z), px = (z-a.z)/D, pz = -(x-a.x)/D; await turn(m, h, .12); const R = near(m.rotation.y, h); let step = 0; const beat = (k, n, fn) => { const s = fl(k*n); if (s > step) { step = s; fn(); } };
    const go = (sec, f) => anim(sec*quick, k => { m.rotation.set(0, R, 0); const e = f(k); m.position.x = a.x+(x-a.x)*e; m.position.z = a.z+(z-a.z)*e; });
    if (t === 1) { const n = max(2, Math.round(D*2.6)); Snd.hop(); await go(.2+.19*D, k => { m.position.y = a.y*(1-k)+abs(sin(k*n*PI))*.13; m.rotation.z = sin(k*n*PI)*.2; m.rotation.x = .1; beat(k, n, () => { Snd.step(); dust(m.position.x, m.position.z, 2); }); return k; }); }
    else if (t === 2) await leap(m, x, z, .5*quick, 1.55);
    else if (t === 3) { Snd.wipe(); await go(.26+.11*D, k => { const e = ease(k), w = sin(k*PI*2)*.16*min(1, D/2); m.position.y = a.y*(1-k)+.05*sin(k*PI); m.rotation.z = -Math.cos(k*PI*2)*.17*sin(k*PI); m.rotation.x = .16*sin(k*PI); m.userData.side = w; return e; }); }
    else if (t === 4) { await go(.3+.17*D, k => { const e = k*k*(3-2*k); m.position.y = a.y*(1-k); m.rotation.z = sin(k*90)*.022; m.rotation.x = .05; beat(k, max(3, D*4|0), () => { Snd.grind(); dust(m.position.x, m.position.z, 4); }); return e; }); }
    else if (t === 5) { Snd.wipe(); await go(.26+.085*D, k => { const e = 1-(1-k)**3; m.position.y = a.y*(1-k)+.03; m.rotation.x = .26*(1-k); m.rotation.y = R+(k > .45 ? ease((k-.45)/.55)*PI*2 : 0); if (random() < .5) bits.add({ x: m.position.x, y: rnd(.1, 1.1), z: m.position.z, g: 0, sx: .05, sy: .05, sz: .05, life: .3, c: '#ffd23a' }); return e; }); }
    else { await go(.34, k => { m.position.y = a.y*(1-k)+sin(k*PI)*.3; m.rotation.x = -.14*sin(k*PI); return ease(k); }); dust(x, z, 9); stir(x, z, .45); }
    m.position.set(x, 0, z); m.rotation.set(0, R, 0); Snd.place(t === 4 || t === 6); if (t !== 1) dust(x, z, 3); if (back) await turn(m, m.userData.home);
  }
  // Up and over, along the L: the long way first, then the sideways step.
  async function leap(m, x, z, sec, high, onto) {
    const a = m.position.clone(), s = m.userData.s, far = abs(x-a.x) > abs(z-a.z), R = near(m.rotation.y, head(m, x, z)); m.rotation.order = 'YXZ';
    await anim(.13, k => { m.scale.set(s*(1+.1*k), s*(1-.2*k), s*(1+.1*k)); m.rotation.set(-.25*k, R, 0); m.position.y = a.y*(1-k); }); Snd.jump();
    await anim(sec, k => { const p = min(1, k/.62), q = max(0, (k-.42)/.58), l = ease(p), r = ease(q); m.scale.set(s, s*(1+.12*sin(k*PI)), s); m.position.set(a.x+(x-a.x)*(far ? l : r), sin(k*PI)*high+(onto || 0)*k, a.z+(z-a.z)*(far ? r : l)); m.rotation.set(-.5+k*1.05, R, sin(k*PI)*.16); });
    m.scale.setScalar(s); dust(x, z, 12); stir(x, z, .5);
  }
  // ----- finishing moves
  const chest = m => m.position.clone().setY(m.position.y+Art.H[m.userData.t]*m.scale.y*.6), muzzle = (a, d) => chest(a).addScaledVector(d, .5);
  function fire(a, v, d, look, big) { const p = muzzle(a, d), q = chest(v); bits.line(p, q, '#fff2b0', big ? .09 : .05, .12); bits.burst(p, ['#fff6c8', '#ffd23a', '#ff8a3a'], big ? 22 : 10, big ? 3 : 2, big ? .12 : .08, 3, .35); Snd.shot(a.userData.t, 1, look); }
  const kick = (a, d, k = .12, sec = .16) => { const p = a.position.clone(); return anim(sec, t => { const e = sin(min(1, t*1.2)*PI)*k*(1-t*.4); a.position.x = p.x-d.x*e; a.position.z = p.z-d.z*e; a.rotation.x = -e*1.6; }); };
  const flinch = (v, d, n = 1, sec = .2) => { const p = v.position.clone(); return anim(sec, t => { const e = sin(t*PI)*n; v.position.x = p.x+d.x*.1*e; v.position.z = p.z+d.z*.1*e; v.rotation.x = -.3*e; v.rotation.z = sin(t*40)*.07*n; }); };
  // a finishes v and ends up standing on its square. hit() runs at the moment of the blow.
  async function finish(a, v, look, hit = () => {}) {
    const t = a.userData.t, X = v.position.x, Z = v.position.z, far = hypot(X-a.position.x, Z-a.position.z), d = V(X-a.position.x, 0, Z-a.position.z).normalize(), S = V(X, 0, Z).addScaledVector(d, -.92); a.userData.busy = v.userData.busy = 1; a.rotation.order = v.rotation.order = 'YXZ';
    const face = turn(v, atan2(-d.x, -d.z), .2);
    if (t === 2) { await turn(a, head(a, X, Z), .14); await flinch(v, d, .4, .16); await leap(a, X, Z, .56, 2.3, .5); hit(); const s = v.scale.y; Snd.boom(.8); await anim(.09, k => { v.scale.set(s*(1+.7*k), s*(1-.86*k), s*(1+.7*k)); a.position.y = .5*(1-k); }); smash(v, d, .6, 3.2); a.position.y = 0; await wait(260); }
    else if (t === 3) { await turn(a, head(a, X, Z), .2); await wait(330); fire(a, v, d, look, 1); await Promise.all([kick(a, d), flinch(v, d, .7, .22)]); await wait(430); hit(); smash(v, d, .35, .7); await wait(330); await walk(a, X, Z, { back: false }); }
    else if (t === 4) { await turn(a, head(a, X, Z), .14); const p = a.position.clone(), T0 = .3+.07*far; await anim(.2, k => { a.position.x = p.x-d.x*.2*k; a.position.z = p.z-d.z*.2*k; a.rotation.x = -.12*k; }); await anim(T0, k => { const e = k*k; a.position.x = p.x-d.x*.2+(X-d.x*.55-p.x+d.x*.2)*e; a.position.z = p.z-d.z*.2+(Z-d.z*.55-p.z+d.z*.2)*e; a.rotation.set(.16, a.rotation.y, sin(k*60)*.03); if (random() < .4) { dust(a.position.x, a.position.z, 2); Snd.grind(); } });
      hit(); Snd.boom(); Snd.block(); stir(X, Z, 1); const end = anim(.24, k => { a.position.x = X-d.x*.55*(1-k); a.position.z = Z-d.z*.55*(1-k); a.rotation.x = .16*(1-k); }); await anim(.55, k => { v.position.set(X+d.x*3.4*k, sin(k*PI*.62)*2.6, Z+d.z*3.4*k); v.rotation.set(-k*11, v.rotation.y, k*4); }); smash(v, d, 2.4, 1.6); await end; await wait(280); }
    else if (t === 5) { if (far > 1.1) await walk(a, S.x, S.z, { back: false, quick: .8 }); else await turn(a, head(a, X, Z), .1); const R = a.rotation.y; let n = 0; hit(); await anim(.85, k => { a.rotation.y = R+ease(k)*PI*4; const s = fl(k*9); if (s > n) { n = s; fire(a, v, d, look); v.rotation.z = (s % 2 ? 1 : -1)*.2; v.rotation.x = -.12-.03*s; v.position.x = X+d.x*.02*s; v.position.z = Z+d.z*.02*s; } }); a.rotation.y = R; await wait(170); Snd.boom(.7); smash(v, d, 2, 3.4); await wait(300); await walk(a, X, Z, { back: false, quick: .7 }); }
    else if (t === 6) { if (far > 1.1) await walk(a, S.x, S.z, { back: false }); else await turn(a, head(a, X, Z), .16); await anim(.5, k => { v.rotation.z = sin(k*50)*.05; v.rotation.x = .1*k; }); fire(a, v, d, look, 1); hit(); smash(v, d, 2.6, 2.2); await kick(a, d, .16, .2); await turn(a, a.rotation.y+PI*.8, .26); await wait(360); await walk(a, X, Z, { back: false }); }
    else { if (far > 1.1) await walk(a, S.x, S.z, { back: false, quick: .8 }); else await turn(a, head(a, X, Z), .1); await wait(140); fire(a, v, d, look); await Promise.all([kick(a, d, .08), flinch(v, d, .8, .2)]); await wait(200); const p = a.position.clone(); await anim(.24, k => { a.position.x = p.x+d.x*.34*k*k; a.position.z = p.z+d.z*.34*k*k; a.position.y = sin(k*PI)*.4; a.rotation.x = .5*k; }); hit(); Snd.block(); smash(v, d, 2.3, 2); await wait(260); a.position.y = 0; await walk(a, X, Z, { back: false, quick: .7 }); }
    await face; a.position.set(X, 0, Z); a.scale.setScalar(a.userData.s); await turn(a, a.userData.home, .2);
  }
  // The defender wins: the attacker walks up and gets answered.
  async function answer(a, v, look, hit = () => {}) {
    const X = v.position.x, Z = v.position.z, d = V(X-a.position.x, 0, Z-a.position.z), far = d.length(); d.normalize(); a.userData.busy = v.userData.busy = 1; a.rotation.order = v.rotation.order = 'YXZ'; const e = d.clone().negate();
    const T1 = turn(v, atan2(-d.x, -d.z), .18); if (far > 1.3) await walk(a, X-d.x, Z-d.z, { back: false, quick: .9 }); else await turn(a, head(a, X, Z), .12); await T1; await wait(160); fire(v, a, e, look, 1); hit(); await Promise.all([kick(v, e, .1), flinch(a, e, .9, .22)]); await wait(200); smash(a, e, 2.4, 2.4); await wait(420); await turn(v, v.userData.home, .2);
  }
  return { walk, finish, answer, smash, idle, update, stir, dust, clear() { falling.length = events.length = 0; rubble.clear(); } };
};
