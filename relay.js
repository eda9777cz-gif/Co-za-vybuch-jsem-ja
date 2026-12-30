// Náhradní spojení, když přímé WebRTC neprojde routerem. Zprávy jdou přes veřejné MQTT brokery
// zašifrované (AES-GCM); klíč je jen v odkazu za znakem #, takže brokery obsah nepřečtou.
(function () {
  const BROKERS = window.__RELAYS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const enc = new TextEncoder(), dec = new TextDecoder(), sha = s => crypto.subtle.digest('SHA-256', enc.encode(s));
  class Relay {
    constructor(secret, id, onMsg) {
      this.id = id; this.last = {}; this.n = 0; this.clients = []; this.q = Promise.resolve(); this.rq = Promise.resolve(); this.dead = false;
      this.ready = (async () => {
        this.key = await crypto.subtle.importKey('raw', await sha('klic:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
        this.topic = 'kdobouchne1/' + Array.from(new Uint8Array(await sha('tema:' + secret)).slice(0, 16), b => b.toString(16).padStart(2, '0')).join('');
        if (this.dead) return;
        await new Promise(ok => BROKERS.forEach(u => {
          const c = mqtt.connect(u, { clientId: 'kb' + Math.random().toString(36).slice(2, 14), keepalive: 30, reconnectPeriod: 4000, connectTimeout: 8000, clean: true });
          c.on('connect', () => c.subscribe(this.topic + '/' + id, e => { if (!e) ok(); }));
          c.on('error', () => {});
          c.on('message', (t, b) => { this.rq = this.rq.then(() => this.recv(b, onMsg)).catch(() => {}); });
          this.clients.push(c);
        }));
      })();
    }
    async recv(b, onMsg) {
      const a = new Uint8Array(b), p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, this.key, a.slice(12)), d = JSON.parse(dec.decode(p));
      if (this.dead || d.to !== this.id || d.n <= (this.last[d.f] || 0)) return; // cizí nebo zdvojená zpráva
      this.last[d.f] = d.n; onMsg(d.f, d.m);
    }
    send(to, m) {
      this.n = Math.max(this.n + 1, Date.now()); const s = JSON.stringify({ f: this.id, to, n: this.n, m });
      this.q = this.q.then(() => this.ready).then(async () => {
        if (this.dead) return; const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(s)));
        const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
        this.clients.forEach(c => c.connected && c.publish(this.topic + '/' + to, out));
      }).catch(() => {});
    }
    // Objekt se stejným rozhraním jako spojení z PeerJS.
    conn(to) { const h = {}, c = { open: true, send: m => c.open && this.send(to, m), on: (e, f) => { h[e] = f; }, emit: (e, x) => h[e] && h[e](x), close: () => { c.open = false; } }; return c; }
    destroy() { this.dead = true; this.clients.forEach(c => c.end(true)); }
  }
  globalThis.Relay = Relay;
})();
