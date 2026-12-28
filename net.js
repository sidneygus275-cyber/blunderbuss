// Online play. Two people in one named room, each publishing their own state about 30 times a second.
// Everything is absolute state (never "add 5"), so a lost or merged update can't break a game.
const Net = (() => {
  let room = null, tried = null, mine = null, lob = null, off = [], friend = null, role = '', data = {}, gone = 0, wait = 0, cb = { friend() {}, lobby() {}, lost() {}, full() {} };
  const clean = s => String(s ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14);
  const open = () => tried || (tried = (async () => {
    try { if (!window.claude || !window.claude.use) room = await Direct.open(); else room = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 25000))]); } catch { room = null; }
    if (!room) { tried = null; return 'none'; }
    lob = room.onPeers(() => cb.lobby(games()), () => { room = null; tried = null; cb.lobby([]); });
    return 'ok';
  })());
  const games = () => !room ? [] : room.peers().filter(p => !p.sameTab && p.presence && p.presence.open && /^[a-z]{4}$/.test(p.presence.open.code)).map(p => ({ code: p.presence.open.code, name: clean(p.presence.open.name) || 'Someone' }));
  const self = () => { const p = mine && mine.peers().find(p => p.sameTab); return p ? p.peer : null; };
  function look() {
    if (!mine) return; const all = mine.peers().filter(p => !p.sameTab && p.kind === 'viewer' && p.presence && p.presence.role === (role === 'h' ? 'g' : 'h'));
    let f = friend && all.find(p => p.peer === friend.peer);
    if (!f && all.length && (!friend || friend.away)) f = all[all.length-1]; // someone new, or our friend after a reload
    if (f) {
      if (role === 'g' && f.presence.with && self() && f.presence.with !== self() && !(friend && friend.peer === f.peer && friend.ok)) { if (!wait) wait = setTimeout(() => { wait = 0; if (mine && !friend) cb.full(); }, 6000); return; } // could be our own old seat, still being freed
      clearTimeout(wait); wait = 0; const fresh = !friend || friend.peer !== f.peer; friend = { peer: f.peer, p: f.presence, name: clean(f.presence.name) || 'Your friend', away: false, ok: true }; gone = 0;
      if (role === 'h' && fresh) { set({ with: f.peer }); room.presence({ open: null }).catch(() => {}); }
      cb.friend(friend, fresh);
    } else if (friend && !friend.away) { friend.away = true; gone = performance.now(); if (role === 'h') set({ with: null }); cb.lost(friend); }
  }
  async function enter(code, r, name, extra) {
    await leave(); if (await open() !== 'ok') throw new Error('none'); role = r; mine = await room.join('bb-'+code, r === 'h'); data = {};
    set({ role: r, name: clean(name), ...extra }); off.push(mine.onPeers(look, () => { if (friend) { friend.away = true; cb.lost(friend); } }));
    if (r === 'h') room.presence({ open: { code, name: clean(name) } }).catch(() => {}); return mine;
  }
  const set = patch => { if (!mine) return; Object.assign(data, patch); mine.presence(patch).catch(() => {}); };
  async function leave() { clearTimeout(wait); wait = 0; off.forEach(f => f()); off = []; const m = mine; mine = null; friend = null; role = ''; if (room) room.presence({ open: null }).catch(() => {}); if (m) await m.leave().catch(() => {}); }
  return { open, enter, get direct() { return !!room && !!room.direct; }, leave, set, games, clean, get friend() { return friend; }, get me() { return self(); }, get host() { return role === 'h'; }, get live() { return !!mine; }, get data() { return data; }, on: o => Object.assign(cb, o), code: () => Array.from({ length: 4 }, () => 'bcdfghjkmnprstvwxz'[Math.random()*18|0]).join('') };
})();
