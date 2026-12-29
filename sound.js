// Every sound in the game, drawn like the art is: big, bouncy and a bit silly. There are no recordings here.
// Each sound is worked out sample by sample once, kept, and then played at a slightly different pitch every time.
const Snd = (() => {
  let opt = { sound: 1, music: 1 }; // replaced by the player's settings
  const SR = 32000, PI2 = Math.PI*2, { sin, exp, min, max, abs, floor, random, tanh } = Math, mtof = m => 440*2**((m-69)/12);
  let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647, rr = (a, b) => a+(b-a)*rnd();
  // ----- tools
  const osc = (len, f, amp, shape = sin2) => { const o = new Float32Array(len*SR|0); let p = 0; for (let i = 0; i < o.length; i++) { const t = i/SR, q = typeof f === 'number' ? f : f(t); p += q/SR; if (p >= 1) p -= floor(p); o[i] = shape(p, q/SR)*amp(t); } return o; };
  const sin2 = p => sin(p*PI2), saw = (p, d) => { let v = 2*p-1; if (p < d) { const x = p/d; v -= x+x-x*x-1; } else if (p > 1-d) { const x = (p-1)/d; v -= x*x+x+x+1; } return v; }, reed = p => sin(p*PI2)+.35*sin(p*3*PI2)+.16*sin(p*5*PI2), flute = p => sin(p*PI2)+.14*sin(p*2*PI2)+.05*sin(p*3*PI2);
  const nz = (len, amp) => { const o = new Float32Array(len*SR|0); for (let i = 0; i < o.length; i++) o[i] = (rnd()*2-1)*amp(i/SR); return o; };
  const filt = (b, f, q, kind = 'bp') => { let a = 0, c = 0; const o = new Float32Array(b.length), k = 1/q, still = typeof f === 'number'; let g = 0; for (let i = 0; i < b.length; i++) { if (!i || !still && !(i & 15)) g = Math.tan(Math.PI*min(.45, max(30, still ? f : f(i/SR))/SR)); const d = 1/(1+g*(g+k)), h = (b[i]-a*(g+k)-c)*d, m = a+g*h, l = c+g*m; a = m+g*h; c = l+g*m; o[i] = kind === 'bp' ? m*k : kind === 'lp' ? l : h; } return o; };
  const dec = (tau, at = .002) => t => min(1, t/at)*exp(-t/tau), hump = (len, at, rel) => t => min(1, t/at)*min(1, max(0, len-t)/rel), slide = (a, b, len) => t => a*(b/a)**min(1, t/len);
  const mix = (len, ...parts) => { const o = new Float32Array(len*SR|0); for (const [b, g = 1, at = 0, rate = 1] of parts) lay(o, b, g, at, rate); return o; };
  const lay = (o, b, g, at, rate = 1, wrap) => { const s = at*SR|0, n = floor(b.length/rate)-1; for (let i = 0; i < n; i++) { let j = s+i; if (j >= o.length) { if (!wrap) break; j %= o.length; } if (rate === 1) o[j] += b[i]*g; else { const x = i*rate, k = x|0; o[j] += (b[k]+(b[k+1]-b[k])*(x-k))*g; } } };
  const fat = (b, d) => { for (let i = 0; i < b.length; i++) b[i] = tanh(b[i]*d); return b; };
  const room = (b, g = .3, tail = .12) => { const o = new Float32Array(b.length+tail*SR|0); o.set(b); let lp = 0; [[.013, 1], [.021, -.8], [.034, .65], [.053, -.5], [.079, .35]].forEach(([d, a]) => { const s = d*SR|0; for (let i = 0; i < b.length && i+s < o.length; i++) { lp += (b[i]-lp)*.4; o[i+s] += lp*a*g; } }); return o; };
  const bars = (len, modes, click = 0) => { const o = new Float32Array(len*SR|0); for (const [f, a, tau] of modes) for (let i = 0; i < o.length; i++) { const t = i/SR; o[i] += sin(t*f*PI2)*a*exp(-t/tau); } if (click) lay(o, filt(nz(.012, dec(.003, .0005)), 2600, 1), click, 0); return o; };
  // ----- characters: the things cartoons are made of
  const boing = (f, len, deep = 1) => { const v = t => 6+13*(t/len), src = osc(len, t => f*(1+.35*t/len)*(1+.05*sin(PI2*v(t)*t)), t => min(1, t/.003)*exp(-t/(len*.36)), saw); return mix(len, [filt(src, t => 1150+900*deep*exp(-t/(len*.6))*sin(PI2*v(t)*t+1.2), 5), 1.5], [filt(src, 420, 2), .5], [osc(len, f*2, t => .25*exp(-t/(len*.3))), 1]); };
  const whistle = (a, b, len, vib = .012, curve = 1) => { const f = t => a*(b/a)**(min(1, t/len)**curve)*(1+vib*sin(t*PI2*7.5)*min(1, t*6)), e = hump(len, .02, .05); return mix(len, [osc(len, f, e, flute), .8], [filt(nz(len, e), f, 6), .5]); };
  const pop = (f = 420, len = .09) => mix(len, [osc(len, t => f*(1+1.9*min(1, t/.028)), dec(len*.24, .001)), 1], [filt(nz(.02, dec(.004, .0004)), 1800, 1), .6]);
  const tok = (f, len = .16, soft = 1) => bars(len, [[f, 1, .045*soft], [f*2.76, .45, .022*soft], [f*5.4, .2, .009*soft]], .6);
  const bang = (len, top, body, drive) => { const n = filt(nz(len, dec(len*.26, .0008)), t => 700+top*exp(-t/(len*.18)), .8, 'lp'), m = filt(nz(len, dec(len*.2, .001)), t => 620+900*exp(-t/(len*.2)), 1.3), s = osc(len, t => body*(.42+1.9*exp(-t/.03)), dec(len*.16, .001)); return filt(fat(mix(len, [n, 1.6], [m, 2.4], [s, .6]), drive), 110, .7, 'hp'); }; // the punch sits where a phone speaker can play it
  const brass = (m, len, bright = 1, wah = 0, bend = 0) => { const f = mtof(m), src = osc(len, t => f*(1-.05*exp(-t/.018))*2**(bend*max(0, t/len-.35)/12)*(1+.007*sin(t*PI2*5.6)*min(1, t*3)), hump(len, .014, .05), saw); return filt(src, wah ? t => 420+1500*(wah > 0 ? sin(min(1, t/len*1.25)*Math.PI)**1.4 : exp(-t/.09)) : t => (700+f*2.2*bright)*(.45+.55*min(1, t/.05))*(1-.25*t/len), wah ? 2.4 : 1.1, wah ? 'bp' : 'lp'); };
  const bell = (f, len = .7) => bars(len, [[f, .8, len*.3], [f*2.01, .45, len*.2], [f*2.98, .35, len*.13], [f*4.15, .2, len*.07], [f*5.4, .12, len*.04]], .4);
  const talk = (len, f, vow, amp, air = .06) => { const F = k => t => { const x = min(.999, t/len)*(vow.length-1), i = x|0; return vow[i][k]+(vow[min(vow.length-1, i+1)][k]-vow[i][k])*(x-i); }, src = osc(len, f, amp, saw), n = nz(len, t => amp(t)*air); for (let i = 0; i < src.length; i++) src[i] += n[i]*3; return fat(mix(len, [filt(src, F(0), 6), 1.3], [filt(src, F(1), 8), 1], [filt(src, F(2), 8), .5]), 1.4); };
  const A = [780, 1250, 2600], O = [480, 860, 2500], U = [330, 720, 2300], E = [330, 2200, 2950], EH = [560, 1800, 2600];
  // Six throats. Nobody speaks a real word.
  const V = [null, { f: 390, s: 1.22 }, { f: 205, s: 1.02, neigh: 1 }, { f: 250, s: 1.06, air: .22 }, { f: 92, s: .8 }, { f: 330, s: 1.12 }, { f: 138, s: .9 }], sz = (v, k) => v.map(x => x.map(y => y*k));
  const cry = { ow: (v, n) => { const l = .2+.03*n; return talk(l, t => v.f*(1.5-.55*t/l+(n === 1 ? .3*t/l : 0))*(v.neigh ? 1+.09*sin(t*PI2*17) : 1), sz([[A, U], [EH, A, O], [O, E]][n], v.s), hump(l, .008, .08), v.air); },
    go: v => talk(.24, t => v.f*(1.1+.7*min(1, t/.09))*(v.neigh ? 1+.12*sin(t*PI2*15) : 1), sz([U, A, A], v.s), hump(.24, .012, .07), v.air),
    ha: v => { const h = i => talk(.12, t => v.f*(1.45-.1*i-t*1.4), sz([EH, A], v.s), hump(.12, .01, .06), .14); return mix(.62, ...[0, 1, 2, 3].map(i => [h(i), 1-.12*i, i*.145])); },
    no: v => talk(.7, t => v.f*(1.9-1.15*t/.7)*(1+.05*sin(t*PI2*(v.neigh ? 13 : 8))*min(1, t*4)), sz([A, A, O, U], v.s), hump(.7, .015, .25), v.air) };
  // What each age bolts on to a gun: steam, rubber band, toy ray gun, wobbling saucer.
  const age = [null, null, s => mix(.22, [filt(nz(.2, dec(.05, .01)), 5200, .8, 'hp'), .5, .02], [osc(.1, 1180*s, hump(.1, .01, .05), flute), .3, .03]), s => mix(.24, [boing(230*s, .24, .8), .7]), s => osc(.18, t => 1900*s*exp(-t*9)*(1+.12*sin(t*PI2*38)), t => .5*dec(.09)(t), reed), s => osc(.3, t => 1300*s*exp(-t*6.5)*(1+.2*sin(t*PI2*24)), t => .55*dec(.12)(t)*(.65+.35*sin(t*PI2*61)))];
  const gun = [null,
    n => mix(.2, [pop(430+40*n, .1), 1], [bang(.12, 5200, 300, 2.2), .55], [tok(900, .08), .25, .01]), // cork pistol
    n => mix(.46, [bang(.42, 4200, 190, 3.4), 1], [bang(.2, 3000, 260, 3), .7, .028], [boing(120+8*n, .36, .9), .6, .08]), // both barrels and a loose spring
    n => mix(.62, [bang(.2, 7500, 340, 3), .9], [osc(.52, t => (3100-250*n)*exp(-t*2.6)*(1+.02*sin(t*PI2*26)), t => min(1, t/.02)*exp(-t/.17)*.42), 1, .045]), // crack, then peee-yowww
    n => mix(.5, [osc(.34, t => 120+480*exp(-t/.05), dec(.11, .004), reed), 1.1], [filt(nz(.3, dec(.07, .004)), t => 380+900*exp(-t/.05), 2.2), 1.5], [pop(300+15*n, .16), 1]), // FOOMP
    n => mix(.1, [tok(620+70*n, .08, .7), .9], [bang(.07, 6500, 380, 2.4), .5]), // typewriter
    n => mix(.4, [bang(.34, 5600, 230, 3.2), 1], [brass(58+n, .2, 1.6), .9, .02], [bell(1900, .2), .14, .01])]; // bang with a royal blat
  // The weapons on the skill tree, by piece and branch.
  const hiss = (len, a, b, q, at, rel) => filt(nz(len, hump(len, at, rel)), slide(a, b, len), q), OTHER = {
    w11: [.4, 3, n => mix(.24, [hiss(.23, 900+90*n, 420, .8, .03, .14), 1.6], [hiss(.2, 3200, 1500, 1.2, .02, .12), .5], [osc(.2, t => 90+20*sin(t*190), hump(.2, .02, .1), saw), .25])], // whoof
    w12: [.8, 2, n => mix(.5, [osc(.3, t => 150+420*exp(-t/.04), dec(.09, .003), reed), 1.1], [pop(360+30*n, .14), .9], [filt(nz(.42, hump(.42, .1, .2)), 5200, 2), .35, .07])], // foomp, fsss
    w21: [.8, 2, n => mix(.5, [whistle(300+40*n, 1300, .2, 0, .6), .7], [hiss(.24, 700, 3600, 1.5, .06, .12), 1.1], [boing(150, .4, .9), .45, .12])], // charge
    w22: [.34, 3, n => mix(.11, [bang(.1, 5200, 300+20*n, 2.8), 1], [tok(480+50*n, .06, .5), .6])],
    w31: [.26, 3, n => mix(.16, [osc(.16, t => 660+25*n+30*sin(t*170), hump(.16, .02, .07), flute), .8], [osc(.16, 990+37*n, hump(.16, .02, .07)), .4], [hiss(.15, 6200, 5200, 2, .02, .07), .3])], // hum
    w32: [.75, 2, n => mix(.46, [boing(240+20*n, .4, 1), 1], [tok(300, .08), .6], [whistle(1500, 700, .3, .01), .3, .03])], // twang
    w41: [1.05, 2, n => room(mix(1.3, [bell(233+6*n, 1.25), 1.2], [bell(349, .9), .5], [tok(190, .2, 1.5), .9], [bang(.18, 1600, 130, 2), .6]), .3)], // BONG
    w42: [.8, 2, n => mix(.5, [osc(.42, t => (330+40*n)*(1+.7*min(1, t/.12))*(1+.03*sin(t*300)), hump(.42, .02, .25), saw), .35], [bars(.4, [[1870, 1, .1], [2650, .6, .07], [3900, .4, .05]], .8), .7], [hiss(.34, 2500, 5200, 3, .03, .2), .8])], // zzing
    w51: [.55, 3, n => mix(.36, [hiss(.32, 900+100*n, 3600, 2.2, .06, .18), 1.4], [bars(.3, [[1560+80*n, 1, .09], [2480, .5, .06]], .4), .35])], // shing
    w52: [.3, 3, n => mix(.1, [tok(1350+120*n, .06, .5), 1], [whistle(2600, 1700, .08, 0), .4])], // tick
    w61: [.8, 2, n => mix(.6, [osc(.55, t => (180+60*t)*(1+.25*sin(t*PI2*31)), hump(.55, .03, .3), saw), .4], [bell(1200+60*n, .4), .4], [hiss(.4, 600, 2600, 1.4, .05, .25), 1])], // brrzzm
    w62: [.95, 2, n => mix(.5, [hiss(.2, 500, 1600, 1.2, .08, .08), 1.2], [tok(260+20*n, .22, 1.5), 1.2, .17], [bang(.24, 2300, 150, 3), .9, .17])], // swing, knock
    b1: [.6, 1, () => mix(.5, [whistle(2200, 700, .16, 0), .7], [boing(320, .3, 1), .7, .15], [hiss(.2, 3000, 900, 2, .02, .1), .6, .16])], b2: [.6, 1, () => mix(.5, ...[0, .1, .2].map((a, i) => [bars(.24, [[980+140*i, 1, .06], [2100, .5, .04]], .8), .8, a]))],
    b3: [.55, 1, () => mix(.5, [whistle(700, 2600, .12, 0), .6], [pop(520, .1), .9, .1], [whistle(2600, 900, .16, 0), .5, .16])], b4: [.75, 1, () => mix(.6, ...[0, .1, .2].map((a, i) => [tok(300+70*i, .16, 1.3), 1, a]), [bell(1568, .3), .3, .3])],
    b5: [.65, 1, () => mix(.6, ...[69, 73, 76, 81].map((m, i) => [brass(m, .13, 1.6), .7, i*.08]))], b6: [.65, 1, () => mix(1, ...[0, .22, .44].map((a, i) => [tok(i % 2 ? 620 : 860, .09), .9, a]), [bell(784, .6), .5, .44], [osc(.6, slide(900, 220, .6), hump(.6, .05, .3), flute), .3, .3])],
    zap: [.3, 3, n => mix(.12, [osc(.11, t => 1700+300*n+900*sin(t*PI2*70), hump(.11, .004, .06), saw), .5], [hiss(.1, 5000, 3000, 1, .004, .06), .8])], clink: [.4, 3, n => bars(.22, [[1700+190*n, 1, .05], [2900+100*n, .6, .035], [4600, .3, .02]], .7)] };
  const crumble = (n, lo, hi, len, dull = 1) => { const o = new Float32Array(len*SR|0); for (let i = 0; i < n; i++) { const f = rr(lo, hi), a = len*.8*rnd()**1.7; lay(o, bars(.12, [[f, 1, .03*dull], [f*1.83, .5, .018*dull], [f*2.71, .3, .01]], .5), rr(.25, .8)*(1-a/len), a); } return o; };
  const fan = (ms, len, at = 0) => ms.map((m, i) => [brass(m, len, 1.5), .5, at+i*.004]);
  const R = { // name: [loudness, how many versions, recipe]
    step: [.13, 4, n => mix(.09, [tok(250+28*n, .06, .5), .7], [filt(nz(.05, dec(.012)), 700, 1), .6])],
    jump: [.3, 2, n => mix(.26, [whistle(420+40*n, 1150, .15, 0, .8), .6], [boing(170, .24, .6), .6])],
    reload: [.42, 1, () => mix(.5, ...[0, .05, .1, .15].map((a, i) => [tok(1500+180*i, .05, .4), .5, a]), [tok(520, .1), 1, .25], [tok(760, .1), .9, .34], [filt(nz(.05, dec(.014)), 2600, 1.5), .8, .25])],
    ready: [.34, 1, () => mix(.4, [tok(640, .07), 1], [bell(2100, .32), .45, .05])],
    hit: [.42, 3, n => mix(.13, [tok(780+60*n, .12), 1], [filt(nz(.03, dec(.008)), 1500, 1), .7])], // coconut
    head: [.6, 1, () => mix(.5, [tok(1050, .14), 1], [bell(1568, .46), .6], [boing(300, .3, .7), .4, .03])],
    slap: [.6, 3, n => mix(.2, [filt(nz(.12, dec(.022, .0008)), 1300+250*n, .9), 1.6], [osc(.14, slide(260, 95, .1), dec(.05)), 1])],
    block: [.55, 2, n => mix(.36, [bars(.34, [[430+30*n, 1, .1], [1130, .7, .07], [1890, .5, .05], [2950, .3, .03]], .8), 1])], // frying pan
    boom: [1.3, 2, n => room(mix(1.05, [bang(.8, 3400, 170-15*n, 4), 1], [bang(.3, 5000, 240, 3), .55, .05], [crumble(12, 500, 1900, .9), .2, .16]), .35)],
    smash: [.8, 2, () => room(mix(.95, [bang(.22, 5200, 260, 3), .7], [crumble(26, 900, 3900, .85, 1.3), .6, .02], [tok(420, .16), .3, .52], [tok(470, .12), .2, .66], [tok(500, .1), .14, .74]), .25)],
    a1: [.5, 1, () => mix(.34, [whistle(500, 2300, .16, 0, .7), .7], [filt(nz(.26, hump(.26, .05, .16)), slide(900, 4800, .22), 2), 1.2]), 1], // zip
    a2: [.6, 1, () => mix(.62, [boing(130, .6, 1.2), 1], [filt(nz(.3, hump(.3, .06, .2)), slide(500, 2600, .3), 1.6), .7])], // leap
    a3: [.55, 1, () => mix(.72, [whistle(1900, 420, .42, .02), .7], [filt(nz(.3, dec(.08, .012)), t => 700+1500*exp(-t/.06), .8), 1.6, .4], [bell(2637, .3), .2, .44])], // slips away, poof
    a4: [.8, 1, () => mix(.72, ...[0, .11, .22, .33].map((a, i) => [mix(.24, [tok(330+60*i, .2, 1.4), 1.2], [bang(.14, 1800, 150, 2), .7]), .9, a]), [bell(1175, .3), .22, .42])], // bricks
    a5: [.55, 1, () => mix(.9, ...[74, 77, 80, 83, 86, 89, 92, 95].map((m, i) => [bell(mtof(m), .4), .5, i*.034]), [filt(nz(.5, hump(.5, .1, .3)), slide(1800, 7000, .45), 2.4), .7, .1])], // blades
    a6: [.62, 1, () => mix(.78, [brass(65, .12, 1.5), .8], [brass(65, .1, 1.5), .8, .14], ...fan([65, 69, 72, 77], .42, .27))], // fanfare
    heal: [.6, 1, () => mix(.95, ...[0, .15, .3].map((a, i) => [osc(.12, t => (240+55*i)*(1+1.5*min(1, t/.09)**2), hump(.12, .02, .04)), .9, a]), [bell(1319, .4), .35, .47], [bell(1760, .4), .35, .55])], // glug glug glug, ding
    bell: [.75, 1, () => mix(1.35, [bell(930, .8), .9], [bell(930, .9), 1, .2], [tok(1500, .06), .3], [tok(1500, .06), .3, .2])], // round one
    crown: [.6, 1, () => mix(1, ...[72, 76, 79, 84].map((m, i) => [bell(mtof(m+12), .6), .5, i*.07]), [bars(.3, [[520, 1, .1], [1330, .6, .06]], .7), .8])],
    sting: [.7, 1, () => room(mix(1.05, ...[50, 57, 62].map(m => [brass(m, .13, 1.4), .6]), ...[49, 56, 61, 65].map(m => [brass(m, .62, 1.6), .55, .2]), [bang(.3, 2200, 140, 2.4), .6, .2]), .3)], // dun-DUNN
    wipe: [.26, 2, n => filt(nz(.26, hump(.26, .1, .13)), slide(n ? 3600 : 600, n ? 600 : 3600, .24), 1.8)],
    tap: [.36, 3, n => pop(560+70*n, .07)],
    place: [.55, 3, n => mix(.26, [tok(330+25*n, .16, 1.2), 1], [filt(nz(.03, dec(.007)), 1400, 1), .8], [tok(380+25*n, .1), .28, .1], [tok(420, .07), .12, .155])], // toy block, settling
    hop: [.2, 2, n => whistle(480+60*n, 900, .13, 0, .7)],
    scrap: [.5, 1, () => mix(.7, ...[0, .06, .11, .19, .25].map((a, i) => [bars(.3, [[2300+310*(i*3 % 5), 1, .07], [4100+200*i, .5, .04], [5900, .25, .02]], .6), .5, a]))],
    clang: [.95, 1, () => room(mix(1.4, ...[0, .2].map((a, i) => [mix(.7, [bars(.7, [[1240, 1, .16], [1985, .8, .12], [3130, .6, .09], [4420, .35, .05]], 1.2), .5], [bang(.14, 4000, 210, 3), .7]), 1-.25*i, a]), [boing(150, .5, 1), .4, .26], ...[79, 83, 86, 91].map((m, i) => [bell(mtof(m), .5), .34, .45+i*.055])), .2)], // anvil, spring, sparkle
    bubble: [.5, 1, () => mix(1.2, ...Array.from({ length: 11 }, (_, i) => { const f = rr(170, 420); return [osc(.1, t => f*(1+1.6*(t/.1)**2), hump(.1, .02, .04)), rr(.4, .9), i*.095+rr(0, .04)]; }))],
    down: [.62, 1, () => whistle(2000, 260, .85, .03, 1.2)],
    tada: [.72, 1, () => room(mix(1.35, ...fan([62, 66, 69], .13), ...fan([62, 66, 69, 74, 78], .85, .19), [filt(nz(.9, dec(.28, .004)), 6500, .7, 'hp'), .28, .19], [bang(.2, 2000, 130, 2), .5, .19]), .3)],
    wah: [.7, 1, () => mix(1.25, [brass(57, .26, 1, 1), 1.6], [brass(56, .85, 1, 1, -1.5), 1.8, .3])],
    win: [.8, 1, () => room(mix(3.1, ...[[62, 0, .12], [66, .15, .12], [69, .3, .12], [74, .45, .34], [71, .84, .12], [74, .99, .12], [76, 1.14, .3]].flatMap(([m, a, l]) => [[brass(m, l, 1.5), .7, a], [brass(m-5, l, 1.2), .4, a], [bell(mtof(m+12), .3), .16, a]]), ...fan([62, 66, 69, 74, 78, 81], 1.25, 1.55), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [bang(.1, 5200, 260, 2), .18+.03*i, 1.05+i*.06]), [filt(nz(1.4, dec(.45, .004)), 6200, .7, 'hp'), .3, 1.55]), .3)],
    lose: [.8, 1, () => mix(3, [brass(58, .36, 1, 1), 1.6], [brass(57, .36, 1, 1), 1.6, .44], [brass(56, .36, 1, 1), 1.6, .88], [brass(55, 1.45, 1, 1, -2.4), 1.9, 1.32], [boing(80, .7, .7), .3, 2.2])] };
  Object.assign(R, OTHER);
  for (let t = 1; t < 7; t++) { for (let e = 1; e < 6; e++) R['g'+t+e] = [[0, .52, .92, .8, .95, .36, .82][t], 3, n => { const b = gun[t](n), x = age[e]; return x ? mix(max(b.length/SR, t === 5 ? .14 : .3), [b, 1], [x([0, 1, .6, 1.3, .45, 1.6, .8][t]), t === 5 ? .4 : .75, .008]) : b; }]; for (const k in cry) R[k+t] = [{ ow: .5, go: .42, ha: .5, no: .62 }[k], k === 'ow' ? 3 : 1, n => cry[k](V[t], n)]; }
  // ----- the band: walking bass, brushes, xylophone and a trumpet with a plunger in it
  const pluck = (m, len, dark) => { const f = mtof(m), n = SR/f, L = floor(n), o = new Float32Array(len*SR|0), b = filt(nz((L+2)/SR, () => 1), dark, .7, 'lp'); for (let i = 0; i < o.length; i++) o[i] = i < L ? b[i] : .996*(.5*o[i-L]+.5*(i > L ? o[i-L-1] : 0)); return osc(len, f, t => .5*exp(-t/(len*.4))).map((v, i) => v+o[i]*1.3*min(1, (len-i/SR)*20)); };
  const xyl = m => bars(.34, [[mtof(m), 1, .085], [mtof(m)*3, .4, .03], [mtof(m)*6.1, .15, .012]], .35);
  function band(slow) {
    const q = 60/(slow ? 96 : 174), B = slow ? 8 : 16, o = new Float32Array(B*4*q*SR|0), at = (b, s) => (b*4+(s >> 1)+(s & 1 ? .66 : 0))*q, memo = {}, put = (k, mk, g, b, s) => lay(o, memo[k] || (memo[k] = mk()), g, at(b, s), 1, true);
    const walk = slow ? [[38,45,41,45],[38,45,41,44],[43,50,46,50],[45,49,40,45],[38,45,41,45],[46,53,50,53],[45,43,40,37],[38,45,38,37]] : [[38,41,45,44],[43,41,40,37],[43,46,50,46],[45,43,40,37],[38,40,41,45],[46,50,53,50],[45,43,40,37],[38,45,41,42],[43,46,50,49],[43,41,40,39],[38,41,45,48],[50,48,45,41],[40,43,46,43],[45,49,52,49],[46,50,53,50],[45,45,43,40]];
    walk.forEach((w, b) => w.forEach((m, i) => { if (slow && i % 2 === 1) put('z'+m, () => pluck(m+12, .3, 1800), .3, b, i*2); else put('b'+m, () => pluck(m, slow ? .55 : .4, 900), .62, b, i*2); }));
    const tune = slow ? [[[0,74],[2,77],[4,81],[7,80]],[[0,81],[4,77],[6,74]],[[0,79],[2,82],[4,86],[7,85]],[[0,85],[4,81],[6,79]],[[0,77],[1,79],[2,81],[6,86]],[[0,82],[3,80],[4,77]],[[0,76],[2,73],[4,69],[6,73]],[[0,74],[4,62]]]
      : [[[0,74],[1,77],[3,81],[6,80]],[[0,81],[3,77],[5,74]],[[0,79],[1,82],[3,86],[6,85]],[[0,85],[2,81],[4,79],[6,76]],[[0,74],[1,77],[3,81],[5,86],[6,84]],[[0,80],[1,82],[3,80],[5,77],[7,74]],[[0,76],[2,73],[4,69],[6,73]],[[0,74],[3,74],[4,62]]];
    tune.forEach((n, b) => n.forEach(([s, m]) => { put('x'+m, () => xyl(m), slow ? .3 : .36, b, s); if (!slow) put('m'+m, () => brass(m-12, .2, 1, -1), .3, b, s); }));
    if (!slow) {
      [[[0,79,5],[6,82,1]],[[0,81,2],[3,79,1],[5,77,2]],[[0,77,5],[6,81,1]],[[0,79,1],[2,77,1],[4,74,3]],[[0,76,5],[6,79,1]],[[0,73,1],[2,76,1],[4,79,1],[6,82,1]],[[0,80,1],[1,82,1],[2,80,1],[4,77,1],[6,80,1]],[[0,81,2],[3,81,1],[4,81,1],[6,85,1]]].forEach((n, b) => n.forEach(([s, m, l]) => put('t'+m+l, () => brass(m-12, l*q*.5, 1, 1), .75, b+8, s)));
      const ch = [[62,65,69],[62,65,69],[62,67,70],[61,64,67],[62,65,69],[62,65,68],[61,64,67],[62,65,69],[62,67,70],[62,67,70],[62,65,69],[62,65,69],[62,64,67],[61,64,67],[62,65,68],[61,64,67]];
      ch.forEach((c, b) => (b % 4 === 3 ? [3, 6] : b % 2 ? [5] : [3]).forEach(s => c.forEach(m => put('c'+m, () => brass(m, .11, 1.1), .17, b, s))));
      for (let b = 0; b < B; b++) { for (const s of [0, 2, 3, 4, 6, 7]) put('ride', () => mix(.16, [filt(nz(.16, dec(.03, .001)), 8200, 1.2), 1], [bell(3300, .1), .1]), s & 1 ? .13 : .2, b, s); for (const s of [2, 6]) put('snr', () => mix(.14, [filt(nz(.14, dec(.03, .002)), 2100, .7), 1.2], [tok(210, .08), .4]), .36, b, s); for (const s of b % 2 ? [0, 5] : [0]) put('kik', () => osc(.16, t => 52+120*exp(-t/.02), dec(.05)), .55, b, s); if (b % 8 === 7) for (const s of [4, 5, 6, 7]) put('fil', () => bang(.1, 4600, 230, 2), .14+.05*(s-4), b, s); }
    } else for (let b = 0; b < B; b++) { for (const s of [2, 6]) put('snap', () => mix(.09, [filt(nz(.08, dec(.012, .001)), 2300, 2.5), 1.5], [tok(1700, .05, .4), .4]), .24, b, s); if (b % 4 === 3) put('ding', () => bell(2349, .7), .1, b, 7); }
    return o;
  }
  // ----- baking and playing
  const cook = b => { let p = 0; for (let i = 0; i < b.length; i++) p = max(p, abs(b[i])); const g = .94/(p || 1), n = min(200, b.length); for (let i = 0; i < b.length; i++) b[i] *= g; for (let i = 0; i < n; i++) b[b.length-1-i] *= i/n; return b; };
  const raw = {}, bake = (k, n) => raw[k+'.'+n] || (raw[k+'.'+n] = (seed = 77+n*991+k.length*13+k.charCodeAt(k.length-1), cook(k === 'duel' || k === 'title' ? fat(band(k === 'title'), .9) : R[k][2](n))));
  const made = {}, want = []; let ac = null, bus, tunes, song = null, songK = 0, busyT = 0; const last = {}, live = {};
  const buf = (k, n) => { const id = k+'.'+n; if (made[id]) return made[id]; const d = bake(k, n), b = ac.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); raw[id] = d.length > 64000 ? raw[id] : null; if (!raw[id]) delete raw[id]; return made[id] = b; };
  const work = () => { busyT = 0; const t0 = performance.now(); while (want.length && performance.now()-t0 < 5) { const [k, n] = want.shift(); if (!made[k+'.'+n]) bake(k, n); } if (want.length) busyT = setTimeout(work, 30); };
  const prep = (...ks) => { for (const k of ks) for (let n = 0; n < (R[k] ? R[k][1] : 1); n++) want.push([k, n]); if (!busyT) busyT = setTimeout(work, 30); };
  const on = () => { if (!ac) try { ac = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = .002; c.release.value = .14; const g = ac.createGain(); g.gain.value = .5; const w = ac.createWaveShaper(); w.curve = Float32Array.from({ length: 1025 }, (_, i) => tanh((i/512-1)*2)*.96); c.connect(g).connect(w).connect(ac.destination); /* a soft ceiling, so big moments never crackle */ bus = ac.createGain(); bus.connect(c); tunes = ac.createGain(); tunes.connect(c); } catch { ac = null; } if (ac && ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); };
  function play(k, vol = 1, rate = 1, at = 0, wob = .05) {
    if (!ac || !opt.sound || ac.state !== 'running' && ac.currentTime > 0) return; const r = R[k]; if ((live[k] || 0) > 5) return; let n = r[1] > 1 ? floor(random()*r[1]) : 0; if (r[1] > 1 && n === last[k]) n = (n+1) % r[1]; last[k] = n;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf(k, n); s.playbackRate.value = rate*(1+(random()*2-1)*wob); g.gain.value = r[0]*vol; s.connect(g).connect(bus); live[k] = (live[k] || 0)+1; s.onended = () => live[k]--; s.start(at ? ac.currentTime+at : 0);
  }
  let tapT = 0, hitT = 0, run = 0, yelpT = {}; const now = () => performance.now(), dig = l => Art.digits(l)[0], gunOf = (t, l) => { const w = Art.digits(l)[3]; return w ? 'w'+t+w : 'g'+t+dig(l); }, CLIMB = [0, 2, 4, 7, 9, 12, 14, 16];
  const yelp = (k, t, vol = 1, gap = 420, at = 0) => { const n = now(); if (n < (yelpT[t] || 0)) return; yelpT[t] = n+gap; play(k+t, vol, 1, at, .07); };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); });
  return { on, bake, names: () => Object.keys(R).concat('duel', 'title'), versions: k => R[k] ? R[k][1] : 1,
    load(o) { opt = o; prep('tap', 'place', 'hop', 'wipe', 'title', 'sting', 'bell', 'step', 'hit', 'head', 'slap', 'jump', 'reload', 'ready', 'boom', 'smash', 'scrap', 'duel', 'down', 'tada', 'wah', 'clang', 'block', 'heal'); },
    cast(...fs) { fs.forEach(f => prep(gunOf(f.t, f.look), (Art.digits(f.look)[5] ? 'b' : 'a')+f.t, 'zap', 'clink', 'ow'+f.t, 'go'+f.t, 'ha'+f.t, 'no'+f.t)); },
    shot(t, v = 1, look = 1) { play(gunOf(t, look), v, 1, 0, .045); },
    hit(head, foe) { const n = now(); run = n-hitT < 900 ? min(run+1, 7) : 0; hitT = n; play(head ? 'head' : 'hit', 1, 2**(CLIMB[run]/12), 0, .01); if (foe) yelp('ow', foe, .6, 700); }, // hits in a row climb a scale
    hurt(t) { play('slap'); if (t) yelp('ow', t, 1); }, block() { play('block'); }, boom(v = 1) { play('boom', v, 1, 0, .1); }, smash() { play('smash'); play('down', .3, 1.4); },
    step() { play('step', 1, 1, 0, .1); }, jump() { play('jump'); }, dash() { play('wipe', 1.6, 1.3); play('step', 1.4, .8); }, reload() { play('reload'); }, ready() { play('ready'); }, zap(v = 1) { play('zap', v, 1, 0, .12); }, clink(v = 1) { play('clink', v, 1, 0, .1); }, pet(v = 1) { play('g11', .6*v, 1.5); }, pin(n) { play('hit', .7, 2**(CLIMB[Math.min(7, n)]/12), 0, .01); },
    abil(t, v = 1, alt = 0) { play((alt ? 'b' : 'a')+t, v); yelp('go', t, .8*v); }, heal() { play('heal'); }, crown() { play('crown'); }, tide() { play('bubble'); }, pot() { play('tap', 1.4, .6); play('ready', .8, 1.3, .06); },
    clang() { play('clang', 1, 1, 0, .02); }, tap(up = 0) { const n = now(); if (n-tapT < 60) return; tapT = n; play('tap', 1, 1+up*.07); }, place(big) { play('place', 1, big ? .8 : 1); }, hop() { play('hop'); }, scrap() { play('scrap'); }, wipe() { play('wipe'); }, sting() { play('sting', 1, 1, 0, 0); }, bell() { play('bell', 1, 1, 0, 0); },
    kill(w, l) { play('no'+l, .9); play('down', .8, 1, .12); play('tada', 1, 1, .95, 0); play('ha'+w, .9, 1, 1.75); }, fall(w, l) { play('no'+l); play('down', .7, .8, .12); play('wah', 1, 1, .95, 0); play('ha'+w, .5, 1, 1.9); },
    grind() { play('step', 1.5, .55, 0, .12); },
    laugh(t) { play('ha'+t, 1, 1, .1); }, steam() { play('a1', 1, .5); play('a3', .9, .8, .05); }, beam() { play('g35', 1); play('boom', .7, 1.2, .08); }, warn() { play('reload', .9, .7); play('bubble', .5); },
    win() { play('win', 1, 1, 0, 0); }, lose() { play('lose', 1, 1, 0, 0); },
    music(k, hurry) { // k: 'duel', 'title' or nothing. In a close fight the band speeds up.
      if (!ac) return; if (!opt.sound || !opt.music) k = 0; const t = ac.currentTime;
      if (k !== songK) { if (song) { const o = song; o.g.gain.setTargetAtTime(0, t, .07); o.s.stop(t+.5); song = null; } songK = k; if (k) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf(k, 0); s.loop = true; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(k === 'duel' ? .3 : .34, t, k === 'duel' ? .02 : .5); s.connect(g).connect(tunes); s.start(); song = { s, g }; } }
      if (song) { const r = hurry ? 1.122 : 1; if (song.r !== r) { song.r = r; song.s.playbackRate.setTargetAtTime(r, t, .15); } }
    } };
})();
if (typeof module !== 'undefined') module.exports = Snd;
