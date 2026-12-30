(function () {
  const $ = q => document.querySelector(q), app = $('#app'), layer = $('#layer');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return sessionStorage.getItem('kb_' + k) || localStorage.getItem('kb_' + k); } catch { return null; } }, set(k, v, loc) { try { (loc ? localStorage : sessionStorage).setItem('kb_' + k, v); } catch {} }, del(k) { try { sessionStorage.removeItem('kb_' + k); } catch {} } };
  const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const mkCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKLMNPRSTUVXYZ'[b % 22]).join('');
  const PRE = 'kdobouchne-cz-v1-', peerOpts = () => Object.assign({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } }, window.__PEER_OPTS || {});
  // Token drží místo u stolu po obnovení stránky; je v sessionStorage, takže druhá karta = druhý hráč.
  let token = store.get('token'); if (!token) { token = rid(20); store.set('token', token); }

  let V = null, sendLook = () => {}, send = () => {}, S = null, err = '', busy = false, lastFx = null, draft = {}, myName = store.get('name') || '', myChar = +(store.get('char') ?? Math.floor(Math.random() * 8));
  // Odkaz: #KÓD-tajemství. Tajemství je klíč k náhradnímu spojení.
  const hm = location.hash.slice(1).match(/^([A-Za-z]{4})(?:-([a-z0-9]{16}))?$/) || [];
  let code = (hm[1] || '').toUpperCase(), secret = hm[2] || '';
  const linkCode = code, hash = () => '#' + code + (secret ? '-' + secret : '');
  const net = t => { const n = $('#net'); n.hidden = !t; n.textContent = t || ''; };

  /* ---------- Hostitel ---------- */
  function host(restored) {
    busy = true; render();
    let conns = new Map(), tokens = {}, seen = {}, tries = 0, peer, up = false;
    if (restored) { S = restored.S; code = restored.code; secret = restored.secret; tokens = restored.tokens; S.players.forEach(p => { if (p.id !== S.hostId) { p.conn = false; p.gone = Date.now(); } }); }
    else { S = null; code = mkCode(); secret = rid(16); }
    const save = () => store.set('host', JSON.stringify({ S, code, secret, tokens }));
    const push = () => { save(); for (const [id, c] of conns) if (c.open) c.send({ t: 'state', v: KB.view(S, id) }); update(KB.view(S, S.hostId)); };
    const run = (id, a) => { if (KB.act(S, id, a, Date.now(), id === S.hostId)) { for (const [k, c] of conns) if (!S.players.some(p => p.id === k)) { c.send({ t: 'kicked' }); conns.delete(k); setTimeout(() => c.close(), 400); } push(); } };
    const lookT = {};
    function shareLook(id, to) {
      if (to !== null && !S.players.some(p => p.id === to)) return; const now = Date.now(); if (now - (lookT[id] || 0) < 150) return; lookT[id] = now;
      for (const [k, c] of conns) if (k !== id && c.open) c.send({ t: 'look', id, to });
      if (id !== S.hostId && window.STAGE3D) STAGE3D.look(id, to);
    }
    function join(c, m) {
      const tk = String(m.token || '').slice(0, 40); if (tk.length < 10) return;
      let id = tokens[tk], p = id && S.players.find(x => x.id === id);
      if (!p) { p = S.players.find(x => !x.conn && x.id !== S.hostId && KB.norm(x.name) === KB.norm(m.name || '')); if (p) { for (const k in tokens) if (tokens[k] === p.id) delete tokens[k]; } }
      if (!p) p = KB.addPlayer(S, rid(6), m.name, m.char);
      if (!p) { c.send({ t: 'full' }); setTimeout(() => c.close(), 400); return; }
      const old = conns.get(p.id); tokens[tk] = p.id; c.pid = p.id; conns.set(p.id, c); seen[p.id] = Date.now();
      if (old && old !== c) old.close();
      KB.setConn(S, p.id, true, Date.now()); push();
    }
    function wire(c) {
      c.on('data', m => {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'hello' && !c.pid) return join(c, m);
        if (!c.pid || conns.get(c.pid) !== c) return;
        seen[c.pid] = Date.now();
        if (m.t === 'look') return shareLook(c.pid, m.to); if (m.t === 'ping') c.send({ t: 'pong' }); else if (m.t === 'act') run(c.pid, m.a);
      });
      c.on('close', () => { if (c.pid && conns.get(c.pid) === c) { conns.delete(c.pid); if (KB.setConn(S, c.pid, false, Date.now())) push(); } });
    }
    function open() {
      peer = new Peer(PRE + code, peerOpts());
      peer.on('open', () => {
        net(''); if (up) return; up = true; busy = false;
        if (!S) { S = KB.create(); S.hostId = rid(6); tokens[token] = S.hostId; KB.addPlayer(S, S.hostId, myName, myChar); }
        history.replaceState(null, '', hash()); send = a => run(S.hostId, a); sendLook = to => shareLook(S.hostId, to); push();
      });
      peer.on('connection', wire);
      peer.on('disconnected', () => { if (up) { net('Spojení se serverem vypadlo, obnovuji…'); setTimeout(() => { try { peer.reconnect(); } catch {} }, 2000); } });
      peer.on('error', e => {
        if (e.type === 'unavailable-id' && !up) { peer.destroy(); if (restored && ++tries < 20) { net('Obnovuji místnost…'); return setTimeout(open, 4000); } if (!restored) { code = mkCode(); return open(); } }
        if (!up) { busy = false; net(''); S = null; err = 'Místnost se nepodařilo založit. Zkontroluj internet a zkus to znovu.'; store.del('host'); render(); }
      });
    }
    open();
    const far = new Map(), relay = new Relay(secret, 'h', (from, m) => {
      if (!S || !up) return; let c = far.get(from);
      if (!c || !c.open) { if (!m || m.t !== 'hello') return; if (far.size > 60) far.delete(far.keys().next().value); c = relay.conn(from); far.set(from, c); wire(c); }
      c.emit('data', m);
    });
    setInterval(() => {
      if (!S || !up) return; const now = Date.now(); let ch = KB.tick(S, now);
      for (const id of conns.keys()) if (now - (seen[id] || 0) > 12000 && KB.setConn(S, id, false, now)) ch = true; else if (now - (seen[id] || 0) < 5000 && KB.setConn(S, id, true, now)) ch = true;
      if (ch) push();
    }, 250);
    window.addEventListener('beforeunload', e => { if (S && S.players.length > 1) e.preventDefault(); });
  }

  /* ---------- Host → klient ---------- */
  function join() {
    busy = true; err = ''; render();
    if (code !== linkCode) secret = '';
    let relay, far = false, peer, c, last = 0, stop = false, attempt = 0, opened = false;
    const fail = t => { stop = true; busy = false; V = null; lastFx = null; err = t; net(''); store.del('room'); drop(); render(); };
    const drop = () => { c = null; try { peer && peer.destroy(); } catch {} peer = null; if (relay) relay.destroy(); relay = null; };
    function dial() {
      if (stop) return; drop(); attempt++; last = Date.now();
      if (far) return dialRelay();
      peer = new Peer(peerOpts()); const mine = peer;
      // Přímé spojení má 6 s, pak přijde na řadu náhradní.
      if (secret) setTimeout(() => { if (!stop && mine === peer && !(c && c.got)) { drop(); last = Date.now(); dialRelay(); } }, 6000);
      peer.on('open', () => { if (mine !== peer) return; const cc = c = peer.connect(PRE + code, { reliable: true, serialization: 'json' }); cc.on('open', () => hello(cc)); cc.on('data', m => data(cc, m)); });
      peer.on('error', e => { if (mine !== peer || stop) return; if (e.type === 'peer-unavailable' && !opened) fail(`Místnost ${code} neexistuje. Zkontroluj kód a jestli má hostitel hru otevřenou.`); });
    }
    const hello = cc => cc.send({ t: 'hello', token, name: myName, char: myChar });
    function dialRelay() {
      const rl = relay = new Relay(secret, rid(12), (f, m) => { if (f === 'h' && relay === rl && c) data(c, m); });
      rl.ready.then(() => { if (relay === rl) { c = rl.conn('h'); c.far = true; last = Date.now(); hello(c); } });
    }
    function data(cc, m) {
      if (cc !== c || !m) return; last = Date.now();
      if (m.t === 'state') { cc.got = true; far = !!cc.far; opened = true; attempt = 0; busy = false; net(''); store.set('room', code); history.replaceState(null, '', hash()); send = a => cc.open && cc.send({ t: 'act', a }); sendLook = to => cc.open && cc.send({ t: 'look', to }); update(m.v); }
      if (m.t === 'look' && window.STAGE3D) STAGE3D.look(m.id, m.to);
      if (m.t === 'kicked') fail('Hostitel tě odebral z místnosti.');
      if (m.t === 'full') fail('Místnost je plná (max. 8 hráčů).');
    }
    dial();
    const iv = setInterval(() => {
      if (stop) return clearInterval(iv);
      if (c && c.open) c.send({ t: 'ping' });
      if (Date.now() - last > 11000) { if (!opened && attempt >= 3) return fail('Nedaří se spojit s hostitelem. ' + (secret ? 'Zkus jinou síť nebo ať místnost založí někdo jiný.' : 'Otevři hru přes celý odkaz od hostitele, ne jen přes kód.') + ''); if (opened) net('Spojení vypadlo, připojuji znovu…'); dial(); }
    }, 2500);
  }

  /* ---------- Zvuk ---------- */
  let ac, mute = store.get('mute') === '1';
  addEventListener('pointerdown', () => { if (!ac) try { ac = new AudioContext(); } catch {} ac && ac.resume(); });
  function tone(f, d, type = 'triangle', at = 0, to) { if (!ac || mute) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(.13, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
  function noise(d) { if (!ac || mute) return; const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = .55; s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start(); tone(120, d, 'sine', 0, 30); }

  function add(html, ms) { const e = document.createElement('div'); e.innerHTML = html; const n = e.firstChild; layer.append(n); setTimeout(() => n.remove(), ms); return n; }
  const EGG = '<div class="egg"><svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice"><path d="M200 30c60-26 90 20 130 26 50 10 40 60 20 84-20 26 20 60-24 80-40 16-70-14-120 4-50 16-90 10-110-20-18-26-60-20-60-66 0-40 40-40 60-66 22-30 60-24 104-42Z" fill="#fffdf4"/><circle cx="200" cy="130" r="52" fill="#f7b52c"/><circle cx="184" cy="112" r="13" fill="#ffe08a"/></svg></div>';
  function play(f) {
    if (window.STAGE3D) STAGE3D.fx(f);
    const mine = f.who === V.me;
    switch (f.type) {
      case 'start': add('<div class="shout s">Hádej, kdo jsi!</div>', 1800); tone(440, .15); tone(660, .3, 'triangle', .15); break;
      case 'turn': if (mine) { tone(620, .12); tone(830, .2, 'triangle', .12); } break;
      case 'ask': tone(500, .12, 'sine'); break;
      case 'answer': f.a === 'yes' ? (tone(660, .12), tone(880, .25, 'triangle', .12)) : f.a === 'no' ? tone(200, .45, 'sawtooth', 0, 110) : tone(400, .25, 'triangle', 0, 360); break;
      case 'warmover': add('<div class="shout s">Konec rozcvičky!<br>NE = stříháš</div>', 1800); tone(300, .5, 'square', 0, 600); break;
      case 'bomb': [0, .3, .6, .9].forEach(t => tone(1000, .06, 'square', t)); break;
      case 'snip': tone(1600, .07, 'square', 0, 500); break;
      case 'final': add('<div class="shout s">Poslední otázka</div>', 1800); tone(220, .8, 'sawtooth', 0, 440); break;
      case 'boom': add('<div class="flash"></div>', 700); add('<div class="shout">BUM!</div>', 1800); noise(1.3); app.classList.add('shake'); setTimeout(() => app.classList.remove('shake'), 520); break;
      case 'win': [523, 659, 784, 1047].forEach((x, i) => tone(x, .22, 'triangle', i * .11)); add('<div class="shout s">Uhodnuto!</div>', 1800); break;
      case 'wrong': tone(180, .5, 'sawtooth', 0, 90); break;
      case 'card': tone(900, .1); if (f.card === 'egg' && f.to === V.me) { add(EGG, 4500); noise(.25); } break;
      case 'emote': { const s = document.querySelector(`[data-seat="${CSS.escape(f.who)}"]`), r = s && s.getBoundingClientRect(); const n = add(`<div class="pop">${esc(f.e)}</div>`, 1700); n.style.left = (r ? r.left + r.width / 2 - 24 : innerWidth / 2) + 'px'; n.style.top = (r ? r.top + 10 : innerHeight / 2) + 'px'; }
    }
  }
  function update(v) {
    if (V && (V.round !== v.round || V.phase !== v.phase)) { if (v.phase === 'write') draft = {}; aim = null; }
    V = v; busy = false; render();
    const max = v.fx.length ? v.fx[v.fx.length - 1].n : 0;
    if (lastFx !== null) v.fx.filter(f => f.n > lastFx).forEach(play);
    lastFx = max;
  }

  /* ---------- Vykreslení ---------- */
  let shell = '', regions = {}, aim = null;
  // Oblast se přepíše jen při změně, aby se nesmazal rozepsaný text.
  function put(sel, html) { if (regions[sel] === html) return; regions[sel] = html; const el = $(sel), f = document.activeElement, k = f && el.contains(f) && f.dataset.d, pos = k && f.selectionStart; el.innerHTML = html; el.querySelectorAll('[data-d]').forEach(i => { if (draft[i.dataset.d]) i.value = draft[i.dataset.d]; }); const n = k ? el.querySelector(`[data-d="${k}"]`) : el.querySelector('[data-auto]'); if (n && (k || matchMedia('(pointer:fine)').matches)) { n.focus(); if (k) try { n.setSelectionRange(pos, pos); } catch {} } }
  function setShell(name, html) { if (shell !== name) { if (shell === 'game3d') STAGE3D.unmount(); document.body.classList.toggle('three', name === 'game3d'); shell = name; regions = {}; app.innerHTML = html; } }
  const P = id => V.players.find(p => p.id === id) || { name: '?' };

  function render() {
    if (!V) return home();
    if (V.phase === 'lobby') return lobby();
    const G = window.STAGE3D && STAGE3D.ok ? STAGE3D : null;
    if (G) { if (shell !== 'game3d') { setShell('game3d', '<div id="view"></div><div id="labels"></div><header id="top"></header><div class="gap"></div><div class="hud" id="hud"><section class="dock" id="dock" aria-live="polite"></section><footer class="foot" id="foot"></footer></div>'); G.mount($('#view'), $('#labels'), $('#hud')); } }
    else setShell('game', '<div class="bulbs"></div><header id="top"></header><main class="table"><div class="seats" id="seats"></div></main><div class="plank"></div><section class="dock" id="dock" aria-live="polite"></section><footer class="foot" id="foot"></footer>');
    const isHost = V.host === V.me, w = V.settings.warm;
    put('#top', `<span class="big">Kdo bouchne?</span><span class="pill">Místnost ${esc(code)}</span>${V.phase === 'write' || V.phase === 'over' ? '' : `<span class="pill">${V.final ? 'Poslední otázka' : V.lap <= w ? `Rozcvička ${V.lap}/${w}` : `Okruh ${V.lap} · 💣 ostrá`}</span>`}<button class="ghost sm" data-a="mute">${mute ? '🔇 Zapnout zvuk' : '🔊 Zvuk'}</button>`);
    if (G) { put('#labels', V.players.filter(p => p.id !== V.me).map(label).join('')); G.update(V); } else put('#seats', V.players.map(seat).join(''));
    put('#dock', dock(G));
    put('#foot', `${G ? mine3d() : ''}<div class="emo">${KB.EMOTES.map(e => `<button data-emote="${e}" aria-label="Reakce ${e}">${e}</button>`).join('')}</div>${isHost && !['over', 'result', 'boom', 'win', 'safe', 'wrong'].includes(V.phase) ? '<button class="ghost sm" data-a="force">⏭ Posunout hru dál</button>' : ''}<div class="log">${V.log.slice(-3).map(esc).join('<br>')}</div>`);
  }
  const state = p => !p.conn ? 'odpojen' : p.status === 'dead' ? 'vybouchl/a' : p.status === 'safe' ? `${p.rank}. místo${p.nc ? ' · 🃏' + p.nc : ''}` : p.status === 'watch' ? 'hraje od dalšího kola' : V.phase === 'write' ? (p.voted ? 'hotovo ✔' : 'píše…') : `<span title="Zbývající ANO">${'●'.repeat(p.yes)}${'○'.repeat(Math.max(0, 3 - p.yes))}</span>${p.extra ? ' ✂️+' + p.extra : ''}`;
  const ballot = p => p.vote ? `<span class="ballot ${p.vote}">${{ yes: 'ANO', no: 'NE', maybe: 'MOŽNÁ' }[p.vote]}</span>` : ['vote', 'judge'].includes(V.phase) && p.voted ? '<span class="ballot">✔</span>' : '';
  function label(p) { return `<div class="lab${p.id === V.active ? ' act' : ''}${p.conn ? '' : ' off'}" data-seat="${esc(p.id)}"><b>${esc(p.name)}</b> <span class="st">${state(p)}</span>${ballot(p)}<span class="sr">${p.word ? 'na čele: <i class="tag">' + esc(p.word) + '</i>' : ''}</span>${V.host === V.me && !p.conn ? `<button class="sm" data-kick="${esc(p.id)}">Odebrat</button>` : ''}</div>`; }
  function mine3d() { const p = P(V.me); return `<div class="mech${p.id === V.active ? ' act' : ''}" data-seat="${esc(p.id)}">${p.hidden ? '<i class="tag">?</i>' : p.word ? `<i class="tag">${esc(p.word)}</i>` : ''}<b>${esc(p.name)}</b> <span class="st">${state(p)}</span></div>`; }
  function seat(p, i) {
    const act = p.id === V.active, danger = act && ['cut', 'pick', 'wrong'].includes(V.phase);
    const mood = p.status === 'dead' ? 'dead' : p.status === 'safe' ? 'win' : danger ? 'scared' : '';
    const st = state(p), bal = ballot(p);
    const tag = p.hidden ? '<div class="tag q">?</div>' : p.word ? `<div class="tag${p.word.length > 10 ? ' long' : ''}">${esc(p.word)}</div>` : '';
    return `<div class="seat${act ? ' act' : ''}${p.conn ? '' : ' off'}" data-seat="${esc(p.id)}" style="--r:${[-4, 3, -2, 4, -3, 2, -4, 3][i % 8]}deg"><div class="fig">${ART.veg(p.char, mood)}${tag}${bal}</div><div class="nm">${esc(p.name)}${p.id === V.me ? ' (ty)' : ''}</div><div class="st">${st}</div>${V.host === V.me && !p.conn ? `<button class="sm" data-kick="${esc(p.id)}">Odebrat</button>` : ''}</div>`;
  }
  const quoted = () => V.question ? `„${esc(V.question)}“` : 'Otázka padla nahlas.';
  function dock(G) {
    const me = P(V.me), a = P(V.active), mine = V.active === V.me, an = esc(a.name), n = V.wires.filter(w => !w.cut).length;
    const chaos = cards(me);
    switch (V.phase) {
      case 'write': return me.status !== 'in' || V.wrote ? '<h2>Čeká se, až všichni dopíšou</h2><p>Nikdo nedostane vlastní slovo.</p>' :
        `<h2>Napiš tajně slova pro ostatní</h2><p>Osobnosti, věci, vaše interní vtípky. Musí je znát všichni u stolu.</p><form data-f="write">${Array.from({ length: V.settings.each }, (_, i) => `<input type="text" data-d="w${i}" ${i ? '' : 'data-auto'} maxlength="24" placeholder="Slovo ${i + 1}" aria-label="Slovo ${i + 1}">`).join('')}<button class="go">Odevzdat</button></form>`;
      case 'ask': return mine ? (V.final ? '<h2>Máš jednu poslední otázku</h2><p>Když uslyšíš NE, nejdřív přestřihneš jeden ze dvou drátů. Pak vybereš své slovo ze seznamu.</p>' : '<h2>Jsi na řadě. Zeptej se na něco ano/ne</h2><p>Řekni to nahlas, nebo napiš.</p>') +
        `<form data-f="question"><input type="text" data-d="q" data-auto maxlength="120" placeholder="Jsem živý?" aria-label="Otázka"><button class="corn">Zeptat se</button></form>` + (V.final ? '' : `<form data-f="guess"><input type="text" data-d="g" maxlength="40" placeholder="Už to vím, jsem…" aria-label="Tip"><button class="go">Hádat</button></form><p style="font-size:14px">Špatný tip = stříháš drát, i během rozcvičky.</p>`)
        : `<h2>${an} vymýšlí otázku</h2><p>${V.final ? 'Je to poslední otázka kola.' : 'Neprozraď, co má na čele.'}</p>${chaos}`;
      case 'vote': return mine ? `<h2>Stůl hlasuje</h2><p>${quoted()}</p>` : `<p>${an} má na čele „${esc(a.word || '')}“ a ptá se:</p><h2>${V.question ? quoted() : 'Otázka padla nahlas'}</h2>${votes()}${chaos}`;
      case 'result': { const o = V.outcome, t = V.tally; return `<div class="votes"><h2 style="font-size:54px;color:${{ yes: 'var(--leaf)', no: 'var(--tom)', maybe: 'var(--corn)' }[o]}">${{ yes: 'ANO', no: 'NE', maybe: 'MOŽNÁ' }[o]}</h2></div><p>${quoted()}</p><p>ANO ${t.yes} · MOŽNÁ ${t.maybe} · NE ${t.no}</p>`; }
      case 'judge': return mine ? `<h2>Tipuješ „${esc(V.guess)}“</h2><p>Ostatní rozhodují, jestli to uznají.</p>` : `<h2>${an} tipuje „${esc(V.guess)}“</h2><p>Na čele má „${esc(a.word || '')}“. Uznáte to?</p><div class="votes${V.myVote ? ' sel' : ''}"><button class="y${V.myVote === 'yes' ? ' on' : ''}" data-vote="yes">Uznat</button><button class="n${V.myVote === 'no' ? ' on' : ''}" data-vote="no">Neuznat</button></div>`;
      case 'wrong': return `<h2>„${esc(V.guess)}“ je vedle</h2><p>${mine ? 'Bomba jede k tobě.' : 'Bomba jede na stůl: ' + an + '.'}</p>`;
      case 'cut': return `<h2>${mine ? 'Vyber drát a přestřihni ho' : an + ' stříhá'}</h2>${G ? mine ? `<div class="wbtn">${V.wires.map((w, i) => w.cut ? '' : `<button data-cut="${i}" style="background:${ART.HEX[w.c]}" aria-label="Přestřihnout ${ART.CZ[w.c]} drát">✂️</button>`).join('')}</div>` : '' : ART.bomb(V.wires, mine)}<p>${G && mine ? 'Klikni na drát na bombě nebo na barvu tady. ' : ''}Jeden z ${n} drátů bombu odpálí.${a.extra ? ' Pak stříhá znovu!' : ''}</p>${chaos}`;
      case 'safe': return `<h2>Nic. ${mine ? 'Žiješ!' : an + ' žije.'}</h2>${G ? '' : ART.bomb(V.wires, false)}`;
      case 'boom': return `<h2>${mine ? 'Bouchlo to v tobě' : an + ' bouchne'}</h2><p>Na čele bylo „${esc(a.word || '')}“.</p><p>${mine && !V.final ? 'Zůstáváš u stolu a dál hlasuješ.' : ''}</p>`;
      case 'win': return `<h2>${mine ? 'Uhodl/a jsi' : an + ' to má'}: ${esc(a.word || '')}</h2>`;
      case 'pick': return mine ? `<h2>Které slovo máš na čele?</h2><div class="opts">${V.options.map((o, i) => `<button data-pick="${i}">${esc(o)}</button>`).join('')}</div><p>Špatná volba odpálí bombu.</p>` : `<h2>${an} vybírá své slovo</h2><div class="opts">${V.options.map(o => `<span class="pill">${esc(o)}</span>`).join('')}</div>`;
      case 'over': { const r = V.players.filter(p => p.status === 'safe').sort((x, y) => x.rank - y.rank), tot = V.players.slice().sort((x, y) => y.score - x.score);
        return `<h2>${r.length ? `Vyhrává ${esc(r[0].name)}!` : 'Bouchli úplně všichni'}</h2><p>Celkem: ${tot.map(p => `${esc(p.name)} ${p.score} b.`).join(' · ')}</p>${V.host === V.me ? '<div class="row" style="justify-content:center"><button class="go" data-a="start">Hrát znovu</button><button data-a="lobby">Změnit nastavení</button></div>' : '<p>Další kolo spustí hostitel.</p>'}`; }
    }
    return '';
  }
  const votes = () => `<div class="votes${V.myVote ? ' sel' : ''}">${[['yes', 'y', 'ANO'], ['maybe', 'm', 'MOŽNÁ'], ['no', 'n', 'NE']].map(([v, c, t]) => `<button class="${c}${V.myVote === v ? ' on' : ''}" data-vote="${v}">${t}</button>`).join('')}</div>`;
  function cards(me) {
    if (me.status !== 'safe' || !V.settings.chaos || !V.cards.length) return '';
    if (aim && V.cards.includes(aim)) return `<p>${KB.CARDS[aim].icon} ${KB.CARDS[aim].desc} Na koho?</p><div class="opts">${V.players.filter(p => p.id !== V.me && (aim === 'egg' || p.status === 'in') && (aim !== 'thief' || p.yes)).map(p => `<button class="sm" data-aim="${esc(p.id)}">${esc(p.name)}</button>`).join('')}<button class="ghost sm" data-a="noaim">Zpět</button></div>`;
    return `<div class="opts">${V.cards.map(c => `<button class="sm corn" data-card="${c}" title="${KB.CARDS[c].desc}">${KB.CARDS[c].icon} ${KB.CARDS[c].name}</button>`).join('')}</div>`;
  }

  function home() {
    setShell('home', `<div class="bulbs"></div><main class="home" id="home"></main>`);
    if (draft.name === undefined) draft.name = myName; if (draft.code === undefined) draft.code = code;
    put('#home', `<div><div class="parade">${ART.V.map((_, i) => ART.veg(i, i === 5 ? 'scared' : '')).join('')}</div><h1>Kdo bouchne?</h1></div>
      <p>Na čele máš slovo a všichni ho vidí, jen ty ne. Ptej se ano/ne. Za každé NE stříháš drát na bombě.</p>
      <form class="card" data-f="join"><label>Tvoje jméno<input type="text" data-d="name" maxlength="14" placeholder="Jméno" autocomplete="off" ${draft.name ? '' : 'data-auto'}></label>
      <label>Kód místnosti<span class="row"><input type="text" data-d="code" maxlength="4" placeholder="ABCD" autocomplete="off" style="text-transform:uppercase"><button class="corn" ${busy ? 'disabled' : ''}>Připojit se</button></span></label>
      <button type="button" class="go" data-a="host" ${busy ? 'disabled' : ''}>${busy ? 'Připojuji…' : 'Založit novou místnost'}</button>${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}</form>`);
  }
  function lobby() {
    setShell('lobby', '<div class="bulbs"></div><header id="top"></header><main class="lobby"><section id="left"></section><section id="right" class="set"></section></main>');
    const h = V.host === V.me, s = V.settings, dis = h ? '' : 'disabled', me = P(V.me);
    const chip = (k, v, t, on) => `<button ${dis} class="${on ? 'on' : ''}" aria-pressed="${on}" data-set='${esc(JSON.stringify({ [k]: v }))}'>${t}</button>`;
    put('#top', '<span class="big">Kdo bouchne?</span>');
    put('#left', `<div>Kód místnosti<div class="code">${esc(code)}</div></div><button class="corn" data-a="copy">Zkopírovat odkaz pro kamarády</button>
      <div class="who">${V.players.map(p => `<div data-seat="${esc(p.id)}">${ART.veg(p.char, '')}<br>${esc(p.name)}${p.id === V.host ? ' 👑' : ''}${p.conn ? '' : ' (odpojen)'}${h && p.id !== V.me ? `<br><button class="ghost sm" data-kick="${esc(p.id)}">Odebrat</button>` : ''}</div>`).join('')}</div>
      <div>Tvoje postavička<div class="pickc">${ART.V.map((v, i) => `<button class="${me.char === i ? 'on' : ''}" data-char="${i}" aria-label="${v.n}" ${V.players.some(p => p.char === i && p.id !== V.me) ? 'disabled' : ''}>${ART.veg(i, '')}</button>`).join('')}</div></div>
      ${h ? `<button class="go" data-a="start" ${V.players.filter(p => p.conn).length < 2 ? 'disabled' : ''}>${V.players.filter(p => p.conn).length < 2 ? 'Čeká se na druhého hráče' : 'Začít hru'}</button><p style="margin:0;font-size:14px">Hra běží u tebe v prohlížeči, nech tuhle kartu otevřenou. Kamarádům posílej celý odkaz, je spolehlivější než samotný kód.</p>` : '<p style="margin:0">Hru spustí hostitel 👑.</p>'}`);
    put('#right', `<div><h2>Co bude na čele</h2><div class="chips">${chip('mode', 'cards', 'Balíčky slov', s.mode === 'cards')}${chip('mode', 'custom', 'Vlastní slova', s.mode === 'custom')}${chip('mode', 'numbers', 'Čísla 1–100', s.mode === 'numbers')}</div></div>
      ${s.mode === 'cards' ? `<div><h2>Balíčky</h2><div class="chips">${Object.entries(KB_WORDS).map(([k, c]) => chip('cats', s.cats.includes(k) ? s.cats.filter(x => x !== k) : [...s.cats, k], `${c.icon} ${c.name}`, s.cats.includes(k))).join('')}</div></div>` : ''}
      ${s.mode === 'custom' ? `<div><h2>Kolik slov napíše každý</h2><div class="chips">${[2, 3, 5].map(n => chip('each', n, n, s.each === n)).join('')}</div></div>` : ''}
      <div><h2>Okruhy rozcvičky (NE ještě nestříhá)</h2><div class="chips">${[0, 1, 2, 3].map(n => chip('warm', n, n, s.warm === n)).join('')}</div></div>
      <div><h2>Drátů na bombě</h2><div class="chips">${[4, 5, 6, 7, 8].map(n => chip('wires', n, n, s.wires === n)).join('')}</div></div>
      <div><h2>Chaos karty pro ty, co už uhodli</h2><div class="chips">${chip('chaos', true, 'Zapnuto', s.chaos)}${chip('chaos', false, 'Vypnuto', !s.chaos)}</div></div>
      <div style="font-size:15px"><h2>Pravidla</h2>Ptáš se na své slovo a stůl hlasuje. <b>ANO</b> tě nechá ptát se dál, ale jen třikrát za hru. <b>MOŽNÁ</b> posílá tah dál. <b>NE</b> po rozcvičce znamená střih. Špatný tip taky, a to kdykoli. Kdo zbyde poslední, má jednu otázku a pak vybírá své slovo ze seznamu.</div>`);
  }

  /* ---------- Ovládání ---------- */
  function ready() { myName = KB.clean(draft.name, 14); if (!myName) { err = 'Nejdřív napiš svoje jméno.'; regions = {}; render(); return false; } store.set('name', myName); store.set('name', myName, true); store.set('char', myChar); err = ''; return true; }
  document.addEventListener('input', e => { if (e.target.dataset.d) draft[e.target.dataset.d] = e.target.value; });
  document.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target.dataset.f;
    if (f === 'join') { if (busy || !ready()) return; code = String(draft.code || '').trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) { err = 'Kód místnosti má 4 písmena.'; return render(); } join(); }
    if (f === 'question') { send({ t: 'question', text: draft.q || '' }); draft.q = ''; }
    if (f === 'guess' && (draft.g || '').trim()) { send({ t: 'guess', text: draft.g }); draft.g = ''; }
    if (f === 'write') { const w = Array.from({ length: V.settings.each }, (_, i) => draft['w' + i] || ''); if (new Set(w.map(KB.norm).filter(Boolean)).size < w.length) { net('Vyplň všechna slova, každé jiné.'); setTimeout(() => net(''), 2500); } else send({ t: 'write', words: w }); }
  });
  function click(el) {
    const d = el.dataset;
    if (d.a === 'host') { if (!busy && ready()) host(); }
    else if (d.a === 'mute') { mute = !mute; store.set('mute', mute ? '1' : '0'); render(); }
    else if (d.a === 'copy') { const u = location.href.split('#')[0] + hash(); const done = () => { el.textContent = 'Zkopírováno ✔'; setTimeout(() => { regions = {}; render(); }, 1500); }; navigator.clipboard ? navigator.clipboard.writeText(u).then(done, () => prompt('Odkaz:', u)) : prompt('Odkaz:', u); }
    else if (d.a === 'noaim') { aim = null; render(); }
    else if (d.a) send({ t: d.a });
    else if (d.vote) send({ t: 'vote', v: d.vote });
    else if (d.cut) send({ t: 'cut', i: +d.cut });
    else if (d.pick) send({ t: 'pick', w: V.options[+d.pick] });
    else if (d.emote) send({ t: 'emote', e: d.emote });
    else if (d.char) { store.set('char', d.char); send({ t: 'char', c: +d.char }); }
    else if (d.set) send({ t: 'set', v: JSON.parse(d.set) });
    else if (d.kick) send({ t: 'kick', id: d.kick });
    else if (d.card) { if (d.card === 'fuse') send({ t: 'card', card: 'fuse' }); else { aim = d.card; render(); } }
    else if (d.aim) { send({ t: 'card', card: aim, to: d.aim }); aim = null; render(); }
  }
  const SEL = '[data-a],[data-vote],[data-cut],[data-pick],[data-emote],[data-char],[data-set],[data-kick],[data-card],[data-aim]';
  document.addEventListener('click', e => { const b = e.target.closest(SEL); if (b && !b.disabled) click(b); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.wire[data-cut]')) { e.preventDefault(); click(e.target); } });

  addEventListener('stage3d', () => {
    const G = window.STAGE3D; G.onCut = i => send({ t: 'cut', i }); G.onVote = v => send({ t: 'vote', v }); G.onLook = to => sendLook(to);
    if (!G.ok) document.body.classList.remove('three'); if (G.thumbs.length === 8) ART.veg = i => `<img src="${G.thumbs[i] || G.thumbs[0]}" alt="" draggable="false">`;
    regions = {}; if (V || shell === 'home') render();
  });
  render();
  // Po obnovení stránky se vrať, kde jsi byl/a.
  let r = null; try { r = JSON.parse(sessionStorage.getItem('kb_host')); } catch {}
  if (r && r.S && r.code === code) host(r); else if (code && store.get('room') === code && myName) join();
})();
