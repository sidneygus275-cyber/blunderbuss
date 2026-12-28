// The title logo: real 3D letters, lit and printed by the same shader as everything else in the game.
const Logo = (() => {
  // Letter shapes from Dela Gothic One (SIL Open Font License): width, then outline.
  const FONT = { B: [894, 'M854 216Q854 148 823 100Q792 53 712 26Q632 0 490 0L40 0Q48 194 48 363Q48 532 40 726L275 726L275 725L488 725Q612 725 684 704Q755 684 784 645Q814 606 814 546Q814 485 772 438Q729 390 626 361Q854 361 854 216M275 543L275 450L467 450Q529 450 554 461Q578 472 578 501Q578 524 552 534Q527 543 467 543M467 183Q519 183 546 188Q574 192 586 204Q598 215 598 235Q598 261 570 272Q541 284 467 284L275 284L275 183'],
    L: [804, 'M284 202Q574 204 764 212Q751 161 748 114Q745 67 745 0L40 0Q48 194 48 363Q48 532 40 726L284 726'],
    U: [920, 'M632 727L880 727L880 329Q878 182 780 86Q681 -10 448 -10Q212 -10 125 82Q38 173 40 322L40 727L288 727L288 338Q288 294 294 266Q301 239 336 215Q372 191 451 191Q537 191 577 216Q617 240 624 270Q632 300 632 347'],
    N: [919, 'M879 725Q872 556 872 363Q872 169 879 0L521 0L279 546L297 0L40 0Q48 194 48 363Q48 531 40 725L408 725L651 164L634 725'],
    D: [893, 'M853 368Q853 257 803 174Q753 91 653 46Q553 0 407 0Q318 0 226 0Q134 0 40 1Q48 198 48 368Q48 540 40 727Q159 737 360 737Q548 737 657 692Q766 646 810 566Q853 485 853 368M435 199Q528 199 559 244Q590 289 590 368Q590 444 558 491Q525 538 435 538Q338 538 290 532L290 199'],
    E: [867, 'M276 183Q656 185 827 194Q820 153 818 110Q817 66 817 0L40 0Q48 194 48 363Q48 532 40 726L817 726L817 545L276 545L276 449Q324 448 418 448Q577 448 747 454L747 282Q577 288 418 288Q324 288 276 287'],
    R: [883, 'M655 250Q667 234 672 225L834 0L562 0Q518 82 423 232L276 232L276 0L40 0Q48 194 48 363Q48 532 40 726L276 726L276 725L481 725Q683 725 763 660Q843 595 843 484Q843 397 800 337Q758 277 655 250M276 533L276 419L411 419Q496 419 540 424Q583 430 600 442Q617 454 617 477Q617 499 601 511Q585 523 541 528Q497 533 411 533'],
    S: [924, 'M140 283Q211 242 305 219Q399 196 480 196Q563 196 597 210Q631 225 631 242Q631 303 445 303Q241 303 149 346Q57 388 57 483Q57 618 169 682Q281 746 460 746Q564 746 674 720Q783 693 871 647Q842 581 810 486Q804 466 800 456Q749 497 646 524Q543 552 464 552Q369 552 336 540Q303 527 303 503Q303 479 348 464Q394 450 480 450Q692 450 788 402Q884 353 884 253Q884 113 782 52Q680 -10 473 -10Q362 -10 247 14Q132 39 40 86Q74 137 96 181Q119 225 140 283'] };
  const T = THREE, scene = new T.Scene(), sun = new T.DirectionalLight(0xffffff, 1), cam = new T.PerspectiveCamera(20, 1, .1, 100), all = new T.Group(), bits = Art.bits(scene, 120); sun.position.set(-.35, .9, .75); scene.add(sun, all);
  const line = Art.outline(Art.INK, 5), side = Art.toon('#2338ff', '#0d1258'), FACE = { bone: Art.toon(Art.BONE, '#4a1560'), gold: Art.toon('#ffd23a', '#d9421c') };
  const shapes = d => { const p = new T.ShapePath(); for (const [, k, a] of d.matchAll(/([MLQC])([-\d ]+)/g)) { const v = a.trim().split(' ').map(n => n/1000); k === 'M' ? p.moveTo(...v) : k === 'L' ? p.lineTo(...v) : k === 'Q' ? p.quadraticCurveTo(...v) : p.bezierCurveTo(...v); } return p.toShapes(); };
  const glyph = (c, face) => { // the front is curved like a pillow as far as the light can tell, so the dots build up toward the bottom
    let sh = shapes(FONT[c][1]); if (!sh.length || T.ShapeUtils.area(sh[0].getPoints()) === 0) sh = []; const g = new T.ExtrudeGeometry(sh, { depth: .26, bevelEnabled: true, bevelThickness: .035, bevelSize: .022, bevelSegments: 2, curveSegments: 9 }).translate(-FONT[c][0]/2000, -.37, -.13), G = g.index ? g.toNonIndexed() : g, cut = i => { const r = G.groups.filter(x => x.materialIndex === i), pos = [], nor = []; for (const { start, count } of r) for (let k = start*3; k < (start+count)*3; k++) { pos.push(G.attributes.position.array[k]); nor.push(G.attributes.normal.array[k]); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return o; };
    const A = cut(0), B = cut(1), p = A.attributes.position, n = A.attributes.normal; for (let i = 0; i < p.count; i++) if (n.getZ(i) > 0) { const v = new T.Vector3(p.getX(i)*.25, p.getY(i)*2.3+.02, .62).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    const o = new T.Group(), hull = Art.merge([A, B]); o.add(new T.Mesh(A, face), new T.Mesh(B, side), new T.Mesh(hull, line)); return o; };
  const parts = []; // each: [thing, resting x, y, tilt, size, delay]
  const word = (w, x, y, s, gap, face, wob) => { const ws = [...w].map(c => FONT[c][0]/1000*s*gap), sum = ws.reduce((a, b) => a+b); let at = x-sum/2; [...w].forEach((c, i) => { const g = glyph(c, face), px = at+ws[i]/2; at += ws[i]; all.add(g); parts.push([g, px, y+Math.sin((i/(w.length-1)-.5)*Math.PI)*.0+Math.cos((i/(w.length-1)-.5)*2.2)*wob, -(i/(w.length-1)-.5)*wob*.9, s*(1+(i % 2)*.05), parts.length*.055]); }); return at; };
  word('BLUNDER', 0, .5, 1, .97, FACE.bone, .16); const end = word('BUSS', -1.02, -.52, 1.12, .97, FACE.gold, .05);
  const gun = Art.gunOnly(2, 1, Art.mats.view, 1); { const h = new T.Group(); gun.rotation.y = -Math.PI/2; h.add(gun); all.add(h); parts.push([h, end+.5, -.52, .1, 2.05, .75]); }
  const tam = Art.piece(1, 1, { mk: 1, set: Art.mats.view, shadow: false }); tam.rotation.y = 0; tam.userData.rig.visible = false; const peek = new T.Group(); peek.add(tam); all.add(peek);
  let t = 0, kick = 9, w0 = 1;
  const back = k => { const c = 1.9; return 1+(c+1)*(k-1)**3+c*(k-1)**2; };
  return {
    enter() { t = 0; kick = 9; }, bang() { if (t < 1.4 || kick < .5) return false; kick = 0; const m = parts[parts.length-1]; bits.burst(new T.Vector3(m[1]+1.15, m[2]+.16, .2), ['#ffd23a', '#fff2b0', '#ff5533', '#fff'], 34, 3.4, .06, 3, .7); return true; },
    box: (W, H) => H > W*.83 ? [0, Math.round(H*.018), W, Math.round(Math.min(W*.56, H*.32))] : [Math.round(W*.015), Math.round(H*.02), Math.round(Math.min(W*.46, H*1.05)), Math.round(Math.min(W*.26, H*.6))],
    render(gl, W, H, PR, dt, top) {
      t += dt; kick += dt; bits.update(dt); const [x, y0, w, h] = this.box(W, H), y = y0+top, tv = Math.tan(cam.fov*Math.PI/360), d = Math.max(3.42/(tv*w/h), 1.36/tv); cam.aspect = w/h; cam.position.set(0, .08, d); cam.lookAt(0, .08, 0); cam.updateProjectionMatrix();
      const hit = Math.exp(-kick*7); all.rotation.set(-.06+Math.sin(t*.9)*.03, -.1+Math.sin(t*.7)*.09, .045); all.position.x = -hit*.12;
      parts.forEach(([o, px, py, r, s, wait], i) => { const k = Math.max(0, Math.min(1, (t-.15-wait)/.32)), e = back(k), last = i === parts.length-1; o.visible = k > 0; o.position.set(px-(last ? hit*.3 : 0), py+Math.sin(t*1.7+i*.8)*.012+(last ? 0 : hit*.1*Math.sin(i*2.1+kick*30)), (1-e)*3); o.rotation.set(0, 0, r+(1-e)*(i % 2 ? .6 : -.6)+(last ? hit*.4 : 0)); o.scale.setScalar(Math.max(.01, s*(.5+.5*e))); });
      const u = parts[2], up = back(Math.max(0, Math.min(1, (t-1)/.4))), dip = kick < 1.6 ? Math.min(1, kick*9)*Math.min(1, (1.6-kick)*4) : 0; peek.position.set(u[1], u[2]-.95+up*.56-dip*.3, -.2); peek.scale.setScalar(.74); peek.visible = t > 1; tam.rotation.y = Math.sin(t*.8)*.5;
      Art.fogR.value.set(500, 900); gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.clearDepth(); gl.setViewport(x, H-y-h, w, h); Art.res.value.set(w*PR, h*PR); gl.render(scene, cam); gl.setViewport(0, 0, W, H); gl.autoClear = true;
    }
  };
})();
