// The Forge screen's 3D stage: the chosen piece on a turning plinth, under its era's sky.
const Showcase = (() => {
  const T = THREE, scene = new T.Scene(), sky = Art.sky(), cam = new T.PerspectiveCamera(34, 1, .1, 200), bits = Art.bits(scene, 220), sun = Art.lamp(scene, 5, 1024), turn = new T.Group();
  const top = Art.toon('#fff', '#000', 'check', { tile: .5, line: .012 }), side = Art.toon('#fff', '#000'), slab = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, .1, 40), top), g = Art.merge([Art.cyl(1.3, 1.45, .3, 0, -.25, 0, 0, 0, 40), Art.cyl(1.6, 1.75, .3, 0, -.6, 0, 0, 0, 40)]);
  slab.position.y = -.05; slab.receiveShadow = true; const base = new T.Mesh(g, side); base.receiveShadow = true; scene.add(sky, slab, base, new T.Mesh(g, Art.outline(Art.INK, 3)), turn);
  let m = null, spin = 0, drag = 0, clock = 0, pop = 1, pal = 0;
  return {
    set(t, mk, fresh) { turn.clear(); m = Art.piece(t, 1, { mk }); turn.add(m); m.rotation.y = 0; pal = Art.ERA_PALS[mk-1][t % Art.ERA_PALS[mk-1].length]; const p = Art.setPal(pal); sky.userData.set(p); sky.userData.u.sd.value.set(-.25, .2, -1).normalize(); for (const [u, a, b] of [[top.userData.u, p.a, p.b], [side.userData.u, p.block, p.block]]) { u.uLit.value.set(a); u.uLit2.value.set(b); u.uShade.value.set(p.shade); } if (fresh) { pop = 0; bits.burst(new T.Vector3(0, 1, 0), ['#ffd23a', '#fff2b0', p.acc], fresh === 'mark' ? 90 : 30, fresh === 'mark' ? 6 : 3.5, .1, 9, 1.4); } },
    look: dx => { drag += dx*.0016; },
    update(dt) { clock += dt; spin += dt*.55+drag; drag *= Math.exp(-dt*5); pop = Math.min(1, pop+dt*2.6); turn.rotation.y = spin; const s = pop < 1 ? 1+Math.sin(pop*Math.PI)*.22 : 1; turn.scale.set(2-s, s, 2-s); if (m) { m.userData.rig.rotation.x = -.05+Math.sin(clock*.9)*.12; } bits.update(dt); },
    render(gl, W, H, PR) {
      const tall = H > W; cam.aspect = W/H; cam.position.set(0, 1.75, tall ? 8.7 : 6.6); cam.lookAt(0, .95, 0); cam.fov = tall ? 38 : 32; cam.clearViewOffset(); if (tall) cam.setViewOffset(W, H, 0, H*.25, W, H); else cam.setViewOffset(W, H, W*.24, 0, W, H); cam.updateProjectionMatrix();
      sky.position.copy(cam.position); sky.userData.u.tm.value = clock; Art.fogR.value.set(60, 300); gl.shadowMap.autoUpdate = true; gl.autoClear = true; gl.setScissorTest(false); gl.setViewport(0, 0, W, H); Art.res.value.set(W*PR, H*PR); gl.render(scene, cam);
    }
  };
})();
