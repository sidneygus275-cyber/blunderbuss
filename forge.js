// The Forge's 3D stage: the thing you're upgrading, big and alone. Buying an upgrade changes it on the spot.
const Showcase = (() => {
  const T = THREE, scene = new T.Scene(), sky = Art.sky(), cam = new T.PerspectiveCamera(26, 1, .05, 200), bits = Art.bits(scene, 260), sun = new T.DirectionalLight(0xffffff, 1), hold = new T.Group(); sun.position.set(-.45, 1, .9); scene.add(sky, sun, hold);
  let slot = 0, t = 1, clock = 0, drag = 0, turn = 0, show = 1, shake = 0, flash = 0, pal = 0, len = 0;
  const span = m => new T.Box3().setFromBufferAttribute(m.children[0].geometry.attributes.position), pics = {};
  function set(piece, s, look) { // s: 0 gun, 1 armor, 2 trick, 3 an item on its own
    if (piece !== t || s !== slot) drag = 0; t = piece; slot = s; hold.clear(); const lv = s === 3 ? 1 : Art.digits(look)[s], e = Art.ERA_PALS[lv-1]; pal = e[t % e.length];
    if (s === 1) { const m = Art.piece(t, 1, { mk: look, shadow: false }); m.rotation.y = 0; m.userData.rig.rotation.x = -.06; hold.add(m); len = 0; return; }
    const m = s === 3 ? Art.charm(t, Art.mats.army) : Art.gunOnly(t, 1, Art.mats.army, look), q = span(m), z = (q.min.z+q.max.z)/2, y = (q.min.y+q.max.y)/2; m.position.set(0, -y, -z); hold.add(m); len = Math.max(q.max.z-q.min.z, (q.max.y-q.min.y)*(s === 3 ? 2.6 : 1.15));
  }
  // A small picture of a weapon (or of item number -piece) for the tree. Drawn in a corner of the game's canvas and copied out.
  function thumb(gl, H, piece, look) {
    const key = piece+'_'+look; if (pics[key]) return pics[key]; const w = 132, h = 78, pr = gl.getPixelRatio(), h2 = new T.Group(), m = piece < 0 ? Art.charm(-piece, Art.mats.army) : Art.gunOnly(piece, 1, Art.mats.army, look), q = span(m), sy = q.max.y-q.min.y, sz = q.max.z-q.min.z; m.position.set(0, -(q.min.y+q.max.y)/2, -(q.min.z+q.max.z)/2); h2.add(m); h2.rotation.set(.1, Math.PI/2+.4, 0); hold.visible = false; scene.add(h2); const was = sky.visible; sky.visible = false;
    gl.autoClear = false; gl.shadowMap.autoUpdate = false; Art.fogR.value.set(60, 300); cam.aspect = w/h; const tv = Math.tan(cam.fov*Math.PI/360), d = Math.max(sy*.62/tv, sz*.55/(tv*cam.aspect))+.1; cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.setScissorTest(true); gl.setClearColor(0xffffff, 1); gl.clear(); Art.res.value.set(w*pr, h*pr); gl.render(scene, cam); gl.setScissorTest(false); gl.setClearColor(0x000000, 1);
    const cv = document.createElement('canvas'), W = Math.round(w*pr), X = Math.round(h*pr); cv.width = W; cv.height = X; cv.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height-X, W, X, 0, 0, W, X); scene.remove(h2); hold.visible = true; sky.visible = was; return pics[key] = cv.toDataURL('image/webp', .9);
  }
  return {
    set, thumb,
    hit(piece, s, look) { // the hammer lands: white flash, sparks, a full spin, and the new version is there
      set(piece, s, look); show = 0; shake = flash = 1; turn = -Math.PI*2; const p = Art.PAL[pal], k = s === 1 ? 1 : Math.max(s === 3 ? .16 : .35, len*.42), at = new T.Vector3(0, s === 1 ? Art.H[t]*.5 : 0, 0); bits.clear();
      bits.burst(at, ['#ffd23a', '#fff2b0', '#fff', p.acc], 110, 5.5*k, .075*k, 5*k, 1.1); bits.list().forEach(b => b.floor = -9);
    },
    nudge() { show = .35; turn = -.9; },
    look: dx => { drag += dx*.009; },
    update(dt) { clock += dt; turn += (0-turn)*Math.min(1, dt*4.2); show = Math.min(1, show+dt*2.4); shake *= Math.exp(-dt*7); flash *= Math.exp(-dt*5); bits.update(dt); },
    render(gl, W, H) {
      gl.autoClear = false; gl.shadowMap.autoUpdate = false; Art.fogR.value.set(60, 300); const tall = H > W*.83, w = tall ? W : Math.round(W*.48), y = tall ? Math.round(H*.6) : 0, h = H-y, p = Art.setPal(pal), tv = Math.tan(cam.fov*Math.PI/360);
      sky.userData.set(p); sky.userData.u.sd.value.set(0, .02, -1).normalize(); sky.userData.u.tm.value = clock; cam.aspect = w/h;
      if (len) { hold.rotation.set(.1+Math.sin(clock*.8)*.06, Math.PI/2+.42+Math.sin(clock*.6)*.3+drag+turn, 0); const d = Math.max(len*.62/(tv*Math.min(cam.aspect, 1.25)), (slot === 3 ? .2 : .42)/tv); cam.position.set(0, .16*d/2, d); cam.lookAt(0, .035*d, 0); }
      else { hold.rotation.set(0, -.35+Math.sin(clock*.6)*.35+drag+turn, 0); const Y = Art.H[t], d = Math.max((Y*.68)/tv, .95/(tv*cam.aspect)); cam.position.set(0, Y*.62, d); cam.lookAt(0, Y*.56, 0); }
      const pop = show < 1 ? 1+Math.sin(show*Math.PI)*.22 : 1, z = cam.position.z; hold.scale.set(pop, pop, pop); cam.position.x += (Math.random()-.5)*shake*z*.03; cam.position.y += (Math.random()-.5)*shake*z*.03; cam.updateProjectionMatrix(); sky.position.copy(cam.position);
      const A = Art.mats.army[1]; A.rig.userData.u.uFlash.value = A.body.userData.u.uFlash.value = flash > .02 ? flash : 0;
      gl.setScissorTest(false); gl.setViewport(0, 0, W, H); gl.setClearColor(0x17121f, 1); gl.clear(); gl.setViewport(0, y, w, h); gl.setScissor(0, y, w, h); gl.setScissorTest(true); Art.res.value.set(w*gl.getPixelRatio(), h*gl.getPixelRatio()); gl.render(scene, cam); gl.setScissorTest(false); gl.setClearColor(0x000000, 1);
      A.rig.userData.u.uFlash.value = A.body.userData.u.uFlash.value = 0;
    }
  };
})();

// The face-off before a duel, and the little portraits on the war map: real models, not icons.
const Faceoff = (() => {
  const T = THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 60), spot = [new T.Group(), new T.Group()], sun = new T.DirectionalLight(0xffffff, 1), v = new T.Color(); sun.position.set(-.5, 1, 1.1); scene.add(sun, ...spot); let t = 0, made = [null, null];
  // spinning print rays behind each fighter
  const rays = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, tm: { value: 0 }, c: { value: new T.Vector2() }, r: { value: 1 }, cell: Art.cell }, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=vec4(position.xy,.999,1.); }', fragmentShader: 'varying vec2 q; uniform vec3 a,b; uniform vec2 c; uniform float tm,r,cell; void main(){ vec2 p=(q-c)*vec2(r,1.); float k=step(.5,fract(atan(p.y,p.x)*14./6.2832+tm*.09)); float l=length(p); vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(cell*1.2); float d=step(length(fract(g)-.5),.62*smoothstep(1.5,.2,l)); gl_FragColor=vec4(mix(a,b,max(k*.75,d*(1.-k))),1.); }' })); rays.frustumCulled = false; rays.renderOrder = -5; rays.visible = false; scene.add(rays);
  const shoot = (gl, i, x, y, w, h, bg, roll, side, near = 0) => {
    spot[0].visible = i === 0; spot[1].visible = i === 1; const H0 = made[i].h, tall = w/h < 1.6, d = near || (tall ? 6.1 : 5.6); cam.aspect = w/h; cam.position.set(0, 1.35, d); cam.lookAt(0, H0*.5+.06, 0); cam.rotateZ(roll); cam.clearViewOffset(); cam.setViewOffset(w, h, side*w*(roll ? -1 : 1), 0, w, h); cam.updateProjectionMatrix();
    gl.setViewport(x, y, w, h); gl.setScissor(x, y, w, h); gl.setScissorTest(true); gl.setClearColor(v.set(bg), 1); gl.clear(); rays.visible = !near; if (!near) { const u = rays.material.uniforms; u.a.value.set(bg); u.b.value.set(i ? '#ffe68a' : '#ff8a5c'); u.tm.value = i ? t : -t; u.r.value = w/h; u.c.value.set(-side*2*(roll ? -1 : 1), roll ? .1 : -.1); const hit = t > .5 ? Math.exp((.5-t)*7) : 0; cam.position.x += (Math.random()-.5)*hit*.35; cam.position.y += (Math.random()-.5)*hit*.35; cam.position.z -= Math.min(.7, t*.22)+hit*.5; cam.updateMatrixWorld(); } Art.res.value.set(w*gl.getPixelRatio(), h*gl.getPixelRatio()); gl.render(scene, cam);
  };
  return {
    // a is the other side, b is you
    set(a, b) { t = 0; [a, b].forEach((p, i) => { spot[i].clear(); const m = Art.piece(p.t, p.c, { stars: p.stars || 0, mk: p.look || 1, set: Art.mats.army, shadow: false }); m.rotation.y = 0; spot[i].add(m); made[i] = { m, h: Art.H[p.t] }; }); },
    render(gl, W, H, dt, turned) {
      t += dt; const k = 1-Math.pow(1-Math.min(1, Math.max(0, t-.1)*2.6), 3); Art.fogR.value.set(60, 300); gl.autoClear = false; gl.shadowMap.autoUpdate = false;
      spot.forEach((s, i) => { s.rotation.y = (i ? .62 : -.62)+Math.sin(t*1.4+i)*.07; s.position.set((i ? -1 : 1)*(1-k)*4.5, Math.abs(Math.sin(t*5))*.02, 0); made[i].m.userData.rig.rotation.x = -.5*(1-k)+Math.sin(t*2+i)*.03; });
      const gap = 3; if (H > W) { shoot(gl, 0, 0, H/2+gap, W, H/2-gap, '#ff5533', turned ? Math.PI : 0, -.235); shoot(gl, 1, 0, 0, W, H/2-gap, '#ffd23a', 0, .235); } else { shoot(gl, 1, 0, 0, W/2-gap, H, '#ffd23a', 0, .21); shoot(gl, 0, W/2+gap, 0, W/2-gap, H, '#ff5533', 0, -.21); }
      gl.setScissorTest(false); gl.setClearColor(0x000000, 1);
    },
    portrait(gl, cv, p, bg, H, zoom = 1) { // draw into a corner of the game's canvas, then copy it out
      const S = 190, pr = gl.getPixelRatio(), was = made; spot[0].clear(); const m = Art.piece(p.t, p.c, { mk: p.mk, set: Art.mats.army, shadow: false }); m.rotation.y = -.5; spot[0].add(m); spot[0].position.set(0, 0, 0); spot[0].rotation.y = 0; made = [{ m, h: Art.H[p.t]*1.12 }, was[1]]; m.scale.setScalar(zoom); m.userData.rig.rotation.x = -.12;
      gl.autoClear = false; shoot(gl, 0, 0, 0, S, S, bg, 0, 0, 4.1); cv.width = cv.height = Math.round(S*pr); cv.getContext('2d').drawImage(gl.domElement, 0, gl.domElement.height-Math.round(S*pr), Math.round(S*pr), Math.round(S*pr), 0, 0, cv.width, cv.height); gl.setScissorTest(false); gl.setClearColor(0x000000, 1); made = was; }
  };
})();
