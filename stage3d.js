// 3D stůl z pohledu hráče. Jen kreslí stav, který dostane; pravidla jsou v engine.js.
import * as T from './vendor/three.bundle.min.js';

const HEX = { red: 0xe2452f, yellow: 0xf4cb3a, blue: 0x3b8fe0, green: 0x4fb463, pink: 0xf08ab8, white: 0xf7ecd4, orange: 0xf08a2c, violet: 0x9a62c9 };
const CZ = { green: 0x3f9142, dark: 0x2a1c18, paper: '#fff1d2', ink: '#2b2320' };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const V3 = (x, y, z) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, UP = V3(0, 1, 0);
const damp = (a, b, k, dt) => T.MathUtils.damp(a, b, k, dt);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mat = (color, o) => new T.MeshPhysicalMaterial(Object.assign({ color, roughness: .55 }, o));
const mesh = (g, m, p, s, r) => { const x = new T.Mesh(g, m); if (p) x.position.set(...p); if (s) typeof s === 'number' ? x.scale.setScalar(s) : x.scale.set(...s); if (r) x.rotation.set(...r); x.castShadow = x.receiveShadow = true; return x; };
const BALL = new T.SphereGeometry(1, 32, 24), CYL = new T.CylinderGeometry(1, 1, 1, 24);

function lathe(pts, lobes = 0, amp = 0) {
  const c = new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(44); c.forEach(p => { p.x = Math.max(0, p.x); });
  const g = new T.LatheGeometry(c, 64, Math.PI); // šev je vzadu
  if (lobes) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), k = 1 + amp * Math.cos(lobes * Math.atan2(x, z)); a.setX(i, x * k); a.setZ(i, z * k); } g.computeVertexNormals(); }
  return g;
}
function leaf(len, w, color, bend = .4) {
  const g = new T.SphereGeometry(1, 16, 14), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const t = (y + 1) / 2, s = Math.sin(Math.PI * Math.pow(t, .7)) * .9 + .1; a.setXYZ(i, x * w * s, t * len, z * .035 + bend * t * t * len - Math.abs(x) * .06); }
  g.computeVertexNormals(); return mesh(g, mat(color, { roughness: .6, side: T.DoubleSide }));
}
function stem(pts, r, color) { return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V3(...p))), 16, r, 10), mat(color, { roughness: .7 })); }

/* ---------- Zelenina ---------- */
const VEG = [
  { c: 0xe0351f, face: .98, brow: 1.38, build(g, m) { g.add(mesh(lathe([[0, .08], [.5, .1], [.86, .45], [.92, .95], [.72, 1.42], [.3, 1.6], [0, 1.54]], 6, .025), m)); for (let i = 0; i < 6; i++) { const l = leaf(.62, .15, CZ.green, -.35); l.position.set(0, 1.56, 0); l.rotation.set(1.25, i * 1.047 + .5, 0, 'YXZ'); g.add(l); } g.add(stem([[0, 1.5, 0], [.03, 1.72, 0], [.12, 1.88, .02]], .05, 0x3b7a31)); } },
  { c: 0xf07f1c, face: 1.12, brow: 1.5, build(g, m) { g.add(mesh(lathe([[0, 0], [.2, .04], [.42, .45], [.6, 1], [.68, 1.45], [.5, 1.75], [.15, 1.8], [0, 1.76]]), m)); [[.33, .3], [.5, .72], [.63, 1.24]].forEach(([r, y], i) => g.add(mesh(new T.TorusGeometry(r, .014, 8, 48, 2.2), mat(0xc4600f), [0, y, 0], 1, [Math.PI / 2, 0, 1.9 * i + 2.4]))); for (let i = 0; i < 9; i++) { const l = leaf(.7 + rnd() * .3, .085, i % 2 ? 0x4f9f3e : 0x66b84a, .25); l.position.y = 1.72; l.rotation.set(.12 + rnd() * .5, i * .7, 0, 'YXZ'); g.add(l); } } },
  { c: 0x5a2d82, gloss: 1, face: 1.12, brow: 1.52, build(g, m) { g.add(mesh(lathe([[0, 0], [.55, .05], [.85, .42], [.76, .9], [.55, 1.3], [.5, 1.6], [.33, 1.82], [0, 1.88]]), m)); for (let i = 0; i < 5; i++) { const l = leaf(.6, .2, CZ.green, -.5); l.position.set(0, 1.9, 0); l.rotation.set(1.5, i * 1.257 + .63, 0, 'YXZ'); g.add(l); } g.add(stem([[0, 1.8, 0], [-.02, 2.05, 0], [-.16, 2.2, .02]], .075, 0x3b7a31)); } },
  { c: 0xf2c12e, face: 1.12, brow: 1.52, bump: .035, build(g, m) {
    const pr = [[0, 0], [.42, .05], [.6, .5], [.62, 1.05], [.52, 1.55], [.3, 1.95], [0, 2.08]], geo = lathe(pr); g.add(mesh(geo, m));
    const c = new T.SplineCurve(pr.map(p => new T.Vector2(...p))), list = []; for (let t = .16; t < .97; t += .036) { const p = c.getPoint(t), n = Math.max(5, Math.round(p.x * 34)); for (let i = 0; i < n; i++) list.push([p.x, p.y, i / n * 6.283]); }
    const im = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), m, list.length), o = new T.Object3D(); list.forEach(([r, y, a], i) => { o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.y = a; o.scale.set(.085 * Math.min(1, r / .3), .06, .05); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = true; g.add(im);
    [-1.75, 1.75, -2.6, 2.6].forEach((a, i) => { const l = leaf(1.55, .42, i % 2 ? 0x6cb24f : 0x579b41, .22); l.position.set(Math.sin(a) * .42, .02, Math.cos(a) * .42); l.rotation.set(.12, a, 0, 'YXZ'); g.add(l); });
    for (let i = 0; i < 7; i++) g.add(stem([[0, 2.02, 0], [Math.sin(i) * .1, 2.2, Math.cos(i) * .1], [Math.sin(i) * .26, 2.28, Math.cos(i) * .24]], .016, 0xc98a3a)); } },
  { c: 0x8fc352, face: .92, brow: 1.36, build(g, m) { g.add(mesh(lathe([[0, 0], [.42, .03], [.5, .35], [.46, .9], [.56, 1.3], [.4, 1.55], [0, 1.6]]), m)); const gm = mat(0x2c7d3f, { roughness: .95 }), g2 = mat(0x3c9a50, { roughness: .95 }), ico = new T.SphereGeometry(1, 48, 32), a = ico.attributes.position; for (let i = 0; i < a.count; i++) { const v = V3().fromBufferAttribute(a, i), k = 1 + .09 * Math.sin(v.x * 11) * Math.sin(v.y * 12) * Math.sin(v.z * 10 + 1); a.setXYZ(i, v.x * k, v.y * k, v.z * k); } ico.computeVertexNormals();
    [[0, 1.95, -.05, .5], [-.5, 1.72, 0, .38], [.5, 1.72, 0, .38], [-.28, 1.78, .38, .3], [.28, 1.78, .38, .3], [0, 1.72, -.5, .4], [-.36, 2.05, -.2, .3], [.36, 2.05, -.2, .3]].forEach((p, i) => g.add(mesh(ico, i % 2 ? gm : g2, p.slice(0, 3), p[3]))); } },
  { c: 0xead0a4, gloss: .6, face: .95, brow: 1.34, build(g, m) { g.add(mesh(lathe([[0, .04], [.4, .06], [.82, .42], [.9, .85], [.68, 1.3], [.3, 1.62], [.13, 1.95], [0, 2.0]]), m)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26; if (Math.cos(a) > .8) continue; g.add(stem([[.41, .06], [.83, .42], [.91, .85], [.69, 1.3], [.31, 1.62], [.14, 1.94]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), .012, 0xb98c4a)); } for (let i = 0; i < 5; i++) g.add(stem([[0, 1.9, 0], [Math.sin(i * 1.3) * .08, 2.2, Math.cos(i * 1.3) * .08], [Math.sin(i * 1.3) * .24, 2.42, Math.cos(i * 1.3) * .2]], .03, 0x8fae4c)); } },
  { c: 0xefe0c4, face: .84, brow: 1.42, build(g, m) { g.add(mesh(lathe([[0, 0], [.5, .03], [.68, .35], [.58, .85], [.48, 1.2], [.4, 1.4], [0, 1.4]]), m)); g.add(mesh(lathe([[0, 1.24], [.5, 1.22], [.98, 1.26], [1.04, 1.42], [.82, 1.8], [.42, 2.02], [0, 2.08]]), mat(0x7a3f20, { roughness: .35, clearcoat: .5 }))); } },
  { c: 0x2f9a4c, gloss: 1, face: 1.02, brow: 1.42, build(g, m) { g.add(mesh(lathe([[0, .1], [.35, .02], [.62, .3], [.74, .85], [.8, 1.3], [.6, 1.62], [.2, 1.62], [0, 1.5]], 4, .06), m)); g.add(mesh(CYL, mat(0x5f8f35), [0, 1.6, 0], [.2, .06, .2])); g.add(stem([[0, 1.55, 0], [.02, 1.85, 0], [.2, 2.05, .03]], .075, 0x6f9a3c)); } }
];

function cardTex(text, q) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 260; const x = c.getContext('2d');
  x.fillStyle = q ? '#f4cb3a' : CZ.paper; x.beginPath(); x.roundRect(6, 6, 628, 248, 30); x.fill(); x.lineWidth = 8; x.strokeStyle = q ? '#c99b14' : '#dcc698'; x.stroke();
  x.fillStyle = CZ.ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  const font = s => { x.font = `${s}px Titan, Nunito, sans-serif`; };
  let lines = [text], s = 128; const fit = () => { while (s > 40) { font(s); if (lines.every(l => x.measureText(l).width < 570) && lines.length * s * 1.02 < 225) return; s -= 4; } };
  fit(); if (s < 84 && text.includes(' ')) { const w = text.split(' '); let best = null; for (let i = 1; i < w.length; i++) { const a = [w.slice(0, i).join(' '), w.slice(i).join(' ')], d = Math.max(a[0].length, a[1].length); if (!best || d < best.d) best = { a, d }; } lines = best.a; s = 104; fit(); }
  font(s); lines.forEach((l, i) => x.fillText(l, 320, 136 + (i - (lines.length - 1) / 2) * s * 1.02));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

function makeVeg(i) {
  const d = VEG[i] || VEG[0], g = new T.Group(), body = new T.Group(), m = mat(d.c, d.gloss ? { roughness: .28, clearcoat: d.gloss, clearcoatRoughness: .25 } : { roughness: .42, clearcoat: .25 });
  d.build(body, m); g.add(body); g.updateMatrixWorld(true);
  const ray = new T.Raycaster(), front = (x, y) => { ray.set(V3(x, y, 6), V3(0, 0, -1)); const h = ray.intersectObjects(body.children, false)[0]; return h ? h.point.z : .4; };
  const side = y => { ray.set(V3(6, y, 0), V3(-1, 0, 0)); const h = ray.intersectObject(body.children[0], false)[0]; return h ? h.point.x : .5; };
  const face = new T.Group(); g.add(face); const F = { eyes: [], lids: [], brows: [] };
  const white = mat(0xffffff, { roughness: .12, clearcoat: 1 }), black = mat(0x17100e, { roughness: .1, clearcoat: 1 }), dark = mat(CZ.dark, { roughness: .8 });
  [-1, 1].forEach(s => {
    const r = .165 + (i % 3) * .012 + (s > 0 ? .012 : 0), x = s * .2, y = d.face + .04, z = front(x, y) - .02, e = new T.Group(); e.position.set(x, y, z);
    const ball = new T.Group(); ball.add(mesh(BALL, white, null, r), mesh(BALL, black, [0, 0, r * .78], [r * .47, r * .47, r * .3]), mesh(BALL, new T.MeshBasicMaterial({ color: 0xffffff }), [r * .16, r * .2, r * 1.06], r * .11)); e.add(ball);
    const lid = mesh(new T.SphereGeometry(r * 1.07, 24, 12, 0, 6.283, 0, 1.6), m); e.add(lid); face.add(e); F.eyes.push(ball); F.lids.push(lid);
    const b = mesh(new T.CapsuleGeometry(.026, .17, 4, 8), dark, [x, y + r + .07, z + r * .55], 1, [0, 0, Math.PI / 2]); face.add(b); F.brows.push(b);
    const X = new T.Group(); [-1, 1].forEach(k => X.add(mesh(new T.CapsuleGeometry(.028, .2, 4, 8), new T.MeshBasicMaterial({ color: 0xf7ecd4 }), null, 1, [0, 0, k * .785]))); X.position.set(x, y, z + .06); X.visible = false; face.add(X); (F.xs = F.xs || []).push(X); (F.pos = F.pos || []).push(e);
  });
  const my = d.face - .27, mz = front(0, my) + (d.bump || 0), tilt = Math.atan2(front(0, my + .08) - front(0, my - .08), .16);
  const mk = (...c) => { const q = new T.Group(); q.position.set(0, my, mz); q.rotation.x = -tilt; c.forEach(k => q.add(k)); q.visible = false; face.add(q); return q; };
  const arc = (r, a, z) => mesh(new T.TorusGeometry(r, .022, 8, 24, a), dark, [0, 0, .012], 1, [0, 0, z]);
  const smile = arc(.17, 2, Math.PI + .57); smile.position.y = .12;
  const frown = mesh(new T.TorusGeometry(.13, .024, 8, 24, 2), new T.MeshBasicMaterial({ color: 0xf7ecd4 }), [0, -.14, .03], 1, [0, 0, .57]);
  const mouthIn = mat(0x3a0d10, { roughness: .9 });
  F.m = { smile: mk(smile), oh: mk(mesh(BALL, mouthIn, [0, -.01, 0], [.1, .13, .045])), grin: mk(mesh(new T.SphereGeometry(1, 24, 14, 0, 6.283, Math.PI / 2, Math.PI / 2), mouthIn, [0, .07, 0], [.21, .23, .055]), mesh(BALL, mat(0xe8707a), [0, -.07, .02], [.1, .05, .04])), dead: mk(frown) };
  // Čelenka s kartou
  const by = d.brow, bz = front(0, by), bx = side(by), strap = mesh(new T.TorusGeometry(1, .03, 8, 64), mat(0xc2321f, { roughness: .8 }), [0, by, 0], [bx + .02, bz + .02, 1.5], [Math.PI / 2, 0, 0]);
  const cardG = new T.Group(); cardG.position.set(0, by + .16, bz + (i === 4 ? .34 : .09)); cardG.rotation.set(-.1, 0, [-.06, .05, -.03, .06][i % 4]);
  const paper = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), plate = new T.Mesh(new T.PlaneGeometry(1.3, .528), paper), back = mesh(new T.BoxGeometry(1.26, .5, .02), mat(0xe8d6ae), [0, 0, -.015]); paper.transparent = true; cardG.add(plate, back); g.add(strap, cardG);
  // Ruce
  const armM = mat(new T.Color(d.c).multiplyScalar(.82), { roughness: .5 }), arms = [-1, 1].map(s => {
    const a = { s, from: V3(s * (side(.62) - .06), .66, .1), cur: V3(s * .8, .9, .6), up: mesh(CYL, armM), lo: mesh(CYL, armM), el: mesh(BALL, armM, null, .068), hand: new T.Group() };
    a.hand.add(mesh(BALL, armM, null, [.115, .1, .13])); [-.07, 0, .07].forEach(q => a.hand.add(mesh(BALL, armM, [q, .01, .12], [.036, .036, .07]))); a.hand.add(mesh(BALL, armM, [-s * .11, .02, .03], [.06, .036, .036])); g.add(a.up, a.lo, a.el, a.hand); return a; });
  const soot = []; g.traverse(o => { if (o.isMesh && o.material !== paper && o.material.color && !o.material.isMeshBasicMaterial && !soot.some(q => q.m === o.material)) soot.push({ m: o.material, c: o.material.color.clone(), r: o.material.roughness }); });
  return { i, d, g, body, face, F, m, cardG, strap, paper, arms, soot, text: undefined, yaw: 0, yawT: 0, mood: '', dead: 0, blink: 2 + i, t: i * 1.7, hop: 0 };
}
const tmpA = V3(), tmpB = V3(), Q = new T.Quaternion();
function limb(o, a, b, r) { tmpA.subVectors(b, a); const l = tmpA.length(); o.position.addVectors(a, b).multiplyScalar(.5); o.scale.set(r, l, r); o.quaternion.setFromUnitVectors(UP, tmpA.divideScalar(l || 1)); }
function setCard(v, text) { if (v.text === text) return; v.text = text; if (v.paper.map) v.paper.map.dispose(); v.cardG.visible = v.strap.visible = !!text; if (text) { v.paper.map = cardTex(text, text === '?'); v.paper.needsUpdate = true; } }
function setMood(v, mood) {
  if (v.mood === mood) return; v.mood = mood; const dead = mood === 'dead', F = v.F, k = dead ? 'dead' : mood === 'win' ? 'grin' : mood === 'scared' ? 'oh' : 'smile';
  for (const q in F.m) F.m[q].visible = q === k; F.pos.forEach(e => { e.visible = !dead; }); F.xs.forEach(x => { x.visible = dead; }); F.brows.forEach(b => { b.visible = !dead; });
  v.soot.forEach(s => { s.m.color.copy(s.c); if (dead) s.m.color.multiplyScalar(.09).add(new T.Color(.018, .015, .013)); s.m.roughness = dead ? .95 : s.r; });
}
function poseVeg(v, dt, time, act) {
  v.t += dt; const m = v.mood, still = calm || m === 'dead';
  v.yaw = damp(v.yaw, v.yawT, 6, dt); v.body.rotation.y = v.yaw * .35;
  v.turn.rotation.y = v.yaw * .8; v.cardP.rotation.y = damp(v.cardP.rotation.y, (v.cardYaw || 0) - v.yaw * .8, 8, dt);
  v.hop = Math.max(0, v.hop - dt); const b = still ? 0 : m === 'win' ? Math.abs(Math.sin(v.t * 5)) * .07 : m === 'scared' ? Math.sin(v.t * 38) * .012 : Math.sin(v.t * 2) * .012;
  v.g.position.y = v.y0 + b + (v.hop ? Math.sin(v.hop / .4 * Math.PI) * .16 : 0); v.g.rotation.z = m === 'dead' ? damp(v.g.rotation.z, .14, 4, dt) : m === 'scared' && !calm ? Math.sin(v.t * 31) * .015 : damp(v.g.rotation.z, still ? 0 : Math.sin(v.t * 1.3) * .02, 5, dt);
  v.blink -= dt; if (v.blink < -.14) v.blink = 1.5 + Math.random() * 4; const shut = v.blink < 0 ? 1 : 0;
  v.F.lids.forEach(l => { l.rotation.x = damp(l.rotation.x, shut ? 1.35 : m === 'win' ? -.35 : m === 'scared' ? -1.3 : -.85 + (v.i % 3) * .16, 26, dt); });
  v.F.eyes.forEach(e => { e.rotation.y = damp(e.rotation.y, clamp(v.yawT - v.yaw * .8, -.6, .6) + (m === 'scared' ? 0 : Math.sin(v.t * .7) * .05), 12, dt); e.rotation.x = damp(e.rotation.x, v.pitch || 0, 10, dt); });
  v.F.brows.forEach((q, i) => { const s = i ? 1 : -1; q.rotation.z = Math.PI / 2 + s * (m === 'scared' ? -.45 : m === 'win' ? -.2 : v.i % 2 ? .22 : -.08); });
  v.arms.forEach(a => {
    const s = a.s; let tx = s * .52, ty = .64, tz = 1.12; // na stole
    if (m === 'scared') { tx = s * .78; ty = 1.12; tz = .72; } else if (m === 'win') { tx = s * 1.02; ty = 1.5 + Math.sin(v.t * 9 + s) * .12; tz = .35; } else if (m === 'dead') { tx = s * .85; ty = .63; tz = .85; } else if (act) { tx = s * (s > 0 ? .4 : .55); ty = s > 0 ? .95 + Math.sin(v.t * 3) * .08 : .64; tz = 1.05; }
    if (v.press > 0 && s > 0) { ty = .66 + Math.sin(Math.min(1, v.press / .4) * Math.PI) * .35; tz = 1.2; }
    a.cur.x = damp(a.cur.x, tx, 9, dt); a.cur.y = damp(a.cur.y, ty, 12, dt); a.cur.z = damp(a.cur.z, tz, 9, dt);
    a.hand.position.copy(a.cur); const el = tmpB.addVectors(a.from, a.cur).multiplyScalar(.5); el.x += s * .24; el.y -= .04; const e = el.clone(); a.el.position.copy(e); limb(a.up, a.from, e, .062); limb(a.lo, e, a.cur, .056); a.hand.rotation.x = m === 'win' ? -1.4 : 0;
  });
  v.press = Math.max(0, (v.press || 0) - dt);
}
// Obličej, čelenka a karta se otáčejí víc než tělo.
function rig(v, y0) { v.turn = new T.Group(); v.g.add(v.turn); v.cardP = new T.Group(); v.cardP.add(v.cardG); v.turn.add(v.body, v.face, v.strap, v.cardP); v.h = new T.Box3().setFromObject(v.body).max.y; v.body.rotation.y = 0; v.y0 = y0; }

/* ---------- Scéna ---------- */
let R = null, scene, cam, table, chairs = [], bomb, wiresG, bombKey = '', buttons = [], me, meArms, parts, crowd, flashL, spot, host, fails = false;
const TOP = 0, Y0 = -.56, seats = new Map(), looks = {};
let V = null, layout = { r: 3, cam: 3.7 }, yaw = 0, pitch = 0, aYaw = 0, aPitch = 0, manual = 0, zoom = 1, fov = 50, dockH = 0, offY = 0, shake = 0, running = false, last = 0, slow = 0, frames = 0, dpr = 1, hover = -1, sentLook, lookAt = 0;
const api = { ok: false, thumbs: [], onCut() {}, onVote() {}, onLook() {}, mount, unmount, update, fx, look, dead: false };

function wood(w, h, planks, base) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), pw = w / planks;
  for (let i = 0; i < planks; i++) { const l = 30 + rnd() * 9; x.fillStyle = `hsl(${base} 45% ${l}%)`; x.fillRect(i * pw, 0, pw, h); for (let k = 0; k < 26; k++) { x.strokeStyle = `hsla(${base - 4} 50% ${l - 10 - rnd() * 6}% / ${.15 + rnd() * .3})`; x.lineWidth = 1 + rnd() * 2; const px = i * pw + rnd() * pw; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + rnd() * 14 - 7, h * .3, px + rnd() * 14 - 7, h * .6, px, h); x.stroke(); } x.fillStyle = '#1b0e0799'; x.fillRect(i * pw, 0, 3, h); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
function build() {
  scene = new T.Scene(); scene.background = new T.Color(0x0a2426); scene.fog = new T.Fog(0x0d2e30, 11, 34);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; scene.environmentIntensity = .32;
  cam = new T.PerspectiveCamera(50, 1, .05, 80); cam.rotation.order = 'YXZ'; scene.add(cam);
  scene.add(new T.HemisphereLight(0x8fc7d0, 0x3a2414, .75));
  spot = new T.SpotLight(0xffd79a, 130, 22, .82, .7, 1.7); spot.position.set(0, 7.5, 1.4); spot.target.position.set(0, 0, 0); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .03; scene.add(spot, spot.target);
  const fill = new T.PointLight(0xffc27a, 16, 14, 1.8); fill.position.set(0, 2.2, 4.2); scene.add(fill);
  [[-7, 0x3f9f9a], [7, 0xe0764a]].forEach(([x, c]) => { const l = new T.PointLight(c, 22, 18, 1.7); l.position.set(x, 4, -5); scene.add(l); });
  flashL = new T.PointLight(0xffb050, 0, 20, 1.5); scene.add(flashL);
  // obloha a kopce
  const sky = new T.Mesh(new T.SphereGeometry(38, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=clamp(normalize(p).y*1.7+.08,0.,1.);vec3 c=mix(vec3(.16,.42,.40),vec3(.015,.05,.09),pow(h,.55));gl_FragColor=vec4(c,1.);}' })); scene.add(sky);
  const sp = []; for (let i = 0; i < 350; i++) { const a = rnd() * 6.283, h = .12 + rnd() * .85, r = Math.sqrt(1 - h * h); sp.push(Math.sin(a) * r * 36, h * 36, Math.cos(a) * r * 36); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ color: 0xfff1d2, size: 1.7, sizeAttenuation: false, fog: false })));
  const moon = new T.Mesh(BALL, new T.MeshBasicMaterial({ color: 0xfff0c4, fog: false })); moon.position.set(-12, 15, -28); moon.scale.setScalar(1.8); scene.add(moon);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = mesh(BALL, new T.MeshBasicMaterial({ color: i % 2 ? 0x0f3a35 : 0x0c302e, fog: false }), [Math.sin(a) * 30, -4, Math.cos(a) * 30], [13, 6 + (i % 3) * 1.6, 5], [0, a, 0]); h.castShadow = false; scene.add(h); }
  scene.add(mesh(new T.CircleGeometry(36, 48), mat(0x1e4429, { roughness: 1 }), [0, -1.45, 0], 1, [-Math.PI / 2, 0, 0]));
  const ft = wood(1024, 1024, 14, 24), floor = mesh(new T.CylinderGeometry(6.2, 6.4, .3, 64), [mat(0x4d2b16, { roughness: .9 }), mat(0xffffff, { map: ft, roughness: .75 }), mat(0x4d2b16)], [0, -1.27, 0]); scene.add(floor);
  // stůl
  table = new T.Group(); const tt = wood(1024, 1024, 9, 28); table.add(mesh(new T.CylinderGeometry(1, 1, .1, 72), [mat(0x6d4024, { roughness: .6 }), mat(0xffffff, { map: tt, roughness: .62 }), mat(0x3a2010)], [0, -.05, 0])); scene.add(table);
  scene.add(mesh(lathe([[.75, -1.12], [.98, -.85], [1.02, -.6], [.98, -.35], [.78, -.1]]), mat(0x7a4a28, { roughness: .8 }))); [-.95, -.3].forEach(y => scene.add(mesh(new T.TorusGeometry(.97, .035, 8, 48), mat(0x3c4247, { metalness: .8, roughness: .4 }), [0, y, 0], 1, [Math.PI / 2, 0, 0])));
  // balíky slámy, dýně
  const st = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c99a3f'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { x.strokeStyle = `hsl(${38 + rnd() * 10} 60% ${35 + rnd() * 35}%)`; x.beginPath(); const a = rnd() * 256, b = rnd() * 256; x.moveTo(a, b); x.lineTo(a + rnd() * 34 - 6, b + rnd() * 8 - 4); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const hay = mat(0xffffff, { map: st, roughness: 1 }), hg = new T.CylinderGeometry(.8, .8, 1.3, 28), bg = new T.BoxGeometry(1.7, .8, .9);
  [[-5.6, -.32, -4.6, .5], [5.7, -.32, -4.4, -.6], [-7.6, -.6, -1.5, 1.2], [7.6, -.6, -1.2, -1.2], [0, -.6, -7.8, 0]].forEach(([x, y, z, a], i) => { scene.add(i < 2 ? mesh(hg, hay, [x, y, z], 1, [0, a, Math.PI / 2]) : mesh(bg, hay, [x, -1.05, z], 1, [0, a, 0])); if (i > 1) scene.add(mesh(bg, hay, [x * .99, -.27, z + .15], [.8, .9, .9], [0, a + .25, 0])); });
  const pg = lathe([[0, 0], [.4, .02], [.62, .28], [.5, .6], [.15, .66], [0, .6]], 9, .06), pmt = mat(0xe8761c, { roughness: .4, clearcoat: .4 }); [[-4.5, -5.2, .9], [4.6, -5.2, 1.05], [4.0, -5.7, .6], [-6.6, -3.3, .7], [6.7, -3, .8]].forEach(([x, z, s]) => { scene.add(mesh(pg, pmt, [x, -1.2, z], s)); scene.add(mesh(CYL, mat(0x4b6b2b), [x, -1.2 + .7 * s, z], [.06 * s, .2 * s, .06 * s])); });
  // sloupy a žárovky
  const poles = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; poles.push(V3(Math.sin(a) * 6.6, 4, Math.cos(a) * 6.6)); scene.add(mesh(CYL, mat(0x5a3820, { roughness: .9 }), [Math.sin(a) * 6.6, 1.3, Math.cos(a) * 6.6], [.09, 5.6, .09])); }
  const bulbs = []; poles.forEach((p, i) => [[p, poles[(i + 1) % 8], .9], [p, V3(0, 5.4, 0), 1]].forEach(([a, b, sag]) => { const mid = a.clone().add(b).multiplyScalar(.5); mid.y -= sag; const c = new T.QuadraticBezierCurve3(a, mid, b); const l = new T.Mesh(new T.TubeGeometry(c, 20, .012, 5), new T.MeshBasicMaterial({ color: 0x10100e })); scene.add(l); for (let k = 1; k < 10; k++) bulbs.push(c.getPoint(k / 10)); }));
  const bi = new T.InstancedMesh(new T.SphereGeometry(.065, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), bulbs.length), gi = [], o = new T.Object3D(), pal = [0xffe7a0, 0xffc86a, 0xfff2cc]; bulbs.forEach((p, i) => { o.position.copy(p); o.position.y -= .08; o.updateMatrix(); bi.setMatrixAt(i, o.matrix); bi.setColorAt(i, new T.Color(pal[i % 3])); gi.push(p.x, p.y - .08, p.z); }); scene.add(bi);
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#ffdf9acc'); gr.addColorStop(.3, '#ffc86044'); gr.addColorStop(1, '#ffc86000'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gi, 3)); scene.add(new T.Points(gg, new T.PointsMaterial({ map: new T.CanvasTexture(gc), size: .75, transparent: true, depthWrite: false, blending: T.AdditiveBlending })));
  // publikum: hrášky a ředkvičky
  crowd = []; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, r = 10.6 + (i % 3) * 1.3, s = .45 + rnd() * .22, q = new T.Group(); q.position.set(Math.sin(a) * r, -1.0 + (i % 3) * .28, Math.cos(a) * r); q.rotation.y = a + Math.PI; const col = [0x3a5a2c, 0x5f2a38, 0x6b5628, 0x43305a][i % 4]; const b = mesh(BALL, mat(col, { roughness: .8 }), [0, 0, 0], [s, s * 1.15, s]); b.castShadow = false; q.add(b); [-1, 1].forEach(k => { q.add(mesh(BALL, new T.MeshBasicMaterial({ color: 0x9fae98 }), [k * s * .33, s * .3, s * .85], s * .2), mesh(BALL, new T.MeshBasicMaterial({ color: 0x120c0a }), [k * s * .33, s * .3, s * 1.02], s * .09)); }); q.userData = { y: q.position.y, p: rnd() * 6 }; scene.add(q); crowd.push(q); }
  buildBomb();
  // částice
  parts = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ toneMapped: false }), 260); parts.frustumCulled = false; parts.userData = Array.from({ length: 260 }, () => ({ l: 0, p: V3(), v: V3(), s: 0, g: 0, c: new T.Color() })); parts.setColorAt(0, new T.Color(1, 1, 1)); scene.add(parts);
}
function buildBomb() {
  bomb = new T.Group(); const crate = mat(0x7b4b2a, { roughness: .75, map: wood(512, 256, 5, 28) }); crate.color.set(0xffffff);
  bomb.add(mesh(new T.BoxGeometry(1.5, .2, 1), crate, [0, .1, -.1]));
  const cab = new T.Group(); cab.position.set(0, .56, -.24); const cm = mat(0x9ccc62, { roughness: .6 }); cab.add(mesh(BALL, cm, null, .42));
  for (let i = 0; i < 9; i++) { const g = new T.SphereGeometry(.46 + (i % 3) * .018, 24, 18, 0, 1.9, .35, 1.75), a = g.attributes.position; for (let k = 0; k < a.count; k++) { const v = V3().fromBufferAttribute(a, k), f = 1 + .035 * Math.sin(v.x * 30 + i) * Math.sin(v.y * 26); a.setXYZ(k, v.x * f, v.y * f, v.z * f); } g.computeVertexNormals(); cab.add(mesh(g, mat([0x86bf52, 0x74ad47, 0xa7d470][i % 3], { roughness: .6, side: T.DoubleSide }), null, 1, [(i % 3 - 1) * .25, i * .7, 0])); }
  bomb.add(cab); [-.2, .2].forEach(x => bomb.add(mesh(new T.TorusGeometry(.47, .022, 8, 40), mat(0x2b2320), [x, .56, -.24], [1, 1, 2.2], [0, Math.PI / 2, 0])));
  const fuse = stem([[0, .98, -.24], [.05, 1.14, -.24], [.16, 1.2, -.2]], .022, 0xd8c49a); bomb.add(fuse); bomb.spark = mesh(BALL, new T.MeshBasicMaterial({ color: 0xffb347, toneMapped: false }), [.17, 1.21, -.2], .035); bomb.add(bomb.spark);
  const panel = mat(0x2b2320, { roughness: .5, metalness: .3 }); bomb.add(mesh(new T.BoxGeometry(1.5, .13, .12), panel, [0, .6, .28]), mesh(new T.BoxGeometry(1.5, .13, .16), panel, [0, .13, .52]), mesh(new T.BoxGeometry(.05, .5, .05), panel, [-.72, .36, .36], 1, [-.45, 0, 0]), mesh(new T.BoxGeometry(.05, .5, .05), panel, [.72, .36, .36], 1, [-.45, 0, 0]));
  bomb.led = mesh(BALL, new T.MeshBasicMaterial({ color: 0xff3b20, toneMapped: false }), [.68, .69, .28], .03); bomb.add(bomb.led);
  wiresG = new T.Group(); bomb.add(wiresG); bomb.pos = V3(); scene.add(bomb);
}
function setWires(ws) {
  const key = ws.map(w => w.c + (w.cut ? 1 : 0)).join(); if (key === bombKey) return; bombKey = key; hover = -1;
  wiresG.traverse(o => { if (o.isMesh) { o.geometry !== BALL && o.geometry.dispose(); o.material.dispose(); } }); wiresG.clear();
  const n = ws.length; ws.forEach((w, i) => {
    const x = n < 2 ? 0 : -.6 + 1.2 * i / (n - 1), k = i % 2 ? .05 : -.05, m = mat(HEX[w.c], { roughness: .3, clearcoat: .8 }); [[.6, .345], [.17, .605]].forEach(([y, z]) => wiresG.add(mesh(BALL, mat(0xc9a24a, { metalness: .9, roughness: .3 }), [x, y, z], .036)));
    const tube = p => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V3(...q))), 20, .026, 8), m);
    if (w.cut) { wiresG.add(tube([[x, .6, .35], [x + k * .5, .56, .45], [x + k * 1.4, .47, .47]]), tube([[x, .17, .61], [x - k * .5, .22, .7], [x - k * 1.3, .3, .74]])); }
    else { const p = [[x, .6, .35], [x + k, .55, .53], [x + k * .6, .38, .66], [x - k * .6, .24, .7], [x, .17, .61]], t = tube(p); t.userData.wire = i; wiresG.add(t); const h = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => V3(...q))), 10, Math.min(.085, .56 / n), 6), new T.MeshBasicMaterial({ visible: false })); h.userData.wire = i; h.castShadow = false; wiresG.add(h); }
  });
}
function makeButtons() {
  const g = new T.Group(); g.b = {}; g.add(mesh(new T.BoxGeometry(.98, .05, .32), mat(0x2b2320, { roughness: .5 }), [0, .025, 0]));
  [['yes', 0x4fb463, -.31], ['maybe', 0xf4cb3a, 0], ['no', 0xe2452f, .31]].forEach(([k, c, x]) => { const b = mesh(CYL, mat(c, { roughness: .25, clearcoat: 1, emissive: c, emissiveIntensity: .08 }), [x, .085, 0], [.115, .08, .115]); b.userData.vote = k; g.b[k] = b; g.add(b); });
  return g;
}
function chair() { const g = new T.Group(), m = mat(0x5e3a20, { roughness: .8 }); g.add(mesh(new T.CylinderGeometry(.62, .55, .12, 32), m, [0, -1.0, 0])); [-.4, .4].forEach(x => g.add(mesh(CYL, m, [x, -1.1, .35], [.05, .3, .05]))); return g; }

/* ---------- Stav → scéna ---------- */
function place() {
  const n = V.players.length, mi = Math.max(0, V.players.findIndex(p => p.id === V.me)), others = n - 1;
  layout.r = n <= 3 ? 2.45 : n <= 5 ? 2.8 : 3.2; layout.cam = layout.r + 1.55; const tr = layout.r - .62; table.scale.set(tr, 1, tr);
  const span = Math.min(3.2, (others - 1) * (n <= 5 ? .86 : .62)), ids = new Set();
  V.players.forEach((p, i) => {
    if (p.id === V.me) return; ids.add(p.id); let s = seats.get(p.id);
    if (s && s.v.i !== p.char) { drop(p.id); s = null; }
    if (!s) { const v = makeVeg(p.char); rig(v, Y0); s = { v, b: makeButtons(), ch: chair() }; seats.set(p.id, s); scene.add(v.g, s.b, s.ch); }
    const k = (i - mi + n) % n - 1, f = others < 2 ? 0 : -span / 2 + span * k / (others - 1); s.f = f;
    s.v.cardG.scale.setScalar(n > 6 ? .84 : 1); s.p = V3(Math.sin(f) * layout.r, 0, -Math.cos(f) * layout.r); s.v.g.position.set(s.p.x, Y0, s.p.z); s.base = -f * .72; s.v.g.rotation.y = s.base; s.v.cardYaw = Math.atan2(-s.p.x, layout.cam - s.p.z) - s.base; s.ch.position.copy(s.p); s.ch.rotation.y = -f;
    const br = tr - .3; s.b.position.set(Math.sin(f) * br, 0, -Math.cos(f) * br); s.b.rotation.y = -f; s.b.scale.setScalar(.8);
  });
  [...seats.keys()].forEach(id => { if (!ids.has(id)) drop(id); });
  if (!me) { me = makeButtons(); scene.add(me); } me.position.set(0, 0, tr - .34);
  const mc = V.players[mi].char; if (!meArms || meArms.i !== mc) { if (meArms) scene.remove(meArms.g); const m = mat(new T.Color(VEG[mc].c).multiplyScalar(.85)); meArms = { i: mc, g: new T.Group(), a: [-1, 1].map(s => { const h = new T.Group(); h.add(mesh(BALL, m, null, [.11, .085, .13])); [-.07, 0, .07].forEach(q => h.add(mesh(BALL, m, [q, 0, -.12], [.036, .034, .075]))); const l = mesh(CYL, m); meArms; return { s, h, l }; }) }; meArms.a.forEach(a => meArms.g.add(a.h, a.l)); scene.add(meArms.g); }
}
function drop(id) { const s = seats.get(id); if (!s) return; scene.remove(s.v.g, s.b, s.ch); s.v.g.traverse(o => { if (o.isMesh && o.geometry !== BALL && o.geometry !== CYL) o.geometry.dispose(); }); if (s.v.paper.map) s.v.paper.map.dispose(); seats.delete(id); }
let placeKey = '', autoKey = '';
function update(v) {
  V = v; if (!api.ok) return; const key = v.me + v.players.map(p => p.id + p.char).join(); if (key !== placeKey) { placeKey = key; place(); }
  v.players.forEach(p => {
    const s = seats.get(p.id); if (!s) return; setCard(s.v, p.word || ''); const act = p.id === v.active, danger = act && ['cut', 'pick', 'wrong'].includes(v.phase);
    setMood(s.v, p.status === 'dead' ? 'dead' : p.status === 'safe' ? 'win' : danger ? 'scared' : 'ok'); s.act = act; s.v.g.visible = true; s.off = !p.conn;
    if (p.voted && !s.voted) s.v.press = .5; s.voted = p.voted; s.vote = p.vote;
  });
  const mp = v.players.find(p => p.id === v.me); me.vote = (mp && mp.vote) || v.myVote;
  if (v.wires.length) setWires(v.wires);
  const k = v.phase + v.active; if (k !== autoKey) { autoKey = k; manual = 0; }
}
function posOf(id) { if (V && id === V.me) return V3(0, .9, layout.cam); const s = seats.get(id); return s ? V3(s.p.x, .45, s.p.z) : null; }
function look(id, to) { looks[id] = to; }
function burst(p, n, o) { let k = n; for (const q of parts.userData) { if (!k) break; if (q.l > 0) continue; k--; q.l = q.L = o.l * (.5 + Math.random()); q.p.copy(p).add(V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(o.r || .2)); const a = Math.random() * 6.283, h = Math.random() * 1.6 - .3; q.v.set(Math.cos(a), h, Math.sin(a)).multiplyScalar(o.v * (.3 + Math.random())); q.s = o.s * (.5 + Math.random()); q.g = o.g; q.c.set(o.c[Math.floor(Math.random() * o.c.length)]); } }
function fx(f) {
  if (!api.ok || !running) return;
  if (f.type === 'boom') { const p = bomb.position.clone().add(V3(0, .5, 0)); burst(p, 90, { l: 1, v: 5, s: .13, g: 3, c: [0xffe08a, 0xff9a2e, 0xff5a1e] }); burst(p, 60, { l: 2.2, v: 1.6, s: .26, g: -.8, c: [0x2b2623, 0x45403b, 0x1a1715] }); burst(p, 50, { l: 1.8, v: 5.5, s: .07, g: 9, c: [0x86bf52, 0xa7d470, 0x74ad47] }); flashL.position.copy(p); flashL.intensity = 260; shake = calm ? 0 : 1; seats.forEach(s => { s.v.hop = .4; }); }
  if (f.type === 'win') { const p = posOf(f.who); if (p) { p.y = 1.6; if (f.who === V.me) p.z -= 1.6; burst(p, 80, { l: 1.8, v: 3.4, s: .05, g: 5, c: Object.values(HEX) }); } seats.forEach((s, id) => { if (id === f.who) s.v.hop = .4; }); }
  if (f.type === 'snip') burst(bomb.position.clone().add(V3(0, .5, 0)), 14, { l: .35, v: 2.4, s: .025, g: 4, c: [0xfff2cc, 0xffd05a] });
  if (f.type === 'emote' || f.type === 'card') { const s = seats.get(f.who); if (s) s.v.hop = .4; }
  if (f.type === 'card' && f.to && seats.has(f.to)) { const p = posOf(f.to); p.y = .7; burst(p, 24, { l: .7, v: 2, s: .05, g: 6, c: f.card === 'egg' ? [0xfffdf4, 0xf7b52c] : [0xf4cb3a, 0xfff1d2] }); if (f.card === 'egg') seats.get(f.to).v.hop = .4; }
}

/* ---------- Smyčka ---------- */
function frame(now) {
  if (!running) return; requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = clamp(raw, .001, .05); if (!V || !host) return;
  const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
  // Slabší grafika: ubereme rozlišení a stíny.
  frames++; if (raw < .5) slow = slow * .96 + raw * .04; if (frames > 80 && slow > .03 && dpr > .7) { dpr = Math.max(.7, dpr - .35); frames = 20; R.setPixelRatio(dpr); if (dpr <= 1.05) spot.shadow.autoUpdate = frames % 2 === 0, spot.shadow.needsUpdate = true; host.w = 0; }
  if (host.w !== W || host.h !== H) { host.w = W; host.h = H; R.setSize(W, H); cam.aspect = W / H; }
  const mine = V.active === V.me, cutting = ['cut', 'safe', 'boom'].includes(V.phase), a = V.active && !mine ? posOf(V.active) : null, asp = W / H;
  // bomba
  const bt = cutting ? (mine ? V3(0, 0, layout.r - 1.35) : a ? V3(a.x * .36, 0, a.z * .36) : V3()) : V3(); const byaw = cutting ? (mine ? 0 : a ? Math.atan2(a.x, a.z) : 0) : 0;
  bomb.position.x = damp(bomb.position.x, bt.x, 7, dt); bomb.position.z = damp(bomb.position.z, bt.z, 7, dt); let dy = byaw - bomb.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); bomb.rotation.y += dy * (1 - Math.exp(-7 * dt)); bomb.visible = V.phase !== 'boom' && V.phase !== 'write' && V.phase !== 'over'; const bs = cutting && mine ? 1.05 : cutting ? .68 : .52; bomb.scale.setScalar(damp(bomb.scale.x, bs, 7, dt));
  const live = cutting || V.final; bomb.led.visible = Math.sin(now / (live ? 90 : 420)) > 0; bomb.spark.visible = live; bomb.spark.scale.setScalar(.03 + Math.random() * .025); if (V.phase === 'cut' && !calm) bomb.position.y = Math.abs(Math.sin(now / 90)) * .012; else bomb.position.y = 0;
  wiresG.children.forEach(o => { if (o.material.emissive && o.userData.wire !== undefined) { const h = mine && V.phase === 'cut' && o.userData.wire === hover; o.material.emissive.set(h ? 0xffffff : 0); o.material.emissiveIntensity = h ? .35 : 0; } });
  // kamera
  const need = Math.max(.52, ...[...seats.values()].map(s => Math.abs(Math.atan2(s.p.x, layout.cam - s.p.z)) + .24)); let vf = 2 * Math.atan(Math.tan(Math.min(need, 1)) / asp); vf = clamp(vf, .78, asp < .8 ? 1.16 : 1.0);
  let ty = 0, tp = -.2; const wide = Math.atan(Math.tan(vf / 2) * asp); if (a) { const g = Math.atan2(a.x, layout.cam - a.z); ty = -clamp(g, -1, 1) * clamp((need - wide) / .25 + .22, .22, .95); } if (mine && cutting) { tp = -.5; vf = asp < .8 ? .86 : .7; ty = 0; }
  manual = Math.max(0, manual - dt); const cd = snap ? 9 : dt; snap = false; if (!manual && !drag) { yaw = damp(yaw, ty, 3.2, cd); pitch = damp(pitch, tp, 3.2, cd); }
  fov = damp(fov, T.MathUtils.radToDeg(vf) * zoom, 4, cd); cam.fov = fov; shake = Math.max(0, shake - dt * 1.4); const sh = shake * shake * .13;
  cam.position.set((Math.random() - .5) * sh, 1.62 + (Math.random() - .5) * sh + (calm ? 0 : Math.sin(now / 1500) * .006), layout.cam + (Math.random() - .5) * sh); cam.rotation.set(pitch, yaw, (Math.random() - .5) * sh * .4);
  offY = damp(offY, dockH * .5, 5, cd); cam.setViewOffset(W, H, 0, offY, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  // na koho se dívám
  if (now - lookAt > 300) { lookAt = now; let best = null, bd = .3; seats.forEach((s, id) => { const d = Math.abs(Math.atan2(s.p.x, layout.cam - s.p.z) + yaw); if (d < bd) { bd = d; best = id; } }); if (mine && cutting) best = null; if (best !== sentLook) { sentLook = best; api.onLook(best); } }
  // hráči
  const vis = [...seats.entries()]; vis.forEach(([id, s]) => {
    let to = id in looks ? looks[id] : V.active; if (to === id || !to) to = null; const tg = to && posOf(to) || bomb.position, dx = tg.x - s.p.x, dz = tg.z - s.p.z; let r = Math.atan2(dx, dz) - s.base; r = Math.atan2(Math.sin(r), Math.cos(r)); s.v.yawT = s.v.mood === 'dead' ? 0 : clamp(r, -.9, .9) * .75; s.v.pitch = to ? 0 : .3; poseVeg(s.v, dt, now, s.act && V.phase === 'ask');
    if (s.off && !s.v.ghost || !s.off && s.v.ghost) { s.v.ghost = s.off; s.v.g.traverse(o => { if (o.isMesh && !o.material.isMeshBasicMaterial) { o.material.transparent = s.off; o.material.opacity = s.off ? .35 : 1; } }); }
    for (const k in s.b.b) { const on = s.vote === k, b = s.b.b[k]; b.position.y = damp(b.position.y, on ? .06 : .085, 18, dt); b.material.emissiveIntensity = damp(b.material.emissiveIntensity, on ? 1.1 : .06, 10, dt); }
    const el = labels && labels.querySelector(`[data-seat="${CSS.escape(id)}"]`); if (el) { tmpA.set(s.p.x, Y0 + s.v.h + .2, s.p.z).project(cam); const on = !(mine && cutting) && tmpA.z < 1 && Math.abs(tmpA.x) < 1.25; el.style.visibility = on ? '' : 'hidden'; el.style.transform = `translate(-50%,-50%) translate(${((tmpA.x + 1) / 2 * W).toFixed(1)}px,${Math.max(66, (1 - tmpA.y) / 2 * H).toFixed(1)}px)`; }
  });
  me.visible = !(mine && cutting); for (const k in me.b) { const on = me.vote === k && ['vote', 'judge', 'result'].includes(V.phase), b = me.b[k]; b.position.y = damp(b.position.y, on ? .058 : .085, 18, dt); b.material.emissiveIntensity = damp(b.material.emissiveIntensity, on ? 1.2 : V.phase === 'vote' && !mine ? .3 : .06, 10, dt); }
  if (meArms) meArms.a.forEach(q => { const z = layout.r - 1; q.h.position.set(q.s * (mine && cutting ? .98 : .74), .09, z + .15); limb(q.l, q.h.position, V3(q.s * .85, .5, layout.cam - .25), .075); });
  if (!calm) crowd.forEach(q => { q.position.y = q.userData.y + Math.abs(Math.sin(now / 420 + q.userData.p)) * .06; });
  flashL.intensity = damp(flashL.intensity, 0, 5, dt);
  const o = dummy; let any = false; parts.userData.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .03 && q.g > 0 && Math.hypot(q.p.x, q.p.z) < layout.r - .6) { q.p.y = .03; q.v.multiplyScalar(.3); } any = true; } o.position.copy(q.p); o.scale.setScalar(q.l > 0 ? q.s * Math.min(1, q.l / q.L * 2) : 0); o.rotation.set(i, i * 2, 0); o.updateMatrix(); parts.setMatrixAt(i, o.matrix); parts.setColorAt(i, q.c); }); parts.visible = any; parts.instanceMatrix.needsUpdate = parts.instanceColor.needsUpdate = true;
  R.render(scene, cam);
}
const dummy = new T.Object3D(); let labels = null, drag = null, ro, snap = true;

/* ---------- Ovládání ---------- */
const rc = new T.Raycaster(), mp = new T.Vector2();
function pick(e) { const b = R.domElement.getBoundingClientRect(); mp.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); rc.setFromCamera(mp, cam); const h = rc.intersectObjects([...wiresG.children.filter(o => o.userData.wire !== undefined), ...(me ? Object.values(me.b) : [])], false)[0]; return h ? h.object.userData : {}; }
const canCut = () => V && V.phase === 'cut' && V.active === V.me, canVote = () => V && V.active !== V.me && ['vote', 'judge'].includes(V.phase);
function bind(c) {
  c.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; try { c.setPointerCapture(e.pointerId); } catch {} });
  c.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); if (drag.m > 6) { const k = T.MathUtils.degToRad(fov) / host.clientHeight * 1.2; yaw = clamp(yaw + dx * k, -1.5, 1.5); pitch = clamp(pitch + dy * k, -.85, .5); manual = 7; } }
    else { const u = pick(e); hover = canCut() && u.wire !== undefined ? u.wire : -1; c.style.cursor = hover >= 0 || (canVote() && u.vote) ? 'pointer' : 'grab'; }
  });
  const up = e => { const d = drag; drag = null; if (!d || d.m > 8 || e.type === 'pointercancel') return; const u = pick(e); if (canCut() && u.wire !== undefined) api.onCut(u.wire); else if (canVote() && u.vote && !(V.phase === 'judge' && u.vote === 'maybe')) api.onVote(u.vote); };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * .07), .5, 1.25); }, { passive: false });
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); api.ok = false; running = false; dispatchEvent(new Event('stage3d')); });
}
function mount(el, lab, dock) { host = el; labels = lab; el.append(R.domElement); host.w = 0; if (ro) ro.disconnect(); ro = new ResizeObserver(() => { dockH = dock.offsetHeight; }); ro.observe(dock); dockH = dock.offsetHeight; if (!running) { running = true; last = performance.now(); frames = 0; slow = .016; snap = true; requestAnimationFrame(frame); } }
function unmount() { running = false; host = null; if (ro) ro.disconnect(); }
function thumbs() {
  const s = new T.Scene(); s.environment = scene.environment; s.environmentIntensity = .5; s.add(new T.HemisphereLight(0xfff2d8, 0x4a3520, 1.3)); const l = new T.DirectionalLight(0xffe2b0, 2.6); l.position.set(2, 4, 5); s.add(l);
  const c = new T.PerspectiveCamera(24, .86, .1, 30); c.position.set(0, 1.5, 7); c.lookAt(0, 1.13, 0); R.setPixelRatio(1); R.setSize(206, 240); R.setClearColor(0, 0);
  VEG.forEach((_, i) => { const v = makeVeg(i); rig(v, 0); setCard(v, ''); setMood(v, i === 5 ? 'scared' : i % 3 === 1 ? 'win' : 'ok'); for (let k = 0; k < 30; k++) { v.blink = 3; poseVeg(v, .05, 0); } v.g.rotation.y = (i % 2 ? -1 : 1) * .16; s.add(v.g); R.render(s, c); api.thumbs.push(R.domElement.toDataURL('image/png')); s.remove(v.g); });
}
(async () => {
  try {
    await Promise.race([document.fonts.load('40px Titan', 'Ažěř'), new Promise(r => setTimeout(r, 2500))]);
    R = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    build(); thumbs(); dpr = Math.min(devicePixelRatio || 1, 1.75); R.setPixelRatio(dpr); bind(R.domElement); api.ok = true;
  } catch (e) { console.warn('3D není k dispozici, jedu ve 2D:', e); }
  globalThis.STAGE3D = api; dispatchEvent(new Event('stage3d'));
})();
