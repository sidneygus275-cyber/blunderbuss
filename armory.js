// Every weapon, and the way each piece carries it. Loaded after art.js, which it extends.
// Guns are modelled pointing along -Z with the grip at the origin.
{
const T = THREE, { box, merge } = Art;
let fine = false; // carried guns are small on screen, so they use fewer triangles than first-person ones
const cyl = (a, b, h, x, y, z, rx, rz, n = 14) => Art.cyl(a, b, h, x, y, z, rx, rz, fine ? n : Math.min(n, 9)), ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, fine ? 16 : r > .06 ? 9 : 6, fine ? 11 : r > .06 ? 6 : 4).scale(sx, sy, sz).translate(x, y, z);
// Part colours for each Mark: [lit, shade]. When the two match, the part glows.
// Bone and Ink always carry opposite tones so a weapon stands out from its owner.
const g2 = c => [c, c], HOLE = g2('#17121f');
const PAINT = {
  1: [null,
    { metal: ['#4a5a94', '#1a1838'], trim: ['#ffd23a', '#a83a00'], wood: ['#d4552e', '#5a1230'], cloth: ['#2338ff', '#101566'] },
    { metal: ['#c9763a', '#4a1a30'], trim: ['#ffd23a', '#a83a00'], wood: ['#1f8f86', '#0d2f45'], cloth: ['#1f8f86', '#0d2f45'], glow: g2('#fff2b0') },
    { metal: ['#5b6cae', '#1a2048'], trim: ['#ff4d2e', '#8a1430'], wood: ['#2d3560', '#12152e'], cloth: ['#ff4d2e', '#8a1430'], glow: g2('#ff7a3d') },
    { metal: ['#2c3a8c', '#0d1034'], trim: g2('#12d8ee'), wood: ['#5a4be0', '#1c1466'], cloth: ['#2c3a8c', '#0d1034'], glow: g2('#2ff3ff') },
    { metal: ['#38235f', '#0d0618'], trim: g2('#ff2e63'), wood: ['#7a2cff', '#2a0a6a'], cloth: ['#38235f', '#0d0618'], glow: g2('#ff2e63') }],
  '-1': [null,
    { metal: ['#e4e0f2', '#6a5f98'], trim: ['#ffd23a', '#a83a00'], wood: ['#ff6a48', '#7a1d35'], cloth: ['#ff5533', '#7a1220'] },
    { metal: ['#f0b071', '#8a3f3a'], trim: ['#ffd23a', '#a83a00'], wood: ['#5fd0c2', '#1d5a68'], cloth: ['#5fd0c2', '#1d5a68'], glow: g2('#fff2b0') },
    { metal: ['#ffffff', '#8b97cc'], trim: ['#ff4d2e', '#8a1430'], wood: ['#c3ccec', '#5a659c'], cloth: ['#ff4d2e', '#8a1430'], glow: g2('#ff7a3d') },
    { metal: ['#eef0ff', '#8a86c8'], trim: g2('#c8ff3d'), wood: ['#ffffff', '#a59fe0'], cloth: ['#eef0ff', '#8a86c8'], glow: g2('#c8ff3d') },
    { metal: ['#ffffff', '#b9a6e8'], trim: g2('#ffc21a'), wood: ['#efe6ff', '#9a80d8'], cloth: ['#ffffff', '#b9a6e8'], glow: g2('#ffc21a') }]
};
const p = (slot, ...g) => g.map(x => (x.userData.slot = slot, x));
// a round part turned on a lathe, given as [radius, distance forward]
const turned = (pts, x = 0, y = 0, z = 0, n = 18) => new T.LatheGeometry(pts.map(a => new T.Vector2(a[0], a[1])), fine ? n : Math.ceil(n*.55)).rotateX(-Math.PI/2).translate(x, y, z);
// a flat part cut from a side view, given as [forward, up], smoothed unless hard
const cut = (pts, thick, x = 0, y = 0, z = 0, hard = false) => {
  const v = pts.map(a => new T.Vector3(a[0], a[1], 0)), q = hard ? v : new T.CatmullRomCurve3(v, true, 'centripetal').getPoints(pts.length*(fine ? 4 : 2)), s = new T.Shape(q.map(a => new T.Vector2(a.x, a.y))), b = Math.min(.018, thick*.25);
  return new T.ExtrudeGeometry(s, { depth: thick-b*2, bevelEnabled: true, bevelThickness: b, bevelSize: b*.8, bevelSegments: fine ? 2 : 1 }).translate(0, 0, -thick/2+b).rotateY(Math.PI/2).translate(x, y, z);
};
const guard = (z, y, r = .05, x = 0) => new T.TorusGeometry(r, .011, fine ? 6 : 4, fine ? 16 : 9).rotateY(Math.PI/2).translate(x, y, z);
const band = (r, x, y, z, w = .035) => cyl(r, r, w, x, y, z, Math.PI/2, 0, 18);
const tube = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a => new T.Vector3(...a))), fine ? 30 : 14, r, fine ? 8 : 5);

const GUNS = [null,
  () => [ // pocket flintlock
    ...p('wood', cut([[-.13,-.25],[-.19,-.21],[-.15,-.08],[-.12,.02],[-.04,.075],[.28,.07],[.31,.03],[.1,.01],[.01,-.03],[-.06,-.2]], .085)),
    ...p('metal', turned([[0,-.06],[.05,-.06],[.05,.02],[.043,.05],[.036,.3],[.036,.36],[.055,.4],[.06,.44],[.034,.44]], 0, .095, 0), cut([[-.06,.09],[-.12,.14],[-.1,.2],[-.06,.18],[-.05,.13],[-.01,.1]], .03, .045)),
    ...p('hole', band(.034, 0, .095, -.437, .012)),
    ...p('trim', ball(.052, 0, -.235, .125, 1, .8, 1), guard(-.05, -.035), band(.052, 0, .085, -.22, .03), box(.012, .03, .03, 0, .155, -.38), box(.02, .06, .12, .05, .06, 0))],
  () => [ // twin blunderbuss
    ...p('wood', cut([[-.42,-.16],[-.45,-.02],[-.2,.03],[-.06,.07],[.36,.06],[.38,.0],[.08,-.03],[-.08,-.08],[-.24,-.12]], .12)),
    ...[-.062, .062].flatMap(x => [...p('metal', turned([[0,-.08],[.066,-.08],[.066,.06],[.054,.09],[.048,.5],[.062,.6],[.1,.72],[.112,.74],[.112,.77],[.085,.77]], x, .1, 0), cut([[-.09,.11],[-.15,.17],[-.12,.23],[-.08,.2],[-.06,.15]], .03, x)), ...p('hole', band(.084, x, .1, -.765, .014))]),
    ...p('trim', box(.25, .035, .04, 0, .1, -.2), box(.23, .035, .04, 0, .1, -.46), guard(-.06, -.05, .055), cut([[-.42,-.17],[-.47,-.16],[-.48,0],[-.45,.0]], .13, 0, 0, 0, true))],
  () => [ // crozier rifle: the stock ends in a bishop's crook
    ...p('metal', turned([[0,-.1],[.042,-.1],[.042,.08],[.03,.12],[.024,1.02],[.024,1.08],[.044,1.1],[.044,1.2],[.026,1.2]], 0, .09, 0), box(.03, .03, .1, .055, .1, .03, 0, .5), ball(.024, .09, .1, .075)),
    ...p('hole', band(.026, 0, .09, -1.196, .012), band(.042, 0, .2, .152, .01), band(.052, 0, .2, -.262, .01)),
    ...p('wood', cut([[-.26,-.1],[-.27,.0],[-.12,.05],[.0,.07],[.66,.06],[.68,.03],[.2,.0],[.06,-.03],[.0,-.16],[-.07,-.15],[-.06,-.05]], .07)),
    ...p('metal', turned([[.03,-.15],[.044,-.15],[.044,-.08],[.03,-.05],[.03,.12],[.054,.2],[.054,.26],[.03,.26]], 0, .2, 0)),
    ...p('trim', tube([[0,-.05,.24],[0,-.03,.4],[0,.04,.54],[0,.16,.58],[0,.24,.5],[0,.22,.4],[0,.14,.38],[0,.12,.45]], .028), ball(.042, 0, .13, .455), band(.036, 0, .15, .02, .03), box(.02, .06, .03, 0, .15, -.1), band(.04, 0, .075, -.5), band(.04, 0, .075, -.64), guard(-.02, -.05))],
  () => [ // tower cannon
    ...p('metal', turned([[0,-.2],[.05,-.19],[.06,-.14],[.13,-.12],[.17,-.06],[.17,.04],[.15,.08],[.138,.4],[.125,.62],[.16,.68],[.175,.74],[.165,.8],[.1,.8]], 0, 0, 0, 24)),
    ...p('hole', band(.1, 0, 0, -.79, .02)),
    ...p('trim', band(.178, 0, 0, .0, .04), band(.156, 0, 0, -.3, .045), band(.142, 0, 0, -.54, .035), cyl(.05, .05, .4, 0, 0, -.16, 0, Math.PI/2)),
    ...p('wood', tube([[0,.15,.06],[0,.22,.08],[.02,.25,.02],[.05,.29,.05]], .014))],
  () => [ // crown repeater
    ...p('metal', cut([[-.14,-.0],[-.15,.1],[.02,.13],[.3,.12],[.32,.04],[.1,.02],[-.04,-.0]], .09), turned([[.03,.28],[.036,.28],[.036,.52],[.028,.52]], 0, .08, 0), turned([[.03,.3],[.052,.3],[.052,.34],[.04,.35],[.04,.4],[.052,.41],[.052,.45],[.03,.45]], 0, .08, 0), cyl(.095, .095, .075, 0, -.05, -.17, 0, Math.PI/2, 22)),
    ...p('wood', cut([[-.12,-.2],[-.17,-.17],[-.13,.0],[-.03,.03],[-.05,-.08],[-.06,-.19]], .066)),
    ...p('hole', band(.029, 0, .08, -.518, .012)),
    ...p('trim', cyl(.04, .04, .088, 0, -.05, -.17, 0, Math.PI/2, 14), guard(-.035, -.03, .042), box(.02, .035, .22, 0, .14, -.06), ...Array.from({ length: 5 }, (_, i) => { const a = i*Math.PI*2/5; return new T.ConeGeometry(.018, .085, 6).rotateX(-Math.PI/2).translate(Math.sin(a)*.045, .08+Math.cos(a)*.045, -.55); }), band(.056, 0, .08, -.5, .03))],
  () => [ // royal revolver
    ...p('metal', cut([[-.1,.0],[-.11,.13],[-.03,.17],[.24,.17],[.25,.13],[.24,.0],[.1,-.02]], .07), cyl(.046, .046, .5, 0, .115, -.44, Math.PI/2, 0, 8), cyl(.022, .022, .36, 0, .05, -.38, Math.PI/2), cut([[-.09,.13],[-.17,.18],[-.15,.23],[-.09,.2],[-.05,.16]], .028)),
    ...p('trim', cyl(.095, .095, .17, 0, .08, -.115, Math.PI/2, 0, 24), box(.018, .09, .022, 0, .2, -.66), box(.06, .02, .022, 0, .21, -.66), guard(-.06, -.04, .052), ball(.05, 0, -.245, .15, .9, .7, 1), band(.056, 0, .115, -.67, .035)),
    ...p('hole', ...[0,1,2,3,4,5].map(i => cyl(.02, .02, .174, Math.sin(i*1.047)*.06, .08+Math.cos(i*1.047)*.06, -.115, Math.PI/2)), band(.03, 0, .115, -.694, .014)),
    ...p('wood', cut([[-.12,-.24],[-.19,-.21],[-.16,-.08],[-.11,.03],[.02,.03],[-.02,-.08],[-.06,-.22]], .08))]
];
// The skill tree's weapons, final forms and items live in arsenal.js and borrow these tools.
const cone = (r, l, x, y, z, rx = 0, ry = 0, rz = 0) => new T.ConeGeometry(r, l, fine ? 8 : 5).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
const torus = (r, w, x, y, z, seg = 20) => new T.TorusGeometry(r, w, fine ? 7 : 5, fine ? seg*1.5|0 : seg*.8|0).translate(x, y, z);
const EXTRA = Arsenal.models({ T, p, cut, turned, cyl, ball, box, tube, band, guard, torus, cone }), spec = (t, w) => w ? EXTRA.M[t][w] : null;
// What each Mark bolts on. AX: barrel height, barrel radius, half width, length.
const AX = [0, [.095,.045,.05,.44], [.1,.06,.125,.75], [.09,.034,.045,1.18], [0,.145,.15,.78], [.08,.05,.05,.5], [.115,.05,.05,.68]];
// Lances, bows and sceptres have no barrel to dress, so their parts go round the shaft: rod is [from, to] along it.
const SHAFT = (y, [a, b], mk) => { const at = k => -(a+(b-a)*k), L = b-a; if (mk === 2) return [...p('metal', cyl(.036, .036, L*.4, .085, y, at(.5), Math.PI/2), ball(.036, .085, y, at(.3)), ball(.036, .085, y, at(.7))), ...p('trim', band(.042, .085, y, at(.4), .02), band(.042, .085, y, at(.6), .02), tube([[.085,y+.03,at(.75)],[.07,y+.08,at(.85)],[.03,y+.04,at(.95)]], .011)), ...p('glow', ball(.022, .085, y+.04, at(.5)))];
  if (mk === 3) return [...p('metal', ...[.1,.35,.6,.85].map(k => band(.062, 0, y, at(k), L*.12))), ...p('trim', ...[.22,.48,.73].map(k => band(.068, 0, y, at(k), .018))), ...p('glow', ball(.02, 0, y+.075, at(.48)))];
  if (mk === 4) return [...p('wood', cut([[a,-.04],[a-.03,.09],[a+L*.5,.12],[b,.07],[b,-.05]], .11, 0, y, 0, true)), ...p('glow', ...[.2,.5,.8].map(k => torus(.095, .011, 0, y, at(k))), box(.118, .014, L*.7, 0, y+.03, at(.5)))];
  return [...p('wood', cut([[a-.02,-.05],[a-.1,.08],[a,.15],[a+L*.5,.08],[b,.03],[b-.04,-.05]], .1, 0, y, 0, true)), ...p('glow', new T.OctahedronGeometry(.04).scale(.8, .8, 1.6).translate(0, y+.17, at(.35)), torus(.1, .012, 0, y, at(.3)), torus(.125, .012, 0, y, at(.6)), torus(.15, .012, 0, y, at(.9)))]; };
const UPGRADE = (t, mk, wp = 0) => {
  const X = spec(t, wp); if (mk < 2) return []; if (X && X.rod) return SHAFT(X.ax[0], X.rod, mk); const [y, r, w, L] = X ? X.ax : AX[t], k = t === 4 ? 1.35 : 1;
  if (mk === 2) return [ // steam: a pressure tank, pipes and a gauge
    ...p('metal', cyl(.055*k, .055*k, L*.42, w+.075*k, y, -L*.3, Math.PI/2), ball(.055*k, w+.075*k, y, -L*.51), ball(.055*k, w+.075*k, y, -L*.09)), ...p('trim', band(.061*k, w+.075*k, y, -L*.2, .025), band(.061*k, w+.075*k, y, -L*.4, .025), tube([[w+.075*k,y+.04,-L*.45],[w+.06*k,y+.12,-L*.55],[w*.5,y+.12,-L*.66],[w*.4,y+r*.8,-L*.7]], .016*k), cyl(.05, .05, .03, -w-.02, y+r+.05, -L*.06, Math.PI/2)), ...p('glow', cyl(.036, .036, .034, -w-.02, y+r+.05, -L*.06, Math.PI/2)), ...p('wood', cyl(.014, .014, .1, -w-.02, y+r, -L*.06))];
  const side = (h0, h1) => [[L*.02,-h0],[L*.12,h1],[L*.55,h1*.92],[L*.78,h1*.45],[L*.8,-h0*.5],[L*.6,-h0]];
  if (mk === 3) return [ // chrome: a vented shroud, a top rail and a dot sight
    ...p('metal', cut(side(r*1.1, r*1.55), w*2+.035, 0, y, 0, true)), ...p('hole', ...[.24,.36,.48].map(q => box(w*2+.05, r*.75, L*.055, 0, y+r*.25, -L*q, -.35))),
    ...p('wood', box(.045*k, .03, L*.5, 0, y+r*1.6+.01, -L*.32)), ...p('trim', box(w*2+.045, .022, L*.4, 0, y-r*.55, -L*.36), torus(.045*k, .012, 0, y+r*1.6+.075*k, -L*.2, 14)), ...p('glow', ball(.013, 0, y+r*1.6+.075*k, -L*.2))];
  if (mk === 4) return [ // signal: an angular shell, twin rails and charging coils
    ...p('wood', cut([[-.02,-r*1.2],[-.06,r*1.4],[L*.1,r*2.1],[L*.5,r*1.7],[L*.62,r*.4],[L*.58,-r*1.3]], w*2+.055, 0, y, 0, true)), ...p('metal', ...[1, -1].map(q => cut([[L*.4,0],[L*.42,r*.7],[L*.95,r*.55],[L*1.03,0]], w*2+.02, 0, y+(q > 0 ? r*.95 : -r*1.5), 0, true))),
    ...p('glow', ...[1, -1].map(q => box(.012, r*.4, L*.44, q*(w+.03), y+r*.25, -L*.3, .06)), ...[.68,.78,.88].map(q => torus(Math.max(r, w)*1.15+.01, .012*k, 0, y, -L*q)), box(.03*k, .014, L*.3, 0, y+r*2.02, -L*.24, .09))];
  return [ // void: a dark shell, a floating core, and rings that touch nothing
    ...p('wood', cut([[-.04,-r*1.1],[-.12,r*1.2],[-.02,r*2.6],[L*.2,r*1.7],[L*.42,r*1.5],[L*.56,0],[L*.4,-r*1.4]], w*2+.05, 0, y, 0, true)), ...p('metal', ...[1, -1].map(q => cut([[-.04,0],[-.16,.1*k],[L*.08,.04],[L*.18,0]], .022, q*(w+.03), y+r*.6, 0, true))),
    ...p('glow', new T.OctahedronGeometry(.045*k).scale(.8, .8, 1.7).translate(0, y+r*1.6+.075*k, -L*.27), ...[1, -1].map(q => box(.012, .014, L*.42, q*(w+.028), y, -L*.2)), torus(Math.max(r, w)*1.25, .013*k, 0, y, -L*.66), torus(Math.max(r, w)*1.55+.01, .013*k, 0, y, -L*.8), torus(Math.max(r, w)*1.9+.02, .015*k, 0, y, -L*.96)), ...p('trim', torus(Math.max(r, w)*1.2, .02*k, 0, y, -L*.54))];
};
// The body changes with the weapon: goggles, plating, a visor, then a halo.
const HEAD = [0, [1.22,.31,0], [1.42,.22,.17], [1.46,.27,0], [1.34,.47,0], [1.56,.33,0], [1.56,.34,0]], NECK = [0, [.92,.35], [.62,.4], [1.15,.34], [1.14,.41], [1.24,.36], [1.25,.39]];
const GEAR = (t, mk) => {
  const [hy, hr, hz] = HEAD[t], [ny, nr] = NECK[t], horse = t === 2, flat = (r, w, y) => new T.TorusGeometry(r, w, 5, 20).rotateX(Math.PI/2).translate(0, y, 0), round = (n, f) => Array.from({ length: n }, (_, i) => f(i*Math.PI*2/n));
  const front = (w, d, slot) => horse ? p(slot, ...[1, -1].map(q => box(.05, w*1.5, .24, q*.225, hy, hz, .45))) : p(slot, new T.TorusGeometry(hr+d, w, 6, 18, 2.3).rotateX(Math.PI/2).rotateY(Math.PI+(Math.PI-2.3)/2+2.3).translate(0, hy, 0));
  if (mk === 2) return [...p('trim', ...round(10, a => ball(.035, Math.sin(a)*.555, .05, Math.cos(a)*.555))), ...p('metal', flat(nr, .035, ny)), ...(horse ? p('trim', ...[1, -1].map(q => cyl(.1, .1, .05, q*.22, hy, hz, 0, Math.PI/2))) : p('trim', ...[1, -1].map(q => cyl(.085, .1, .07, q*hr*.42, hy, hr*.97, Math.PI/2)))), ...(horse ? [] : p('wood', flat(hr+.012, .028, hy)))];
  if (mk === 3) return [...p('metal', flat(nr+.01, .05, ny), flat(.545, .045, .06), flat(.4, .03, .36)), ...p('trim', ...round(3, a => box(.16, .1, .05, Math.sin(a)*.53, .2, Math.cos(a)*.53, 0, a))), ...p('metal', cyl(.012, .016, .5, -hr*.8, hy+.42, -.08)), ...p('glow', ball(.028, -hr*.8, hy+.68, -.08))];
  const glowBase = p('glow', flat(.575, .022, .1), flat(nr+.02, .018, ny));
  if (mk === 4) return [...glowBase, ...front(.055, .035, 'glow'), ...p('wood', ...round(4, a => box(.24, .2, .06, Math.sin(a+.785)*.5, .24, Math.cos(a+.785)*.5, -.3, a+.785)))];
  return [...glowBase, ...front(.05, .04, 'glow'), ...p('glow', flat(.21, .018, Art.H[t]+.24), flat(.66, .014, .03)), ...p('wood', ...round(5, a => { const g = new T.ConeGeometry(.09, .42, 4); g.rotateX(-.35).translate(0, .3, .52).rotateY(a+.6); return g; })), ...p('metal', flat(nr+.05, .035, ny-.07))];
};
const MUZZLE = [0, .46, .8, 1.24, .84, .62, .72], GRIP = [0, .08, .1, .02, 0, .09, .1];

// ---- arms and gloves
const limb = (a, b, r1, r2) => { const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), l = d.length(), g = new T.CylinderGeometry(r2, r1, l, fine ? 14 : 8); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))); return g.translate(a[0]+(b[0]-a[0])/2, a[1]+(b[1]-a[1])/2, a[2]+(b[2]-a[2])/2); };
const glove = (x, y, z, s = 1, side = 1) => [ball(.075*s, x, y, z, .95, 1, .95), ...[0,1,2].map(i => ball(.034*s, x-side*.03*s, y+(.045-i*.042)*s, z-.062*s, 1.5, .8, .9)), ball(.03*s, x-side*.05*s, y+.07*s, z-.01*s, .8, .8, 1.7)];
const arm = (sh, el, h, s = 1, side = 1) => [...p('skin', ball(.085*s, ...sh), limb(sh, el, .062*s, .052*s), ball(.055*s, ...el), limb(el, h, .052*s, .046*s), ...glove(...h, s, side)), ...p('trim', (() => { const k = .72, a = el.map((v, i) => v+(h[i]-v)*k), b = el.map((v, i) => v+(h[i]-v)*(k+.12)); return limb(a, b, .068*s, .072*s); })())];
// The gadget that powers a piece's special move, clipped to the left of its gun (on top of the cannon).
const TRICK = (t, n, wp = 0) => {
  if (n < 2) return []; const [y, r, w, L] = wp ? spec(t, wp).ax : AX[t], big = t === 4, x = big ? 0 : -(w+.075), Y = big ? r+.1 : y-.02, z = big ? -.12 : -L*.2, at = (g, dx = 0, dy = 0, dz = 0) => g.translate(x+dx, Y+dy, z+dz), k = big ? 1.5 : 1.05;
  const flask = (dy, l) => [...p('glow', at(cyl(.034*k, .034*k, l, 0, 0, 0, Math.PI/2), 0, dy)), ...p('trim', ...[1, 0, -1].map(q => at(cyl(.042*k, .042*k, .022, 0, 0, 0, Math.PI/2), 0, dy, q*l*.48)))];
  const arm = p('metal', at(box(big ? .05 : .09, big ? .1 : .04, .05), big ? 0 : .045, big ? -.05 : 0));
  let out; if (n === 2) out = [...arm, ...flask(0, .17*k)];
  else if (n === 3) out = [...arm, ...flask(.042*k, .19*k), ...flask(-.042*k, .19*k), ...p('trim', at(cyl(.062*k, .062*k, .026, 0, 0, 0, 0, Math.PI/2, 12), -.035*k), ...Array.from({ length: 8 }, (_, i) => { const a = i*Math.PI/4; return at(box(.026, .026*k, .026*k, 0, 0, 0, a), -.035*k, Math.sin(a)*.07*k, Math.cos(a)*.07*k); }))];
  else if (n === 4) out = [...arm, ...p('glow', at(ball(.058*k, 0, 0, 0), -.03*k)), ...p('trim', ...[0, 1.05, 2.1].map(a => at(new T.TorusGeometry(.082*k, .0095*k, 6, 20).rotateY(a), -.03*k)), ...[1, -1].map(q => at(cyl(.03*k, .03*k, .03, 0, 0, 0), -.03*k, q*.085*k)))];
  else out = [...arm, ...p('glow', at(new T.OctahedronGeometry(.066*k).scale(.8, 1.55, .8), -.05*k), at(new T.TorusGeometry(.115*k, .009*k, 6, 24).rotateX(Math.PI/2), -.05*k), ...[0, 2.09, 4.18].map(a => at(new T.OctahedronGeometry(.022*k), -.05*k+Math.sin(a)*.115*k, 0, Math.cos(a)*.115*k))), ...p('trim', at(new T.TorusGeometry(.05*k, .012*k, 6, 18).rotateX(Math.PI/2), -.05*k, -.1*k))];
  out.forEach(g => g.userData.mk = n); return out;
};
let MK = 1, TK = 1, WP = 0, IT = 0, FN = 0; // what's being built: gun level, gadget level, which weapon, which item, final form or not
const HANG = (t, i) => { const a = WP ? spec(t, WP).ax : AX[t], big = t === 4, x = big ? .24 : a[2]+.045, y = big ? -.16 : a[0]-.12, z = big ? -.1 : -.02; return [...p('trim', cyl(.007, .007, .07, x, y+.05, z)), ...EXTRA.CHARM[i]().map(g => { const u = g.userData; g.scale(1.25, 1.25, 1.25).translate(x, y-.01, z); g.userData = u; return g; })]; };
const put = (t, s, x, y, z) => { s *= 1+(MK-1)*.03; const X = spec(t, WP); return [...(X ? X.make() : GUNS[t]()), ...UPGRADE(t, MK, WP), ...TRICK(t, TK, WP), ...(FN ? X ? X.final() : EXTRA.FIRST[t]() : []), ...(IT ? HANG(t, IT) : [])].map(g => { const u = g.userData; g.scale(s, s, s).translate(x, y, z); g.userData = u; return g; }); };

// How each piece carries its weapon. Origin: the middle of the body at PIVOT height, facing -Z.
const PIVOT = [0, .72, .98, 1.02, .8, 1.02, 1.04];
const REST = [0, .22, .3, .95, .42, .3, .35]; // how far the weapon is lifted when nobody is fighting
const CARRY = [null,
  () => [...put(1, 1.15, .05, .02, -.44), ...arm([.19,.0,0], [.31,-.1,-.2], [.05,-.09,-.36]), ...arm([-.19,.0,0], [-.28,-.12,-.22], [-.03,-.07,-.41], 1, -1)],
  () => [...put(2, 1.05, .37, .02, -.02), // saddle harness: a strap round the neck, a holster plate and two buckles
    ...p('cloth', new T.TorusGeometry(1, .13, 5, 18).rotateX(Math.PI/2).scale(.27, .42, .31).translate(0, -.04, .15), new T.TorusGeometry(1, .11, 5, 18).rotateX(Math.PI/2).scale(.28, .42, .34).rotateX(.5).translate(0, .07, .14), box(.07, .2, .36, .255, .0, .1)),
    ...p('trim', box(.26, .04, .05, .35, -.05, -.04), box(.26, .04, .05, .35, -.05, .22), box(.03, .24, .05, .47, .05, -.04), box(.03, .24, .05, .47, .05, .22), ball(.05, .29, .06, .09, .5, 1, 1), box(.04, .12, .1, -.31, -.04, .12))],
  () => [...put(3, 1, .13, .0, -.3), ...arm([.16,0,0], [.32,-.14,-.08], [.13,-.09,-.27]), ...arm([-.16,0,0], [-.2,-.12,-.32], [.08,.0,-.64], 1, -1)],
  () => [...put(4, 1.05, 0, 0, -.22), ...p('skin', turned([[.17,.24],[.29,.24],[.29,.4],[.25,.44],[.17,.44]], 0, 0, 0, 24)), ...p('trim', ...[0,1,2,3,4,5].map(i => ball(.03, Math.sin(i*1.047+.5)*.23, Math.cos(i*1.047+.5)*.23, -.44)))],
  () => [1, -1].flatMap(k => [...put(5, 1, k*.33, .02, -.4), ...arm([k*.17,.02,0], [k*.38,-.1,-.12], [k*.33,-.07,-.33], 1, k)]),
  () => [...put(6, 1.08, .28, .02, -.46), ...arm([.2,.02,0], [.4,-.1,-.16], [.28,-.09,-.38], 1.05), ...arm([-.2,.02,0], [-.38,-.14,-.08], [-.3,-.06,-.3], 1.05, -1),
    ...p('cloth', turned([[0,.0],[.25,.0],[.25,.03],[.0,.09]], -.3, -.06, -.37, 24)), ...p('trim', new T.TorusGeometry(.25, .032, 6, 20).translate(-.3, -.06, -.385), box(.05, .3, .03, -.3, -.06, -.45), box(.24, .05, .03, -.3, -.02, -.45))]
];
// First person: the same gun with the hand that holds it.
const fore = (h, to, s = 1.15, side = 1) => [...p('skin', ...glove(...h, s, side), limb(to, h, .1, .062)), ...p('trim', limb(h.map((v, i) => v+(to[i]-v)*.3), h.map((v, i) => v+(to[i]-v)*.42), .088, .092))];
const VIEW = [null,
  () => [...put(1, 1.1, 0, 0, 0), ...fore([.01,-.12,.09], [.16,-.42,.6])],
  () => [...put(2, 1, 0, 0, 0), ...fore([.0,-.04,.1], [.2,-.36,.62]), ...fore([-.04,-.01,-.32], [-.34,-.42,.2], 1.1, -1)],
  () => [...put(3, 1, 0, 0, 0), ...fore([.0,-.1,.03], [.18,-.4,.56]), ...fore([-.03,-.0,-.42], [-.34,-.42,.12], 1.05, -1)],
  () => WP ? [...put(4, 1, 0, 0, 0), ...fore([.27,.0,.05], [.34,-.34,.62], 1.2), ...fore([-.27,.0,.05], [-.34,-.34,.62], 1.2, -1)] : [...put(4, 1, 0, 0, 0), ...p('skin', turned([[.18,-.1],[.27,-.1],[.27,.06],[.23,.1],[.18,.1]], 0, 0, .0, 24)), ...p('trim', ...[0,1,2,3,4,5].map(i => ball(.026, Math.sin(i*1.047+.5)*.215, Math.cos(i*1.047+.5)*.215, -.1)))],
  () => [...put(5, 1, 0, 0, 0), ...fore([.0,-.1,.08], [.14,-.42,.58])],
  () => [...put(6, 1, 0, 0, 0), ...fore([.0,-.12,.09], [.16,-.42,.6], 1.2)]
];
const cache = {};
const build = (kind, t, c, mk, tk = 1, wp = 0, it = 0, fn = 0) => cache[[kind, t, c, mk, tk, wp, it, fn]] || (cache[[kind, t, c, mk, tk, wp, it, fn]] = (() => {
  fine = kind === 'v' || kind === 'n' || kind === 'i'; MK = mk; TK = tk; WP = wp; IT = it; FN = fn; const parts = kind === 'i' ? EXTRA.CHARM[t]() : kind === 'g' ? GEAR(t, mk) : kind === 'n' ? put(t, 1, 0, 0, 0) : (kind === 'v' ? VIEW : CARRY)[t](), g = merge(parts), lit = [], shd = [], a = new T.Color(), b = new T.Color();
  for (const q of parts) { const slot = q.userData.slot, col = slot === 'hole' ? HOLE : Array.isArray(slot) ? slot : PAINT[c][q.userData.mk || mk][slot] || (slot === 'glow' ? PAINT[1][2].glow : null), n = q.index ? q.index.count : q.attributes.position.count; if (col) { a.set(col[0]); b.set(col[1]); } else { a.setRGB(-1, 0, 0); b.setRGB(0, 0, 0); } for (let i = 0; i < n; i++) { lit.push(a.r, a.g, a.b); shd.push(b.r, b.g, b.b); } }
  g.setAttribute('aLit', new T.Float32BufferAttribute(lit, 3)); g.setAttribute('aShd', new T.Float32BufferAttribute(shd, 3));
  if (kind === 'c') { g.rotateY(Math.PI); g.attributes.sn.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI)); }
  return g;
})());
// A piece's whole look is one number: 213 is gun 2, armor 1, gadget 3. In front of that come the weapon, the item,
// the second trick and the final form, so 1031213 is a final-form weapon 1 with item 3.
const digits = v => v < 10 ? [v, v, v, 0, 0, 0, 0] : [(v/100|0)%10, (v/10|0)%10, v%10, (v/1000|0)%10, (v/10000|0)%10, (v/100000|0)%10, (v/1e6|0)%10];
const rig = (kind, t, c, set, shadow, mk = 1, d = [1,1,1,0,0,0,0]) => { const g = new T.Group(), k = build(kind, t, c, mk, ...(kind === 'g' ? [] : [d[2], d[3], d[4], d[6]])), m = new T.Mesh(k, set[c].rig); m.castShadow = shadow; m.receiveShadow = shadow; g.add(m, new T.Mesh(k, set[c].line)); return g; };
Object.assign(Art, {
  MUZZLE, REST,
  carried: (t, c, set, shadow, mk) => { const g = rig('c', t, c, set, shadow, digits(mk)[0], digits(mk)); g.position.y = PIVOT[t]; g.rotation.x = -REST[t]; return g; },
  held: (t, c, set, mk) => rig('v', t, c, set, false, digits(mk)[0], digits(mk)),
  digits, gunOnly: (t, c, set, look) => rig('n', t, c, set, true, digits(look)[0], digits(look)), charm: (i, set) => rig('i', i, 1, set, false),
  muzzle: (t, w = 0) => w ? spec(t, w).muzzle : MUZZLE[t], stance: (t, w = 0) => w && spec(t, w).view || [0, 0, 0],
  gunSpan: (t, w = 0) => w ? [-(spec(t, w).back || (t === 2 ? .5 : .34)), spec(t, w).muzzle] : [-.3-(t === 2 ? .18 : t === 3 ? .3 : 0), MUZZLE[t]],
  gear: (t, c, set, mk) => rig('g', t, c, set, false, digits(mk)[1]),
  GLOW: { 1: [0, '#fff', '#fff2b0', '#ff7a3d', '#2ff3ff', '#ff2e63'], '-1': [0, '#fff', '#fff2b0', '#ff7a3d', '#c8ff3d', '#ffc21a'] }
});
}
