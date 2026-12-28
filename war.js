// What makes each battle of the Long War its own: one rule, and one enemy with a name.
// Nothing here draws. It changes the health each piece has lost (worn, in percent) and says what happened.
const War = (() => {
  const RULE = [
    { name: 'First shot', text: "Ink has never seen a gun. It starts every duel reloading, even when it attacks." },
    { name: 'Powder kegs', text: "A duel on or next to a keg sets it off. Everything touching the keg loses 40% health." },
    { name: 'Steam vents', every: 8, warn: 3, text: "Marked squares blow steam every few moves. Anyone standing there loses 35% health. Lure them in." },
    { name: 'The hymn', text: "Every Ink bishop still singing makes all of Ink heal faster. Stop the choir first." },
    { name: 'Reflections', text: "The first two Ink knights you break step back out of the mirror at half health." },
    { name: 'Glass queens', text: "Every queen here is glass, yours too: half the health, and hits 60% harder." },
    { name: 'Dead air', text: "Ink's back row is hidden in static. You find out who it is when it moves, or when you fight it." },
    { name: 'Relay strikes', every: 7, warn: 2, text: "While a tower stands, beams lock on to your pieces. Move off a marked square or lose half your health." },
    { name: 'Crumbling board', every: 6, warn: 2, text: "The edge of the board is falling away. Standing on a gone square costs 12% health every move." },
    { name: 'The Hand', text: "You're in the chair now. Three times this battle, reach down and heal one of your pieces completely." }
  ];
  const BOSS = [
    { name: 'Pip', say: "We only moved because you moved." }, { name: 'Cinder', say: "I came out early. I wanted to see your faces." }, { name: 'Old Scald', say: "Hear that ticking? That's me being patient." },
    { name: 'The Cantor', say: "Third verse, everyone. Louder." }, { name: 'Seven', say: "Count us again. Go on." }, { name: 'The Pane', say: "I was a pawn once. Ask her. She knows my name." },
    { name: 'Static', say: "In. Out. In. Out. Do you hear it too?" }, { name: 'Mast Four', say: "STAND BY. STAND BY. STAND BY." }, { name: 'The Ninth', say: "There's nothing past me. I checked." }, { name: 'The Other Oswin', say: "Your move. No, not his. Yours." }
  ];
  const all = s => { const [a, b, c, d] = s.box || [0, 7, 0, 7], o = []; for (let r = c; r <= d; r++) for (let f = a; f <= b; f++) o.push(r*8+f); return o; };
  const near = (a, b) => Math.max(Math.abs((a & 7)-(b & 7)), Math.abs((a >> 3)-(b >> 3))) <= 1, pickN = (a, n) => { a = a.slice(); const o = []; while (a.length && o.length < n) o.push(a.splice(Math.random()*a.length|0, 1)[0]); return o; };
  // The state a battle carries. hot: marked squares. left: moves until they go off. gone: squares that fell. veil: hidden pieces.
  function begin(G, bossType) {
    const s = G.st, sq = all(s), [a, b, c, d] = s.box || [0, 7, 0, 7], mid = (c+d) >> 1, w = { hot: [], left: 0, gone: [], kegs: [], veil: [], back: 2, touch: G.war === 9 ? 3 : 0, boss: sq.filter(q => s.b[q] === -bossType).pop() ?? -1 };
    if (G.war === 1) w.kegs = [mid*8+a+1, mid*8+b-1, (mid+1)*8+((a+b) >> 1)]; if (G.war === 6) w.veil = sq.filter(q => s.b[q] < -1); if (RULE[G.war].every) w.left = RULE[G.war].every; return w;
  }
  const towers = s => s.b.filter(p => p === -4).length, choir = s => s.b.filter(p => p === -3).length;
  const hurt = (G, q, n) => { if (!G.st.b[q]) return 0; const was = G.worn[q]; G.worn[q] = Math.min(90, was+n); return G.worn[q]-was; };
  // Follow pieces as they move, before the board itself changes hands.
  function track(G, m, won) { const w = G.tw, go = q => { if (m.cap >= 0 && !won) return q === m.from ? -1 : q; if (q === m.cap) return -1; return q === m.from ? m.to : q; }; w.boss = go(w.boss); w.veil = w.veil.filter(q => q !== m.from && q !== m.cap); }
  // After every move. dead: the piece that was just broken, or 0. at: where a duel happened. Returns things to show.
  function after(G, dead, at) {
    const w = G.tw, R = RULE[G.war], out = [], s = G.st, i = G.war;
    if (i === 1 && at >= 0) for (const k of w.kegs.filter(k => near(k, at))) { w.kegs.splice(w.kegs.indexOf(k), 1); const hit = all(s).filter(q => near(q, k) && hurt(G, q, 40)); out.push({ k: 'boom', at: [k], hit, say: 'A powder keg goes up!', sub: hit.length ? `${hit.length} ${hit.length > 1 ? 'pieces' : 'piece'} caught in the blast.` : 'Nobody was close enough.' }); }
    if (i === 3) { const n = choir(s); if (n) for (const q of all(s)) if (s.b[q] < 0 && q !== at) G.worn[q] = Math.max(0, G.worn[q]-2*n); }
    if (i === 4 && dead === -2 && w.back > 0) { const [a, b, , d] = s.box, free = []; for (let f = a; f <= b; f++) if (!s.b[d*8+f]) free.push(d*8+f); if (free.length) { const q = pickN(free, 1)[0]; w.back--; G.st = { ...s, b: Object.assign(s.b.slice(), { [q]: -2 }) }; G.worn[q] = 50; G.stars[q] = 0; out.push({ k: 'mirror', at: [q], say: 'A reflection steps out.', sub: 'Break it again and it stays broken.' }); } }
    if (i === 8) for (const q of w.gone) hurt(G, q, 12+3); // the 3 cancels the healing it just had
    if (R.every && !(i === 7 && !towers(s))) {
      w.left--;
      if (w.left === R.warn) { const sq = all(s), [a, b, c, d] = s.box || [0, 7, 0, 7];
        w.hot = i === 2 ? pickN(sq.filter(q => (q >> 3) > c && (q >> 3) < d), 5) : i === 7 ? pickN(sq.filter(q => s.b[q] > 0 && s.b[q] < 6), Math.min(2, towers(s))) : pickN(sq.filter(q => { const f = q & 7, r = q >> 3; return (f === a || f === b) && r > c && r < d && !w.gone.includes(q); }), 2);
        if (w.hot.length) out.push({ k: 'warn', at: w.hot, say: ['', '', 'The vents are ticking.', '', '', '', '', 'The beams are locking on.', 'The edge is cracking.'][i], sub: `Marked squares go off in ${R.warn} moves.` }); }
      if (w.left <= 0) { const hot = w.hot; w.left = R.every; w.hot = []; if (hot.length) { if (i === 8) { w.gone.push(...hot); out.push({ k: 'fall', at: hot, say: 'Part of the board is gone.', sub: 'Standing out there costs health every move.' }); } else { const hit = hot.filter(q => hurt(G, q, i === 2 ? 35 : 50)); out.push({ k: i === 2 ? 'steam' : 'beam', at: hot, hit, say: i === 2 ? 'The vents blow!' : 'The beam fires!', sub: hit.length ? `${hit.length} ${hit.length > 1 ? 'pieces' : 'piece'} hit.` : 'It hit nothing.' }); } } }
    } else if (i === 7) w.hot = [];
    return out;
  }
  const chip = G => { const w = G.tw, i = G.war, R = RULE[i]; return i === 1 ? `Kegs left: ${w.kegs.length}` : i === 3 ? `Choir: ${choir(G.st)} singing` : i === 4 ? `Reflections: ${w.back}` : i === 9 ? `The Hand: ${w.touch} left` : i === 6 ? `Dead air: ${w.veil.length} hidden` : i === 7 && !towers(G.st) ? 'Towers down' : R.every ? `${R.name}: ${w.hot.length ? w.left : 'quiet'}` : R.name; };
  const fair = (w, war) => !!w && Array.isArray(w.hot) && Array.isArray(w.gone) && Array.isArray(w.kegs) && Array.isArray(w.veil) && war >= 0;
  return { RULE, BOSS, begin, track, after, chip, fair, towers, choir };
})();
if (typeof module !== 'undefined') module.exports = War;
