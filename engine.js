// Pravidla hry. Běží jen u hostitele; žádné DOM, žádná síť.
(function () {
  const COLORS = ['red', 'yellow', 'blue', 'green', 'pink', 'white', 'orange', 'violet'];
  const EMOTES = ['👏', '😂', '👍', '😱', '🤔', '💀', '🍅', '❤️'];
  const CARDS = {
    egg: { name: 'Vejce', icon: '🥚', desc: 'Rozplácne se hráči přes obrazovku.' },
    thief: { name: 'Zloděj ANO', icon: '🦝', desc: 'Sebere hráči jedno ANO navíc.' },
    double: { name: 'Dvojitý střih', icon: '✂️', desc: 'Až bude hráč stříhat, musí dvakrát.' },
    fuse: { name: 'Kratší drátky', icon: '🔥', desc: 'Z bomby zmizí jeden bezpečný drát.' }
  };
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  function lev(a, b) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(c[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
    return p[b.length];
  }
  function sameWord(g, w) { g = norm(g); w = norm(w); if (!g) return false; if (g === w) return true; return !/\d/.test(w) && w.length >= 6 && lev(g, w) <= 1; }
  const packWords = k => globalThis.KB_WORDS[k].words.split(',');

  function create() {
    return { phase: 'lobby', players: [], active: null, lap: 1, bomb: null, final: false, votes: {}, question: '', guess: '', outcome: null, tally: null,
      options: null, timer: 0, fx: [], seq: 0, log: [], written: {}, unused: [], round: 0,
      settings: { mode: 'cards', cats: ['zvirata', 'povolani', 'jidlo', 'domov'], warm: 3, wires: 6, chaos: true, each: 3 } };
  }
  const get = (s, id) => s.players.find(p => p.id === id);
  const ins = s => s.players.filter(p => p.status === 'in');
  const voters = s => s.players.filter(p => p.conn && p.id !== s.active);
  function fx(s, type, d) { s.fx.push(Object.assign({ n: ++s.seq, type }, d)); s.fx = s.fx.slice(-10); }
  function log(s, t) { s.log.push(t); s.log = s.log.slice(-7); }

  function newBomb(s, n) { s.bomb = { wires: shuffle(COLORS).slice(0, n).map(c => ({ c, cut: false })), rigged: rnd(n) }; }
  const left = s => s.bomb.wires.filter(w => !w.cut).length;

  function addPlayer(s, id, name, char) {
    if (s.players.length >= 8) return null;
    const used = s.players.map(p => p.char);
    char = Number.isInteger(char) && char >= 0 && char < 8 ? char : 0;
    while (used.includes(char)) char = (char + 1) % 8;
    name = clean(name, 14) || 'Hráč';
    let n = name, i = 2; while (s.players.some(p => norm(p.name) === norm(n))) n = name.slice(0, 12) + ' ' + i++;
    const p = { id, name: n, char, conn: true, status: s.phase === 'lobby' ? 'in' : 'watch', word: null, yes: 0, extra: 0, rank: 0, cards: [], score: 0 };
    s.players.push(p); log(s, `${n} je tu.`); return p;
  }

  function start(s) {
    const st = s.settings;
    s.players.forEach(p => Object.assign(p, { status: 'in', word: null, yes: 3, extra: 0, rank: 0, cards: [] }));
    Object.assign(s, { lap: 1, final: false, votes: {}, question: '', guess: '', outcome: null, tally: null, options: null, timer: 0, written: {}, unused: [], active: null });
    s.round++;
    if (st.mode === 'custom') { s.phase = 'write'; return; }
    const pool = st.mode === 'numbers' ? Array.from({ length: 100 }, (_, i) => String(i + 1)) : [...new Set(st.cats.flatMap(packWords))];
    deal(s, shuffle(pool).map(w => ({ w })));
  }
  function deal(s, pool) {
    const ps = s.players.filter(p => p.status === 'in');
    let pick = null;
    // Vlastní slovo nesmí dostat jeho autor.
    for (let t = 0; t < 400 && !pick; t++) { const c = shuffle(pool); if (c.length >= ps.length && ps.every((p, i) => !(c[i].by || []).includes(p.id))) pick = c; }
    if (!pick) pick = shuffle(Object.keys(globalThis.KB_WORDS).flatMap(packWords)).map(w => ({ w }));
    ps.forEach((p, i) => { p.word = pick[i].w; });
    s.unused = pick.slice(ps.length).map(x => x.w).slice(0, 60);
    newBomb(s, s.settings.wires);
    s.phase = 'ask'; s.active = ps[rnd(ps.length)].id; s.first = s.active;
    fx(s, 'start'); log(s, `Kolo ${s.round} začíná. První se ptá ${get(s, s.active).name}.`);
  }
  function finishWriting(s) {
    const by = {};
    for (const [id, ws] of Object.entries(s.written)) for (const w of ws) { const k = norm(w); (by[k] = by[k] || { w, by: [] }).by.push(id); }
    deal(s, Object.values(by));
  }

  function next(s) {
    Object.assign(s, { votes: {}, question: '', guess: '', outcome: null, tally: null, timer: 0, options: null });
    const alive = ins(s);
    if (!alive.length || s.final) return over(s);
    if (alive.length === 1) {
      s.final = true; s.active = alive[0].id; s.phase = 'ask'; newBomb(s, 2);
      fx(s, 'final'); log(s, `Poslední otázka: ${alive[0].name}.`); return;
    }
    if (s.bomb.wires[s.bomb.rigged].cut || left(s) <= 1) newBomb(s, s.settings.wires);
    const n = s.players.length, from = s.players.findIndex(p => p.id === s.active);
    const anyConn = alive.some(p => p.conn);
    for (let k = 1; k <= n; k++) {
      const i = (from + k + n) % n, p = s.players[i];
      if (p.id === s.first) { s.lap++; if (s.lap === s.settings.warm + 1 && s.settings.warm) { fx(s, 'warmover'); log(s, 'Konec rozcvičky. Teď každé NE znamená střih!'); } }
      if (p.status === 'safe' && s.settings.chaos && p.cards.length < 3) p.cards.push(draw());
      if (p.status === 'in' && (p.conn || !anyConn)) { s.active = p.id; break; }
    }
    s.phase = 'ask'; fx(s, 'turn', { who: s.active });
  }
  const draw = () => Object.keys(CARDS)[rnd(4)];
  function over(s) {
    s.phase = 'over'; s.timer = 0; s.active = null;
    s.players.forEach(p => { if (p.status === 'safe') p.score += Math.max(1, 4 - p.rank); });
    fx(s, 'over');
  }
  function toCut(s) { s.phase = 'cut'; fx(s, 'bomb', { who: s.active }); }
  function toPick(s) {
    const me = get(s, s.active), own = norm(me.word);
    let pool = shuffle(s.unused);
    if (s.settings.mode === 'custom') pool = pool.concat(shuffle(s.players.filter(p => p.word && p !== me).map(p => p.word)));
    if (pool.length < 5) pool = pool.concat(shuffle(Object.keys(globalThis.KB_WORDS).flatMap(packWords)).slice(0, 20));
    const seen = new Set([own]), opts = [me.word];
    for (const w of pool) if (opts.length < 6 && !seen.has(norm(w))) { seen.add(norm(w)); opts.push(w); }
    s.options = shuffle(opts); s.phase = 'pick';
  }
  function resolve(s, now) {
    const t = { yes: 0, maybe: 0, no: 0 };
    voters(s).forEach(p => { if (s.votes[p.id]) t[s.votes[p.id]]++; });
    s.outcome = t.yes > t.no && t.yes > t.maybe ? 'yes' : t.no > t.yes && t.no > t.maybe ? 'no' : 'maybe';
    s.tally = t; s.phase = 'result'; s.timer = now + 2600; fx(s, 'answer', { a: s.outcome });
    log(s, `${s.question ? '„' + s.question + '“ ' : ''}${get(s, s.active).name}: ${{ yes: 'ANO', no: 'NE', maybe: 'MOŽNÁ' }[s.outcome]}`);
  }
  function afterResult(s) {
    const p = get(s, s.active), o = s.outcome;
    if (s.final) return o === 'no' ? toCut(s) : toPick(s);
    if (o === 'yes' && p.yes > 0) { p.yes--; Object.assign(s, { phase: 'ask', votes: {}, question: '', outcome: null, tally: null }); return; }
    if (o === 'no' && s.lap > s.settings.warm) return toCut(s);
    next(s);
  }
  function guessed(s, ok, now) {
    const p = get(s, s.active);
    if (ok) {
      p.status = 'safe'; p.rank = 1 + Math.max(0, ...s.players.map(x => x.rank));
      if (s.settings.chaos) p.cards = Array.from({ length: Math.max(0, 4 - p.rank) }, draw);
      s.phase = 'win'; s.timer = now + 3000; fx(s, 'win', { who: p.id }); log(s, `${p.name} uhodl/a: ${p.word}!`);
    } else {
      s.phase = 'wrong'; s.timer = now + 2000; fx(s, 'wrong', { who: p.id }); log(s, `${p.name} tipuje „${s.guess}“. Vedle!`);
    }
  }
  function resolveJudge(s, now) {
    let y = 0, n = 0; voters(s).forEach(p => { s.votes[p.id] === 'yes' ? y++ : s.votes[p.id] === 'no' && n++; });
    guessed(s, y >= n && y > 0, now);
  }
  function boom(s, now) { const p = get(s, s.active); p.status = 'dead'; s.phase = 'boom'; s.timer = now + 3600; fx(s, 'boom', { who: p.id }); log(s, `BUM! ${p.name} vybouchl/a. Slovo bylo: ${p.word}.`); }
  function cut(s, i, now) {
    const w = s.bomb.wires[i]; if (!w || w.cut) return;
    w.cut = true; fx(s, 'snip');
    if (i === s.bomb.rigged) return boom(s, now);
    s.phase = 'safe'; s.timer = now + 1700; log(s, `${get(s, s.active).name} stříhá a žije.`);
  }
  function afterSafe(s) {
    const p = get(s, s.active);
    if (s.final) return toPick(s);
    if (left(s) <= 1) { newBomb(s, s.settings.wires); log(s, 'Bomba zneškodněna. Tady je nová!'); }
    if (p.extra > 0) { p.extra--; return toCut(s); }
    next(s);
  }

  function voteDone(s, now) {
    const v = voters(s);
    if (v.length && v.every(p => s.votes[p.id])) s.phase === 'vote' ? resolve(s, now) : s.phase === 'judge' && resolveJudge(s, now);
  }

  // Vrací true, když se stav změnil. Nic od klienta se nebere na slovo.
  function act(s, id, a, now, isHost) {
    const p = get(s, id); if (!p || !a || typeof a !== 'object') return false;
    const me = s.active === id, ph = s.phase;
    switch (a.t) {
      case 'question': if (ph !== 'ask' || !me) return false; s.question = clean(a.text, 120); s.votes = {}; s.phase = 'vote'; fx(s, 'ask'); return true;
      case 'vote':
        if (me || !['yes', 'no', 'maybe'].includes(a.v)) return false;
        if (ph !== 'vote' && !(ph === 'judge' && a.v !== 'maybe')) return false;
        s.votes[id] = a.v; voteDone(s, now); return true;
      case 'guess': {
        if (ph !== 'ask' || !me || s.final) return false;
        const g = clean(a.text, 40); if (!g) return false; s.guess = g; s.votes = {};
        if (sameWord(g, p.word)) guessed(s, true, now);
        else if (s.settings.mode === 'numbers') guessed(s, false, now);
        else { s.phase = 'judge'; fx(s, 'ask'); }
        return true;
      }
      case 'cut': if (ph !== 'cut' || !me || !Number.isInteger(a.i)) return false; cut(s, a.i, now); return true;
      case 'pick': if (ph !== 'pick' || !me || !s.options.includes(a.w)) return false; s.guess = a.w; if (a.w === p.word) guessed(s, true, now); else boom(s, now); return true;
      case 'write': {
        if (ph !== 'write' || p.status !== 'in' || !Array.isArray(a.words)) return false;
        const ws = [...new Map(a.words.slice(0, 5).map(w => clean(w, 24)).filter(w => norm(w)).map(w => [norm(w), w])).values()];
        if (ws.length < s.settings.each) return false;
        s.written[id] = ws.slice(0, s.settings.each);
        if (s.players.every(q => q.status !== 'in' || !q.conn || s.written[q.id])) finishWriting(s);
        return true;
      }
      case 'emote': if (!EMOTES.includes(a.e) || now - (p.lastE || 0) < 400) return false; p.lastE = now; fx(s, 'emote', { who: id, e: a.e }); return true;
      case 'char': if (ph !== 'lobby' || !Number.isInteger(a.c) || a.c < 0 || a.c > 7 || s.players.some(q => q.char === a.c)) return false; p.char = a.c; return true;
      case 'card': {
        const k = p.cards.indexOf(a.card), t = get(s, a.to);
        if (k < 0 || p.status !== 'safe' || ['over', 'lobby', 'write'].includes(ph)) return false;
        if (a.card !== 'fuse' && (!t || t.id === id)) return false;
        if ((a.card === 'thief' || a.card === 'double') && t.status !== 'in') return false;
        if (a.card === 'thief') { if (!t.yes) return false; t.yes--; }
        if (a.card === 'double') { if (s.final) return false; t.extra = Math.min(2, t.extra + 1); }
        if (a.card === 'fuse') { if (left(s) <= 2 || ['safe', 'boom'].includes(ph)) return false; const f = shuffle(s.bomb.wires.map((w, i) => i).filter(i => !s.bomb.wires[i].cut && i !== s.bomb.rigged))[0]; s.bomb.wires[f].cut = true; }
        p.cards.splice(k, 1); fx(s, 'card', { who: id, to: t && t.id, card: a.card });
        log(s, `${p.name} hraje ${CARDS[a.card].icon} ${CARDS[a.card].name}${t && a.card !== 'fuse' ? ' na: ' + t.name : ''}.`); return true;
      }
    }
    if (!isHost) return false;
    switch (a.t) {
      case 'set': {
        if (ph !== 'lobby') return false; const v = a.v || {}, st = s.settings;
        if (['cards', 'custom', 'numbers'].includes(v.mode)) st.mode = v.mode;
        if (Array.isArray(v.cats)) { const c = v.cats.filter(k => Object.hasOwn(globalThis.KB_WORDS, k)); if (c.length) st.cats = c; }
        if ([0, 1, 2, 3].includes(v.warm)) st.warm = v.warm;
        if ([4, 5, 6, 7, 8].includes(v.wires)) st.wires = v.wires;
        if ([2, 3, 5].includes(v.each)) st.each = v.each;
        if (typeof v.chaos === 'boolean') st.chaos = v.chaos; return true;
      }
      case 'start': if (!['lobby', 'over'].includes(ph) || s.players.filter(q => q.conn).length < 2) return false;
        s.players = s.players.filter(q => q.conn); start(s); return true;
      case 'lobby': s.phase = 'lobby'; s.active = null; s.timer = 0; s.players = s.players.filter(q => q.conn); s.players.forEach(q => { q.status = 'in'; q.word = null; }); return true;
      case 'kick': { if (a.id === id) return false; return remove(s, a.id, now); }
      case 'force': return force(s, now);
    }
    return false;
  }
  function force(s, now) {
    switch (s.phase) {
      case 'write': finishWriting(s); return true;
      case 'ask': if (s.final) toPick(s); else { log(s, `${get(s, s.active).name} vynechává tah.`); next(s); } return true;
      case 'vote': resolve(s, now); return true;
      case 'judge': resolveJudge(s, now); return true;
      case 'cut': { const o = s.bomb.wires.map((w, i) => i).filter(i => !s.bomb.wires[i].cut); cut(s, o[rnd(o.length)], now); return true; }
      case 'pick': boom(s, now); return true;
    }
    return false;
  }
  function remove(s, id, now) {
    const i = s.players.findIndex(p => p.id === id); if (i < 0) return false;
    log(s, `${s.players[i].name} odchází.`);
    const playing = !['lobby', 'write', 'over'].includes(s.phase);
    const was = s.active === id, prev = s.players[(i - 1 + s.players.length) % s.players.length];
    if (s.first === id) { const nx = s.players[(i + 1) % s.players.length]; s.first = nx.id; if (was && playing) s.lap--; }
    s.players.splice(i, 1); delete s.votes[id]; delete s.written[id];
    if (s.players.length < 2 && s.phase !== 'lobby') { s.phase = 'lobby'; s.active = null; s.timer = 0; s.players.forEach(p => { p.status = 'in'; p.word = null; }); return true; }
    if (!playing) { if (s.phase === 'write' && s.players.every(q => !q.conn || s.written[q.id])) finishWriting(s); return true; }
    if (was) { s.active = prev.id; next(s); }
    else if (!s.final && ins(s).length === 1 && s.phase === 'ask') next(s);
    else voteDone(s, now);
    return true;
  }
  function tick(s, now) {
    if (s.timer && now >= s.timer) {
      s.timer = 0;
      ({ result: afterResult, win: next, boom: next, safe: afterSafe, wrong: q => q.final ? next(q) : toCut(q) })[s.phase]?.(s);
      return true;
    }
    const a = get(s, s.active);
    if (a && !a.conn && a.gone && now - a.gone > 25000 && ['ask', 'cut', 'pick'].includes(s.phase) && ins(s).some(p => p.conn)) { a.gone = now; return force(s, now); }
    return false;
  }
  function setConn(s, id, on, now) {
    const p = get(s, id); if (!p || p.conn === on) return false;
    p.conn = on; p.gone = on ? 0 : now; if (!on) voteDone(s, now); return true;
  }
  // Co smí daný hráč vidět: nikdy vlastní slovo ani nastražený drát.
  function view(s, id) {
    const reveal = ['result'].includes(s.phase), meP = get(s, id);
    return {
      me: id, phase: s.phase, active: s.active, lap: s.lap, final: s.final, question: s.question, guess: s.guess, outcome: s.outcome, tally: s.tally,
      options: s.options, settings: s.settings, fx: s.fx, log: s.log, round: s.round, host: s.hostId,
      myVote: s.votes[id] || null, wrote: !!s.written[id], cards: meP ? meP.cards : [],
      wires: s.bomb ? s.bomb.wires : [], rigged: s.phase === 'boom' && s.bomb ? s.bomb.rigged : -1,
      players: s.players.map(p => ({ id: p.id, name: p.name, char: p.char, conn: p.conn, status: p.status, yes: p.yes, extra: p.extra, rank: p.rank, score: p.score, nc: p.cards.length,
        word: p.word && (p.id !== id || p.status !== 'in' || s.phase === 'over') ? p.word : null, hidden: !!p.word && p.id === id && p.status === 'in' && s.phase !== 'over',
        voted: s.phase === 'write' ? !!s.written[p.id] : !!s.votes[p.id], vote: reveal ? s.votes[p.id] || null : null }))
    };
  }
  globalThis.KB = { create, addPlayer, act, tick, view, setConn, remove, norm, clean, sameWord, CARDS, EMOTES };
})();
