// Phone-to-phone connection, used wherever claude.ai's own connection isn't there (the Android app, or a copy hosted elsewhere).
// PeerJS's free public server introduces the two phones. After that they talk straight to each other over WebRTC
// (or through PeerJS's relay when a network won't allow that). It offers the same few calls net.js uses on claude.ai.
const Direct = (() => {
  const LIB = /BlunderbussApp/.test(navigator.userAgent) ? 'vendor/peerjs.min.js' : 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  const me = 'p'+Math.random().toString(36).slice(2, 12), id = code => 'blunderbuss-v3-'+code, server = () => window.BLUNDERBUSS_PEER || {};
  const load = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => no(new Error('offline')); document.head.append(s); });
  // Reserve the game's name if we're the host; guests get a throwaway one.
  const register = (name, tries) => new Promise((ok, no) => {
    const p = new Peer(name, { debug: 0, ...server() }), t = setTimeout(() => { p.destroy(); no(new Error('timeout')); }, 12000);
    p.on('open', () => { clearTimeout(t); ok(p); });
    p.on('error', e => { if (p.open) return; clearTimeout(t); p.destroy(); if (e.type === 'unavailable-id' && tries > 0) setTimeout(() => register(name, tries-1).then(ok, no), 2500); else no(Object.assign(new Error(e.type), { code: e.type === 'unavailable-id' ? 'taken' : 'offline' })); });
  });
  async function join(code, host) {
    const p = await register(host ? id(code) : 'blunderbuss-guest-'+me+Math.random().toString(36).slice(2, 6), host ? 8 : 0), links = new Map(), subs = new Set();
    let mine = {}, text = '{}', seq = 0, dirty = false, sent = 0, dead = false, snap = [], dial = 0;
    const row = (peer, presence, tab) => ({ peer, by: null, isMe: tab, sameTab: tab, kind: 'viewer', guest: false, presence, updatedAt: Date.now() });
    const fire = () => { if (dead) return; snap = [row(me, mine, true)]; const seen = new Set(); for (const l of links.values()) if (l.who && !seen.has(l.who)) { seen.add(l.who); snap.push(row(l.who, l.state, false)); } subs.forEach(f => f({ peers: snap, joined: [], left: [], updated: [] })); };
    const send = l => { if (!l.c.open) return; const ch = l.c.dataChannel; if (ch && ch.bufferedAmount > 40000) return; try { l.c.send(`${me}|${seq}|${text}`); } catch { /* it closed under us */ } }; // skip a beat rather than queue up stale news
    const drop = l => { if (links.get(l.c.connectionId) !== l) return; links.delete(l.c.connectionId); try { l.c.close(); } catch { /* already closed */ } fire(); };
    const wire = c => {
      const l = { c, who: null, state: {}, last: -1, at: performance.now() }; links.set(c.connectionId, l);
      c.on('open', () => { l.at = performance.now(); send(l); });
      c.on('data', d => { // from someone else's phone, so check its shape before use
        if (typeof d !== 'string' || d.length > 8000) return; const a = d.indexOf('|'), b = d.indexOf('|', a+1), who = d.slice(0, a), n = +d.slice(a+1, b); l.at = performance.now(); if (d === 'bye') { drop(l); return; }
        if (!/^p[a-z0-9]{4,12}$/.test(who) || who === me || !(n > l.last)) return; let s; try { s = JSON.parse(d.slice(b+1)); } catch { return; } if (!s || typeof s !== 'object' || Array.isArray(s)) return;
        for (const o of [...links.values()]) if (o !== l && o.who === who) links.delete(o.c.connectionId); // a fresh link from the same phone replaces the old one
        l.who = who; l.last = n; l.state = Object.freeze(s); fire();
      });
      c.on('close', () => drop(l)); c.on('error', () => drop(l));
    };
    if (host) p.on('connection', c => { if (links.size > 5) { c.close(); return; } wire(c); });
    p.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); }); p.on('error', () => {});
    const call = () => { dial = performance.now(); if (!p.disconnected && !p.destroyed) wire(p.connect(id(code), { reliable: false, serialization: 'raw' })); };
    if (!host) call();
    const beat = setInterval(() => {
      const now = performance.now(); if (dirty || now-sent > 250) { if (dirty) text = JSON.stringify(mine); seq++; dirty = false; sent = now; for (const l of links.values()) send(l); }
      for (const l of [...links.values()]) if (now-l.at > (l.who ? 5000 : 9000)) drop(l); if (!host && !links.size && now-dial > 2500) call();
    }, 33);
    const bye = () => { for (const l of links.values()) try { l.c.send('bye'); } catch { /* gone */ } }; addEventListener('pagehide', bye); fire();
    return { name: code, peers: () => snap, presence: async patch => { mine = { ...mine, ...patch }; for (const k in mine) if (mine[k] === null) delete mine[k]; dirty = true; }, onPeers: f => { subs.add(f); setTimeout(() => subs.has(f) && f({ peers: snap, joined: snap, left: [], updated: [] })); return () => subs.delete(f); },
      leave: async () => { bye(); dead = true; clearInterval(beat); removeEventListener('pagehide', bye); subs.clear(); await new Promise(r => setTimeout(r, 60)); p.destroy(); } };
  }
  return { join, open: async () => { await load(); return { direct: true, peers: () => [], onPeers: () => () => {}, presence: async () => {}, join: (name, host) => join(name.replace(/^bb-/, ''), host) }; } };
})();
