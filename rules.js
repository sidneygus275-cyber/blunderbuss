// Chess rules and the chess half of the computer player.
// Differences from normal chess: a capture is a duel, so apply() takes an outcome,
// there is no "illegal because of check", and the game ends when a king dies.
const Rules = (() => {
  // 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king. Positive = Bone (moves first), negative = Ink.
  // Square = rank * 8 + file, rank 0 is Bone's home row.
  // A board drawn with fewer rows or columns is centred on the 8x8 grid, and "box" marks its edges.
  const FULL = [0, 7, 0, 7];
  const fromFen = f => {
    const rows = f.split('/').map(r => r.replace(/\d/g, d => '.'.repeat(+d))), h = rows.length, w = rows[0].length, f0 = (8-w) >> 1, r0 = (8-h) >> 1, b = new Array(64).fill(0), at = (sq, v) => b[sq] === v;
    rows.forEach((row, i) => [...row].forEach((ch, x) => { if (ch !== '.') { const v = 'pnbrqk'.indexOf(ch.toLowerCase())+1; b[(r0+h-1-i)*8+f0+x] = ch < 'a' ? v : -v; } }));
    const small = w < 8 || h < 8; return { b, turn: 1, ep: -1, box: small ? [f0, f0+w-1, r0, r0+h-1] : null, castle: small ? 0 : (at(4,6) && at(7,4) ? 1 : 0)|(at(4,6) && at(0,4) ? 2 : 0)|(at(60,-6) && at(63,-4) ? 4 : 0)|(at(60,-6) && at(56,-4) ? 8 : 0) };
  };
  const KN = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
  const DG = [[1,1],[1,-1],[-1,1],[-1,-1]], ST = [[1,0],[-1,0],[0,1],[0,-1]], ALL = DG.concat(ST);
  const start = () => {
    const back = [4,2,3,5,6,3,2,4], b = new Array(64).fill(0);
    for (let f = 0; f < 8; f++) { b[f] = back[f]; b[8+f] = 1; b[48+f] = -1; b[56+f] = -back[f]; }
    return { b, turn: 1, castle: 15, ep: -1 }; // castle bits: 1 K, 2 Q, 4 k, 8 q
  };
  const attacked = (b, sq, by) => {
    const r = sq >> 3, f = sq & 7;
    const at = (rr, ff) => rr < 0 || rr > 7 || ff < 0 || ff > 7 ? 0 : b[rr*8+ff] * by;
    if (at(r-by, f-1) === 1 || at(r-by, f+1) === 1) return true;
    for (const [a,c] of KN) if (at(r+a, f+c) === 2) return true;
    for (const [a,c] of ALL) {
      if (at(r+a, f+c) === 6) return true;
      const diag = a && c;
      for (let i = 1; i < 8; i++) {
        const rr = r+a*i, ff = f+c*i;
        if (rr < 0 || rr > 7 || ff < 0 || ff > 7) break;
        const p = b[rr*8+ff] * by;
        if (p) { if (p === 5 || p === (diag ? 3 : 4)) return true; break; }
      }
    }
    return false;
  };
  const moves = (s) => {
    const out = [], { b, turn } = s, [F0, F1, R0, R1] = s.box || FULL;
    const add = (from, to, cap = -1, x) => out.push(Object.assign({ from, to, cap }, x));
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq] * turn;
      if (p <= 0) continue;
      const r = sq >> 3, f = sq & 7;
      if (p === 1) {
        const n = r + turn, last = n === R0 || n === R1; if (n < R0 || n > R1) continue;
        const put = (to, cap) => { if (last) for (const promo of [5,2,4,3]) add(sq, to, cap, { promo }); else add(sq, to, cap); };
        if (!b[n*8+f]) {
          put(n*8+f, -1);
          if (R1-R0 > 5 && r === (turn > 0 ? R0+1 : R1-1) && !b[(n+turn)*8+f]) add(sq, (n+turn)*8+f, -1, { dbl: 1 });
        }
        for (const d of [-1,1]) {
          if (f+d < F0 || f+d > F1) continue;
          const to = n*8+f+d;
          if (b[to]*turn < 0) put(to, to);
          else if (to === s.ep && b[r*8+f+d] === -turn) add(sq, to, r*8+f+d);
        }
        continue;
      }
      const slide = p === 3 || p === 4 || p === 5;
      for (const [a,c] of p === 2 ? KN : p === 3 ? DG : p === 4 ? ST : ALL)
        for (let i = 1; i < (slide ? 8 : 2); i++) {
          const rr = r+a*i, ff = f+c*i;
          if (rr < R0 || rr > R1 || ff < F0 || ff > F1) break;
          const to = rr*8+ff, q = b[to]*turn;
          if (q > 0) break;
          add(sq, to, q ? to : -1);
          if (q) break;
        }
      if (p === 6) {
        const h = turn > 0 ? 0 : 56, k = turn > 0 ? 1 : 4;
        if (sq === h+4 && (s.castle & (k*3)) && !attacked(b, sq, -turn)) {
          if ((s.castle & k) && b[h+7] === 4*turn && !b[h+5] && !b[h+6] && !attacked(b, h+5, -turn)) add(sq, h+6, -1, { rook: [h+7, h+5] });
          if ((s.castle & (k*2)) && b[h] === 4*turn && !b[h+1] && !b[h+2] && !b[h+3] && !attacked(b, h+3, -turn)) add(sq, h+2, -1, { rook: [h, h+3] });
        }
      }
    }
    return out;
  };
  // Real chess, for games without duels: moves that leave your own king open are not allowed.
  const legal = s => moves(s).filter(m => { const n = apply(s, m), k = king(n, s.turn); return k >= 0 && !attacked(n.b, k, -s.turn); }), check = s => { const k = king(s, s.turn); return k >= 0 && attacked(s.b, k, -s.turn); };
  const RIGHTS = { 0: 2, 4: 3, 7: 1, 56: 8, 60: 12, 63: 4 };
  // attackerWon matters only for captures: when false the attacker dies and the defender holds its square.
  const apply = (s, m, attackerWon = true) => {
    const b = s.b.slice(), p = b[m.from];
    let castle = s.castle & ~(RIGHTS[m.from] || 0);
    b[m.from] = 0;
    if (m.cap < 0 || attackerWon) {
      if (m.cap >= 0) { b[m.cap] = 0; castle &= ~(RIGHTS[m.cap] || 0); }
      b[m.to] = m.promo ? m.promo * s.turn : p;
      if (m.rook) { b[m.rook[1]] = b[m.rook[0]]; b[m.rook[0]] = 0; }
    }
    return { b, turn: -s.turn, castle, box: s.box, ep: m.dbl ? (m.from + m.to) / 2 : -1 };
  };
  const king = (s, c) => s.b.indexOf(6*c);

  const VAL = [0, 100, 320, 330, 500, 900, 4000];
  const POW = [0, 1, 1.3, 1.35, 1.45, 2.4, 1.5];
  // Chance the attacker wins, given how hurt each side is in percent. Fitted to simulated duels.
  const odds = (a, d, wa = 0, wd = 0) => { const x = POW[Math.abs(a)] * 1.7 * (1-wa/100)**1.9, y = POW[Math.abs(d)] * (1-wd/100)**1.9; return x / (x + y); };
  const evalFor = (b, turn) => {
    let v = 0; const K = [b.indexOf(-6), b.indexOf(6)]; // the king each side is hunting
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p) continue;
      const c = p > 0 ? 1 : -1, t = p * c, r = c > 0 ? sq >> 3 : 7 - (sq >> 3), f = sq & 7;
      const mid = 3.5 - Math.max(Math.abs(f-3.5), Math.abs(r-3.5));
      let q = VAL[t];
      if (t === 1) q += r*r*1.6 + (f > 1 && f < 6 ? r*4 : 0);
      else if (t === 2 || t === 3) q += mid*10 + (r ? 12 : 0);
      else if (t === 4) q += r === 6 ? 18 : 0;
      else if (t === 5) q += mid*3;
      else q += r === 0 ? (f > 5 || f < 3 ? 30 : 0) : -r*22;
      if (t > 1 && t < 6) { const k = K[c > 0 ? 0 : 1]; if (k >= 0) q += (7-Math.max(Math.abs((k & 7)-f), Math.abs((k >> 3)-(sq >> 3))))*(t === 5 ? 7 : 5); }
      v += q * c;
    }
    return v * turn;
  };
  const order = (s, ms) => ms.sort((x, y) => (y.cap >= 0 ? 10*VAL[Math.abs(s.b[y.cap])] - VAL[Math.abs(s.b[y.from])] : 0) - (x.cap >= 0 ? 10*VAL[Math.abs(s.b[x.cap])] - VAL[Math.abs(s.b[x.from])] : 0));
  const search = (s, d, al, be) => {
    if (king(s, s.turn) < 0) return -9000 - d;
    const stand = evalFor(s.b, s.turn);
    if (d <= -3) return stand;
    let best = -1e9, ms = moves(s);
    if (d <= 0) { if (stand >= be) return stand; best = stand; al = Math.max(al, stand); ms = ms.filter(m => m.cap >= 0); }
    if (!ms.length) return stand;
    for (const m of order(s, ms)) {
      const v = -search(apply(s, m), d-1, -be, -al);
      if (v > best) best = v;
      if (v > al) al = v;
      if (al >= be) break;
    }
    return best;
  };
  // Picks a move a little at a time so the picture never freezes while it thinks.
  // ply and past keep a game from stalling: the longer it runs the more it wants a fight, and it won't just undo its last move.
  const think = async (s, level, pause, ply = 0, past = null, worn = null, hot = null, sure = false, prey = -1) => {
    const w = sq => worn ? worn[sq] : 0;
    const nerve = 85+Math.max(0, ply-10)*9;
    const depth = [0, 1, 2][level]+(s.box && level < 2 ? 1 : 0), noise = (s.box ? [45, 16, 4] : [90, 22, 4])[level], limit = [300, 600, 1500][level];
    const now = () => performance.now(), t0 = now();
    let best = null, bv = -1e9, slice = t0;
    for (const m of order(s, sure ? legal(s) : moves(s))) {
      let v = -search(apply(s, m), depth, -1e9, 1e9);
      if (m.cap >= 0 && m.cap === prey) v += [150, 700, 2200][level]; // that piece is the player
      if (m.cap >= 0 && !sure) { // a capture is a gamble: weigh both endings, plus a small taste for a fight
        const p = odds(s.b[m.from], s.b[m.cap], w(m.from), w(m.cap));
        v = nerve + p * v - (1-p) * search(apply(s, m, false), depth, -1e9, 1e9);
      }
      else if (w(m.from) > 30 && attacked(s.b, m.from, -s.turn) && !attacked(apply(s, m).b, m.to, -s.turn)) v += w(m.from)*.7; // the hurt pull back to heal
      if (hot && hot.length) { const x = Math.min(500, VAL[Math.abs(s.b[m.from])]); if (hot.includes(m.to)) v -= x*.2; else if (hot.includes(m.from)) v += x*.14; } // marked squares hurt
      if (past && m.from === past[1] && m.to === past[0]) v -= 70;
      v += (Math.random() - .5) * noise;
      if (v > bv) { bv = v; best = m; }
      if (now() - slice > 7) { await pause(); slice = now(); }
      if (now() - t0 > limit * 2) break;
    }
    return best;
  };
  return { start, fromFen, moves, legal, check, apply, attacked, king, think, odds, name: ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'], sq: i => 'abcdefgh'[i & 7] + ((i >> 3) + 1) };
})();
if (typeof module !== 'undefined') module.exports = Rules;
