// The Forge's 3D stage: what you have now beside what you'd get, then a reveal when you buy it.
const Showcase = (() => {
  const T = THREE, scene = new T.Scene(), sky = Art.sky(), cam = new T.PerspectiveCamera(26, 1, .05, 200), bits = Art.bits(scene, 260), sun = new T.DirectionalLight(0xffffff, 1), cells = [new T.Group(), new T.Group()]; sun.position.set(-.45, 1, .9); scene.add(sky, sun, ...cells);
  let slot = 0, t = 1, clock = 0, drag = 0, spin = 0, show = 0, pals = [0, 0], full = false, shake = 0;
  const palOf = (lv, side) => { const e = Art.ERA_PALS[lv-1]; return e[(t+side) % e.length]; };
  function fill(i, look) { const c = cells[i]; c.clear(); const gun = slot !== 1 && !full, m = gun ? Art.gunOnly(t, 1, Art.mats.army, look) : Art.piece(t, 1, { mk: look, shadow: false }); if (!gun) { m.rotation.y = 0; if (m.userData.rig) m.userData.rig.rotation.x = -.06; } else { const [a, b] = Art.gunSpan(t); m.position.z = (b+a)/2; } const hold = new T.Group(); hold.add(m); c.add(hold); c.userData = { gun, hold, len: gun ? Art.gunSpan(t)[1]-Art.gunSpan(t)[0] : 0 }; pals[i] = palOf(Art.digits(look)[full ? 0 : slot], 0); }
  const view = (gl, i, x, y, w, h) => {
    const c = cells[i], u = c.userData; cells[0].visible = i === 0; cells[1].visible = i === 1; const p = Art.setPal(pals[i]); sky.userData.set(p); sky.userData.u.sd.value.set(-.15, .1, -1).normalize(); sky.userData.u.tm.value = clock; cam.aspect = w/h; const tv = Math.tan(cam.fov*Math.PI/360);
    if (u.gun) { u.hold.rotation.set(.1+Math.sin(clock*.8)*.06, Math.PI/2+.42+Math.sin(clock*.6)*.3+drag, 0); const d = Math.max((u.len*(t === 3 ? .74 : .64))/(tv*cam.aspect), .5/tv); cam.position.set(0, .16, d); cam.lookAt(0, .02, 0); }
    else { u.hold.rotation.set(0, (full ? spin : -.35+Math.sin(clock*.6)*.35)+drag, 0); const H = Art.H[t], d = Math.max((H*.66)/tv, .95/(tv*cam.aspect)); cam.position.set(0, H*.62, d); cam.lookAt(0, H*.53, 0); }
    const pop = show < 1 ? 1+Math.sin(show*Math.PI)*.2 : 1; u.hold.scale.set(2-pop, pop, 2-pop); cam.position.x += (Math.random()-.5)*shake*.12; cam.position.y += (Math.random()-.5)*shake*.12; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
    gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.setScissorTest(true); gl.clear(); Art.res.value.set(w*gl.getPixelRatio(), h*gl.getPixelRatio()); gl.render(scene, cam);
  };
  return {
    // now and next are looks; next is 0 when there's nothing left to buy
    set(piece, s, now, next) { t = piece; slot = s; full = !next; fill(0, now); if (next) fill(1, next); drag = 0; },
    reveal(piece, look) { t = piece; full = true; fill(0, look); show = 0; shake = 1; spin = -1.4; const p = Art.PAL[pals[0]]; bits.clear(); bits.burst(new T.Vector3(0, Art.H[t]*.5, .3), ['#ffd23a', '#fff2b0', p.acc, '#fff'], 120, 6, .09, 8, 1.5); },
    look: dx => { drag += dx*.009; }, get full() { return full; },
    update(dt) { clock += dt; spin += dt*(full && show < 1 ? 5 : .6); show = Math.min(1, show+dt*1.9); shake *= Math.exp(-dt*6); drag *= Math.exp(-dt*.5); bits.update(dt); },
    render(gl, W, H) {
      gl.autoClear = false; gl.shadowMap.autoUpdate = false; Art.fogR.value.set(60, 300); const tall = H > W*.83, x = 0, w = tall ? W : Math.round(W*.48), y = tall ? Math.round(H*.52) : 0, h = tall ? H-y : H, g = 3; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.setClearColor(0x17121f, 1); gl.clear();
      if (full) view(gl, 0, x, y, w, h); else if (slot === 1 && tall) { view(gl, 0, x, y, w/2-g, h); view(gl, 1, w/2+g, y, w/2-g, h); } else { view(gl, 0, x, y+h/2+g, w, h/2-g); view(gl, 1, x, y, w, h/2-g); } gl.setScissorTest(false); gl.setClearColor(0x000000, 1);
    }
  };
})();

// The face-off before a duel, and the little portraits on the war map: real models, not icons.
const Faceoff = (() => {
  const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), spot = [new T.Group(), new T.Group()], sun = new T.DirectionalLight(0xffffff, 1), v = new T.Color(); sun.position.set(-.5, 1, 1.1); scene.add(sun, ...spot); let t = 0, made = [null, null];
  const shoot = (gl, i, x, y, w, h, bg, roll, side, near = 0) => {
    spot[0].visible = i === 0; spot[1].visible = i === 1; const H0 = made[i].h, tall = w/h < 1.6, d = near || (tall ? 6.1 : 5.6); cam.aspect = w/h; cam.position.set(0, 1.35, d); cam.lookAt(0, H0*.5+.06, 0); cam.rotateZ(roll); cam.clearViewOffset(); cam.setViewOffset(w, h, side*w*(roll ? -1 : 1), 0, w, h); cam.updateProjectionMatrix();
    gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.setScissorTest(true); gl.setClearColor(v.set(bg), 1); gl.clear(); Art.res.value.set(w*gl.getPixelRatio(), h*gl.getPixelRatio()); gl.render(scene, cam);
  };
  return {
    // a is the other side, b is you
    set(a, b) { t = 0; [a, b].forEach((p, i) => { spot[i].clear(); const m = Art.piece(p.t, p.c, { stars: p.stars || 0, mk: p.look || 1, set: Art.mats.army, shadow: false }); m.rotation.y = 0; spot[i].add(m); made[i] = { m, h: Art.H[p.t] }; }); },
    render(gl, W, H, dt, turned) {
      t += dt; const k = 1-Math.pow(1-Math.min(1, t*2.4), 3); Art.fogR.value.set(60, 300); gl.autoClear = false; gl.shadowMap.autoUpdate = false;
      spot.forEach((s, i) => { s.rotation.y = (i ? .62 : -.62)+Math.sin(t*1.4+i)*.07; s.position.set((i ? -1 : 1)*(1-k)*4, Math.abs(Math.sin(t*5))*.02, 0); made[i].m.userData.rig.rotation.x = -.5*(1-k)+Math.sin(t*2+i)*.03; });
      const gap = 3; if (H > W) { shoot(gl, 0, 0, H/2+gap, W, H/2-gap, '#ff5533', turned ? Math.PI : 0, -.235); shoot(gl, 1, 0, 0, W, H/2-gap, '#ffd23a', 0, .235); } else { shoot(gl, 1, 0, 0, W/2-gap, H, '#ffd23a', 0, .21); shoot(gl, 0, W/2+gap, 0, W/2-gap, H, '#ff5533', 0, -.21); }
      gl.setScissorTest(false); gl.setClearColor(0x000000, 1);
    },
    portrait(gl, cv, p, bg, H, zoom = 1) { // draw into a corner of the game's canvas, then copy it out
      const S = 190, pr = gl.getPixelRatio(), was = made; spot[0].clear(); const m = Art.piece(p.t, p.c, { mk: p.mk, set: Art.mats.army, shadow: false }); m.rotation.y = -.5; spot[0].add(m); spot[0].position.set(0, 0, 0); spot[0].rotation.y = 0; made = [{ m, h: Art.H[p.t]*1.12 }, was[1]]; m.scale.setScalar(zoom); m.userData.rig.rotation.x = -.12;
      gl.autoClear = false; shoot(gl, 0, 0, 0, S, S, bg, 0, 0, 4.1); cv.width = cv.height = Math.round(S*pr); cv.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height-Math.round(S*pr), Math.round(S*pr), Math.round(S*pr), 0, 0, cv.width, cv.height); gl.setScissorTest(false); gl.setClearColor(0x000000, 1); made = was; }
  };
})();
