// The skill trees. Every piece starts with one weapon and can unlock two completely different ones, a final form
// for each of the three, and a second trick. Items are shared by the whole army: each piece carries one.
// This file holds what they are and how they look. duel.js decides what they do.
const Arsenal = (() => {
  // A weapon's `kit` replaces parts of the piece's own kit in duel.js. `way` says how it fights:
  // flame, beam, throw, swing or ring. Without one it fires ordinary bullets.
  const bare = { pel: undefined, rocket: undefined, scope: undefined }, W = (name, info, rate, kit, final) => ({ name, info, rate, kit: { ...bare, ...kit }, final });
  // rate: power, reach, speed, out of 5
  const TREE = [null,
    [ W('Pocket flintlock', 'A quick little pistol. No tricks, no trouble.', [2,3,4], null, ['Triple tap', 'Every third shot fires three bullets.']),
      W('Tin Dragon', 'A flamethrower. Short reach, and whatever it touches keeps burning.', [4,1,5], { gun: 'Tin Dragon', way: 'flame', dmg: 2.8, pel: 4, gap: .09, mag: 48, rel: 1.5, spread: .12, near: 5, far: 9, reach: 9.5, kick: .002, like: 5.5, burn: 1.5 }, ['Blue flame', 'Reaches 30% further and burns twice as long.']),
      W('Cracker box', 'Lobs firecrackers that bounce round corners, then go off.', [4,3,2], { gun: 'Cracker box', way: 'throw', dmg: 54, gap: .55, mag: 6, rel: 1.4, spread: .01, near: 20, far: 24, kick: .02, like: 9, shot: { m: 'cracker', speed: 21, grav: 15, blast: 3.3, bounce: 4, soft: .55, life: 1.35 } }, ['String of ten', 'Every cracker throws out three smaller ones.']) ],
    [ W('Twin blunderbuss', 'Two barrels of scrap. Brutal up close.', [5,1,2], null, ["Dragon's breath", 'The scrap comes out burning.']),
      W('The Long Lance', 'No bullets. Pull the trigger and Hob charges in point first.', [5,1,3], { gun: 'The Long Lance', way: 'swing', dmg: 56, gap: .8, mag: 5, rel: 1, spread: .05, near: 60, far: 7, reach: 4.3, arc: .42, lunge: 22, rush: .2, kick: .01, like: 2.5 }, ['Thunder tip', 'A hit sets off a thunderclap that throws them back and slows them.']),
      W('Saddle gatling', 'Eight barrels that spin up slowly, then never seem to stop.', [3,3,5], { gun: 'Saddle gatling', dmg: 10.5, gap: .07, mag: 80, rel: 2.1, spread: .035, near: 13, far: 34, kick: .004, like: 9, spin: .9 }, ['Already spinning', 'Full speed from the first shot.']) ],
    [ W('Crozier rifle', 'One heavy shot from a long way off.', [5,5,1], null, ['Through the wall', 'Shots go through cover at 60% strength.']),
      W('Vigil Lamp', 'A beam of light that gets hotter the longer you hold it on them.', [3,4,5], { gun: 'Vigil Lamp', way: 'beam', dmg: 5.6, gap: .08, mag: 60, rel: 1.6, spread: 0, near: 60, far: 25, reach: 26, kick: .001, like: 12 }, ['Second sun', 'You heal for a quarter of the damage it does.']),
      W('Compline Bow', 'Looses three arrows that bend toward their target.', [3,4,2], { gun: 'Compline Bow', way: 'throw', dmg: 19, gap: .85, mag: 6, rel: 1.2, spread: .01, near: 60, far: 40, kick: .01, like: 13, scope: .3, shot: { m: 'arrow', speed: 27, grav: 0, home: 1.5, n: 3, fan: .09, life: 2 } }, ['The flock', 'Five arrows instead of three.']) ],
    [ W('Tower cannon', 'Rockets. Close counts.', [5,4,2], null, ['Falling star', 'Shells steer themselves toward the enemy.']),
      W('The Great Bell', 'One toll hits everything in front of it, even behind a wall.', [4,2,2], { gun: 'The Great Bell', way: 'ring', dmg: 50, gap: 1, mag: 4, rel: 1.5, spread: .1, near: 60, far: 9, reach: 10, arc: .75, kick: .03, like: 6 }, ['Second toll', 'It rings again half a second later.']),
      W('The Sawmill', 'Spinning blades that bounce off every wall in the arena.', [4,4,3], { gun: 'The Sawmill', way: 'throw', dmg: 42, gap: .7, mag: 5, rel: 1.5, spread: .006, near: 60, far: 40, kick: .03, like: 9, shot: { m: 'saw', speed: 23, grav: 0, bounce: 5, soft: 1, life: 2.6, cut: .45 } }, ['Twin blades', 'Throws two at once.']) ],
    [ W('Sable and Ash', 'Two repeaters. Bullets everywhere.', [3,2,5], null, ['Both barrels', 'Both guns fire on every shot.']),
      W('Crescent twins', 'Thrown blades that come back. They cut on the way out and on the way home.', [4,3,3], { gun: 'Crescent twins', way: 'throw', dmg: 33, gap: .4, mag: 6, rel: 1.3, spread: .004, near: 60, far: 19, kick: .008, like: 9, shot: { m: 'moon', speed: 25, grav: 0, back: .62, life: 2.4 } }, ['The way home', 'Returning blades hit twice as hard.']),
      W('Needle and Thread', 'Needles stick in. Seven of them, and the thread pulls tight.', [4,3,5], { gun: 'Needle and Thread', way: 'throw', dmg: 7, gap: .1, mag: 28, rel: 1.4, spread: .022, near: 60, far: 30, kick: .003, like: 9, shot: { m: 'needle', speed: 46, grav: 0, life: 1.2, pins: 7, pop: 74 } }, ['Short stitch', 'Five needles are enough.']) ],
    [ W('Royal revolver', 'Six careful shots.', [4,4,2], null, ['Last word', 'The last bullet in the cylinder hits twice as hard.']),
      W('Storm sceptre', 'Sends out a slow storm that strikes anyone it drifts past.', [4,3,1], { gun: 'Storm sceptre', way: 'throw', dmg: 24, gap: 1.05, mag: 4, rel: 1.5, spread: .004, near: 60, far: 26, kick: .02, like: 9, shot: { m: 'storm', speed: 11, grav: 0, home: .8, life: 3.4, zap: 4.4, every: .2, bolt: 11 } }, ['Storm front', 'Strikes twice as often.']),
      W('The Gavel', 'A hammer. Miss, and the crack in the floor still gets there.', [5,2,2], { gun: 'The Gavel', way: 'swing', dmg: 62, gap: .9, mag: 5, rel: 1.1, spread: .06, near: 60, far: 14, reach: 3.7, arc: .8, lunge: 15, rush: .17, kick: .04, like: 5, crack: 42 }, ['Order, order', 'The crack splits three ways.']) ]];
  // [name, what it does, seconds to recharge, icon]
  const TRICKS = [null,
    [['Sidestep', 'A burst of speed that shots pass straight through.'], ['Fishhook', 'Throws a line and yanks the enemy over to you.', 7]],
    [['L-charge', 'Two steps forward, one to the side, one big slam.'], ['Horseshoes', 'Drops three. Nobody should stand on one.', 8]],
    [['Vanish', 'Turns invisible for three seconds, or until you fire.'], ['Blink', 'Steps out of one place and into another, up to nine metres ahead.', 5.5]],
    [['Castle', 'Raises an instant wall.'], ['Little Marrow', 'Sets down a small tower that shoots for you.', 13]],
    [['Nova', 'Blades in every direction.'], ['Encore', 'Three seconds of double-time firing with no reloads.', 11]],
    [['Decree', 'A shield, and a little health back.'], ['Adjourn', 'The enemy moves at half speed for three seconds.', 8]]];
  const TWIST = ['', '', 'Lasts longer and hits harder', '', 'Using it heals 20']; // what trick levels 3 and 5 add to a second trick
  const ITEMS = [null, ['Frost vial', 'Hits slow the enemy down.', 160], ['Ember tin', 'Hits leave the enemy burning.', 200], ["Leech's coin", 'Heals you for 12% of the damage you do.', 240], ['Greased boots', 'Your dash is ready almost twice as often.', 160], ['Thorn collar', 'Whoever hurts you takes 20% of it back.', 200], ['Spare heart', 'Once per duel, heals 35 when you drop below a quarter.', 260], ['Bent die', 'One hit in six counts double.', 220], ['Deep pockets', '40% more rounds.', 160]];

  // ---- models. h holds armory.js's tools. Weapons point along -Z with the grip at the origin; h.p colours a part,
  // by slot name or by its own [lit, shade] pair.
  const FIRE = ['#ff7a1f', '#c02c10'], RED = ['#ff4a3a', '#8a1430'], STEEL = ['#dfe6f5', '#6a76a8'], BLUE = ['#57c8ff', '#1d4fc0'], GOLD = ['#ffd23a', '#a83a00'], CREAM = ['#fff2d8', '#c08a5a'], SUN = ['#fff2a8', '#fff2a8'], NEON = ['#8ff0ff', '#8ff0ff'];
  const models = h => { const { T, p, cut, turned, cyl, ball, box, tube, band, guard, torus, cone } = h, { sin, cos, PI } = Math, ring = (n, f) => Array.from({ length: n }, (_, i) => f(i*PI*2/n, i)), R = PI/2;
    const saw = (r, x, y, z, w = .03, n = 12) => { const g = [...p(STEEL, cyl(r*.86, r*.86, w, x, y, z, 0, R, 22), ...ring(n, a => new T.ConeGeometry(r*.2, r*.36, 4).rotateX(.5).translate(0, r*.96, 0).rotateX(a).translate(x, y, z))), ...p('trim', cyl(r*.3, r*.3, w*1.7, x, y, z, 0, R, 12))]; return g; };
    const moon = (s, x, y, z, rot = 0) => { const q = []; for (let i = 0; i <= 10; i++) { const a = -1.9+i*.38; q.push([cos(a)*s, sin(a)*s]); } for (let i = 10; i >= 0; i--) { const a = -1.75+i*.35; q.push([cos(a)*s*.72-s*.26, sin(a)*s*.86]); } const g = cut(q, .035, 0, 0, 0, true); g.rotateX(rot).translate(x, y, z); return g; };
    // ax: barrel height, barrel radius, half width, length: where the steam, chrome, signal and void parts go.
    // rod: for things without a barrel, where along the shaft they go instead.
    const M = [null,
      [null,
        { ax: [.1,.06,.07,.5], muzzle: .66, make: () => [ // Tin Dragon
          ...p('wood', cut([[-.13,-.25],[-.19,-.21],[-.15,-.08],[-.12,.02],[-.02,.06],[.12,.05],[.1,.0],[.01,-.03],[-.06,-.2]], .085)),
          ...p('metal', turned([[0,-.12],[.07,-.12],[.09,-.06],[.09,.12],[.06,.18],[.045,.22],[.045,.42],[.085,.5],[.1,.56],[.085,.6],[.05,.6]], 0, .1, 0)),
          ...p(RED, cyl(.085, .085, .3, 0, -.06, -.26, R, 0, 16), ball(.085, 0, -.06, -.41), ball(.085, 0, -.06, -.11)), ...p('trim', band(.092, 0, -.06, -.2, .03), band(.092, 0, -.06, -.33, .03), tube([[0,-.06,-.48],[0,-.05,-.55],[0,.02,-.54],[0,.06,-.5]], .018), guard(-.05, -.035)),
          ...p('hole', band(.07, 0, .1, -.6, .012)), ...p('trim', ...[1, -1].map(q => cone(.03, .16, q*.06, .2, -.46, -.5, q*.35)), ...ring(6, a => cone(.018, .07, sin(a)*.075, .1+cos(a)*.075, -.62, -R))), ...p(SUN, ...[1, -1].map(q => ball(.026, q*.075, .15, -.5))), ...p(FIRE, cone(.03, .1, 0, .015, -.63, -R)) ],
          final: () => [...p(BLUE, cone(.045, .2, 0, .1, -.72, -R), cone(.03, .13, 0, .015, -.68, -R)), ...p('trim', ...[1, -1].map(q => cut([[.18,.0],[.1,.02],[-.05,.2],[.0,.06],[-.12,.12],[-.06,.0]], .02, q*.1, .14, 0, true)))] },
        { ax: [.12,.1,.1,.44], muzzle: .56, make: () => [ // Cracker box
          ...p('wood', cut([[-.13,-.25],[-.19,-.21],[-.15,-.08],[-.12,.02],[-.02,.06],[.12,.05],[.1,.0],[.01,-.03],[-.06,-.2]], .085)),
          ...p('metal', turned([[0,-.08],[.12,-.08],[.13,-.02],[.11,.02],[.11,.38],[.15,.46],[.15,.5],[.11,.5]], 0, .14, 0)), ...p('hole', band(.11, 0, .14, -.496, .012)), ...p('trim', band(.122, 0, .14, -.1, .03), band(.122, 0, .14, -.28, .03), guard(-.05, -.035)),
          ...p(RED, ...[-1, 0, 1].map(i => cyl(.034, .034, .2, .155, .13+i*.075, -.2, R)), cyl(.05, .05, .16, 0, .14, -.48, R)), ...p(SUN, ...[-1, 0, 1].map(i => cyl(.036, .036, .03, .155, .13+i*.075, -.2, R)), band(.052, 0, .14, -.5, .025)), ...p('wood', ...[-1, 0, 1].map(i => tube([[.155,.13+i*.075,-.1],[.16,.15+i*.075,-.06],[.18,.16+i*.075,-.05]], .008))) ],
          final: () => [...p(RED, ...ring(8, a => cyl(.03, .03, .17, sin(a)*.18, .14+cos(a)*.18, -.34, R))), ...p(SUN, ...ring(8, a => cyl(.032, .032, .025, sin(a)*.18, .14+cos(a)*.18, -.37, R))), ...p('trim', torus(.18, .012, 0, .14, -.3))] }],
      [null,
        { ax: [.08,.05,.06,1.1], rod: [-.2,.9], muzzle: 1.75, view: [.1,.0,.2], make: () => [ // The Long Lance
          ...p('wood', turned([[0,-.55],[.05,-.55],[.06,-.45],[.045,-.3],[.05,.1],[.085,.18]], 0, .08, 0)), ...p('trim', turned([[.05,.12],[.24,.1],[.25,.14],[.1,.34],[.09,.36]], 0, .08, 0, 24)),
          ...p(CREAM, turned([[.09,.3],[.075,.6],[.05,1.1],[.035,1.4]], 0, .08, 0)), ...p(RED, ...[0,1,2,3].map(i => tube(Array.from({ length: 7 }, (_, j) => { const a = j*.55+i*0, z = .36+i*.26+j*.036, r = .088-(z-.3)*.045; return [sin(a*2)*r, .08+cos(a*2)*r, -z]; }), .016))), ...p('metal', turned([[.036,1.38],[.07,1.42],[.05,1.5],[0,1.76]], 0, .08, 0)), ...p('trim', band(.055, 0, .08, -1.38, .035), ball(.06, 0, .08, .56)) ],
          final: () => [...p(NEON, ...ring(3, a => tube([[sin(a)*.09,.08+cos(a)*.09,-1.36],[sin(a+.5)*.15,.08+cos(a+.5)*.15,-1.46],[sin(a+.2)*.07,.08+cos(a+.2)*.07,-1.54],[sin(a+.7)*.12,.08+cos(a+.7)*.12,-1.66]], .012)), torus(.13, .012, 0, .08, -1.4)), ...p('trim', cut([[1.3,.0],[1.36,.0],[1.42,.16],[1.3,.08]], .02, 0, .08, 0, true), cut([[1.3,.0],[1.36,.0],[1.42,-.16],[1.3,-.08]], .02, 0, .08, 0, true))] },
        { ax: [.1,.12,.13,.7], muzzle: .86, make: () => [ // Saddle gatling
          ...p('wood', cut([[-.42,-.16],[-.45,-.02],[-.2,.03],[-.06,.07],[.1,.06],[.08,-.03],[-.08,-.08],[-.24,-.12]], .12)), ...p('metal', turned([[0,-.14],[.13,-.14],[.15,-.08],[.15,.1],[.12,.14],[0,.14]], 0, .1, 0, 22), ...ring(8, a => cyl(.026, .026, .66, sin(a)*.082, .1+cos(a)*.082, -.46, R)), cyl(.03, .03, .7, 0, .1, -.46, R)),
          ...p('trim', cyl(.12, .12, .03, 0, .1, -.3, R, 0, 20), cyl(.12, .12, .03, 0, .1, -.54, R, 0, 20), cyl(.118, .118, .045, 0, .1, -.75, R, 0, 20), cyl(.02, .02, .14, .2, .1, 0, 0, R), cyl(.02, .02, .12, .27, .05, 0), ball(.035, .27, -.02, 0)), ...p('hole', ...ring(8, a => cyl(.016, .016, .02, sin(a)*.082, .1+cos(a)*.082, -.79, R))),
          ...p('cloth', cut([[-.12,.2],[-.1,.44],[.12,.44],[.1,.2]], .16, 0, 0, 0, true)), ...p(SUN, ...[-.06, 0, .06].map(z => ball(.028, 0, .45, z))) ],
          final: () => [...p('glow', torus(.13, .016, 0, .1, -.42), torus(.13, .016, 0, .1, -.64)), ...p('trim', ...ring(6, a => cone(.02, .09, sin(a)*.15, .1+cos(a)*.15, -.12, -R)), cut([[-.3,.03],[-.36,.2],[-.24,.1],[-.2,.24],[-.14,.08]], .03, 0, 0, 0, true))] }],
      [null,
        { ax: [.09,.05,.06,.7], rod: [.02,.62], muzzle: 1.02, make: () => [ // Vigil Lamp
          ...p('wood', turned([[0,-.34],[.04,-.34],[.045,-.28],[.03,-.2],[.03,.62]], 0, .05, 0)), ...p('trim', band(.045, 0, .05, .24, .04), band(.042, 0, .05, -.1), band(.042, 0, .05, -.5), tube([[0,.05,-.6],[0,.24,-.66],[0,.34,-.82],[0,.28,-.95],[0,.2,-.92]], .022)),
          ...p('metal', turned([[.05,.66],[.13,.68],[.13,.71],[.05,.72]], 0, .05, 0, 6), turned([[.05,.98],[.13,.98],[.15,1.01],[.12,1.04],[.07,1.04]], 0, .05, 0, 6), ...ring(6, a => cyl(.011, .011, .28, sin(a)*.115, .05+cos(a)*.115, -.84, R))), ...p(SUN, turned([[0,.71],[.085,.72],[.095,.84],[.085,.97],[0,.98]], 0, .05, 0, 14)), ...p('hole', band(.068, 0, .05, -1.035, .012)) ],
          final: () => [...p(SUN, ...ring(10, a => cone(.018, .14, sin(a)*.2, .05+cos(a)*.2, -.84, 0, 0, a))), ...p('trim', torus(.165, .014, 0, .05, -.84, 26))] },
        { ax: [.05,.04,.05,.4], rod: [-.02,.3], muzzle: .5, make: () => [ // Compline Bow
          ...p('wood', tube([[0,.78,-.1],[0,.66,-.24],[0,.4,-.34],[0,.14,-.28],[0,.0,-.22],[0,-.14,-.28],[0,-.4,-.34],[0,-.6,-.24],[0,-.7,-.1]], .03), cyl(.04, .04, .2, 0, .0, -.23)), ...p('trim', band(.05, 0, .1, -.26, .03), band(.05, 0, -.1, -.26, .03), tube([[0,.78,-.1],[0,.86,-.04],[0,.9,-.12],[0,.84,-.17]], .022), tube([[0,-.7,-.1],[0,-.78,-.04],[0,-.82,-.12],[0,-.76,-.17]], .022)),
          ...p(CREAM, cyl(.006, .006, .72, 0, .41, .0, -.26), cyl(.006, .006, .64, 0, -.36, .0, .28)), ...p('metal', ...[.05, 0, -.05].map(y => cyl(.01, .01, .66, 0, .03+y, -.24, R)), ...[.05, 0, -.05].map(y => cone(.026, .08, 0, .03+y, -.6, -R))), ...p(RED, ...[.05, 0, -.05].map(y => box(.03, .035, .09, 0, .03+y, .04))) ],
          final: () => [...p(CREAM, ...[1, -1].flatMap(q => [0,1,2,3].map(i => cut([[.0,.0],[.05,.02],[-.02-i*.03,.2-i*.03],[-.05,.06]], .012, 0, q > 0 ? .3+i*.1 : -.26-i*.1, -.3, true)))), ...p('glow', ball(.035, 0, .16, -.3), ball(.035, 0, -.16, -.3))] }],
      [null,
        { ax: [0,.17,.18,.7], muzzle: .8, tone: 1, make: () => [ // The Great Bell
          ...p(GOLD, turned([[.05,-.1],[.1,-.08],[.16,.0],[.19,.18],[.22,.38],[.28,.56],[.38,.7],[.4,.76],[.34,.76],[.2,.5],[.15,.2]], 0, 0, 0, 28)), ...p('metal', band(.205, 0, 0, -.22, .03), band(.25, 0, 0, -.46, .03), ball(.09, 0, 0, -.7), cyl(.025, .025, .5, 0, 0, -.42, R), turned([[0,-.2],[.06,-.19],[.07,-.1],[.0,-.06]], 0, 0, 0)), ...p('wood', ...[1, -1].map(q => cyl(.045, .045, .3, q*.26, 0, -.05, 0, R))) ],
          final: () => [...p('glow', torus(.42, .018, 0, 0, -.72, 30), torus(.33, .014, 0, 0, -.58, 28)), ...p('trim', ...ring(8, a => ball(.035, sin(a)*.4, cos(a)*.4, -.76)))] },
        { ax: [0,.12,.17,.5], muzzle: .84, make: () => [ // The Sawmill
          ...p('metal', turned([[0,-.2],[.1,-.18],[.17,-.1],[.17,.16],[.12,.2],[.0,.2]], 0, 0, 0, 22), ...[1, -1].map(q => cut([[.1,-.1],[.1,.1],[.5,.07],[.56,.0],[.5,-.07]], .035, q*.09, 0, 0, true))), ...saw(.27, 0, 0, -.56, .035, 14), ...p('wood', cut([[.0,.14],[.02,.24],[.3,.22],[.34,.12]], .1, 0, 0, 0, true)), ...p('trim', band(.178, 0, 0, 0, .04), cyl(.04, .04, .24, 0, 0, -.5, 0, R), cyl(.04, .04, .4, 0, 0, -.05, 0, R)), ...saw(.15, .22, 0, -.02, .02, 10), ...saw(.15, -.22, 0, -.02, .02, 10) ],
          final: () => [...saw(.23, .13, 0, -.6, .028, 12), ...saw(.23, -.13, 0, -.6, .028, 12), ...p('glow', cyl(.05, .05, .32, 0, 0, -.6, 0, R, 12))] }],
      [null,
        { ax: [.04,.03,.04,.3], rod: [-.05,.12], muzzle: .5, make: () => [ // Crescent twins
          ...p('wood', turned([[0,-.12],[.035,-.12],[.04,-.06],[.032,.06],[.04,.14]], 0, .0, 0)), ...p('trim', ball(.045, 0, 0, .13), band(.045, 0, 0, -.14, .03)), ...p(STEEL, moon(.34, 0, .02, -.2)), ...p('trim', moon(.2, 0, .02, -.17)) ],
          final: () => [...p('glow', tube(Array.from({ length: 9 }, (_, i) => { const a = -1.7+i*.425; return [0, .02+sin(a)*.36, -.2-cos(a)*.36]; }), .013)), ...p('trim', cone(.03, .12, 0, .38, -.12, .3), cone(.03, .12, 0, -.34, -.12, PI-.3))] },
        { ax: [.08,.04,.05,.46], muzzle: .66, make: () => [ // Needle and Thread
          ...p('wood', cut([[-.12,-.2],[-.17,-.17],[-.13,.0],[-.03,.03],[-.05,-.08],[-.06,-.19]], .066)), ...p('metal', cut([[-.14,.0],[-.15,.11],[.02,.14],[.24,.12],[.26,.04],[.1,.02]], .07)), ...p(STEEL, turned([[.026,.24],[.022,.44],[0,.66]], 0, .08, 0)), ...p('trim', band(.036, 0, .08, -.26, .03), guard(-.035, -.03, .042)),
          ...p('wood', cyl(.09, .09, .02, 0, -.06, -.12, 0, 0, 18), cyl(.09, .09, .02, 0, -.2, -.12, 0, 0, 18)), ...p(RED, cyl(.07, .07, .13, 0, -.13, -.12, 0, 0, 18), tube([[.06,-.1,-.14],[.09,.02,-.26],[.03,.1,-.36],[0,.09,-.46]], .007)) ],
          final: () => [...p(SUN, tube(Array.from({ length: 14 }, (_, i) => [sin(i*1.1)*.045, .08+cos(i*1.1)*.045, -.26-i*.022]), .008)), ...p(STEEL, ...[1, -1].map(q => cyl(.008, .012, .3, q*.06, .12, -.3, R+q*0)))] }],
      [null,
        { ax: [.05,.05,.06,.6], rod: [-.1,.5], muzzle: .92, make: () => [ // Storm sceptre
          ...p('trim', turned([[0,-.36],[.05,-.35],[.055,-.28],[.03,-.24],[.032,.5],[.06,.54],[.05,.6]], 0, .02, 0)), ...p('wood', turned([[.036,-.1],[.045,-.08],[.045,.1],[.036,.12]], 0, .02, 0)), ...p('metal', ...ring(4, a => tube([[sin(a)*.04,.02+cos(a)*.04,-.56],[sin(a)*.17,.02+cos(a)*.17,-.68],[sin(a)*.16,.02+cos(a)*.16,-.82],[sin(a)*.05,.02+cos(a)*.05,-.92]], .02))), ...p(NEON, ball(.105, 0, .02, -.74)), ...p('trim', band(.04, 0, .02, -.3, .03), box(.03, .12, .03, 0, .02, -.98), box(.03, .03, .09, 0, .02, -.98)) ],
          final: () => [...p(NEON, torus(.22, .012, 0, .02, -.74, 28), ...ring(5, a => ball(.03, sin(a)*.22, .02+cos(a)*.22, -.74))), ...p('metal', ...ring(4, a => cone(.03, .16, sin(a+.785)*.13, .02+cos(a+.785)*.13, -.92, -R)))] },
        { ax: [.05,.05,.06,.6], rod: [-.1,.6], muzzle: .9, view: [-.95,.0,.1], make: () => [ // The Gavel
          ...p('wood', turned([[0,-.34],[.045,-.34],[.05,-.26],[.035,-.2],[.04,.76]], 0, .02, 0), cyl(.15, .15, .46, 0, .02, -.78, 0, 0, 22)), ...p('trim', cyl(.175, .175, .07, 0, .24, -.78, 0, 0, 22), cyl(.175, .175, .07, 0, -.2, -.78, 0, 0, 22), cyl(.158, .158, .03, 0, .02, -.78, 0, 0, 22), band(.052, 0, .02, .26, .04)), ...p('metal', cyl(.14, .14, .05, 0, .3, -.78, 0, 0, 22), cyl(.14, .14, .05, 0, -.26, -.78, 0, 0, 22), band(.048, 0, .02, -.56, .05), band(.048, 0, .02, -.4, .03)) ],
          final: () => [...p('trim', ...ring(6, a => cone(.035, .12, sin(a)*.14, .38, -.78+cos(a)*.14))), ...p('glow', cyl(.162, .162, .02, 0, .1, -.78, 0, 0, 22), cyl(.162, .162, .02, 0, -.06, -.78, 0, 0, 22)), ...p('metal', cone(.08, .2, 0, -.36, -.78, PI))] }]];
    // Final forms of the six starting weapons.
    const FIRST = [null,
      () => [...p('metal', ...[1, -1].map(q => turned([[0,-.02],[.036,-.02],[.03,.3],[.044,.36],[.024,.36]], q*.075, .08, 0))), ...p('hole', ...[1, -1].map(q => band(.024, q*.075, .08, -.357, .012))), ...p('trim', box(.2, .03, .035, 0, .08, -.16))],
      () => [...p(FIRE, ...[-.062, .062].flatMap(x => [cone(.05, .16, x, .1, -.82, -R), cone(.026, .1, x+.04, .14, -.82, -R), cone(.026, .1, x-.04, .15, -.82, -R)])), ...p('trim', ...[1, -1].map(q => cut([[.62,.0],[.7,.06],[.56,.2],[.58,.08],[.44,.14],[.5,.02]], .02, q*.17, .1, 0, true)))],
      () => [...p('trim', ...[.72,.86,1].map((z, i) => torus(.055+i*.012, .012, 0, .09, -z))), ...p('glow', ...ring(3, a => cyl(.008, .008, .46, sin(a)*.05, .09+cos(a)*.05, -.86, R)))],
      () => [...p('trim', ...ring(4, a => cut([[.5,.0],[.72,.0],[.6,.2],[.44,.22]], .025, 0, .13, 0, true).rotateZ(a+.785))), ...p(SUN, ...ring(8, a => cone(.026, .1, sin(a)*.15, cos(a)*.15, -.84, -R)))],
      () => [...p('metal', turned([[.024,.28],[.026,.28],[.026,.46],[.02,.46]], 0, .0, 0)), ...p('hole', band(.02, 0, 0, -.458, .012)), ...p('trim', box(.03, .1, .03, 0, .04, -.34), ...[1, -1].map(q => cut([[-.1,.04],[-.16,.12],[-.04,.1],[.06,.06]], .015, q*.055, .02, 0, true)))],
      () => [...p('glow', box(.012, .02, .42, .042, .13, -.44), box(.012, .02, .42, -.042, .13, -.44)), ...p('trim', ...ring(5, a => cone(.02, .09, sin(a)*.055, .115+cos(a)*.055, -.72, -R)), cut([[-.1,.17],[-.14,.28],[-.06,.22],[-.02,.3],[.03,.21],[.08,.27],[.08,.17]], .03, 0, 0, 0, true))]];
    // Items hang off the weapon on a short cord. Built round the origin, about a tenth of a metre tall.
    const CHARM = [null,
      () => [...p(BLUE, turned([[0,0],[.045,0],[.052,.04],[.02,.08],[.02,.11],[0,.11]], 0, 0, 0).rotateX(R).translate(0, -.12, 0)), ...p(CREAM, cyl(.024, .024, .035, 0, .0, 0))],
      () => [...p('metal', cyl(.045, .045, .09, 0, -.06, 0, 0, 0, 6)), ...p(FIRE, cone(.034, .09, 0, .02, 0)), ...p(SUN, box(.094, .03, .03, 0, -.06, 0), box(.03, .03, .094, 0, -.06, 0))],
      () => [...p(GOLD, cyl(.06, .06, .018, 0, -.05, 0, R, 0, 20)), ...p(RED, cyl(.03, .03, .024, 0, -.05, 0, R, 0, 14))],
      () => [...p('wood', cut([[-.03,.02],[-.03,-.1],[.08,-.1],[.075,-.06],[.03,-.045],[.025,.02]], .05)), ...p(SUN, box(.055, .018, .12, 0, -.105, -.025), box(.056, .02, .06, 0, .02, 0))],
      () => [...p('metal', torus(.05, .012, 0, -.05, 0, 16)), ...p(STEEL, ...ring(8, a => cone(.012, .045, sin(a)*.075, -.05+cos(a)*.075, 0, 0, 0, -a)))],
      () => [...p(RED, ...[1, -1].map(q => ball(.036, q*.026, -.03, 0, 1, 1, .7)), cone(.056, .09, 0, -.085, 0, PI, 0, 0))],
      () => [...p(CREAM, box(.085, .085, .085, 0, -.06, 0, .5)), ...p('hole', ...[1, -1].flatMap(q => [ball(.011, q*.044, -.045, -.02), ball(.011, q*.044, -.075, .02)]), ball(.012, 0, -.015, 0))],
      () => [...p('cloth', ball(.055, 0, -.07, 0, 1, 1.05, .8)), ...p('trim', band(.03, 0, -.012, 0, .02).rotateX(0), cyl(.026, .036, .03, 0, .002, 0))]];
    return { M, FIRST, CHARM };
  };
  return { TREE, TRICKS, TWIST, ITEMS, models };
})();
if (typeof module !== 'undefined') module.exports = Arsenal;
