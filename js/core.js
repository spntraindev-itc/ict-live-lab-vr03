// ICT Live Lab VR — shared engine: renderer, helpers, audio, tweens, in-world panel, VR hands.
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, RoundedBoxGeometry };
export const V3 = THREE.Vector3;
export const now = () => performance.now() / 1000;
export const GREEN = new THREE.Color(0x22ff77), RED = new THREE.Color(0xff2a2a), AMBER = new THREE.Color(0xffb300), HOVER = new THREE.Color(0x5fc8ff);
export const COL = { green: '#3ddc84', red: '#ff6b6b', amber: '#ffc247', mute: '#9fb0c0', ink: '#eef2f6', info: '#cfe1f0' };

/* ---------------- renderer, scene, camera ---------------- */
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
document.body.appendChild(renderer.domElement);

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2d33);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

export const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.02, 60);
export const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.85; controls.minDistance = 0.3; controls.maxDistance = 5;
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
export function setView(pos, target) { camera.position.copy(pos); controls.target.copy(target); controls.update(); }

document.body.appendChild(VRButton.createButton(renderer, { optionalFeatures: ['local-floor', 'bounded-floor'] }));
if (!('xr' in navigator)) { const n = document.getElementById('xrnote'); if (n) n.textContent = 'VR is not available in this browser. Open this page in the Meta Quest Browser to play in the headset.'; }

export const hemi = new THREE.HemisphereLight(0xfff4e6, 0x3b3530, 0.9); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff1dd, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: .5, far: 12 });
scene.add(sun); scene.add(sun.target);

/* ---------------- helpers ---------------- */
const owners = new WeakMap();
let seed = 7; export const rnd = () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
const maxAniso = renderer.capabilities.getMaxAnisotropy();
export function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw && draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData = { canvas: c, ctx: g }; return t;
}
export const std = (color, rough = .5, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const C = (r, h, seg = 24, r2) => new THREE.CylinderGeometry(r, r2 ?? r, h, seg);
export function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
export function noise(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } }
export function brushed(g, w, h, base, a = .08) { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < h; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rnd() * a})`; g.fillRect(0, i, w, 1); } }
export function wrapText(g, text, x, y, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = y;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; } else line = t; }
  if (line) g.fillText(line, x, yy); return yy + lh;
}
export const F = (wt, px) => `${wt} ${px}px Inter, "Segoe UI", Arial, sans-serif`;
export const lc = n => n.replace(/^[A-Z][a-z]/, m => m.toLowerCase());
export const fmtTime = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

export const gold = std(0xd4af37, .25, 1), chrome = std(0xc0c4c9, .28, 1), black = std(0x0f1012, .6, .1);
export const braidTex = tex(128, 128, (g, W, H) => {
  g.fillStyle = '#0e0f11'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2d3037'; g.lineWidth = 5;
  for (let i = -W; i < W * 2; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i + H, 0); g.lineTo(i, H); g.stroke(); }
}, [30, 2]);
export const braidMat = std(0xffffff, .7, .1, { map: braidTex });

export function makeTable(w, d, h, topMat) {
  const g = new THREE.Group(); const metal = std(0x2a2c30, .4, .8);
  add(g, B(w, .035, d), topMat, 0, h - .0175, 0);
  for (const sx of [-1, 1]) {
    add(g, B(.05, h - .035, .05), metal, sx * (w / 2 - .06), (h - .035) / 2, -d / 2 + .08);
    add(g, B(.05, h - .035, .05), metal, sx * (w / 2 - .06), (h - .035) / 2, d / 2 - .08);
    add(g, B(.05, .04, d - .1), metal, sx * (w / 2 - .06), .03, 0);
  }
  add(g, B(w - .12, .05, .02), metal, 0, h - .08, -d / 2 + .08);
  return g;
}

/* ---------------- fans, RGB, cables ---------------- */
export const rgbMats = [], spinners = [];
export const power = { on: false };              // drives fans + RGB of the active world
export function rgbMat() { const m = std(0xf2f2f2, .3, 0, { emissive: 0x000000 }); m.userData.rgb = true; rgbMats.push(m); return m; }
export const fanBlade = std(0x1c1d20, .45, .05, { side: THREE.DoubleSide });
export function makeFan(size, rgb = true) {
  const g = new THREE.Group(), t = size * .21, fm = std(0x121315, .55, .1), bw = size * .08;
  add(g, B(size, bw, t), fm, 0, (size - bw) / 2, 0); add(g, B(size, bw, t), fm, 0, -(size - bw) / 2, 0);
  add(g, B(bw, size, t), fm, (size - bw) / 2, 0, 0); add(g, B(bw, size, t), fm, -(size - bw) / 2, 0, 0);
  const ring = new THREE.TorusGeometry(size * .455, size * .02, 8, 48);
  add(g, ring, rgb ? rgbMat() : fm, 0, 0, t * .5); add(g, ring, fm, 0, 0, -t * .5);
  for (let i = 0; i < 4; i++) { const s = add(g, B(size * .5, size * .025, size * .02), fm, 0, 0, -t * .45); s.rotation.z = i * Math.PI / 2 + Math.PI / 4; s.translateX(size * .25); }
  const rotor = new THREE.Group(); g.add(rotor);
  add(rotor, C(size * .16, t * .8, 28), std(0x18191b, .4, .2), 0, 0, 0, Math.PI / 2);
  add(rotor, new THREE.CircleGeometry(size * .12, 28), std(0x30333a, .35, .5), 0, 0, t * .41);
  const bg = new THREE.BoxGeometry(size * .3, size * .14, .0012);
  for (let i = 0; i < 7; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI * 2 / 7; rotor.add(p); const b = add(p, bg, fanBlade, size * .3, 0, 0); b.rotation.x = .45; b.rotation.z = .25; b.castShadow = false; }
  spinners.push({ rotor, speed: 0, owner: g });
  return g;
}
export function cable(points, r, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => p.isVector3 ? p : new V3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, r, 10, false), mat); m.castShadow = true; return m;
}
// a tube along a polyline with rounded corners (for cable trays and patch leads)
export function polyCable(pts, r, mat, radius = .05) {
  const path = new THREE.CurvePath(); let prev = pts[0].clone();
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const ra = Math.min(radius, a.distanceTo(b) / 2), rc = Math.min(radius, b.distanceTo(c) / 2);
    const p1 = b.clone().add(a.clone().sub(b).setLength(ra)), p2 = b.clone().add(c.clone().sub(b).setLength(rc));
    if (prev.distanceTo(p1) > 1e-4) path.add(new THREE.LineCurve3(prev.clone(), p1));
    path.add(new THREE.QuadraticBezierCurve3(p1, b.clone(), p2)); prev = p2;
  }
  path.add(new THREE.LineCurve3(prev, pts[pts.length - 1].clone()));
  const len = path.getLength();
  const m = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(24, Math.min(220, Math.round(len * 40))), r, 8, false), mat); m.castShadow = true; return m;
}

/* ---------------- labels ---------------- */
export const labels = new Set();
export function labelSprite(text, w = .16, info = null) {
  const t = tex(640, 128); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.renderOrder = 10; s.scale.set(w * 1.25, w / 4, 1); s.userData.tex = t; s.userData.info = info; setLabel(s, text);
  s.userData.base = s.scale.clone(); labels.add(s);
  if (info) register(s, { type: 'info', info });
  return s;
}
export function setBase(s) { s.userData.base = s.scale.clone(); }
export function setLabel(s, text, color = '#eef2f6', bg = 'rgba(12,16,22,.86)') {
  const t = s.userData.tex, g = t.userData.ctx; if (s.userData.text === text + color) return; s.userData.text = text + color;
  const W = 640, info = !!s.userData.info; g.clearRect(0, 0, W, 128); g.fillStyle = bg; rr(g, 4, 4, W - 8, 120, 30); g.fill();
  if (info) { g.strokeStyle = 'rgba(95,200,255,.7)'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#5fc8ff'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.fill(); g.fillStyle = '#06131c'; g.font = 'italic 800 50px Georgia, serif'; g.textAlign = 'center'; g.fillText('i', 64, 81); }
  const x0 = info ? 112 : 24, cw = W - x0 - 24;
  g.fillStyle = color; g.textAlign = 'center'; let px = 52; g.font = F(800, px); while (g.measureText(text).width > cw && px > 24) { px -= 2; g.font = F(800, px); }
  g.fillText(text, x0 + cw / 2, 64 + px * .36); t.needsUpdate = true;
}

/* ---------------- audio + haptics ---------------- */
let AC = null, hum = null;
export function initAudio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } try { AC && AC.resume(); } catch (e) { } }
export function tone(f, d, type = 'sine', v = .15, when = 0, f2) {
  if (!AC) return; const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .03);
}
export const sfx = {
  ok() { tone(660, .12, 'sine', .2); tone(990, .2, 'sine', .2, .1); },
  bad() { tone(190, .22, 'square', .07); tone(140, .3, 'square', .07, .13); },
  pick() { tone(520, .06, 'triangle', .12); },
  click() { tone(880, .04, 'triangle', .1); },
  post() { tone(1000, .16, 'square', .06); },
  plug() { tone(300, .05, 'square', .08); tone(1200, .03, 'square', .05, .05); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'sine', .16, i * .12)); },
  unlock() { tone(700, .08, 'square', .06); tone(1050, .12, 'square', .06, .09); },
};
export function humOn() {
  if (!AC || hum) return; const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; const g = AC.createGain(); g.gain.value = .0001;
  src.connect(lp).connect(g).connect(AC.destination); src.start(); g.gain.exponentialRampToValueAtTime(.045, AC.currentTime + 1.5); hum = { src, g };
}
export function humOff() { if (!hum || !AC) return; const h = hum; hum = null; h.g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + .8); setTimeout(() => { try { h.src.stop(); } catch (e) { } }, 900); }
export function setPowerFX(on) { power.on = on; if (on) humOn(); else humOff(); }
export function haptic(hand, v, ms) { try { hand && hand.src?.gamepad?.hapticActuators?.[0]?.pulse?.(v, ms); } catch (e) { } }

/* ---------------- tweens ---------------- */
const tweens = [];
export function cancelTween(obj) { for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].obj === obj) tweens.splice(i, 1); }
export function clearTweens() { tweens.length = 0; }
export function tween(obj, { pos, quat, scale, dur = .6, arc = 0, delay = 0, done }) {
  cancelTween(obj);
  tweens.push({ obj, p1: pos ? pos.clone() : null, q1: quat ? quat.clone() : null, s1: scale ? scale.clone() : null, t0: now() + delay, dur, arc, done, started: false });
}
export const isTweening = obj => tweens.some(w => w.obj === obj);
function updateTweens() {
  const t = now();
  for (let i = tweens.length - 1; i >= 0; i--) {
    const w = tweens[i]; let k = (t - w.t0) / w.dur; if (k < 0) continue;
    if (!w.started) { w.started = true; w.p0 = w.obj.position.clone(); w.q0 = w.obj.quaternion.clone(); w.s0 = w.obj.scale.clone(); if (!w.p1) w.p1 = w.p0; if (!w.q1) w.q1 = w.q0; if (!w.s1) w.s1 = w.s0; }
    if (k > 1) k = 1; const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    w.obj.position.lerpVectors(w.p0, w.p1, e); w.obj.position.y += Math.sin(Math.PI * e) * w.arc;
    w.obj.quaternion.slerpQuaternions(w.q0, w.q1, e); w.obj.scale.lerpVectors(w.s0, w.s1, e);
    if (k === 1) { tweens.splice(i, 1); w.done && w.done(); }
  }
}
const timers = [];
export function after(sec, fn) { timers.push({ t: now() + sec, fn }); }
export function clearTimers() { timers.length = 0; }
function updateTimers() { const t = now(); for (let i = timers.length - 1; i >= 0; i--) if (t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); } }

/* ---------------- ownership registry (what a ray hit means) ---------------- */
export function register(obj, info) { owners.set(obj, info); }
function ownerOf(o) { while (o) { if (owners.has(o)) return owners.get(o); o = o.parent; } return null; }

/* ---------------- in-world UI panel ---------------- */
export const PW = 1280, PH = 720;
const panelTex = tex(PW, PH);
export const ui = {
  group: new THREE.Group(), tex: panelTex, g: panelTex.userData.ctx, regions: [], hoverRegion: null,
  draw: () => { }, buttons: [],
};
const panelMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, .596), new THREE.MeshBasicMaterial({ map: panelTex, transparent: true, toneMapped: false }));
ui.mesh = panelMesh; ui.group.add(panelMesh); scene.add(ui.group);
register(panelMesh, { type: 'panel' });
for (let i = 0; i < 4; i++) {
  const t = tex(480, 150);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.24, .075), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
  m.position.set(-.39 + i * .26, -.355, .002); ui.group.add(m);
  const b = { mesh: m, tex: t, id: null, label: '', enabled: false, hover: false, key: '' }; register(m, { type: 'button', button: b }); ui.buttons.push(b);
}
function drawButton(b) {
  const key = [b.label, b.enabled, b.hover, b.primary].join('|'); if (key === b.key) return; b.key = key;
  const g = b.tex.userData.ctx; g.clearRect(0, 0, 480, 150);
  b.mesh.visible = !!b.label; if (!b.label) return;
  g.fillStyle = !b.enabled ? 'rgba(40,46,54,.75)' : b.primary ? (b.hover ? '#5cf09f' : '#3ddc84') : (b.hover ? '#3a4656' : 'rgba(24,30,38,.92)');
  rr(g, 4, 4, 472, 142, 40); g.fill();
  g.strokeStyle = b.enabled ? (b.primary ? '#3ddc84' : '#6b7b8c') : '#3a424c'; g.lineWidth = 4; g.stroke();
  g.fillStyle = !b.enabled ? '#6c7783' : b.primary ? '#06210f' : '#eef2f6'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = 44; g.font = F(800, px); while (g.measureText(b.label).width > 430 && px > 26) { px -= 2; g.font = F(800, px); }
  g.fillText(b.label, 240, 78); g.textBaseline = 'alphabetic';
  b.tex.needsUpdate = true;
}
export function setButtons(list) { ui.buttons.forEach((b, i) => { const d = list[i] || {}; b.id = d.id || null; b.label = d.label || ''; b.enabled = d.enabled !== false && !!d.label; b.primary = !!d.primary; drawButton(b); }); }
export function placePanel(pos, look) { ui.group.position.copy(pos); ui.group.lookAt(look); }
export function redraw() {
  const g = ui.g; ui.regions = [];
  g.clearRect(0, 0, PW, PH);
  g.fillStyle = 'rgba(11,15,20,.93)'; rr(g, 6, 6, PW - 12, PH - 12, 40); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.stroke();
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  ui.draw(g); panelTex.needsUpdate = true;
}
// clickable area on the panel canvas, drawn by a level; returns true if hovered
export function region(id, x, y, w, h) { ui.regions.push({ id, x, y, w, h }); return ui.hoverRegion === id; }
function regionAt(uv) { if (!uv) return null; const x = uv.x * PW, y = (1 - uv.y) * PH; for (const r of ui.regions) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id; return null; }

/* ---------------- hands: two XR controllers + the mouse ---------------- */
export const app = { level: null, onButton: null, onRegion: null };   // set by main.js
const raycaster = new THREE.Raycaster(); const tmpM = new THREE.Matrix4();
export const hands = [];
const rayGeo = new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, 0, -1)]);
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i); rig.add(ctrl);
  const line = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: 0x8fd4ff, transparent: true, opacity: .8 })); line.scale.z = 2; ctrl.add(line);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.008, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); tip.visible = false; scene.add(tip);
  const grip = renderer.xr.getControllerGrip(i); rig.add(grip);
  add(grip, new THREE.CapsuleGeometry(.017, .07, 6, 12), std(0xe8e9eb, .45, .05), 0, -.01, .04, -1.1);
  add(grip, new THREE.TorusGeometry(.04, .006, 10, 36), std(0xe8e9eb, .45, .05), 0, .02, -.01, .5);
  const hand = { type: 'xr', ctrl, line, tip, grip, active: false, held: null, hover: null, previewZone: null, src: null, grabT: 0, turnLock: false, point: new V3() };
  ctrl.addEventListener('connected', e => { hand.src = e.data; hand.active = true; });
  ctrl.addEventListener('disconnected', () => { hand.active = false; hand.src = null; });
  const down = () => press(hand), up = () => { if (hand.held && now() - hand.grabT > .3) app.level?.onRelease?.(hand); };
  ctrl.addEventListener('selectstart', down); ctrl.addEventListener('selectend', up);
  ctrl.addEventListener('squeezestart', down); ctrl.addEventListener('squeezeend', up);
  hands.push(hand);
}
export const mouseHand = { type: 'mouse', active: true, held: null, hover: null, previewZone: null, holdDist: .8, point: new V3() };
hands.push(mouseHand);
const ndc = new THREE.Vector2(9, 9); let downXY = null;
renderer.domElement.addEventListener('pointermove', e => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });
renderer.domElement.addEventListener('pointerdown', e => { downXY = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => { if (!downXY || e.button !== 0) return; const d = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]); downXY = null; if (d < 6) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); updateHand(mouseHand); press(mouseHand); } });
renderer.domElement.addEventListener('pointerleave', () => ndc.set(9, 9));
renderer.xr.addEventListener('sessionstart', () => { initAudio(); mouseHand.active = false; if (mouseHand.held) app.level?.dropHeld?.(mouseHand); const h = document.getElementById('hud'); if (h) h.style.display = 'none'; });
renderer.xr.addEventListener('sessionend', () => { mouseHand.active = true; rig.rotation.y = 0; const h = document.getElementById('hud'); if (h) h.style.display = ''; });

export function setRay(hand) {
  if (hand.type === 'mouse') raycaster.setFromCamera(ndc, camera);
  else { tmpM.identity().extractRotation(hand.ctrl.matrixWorld); raycaster.ray.origin.setFromMatrixPosition(hand.ctrl.matrixWorld); raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmpM); }
  raycaster.camera = camera; raycaster.far = 8; return raycaster;
}
function updateHand(hand) {
  if (!hand.active) return;
  const L = app.level;
  if (hand.held) { hand.hover = null; L?.updateHeld?.(hand); if (hand.type === 'xr') { hand.line.scale.z = 2; hand.tip.visible = false; } return; }
  setRay(hand);
  const list = []; if (shown(panelMesh)) list.push(panelMesh); for (const b of ui.buttons) if (b.enabled && b.mesh.visible && ui.group.visible) list.push(b.mesh);
  if (infoMesh.visible) list.push(infoMesh);
  if (L && L.targets) list.push(...L.targets());
  for (const s of labels) if (s.userData.info && shown(s)) list.push(s);
  for (const p of pads) if (shown(p.group)) list.push(p.group);
  const hits = raycaster.intersectObjects(list, true);
  let hover = null, dist = 3;
  for (const h of hits) { if (!shown(h.object)) continue; const o = ownerOf(h.object); if (!o) continue; hover = { ...o, obj: h.object }; if (o.type === 'panel') hover.region = regionAt(h.uv); if (o.type === 'infocard') hover.region = cardRegionAt(h.uv); dist = h.distance; break; }
  const lp = L?.pick?.(raycaster.ray, hand);
  if (lp && (!hover || lp.dist < dist + .02)) { hover = lp.hover; dist = lp.dist; }
  hand.hover = hover; hand.point.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, hover ? dist : 1.2);
  if (hand.type === 'xr') { hand.line.scale.z = hover ? dist : 2; hand.tip.visible = !!hover; if (hover) hand.tip.position.copy(hand.point); }
}
export function press(hand) {
  initAudio();
  const L = app.level;
  if (hand.held) { L?.onRelease?.(hand); return; }
  const h = hand.hover; if (!h) return;
  if (h.type === 'button') { sfx.click(); app.onButton?.(h.button.id); }
  else if (h.type === 'panel') { if (h.region) { sfx.click(); app.onRegion?.(h.region); } }
  else if (h.type === 'info') { sfx.click(); showInfo(h.info, h.obj); }
  else if (h.type === 'infocard') { if (h.region) { sfx.click(); cardPress(h.region); } }
  else if (h.type === 'teleport') { sfx.click(); teleport(h.pad); }
  else L?.onPress?.(hand, h);
}
/* ---------------- moving around: thumbstick walking, snap turn, WASD, teleport pads ---------------- */
function shown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
const keys = {};
addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; keys[e.code] = true; if (e.code === 'KeyP') summonPanel(); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const _h = new V3(), _d = new V3(), _r = new V3();
function headPos() { return camera.getWorldPosition(_h); }
function rotateRig(a) { const p = headPos().clone(); rig.position.sub(p).applyAxisAngle(new V3(0, 1, 0), a).add(p); rig.rotation.y += a; }
function clampXZ(v) { const b = app.level?.bounds; if (!b) return; v.x = Math.min(b[1], Math.max(b[0], v.x)); v.z = Math.min(b[3], Math.max(b[2], v.z)); }
function move(dt) {
  const speed = 1.4;
  if (renderer.xr.isPresenting) {
    for (const h of hands) {
      const gp = h.type === 'xr' && h.src?.gamepad; if (!gp) continue;
      const x = gp.axes[2] || 0, y = gp.axes[3] || 0;
      if (h.src.handedness === 'left') {
        if (Math.hypot(x, y) > .15) {
          camera.getWorldDirection(_d); _d.y = 0; _d.normalize(); _r.set(-_d.z, 0, _d.x);
          const step = _d.clone().multiplyScalar(-y * speed * dt).addScaledVector(_r, x * speed * dt);
          const head = headPos().clone().add(step); clampXZ(head); const real = head.sub(headPos()); rig.position.x += real.x; rig.position.z += real.z;
        }
      } else {
        if (Math.abs(x) > .7 && !h.turnLock) { h.turnLock = true; rotateRig(-Math.sign(x) * Math.PI / 6); }
        if (Math.abs(x) < .3) h.turnLock = false;
      }
      const b = gp.buttons[4]?.pressed; if (b && !h.bLock) summonPanel(); h.bLock = !!b;
    }
  } else {
    const f = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0), r = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
    if (f || r) {
      camera.getWorldDirection(_d); _d.y = 0; _d.normalize(); _r.set(-_d.z, 0, _d.x);
      const step = _d.clone().multiplyScalar(f * speed * dt).addScaledVector(_r, r * speed * dt);
      const np = camera.position.clone().add(step); clampXZ(np); const real = np.sub(camera.position);
      camera.position.add(real); controls.target.add(real);
    }
  }
}
export function summonPanel() {
  const head = headPos().clone(); camera.getWorldDirection(_d); _d.y = 0; _d.normalize();
  ui.group.position.copy(head).addScaledVector(_d, renderer.xr.isPresenting ? 1.0 : 1.3); ui.group.position.y = head.y - .12;
  ui.group.lookAt(head.x, head.y - .12, head.z);
}
export const pads = [];
const padMat = new THREE.MeshBasicMaterial({ color: 0x3ddc84, transparent: true, opacity: .85 }), padDisc = new THREE.MeshBasicMaterial({ color: 0x3ddc84, transparent: true, opacity: .14, depthWrite: false });
export function makePad(parent, name, x, z, look, panel) {
  const g = new THREE.Group(); g.position.set(x, .006, z); parent.add(g);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.26, .018, 8, 40), padMat); ring.rotation.x = -Math.PI / 2; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.26, 32), padDisc); disc.rotation.x = -Math.PI / 2; disc.position.y = .002; g.add(disc);
  const pad = { name, group: g, pos: new V3(x, 0, z), look: look.clone(), panel };
  const sp = labelSprite('Go to: ' + name, .2); sp.position.set(0, .9, 0); g.add(sp);
  register(g, { type: 'teleport', pad }); pads.push(pad); return pad;
}
export function teleport(pad) {
  hideInfo();
  if (renderer.xr.isPresenting) {
    camera.getWorldDirection(_d); const cur = Math.atan2(-_d.x, -_d.z), want = Math.atan2(-(pad.look.x - pad.pos.x), -(pad.look.z - pad.pos.z));
    rotateRig(want - cur); const h = headPos(); rig.position.x += pad.pos.x - h.x; rig.position.z += pad.pos.z - h.z;
  } else {
    const back = new V3(pad.pos.x - pad.look.x, 0, pad.pos.z - pad.look.z).normalize().multiplyScalar(.15);
    setView(new V3(pad.pos.x + back.x, 1.6, pad.pos.z + back.z), pad.look);
  }
  if (pad.panel) placePanel(pad.panel[0], pad.panel[1]); else summonPanelSide();
}
function summonPanelSide() {
  // after a teleport, park the panel off to the right so it doesn't block the view
  const head = headPos().clone(); camera.getWorldDirection(_d); _d.y = 0; _d.normalize(); _r.set(-_d.z, 0, _d.x);
  ui.group.position.copy(head).addScaledVector(_d, 1.05).addScaledVector(_r, .95); ui.group.position.y = head.y + .05;
  ui.group.lookAt(head.x, head.y, head.z);
}

/* ---------------- info cards: "About" and "IP & commands" tabs ---------------- */
const CWd = 1200, CHt = 900;
const infoTex = tex(CWd, CHt);
const infoMesh = new THREE.Mesh(new THREE.PlaneGeometry(.74, .555), new THREE.MeshBasicMaterial({ map: infoTex, transparent: true, depthTest: false, toneMapped: false }));
infoMesh.renderOrder = 12; infoMesh.visible = false; scene.add(infoMesh); register(infoMesh, { type: 'infocard' });
const card = { info: null, tab: 'about', regions: [], hover: null };
const MONO = '"Consolas", "Courier New", monospace';
function cardRegion(id, x, y, w, h) { card.regions.push({ id, x, y, w, h }); return card.hover === id; }
function cardRegionAt(uv) { if (!uv) return null; const x = uv.x * CWd, y = (1 - uv.y) * CHt; for (const r of card.regions) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.id; return null; }
function monoWrap(g, line, maxW) {
  const out = []; let rest = line, first = true;
  while (rest.length) { const pre = first ? '' : '    '; let n = rest.length; while (n > 1 && g.measureText(pre + rest.slice(0, n)).width > maxW) n--; if (n < rest.length) { const sp = rest.lastIndexOf(' ', n); if (sp > n * .5) n = sp + 1; } out.push(pre + rest.slice(0, n)); rest = rest.slice(n); first = false; }
  return out;
}
function drawCard() {
  const info = card.info, g = infoTex.userData.ctx, W = CWd, H = CHt; card.regions = []; g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(10,15,21,.97)'; rr(g, 6, 6, W - 12, H - 12, 36); g.fill(); g.strokeStyle = '#5fc8ff'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#5fc8ff'; g.beginPath(); g.arc(78, 78, 36, 0, 7); g.fill(); g.fillStyle = '#06131c'; g.font = 'italic 800 54px Georgia, serif'; g.textAlign = 'center'; g.fillText('i', 78, 96); g.textAlign = 'left';
  g.fillStyle = '#eef2f6'; let px = 52; g.font = F(800, px); while (g.measureText(info.title).width > 900 && px > 30) { px -= 2; g.font = F(800, px); } g.fillText(info.title, 134, 96);
  const xh = cardRegion('close', W - 112, 30, 80, 80); g.fillStyle = xh ? '#ff6b6b' : 'rgba(255,255,255,.1)'; rr(g, W - 112, 30, 80, 80, 20); g.fill(); g.fillStyle = '#eef2f6'; g.font = F(800, 44); g.textAlign = 'center'; g.fillText('✕', W - 72, 86); g.textAlign = 'left';
  const hasCmd = !!(info.cmd || info.net), tabs = [['about', 'About', 220], ...(hasCmd ? [['cmd', info.net ? 'IP & commands' : 'Commands', 330]] : [])];
  let tx = 56; for (const [id, t, w] of tabs) { const on = card.tab === id, hv = cardRegion('tab:' + id, tx, 136, w, 62); g.fillStyle = on ? '#3ddc84' : hv ? 'rgba(95,200,255,.25)' : 'rgba(255,255,255,.08)'; rr(g, tx, 136, w, 62, 31); g.fill(); g.fillStyle = on ? '#06210f' : '#eef2f6'; g.font = F(800, 28); g.textAlign = 'center'; g.fillText(t, tx + w / 2, 177); g.textAlign = 'left'; tx += w + 16; }
  let y = 262;
  if (card.tab === 'about' || !hasCmd) {
    for (const [h, t] of [['What it is', info.what], ['What it does', info.does], ['How it is set up', info.setup]]) {
      if (!t) continue; g.fillStyle = '#3ddc84'; g.font = F(800, 32); g.fillText(h, 56, y); y += 44;
      g.fillStyle = '#d6dee6'; g.font = F(400, 32); y = wrapText(g, t, 56, y, W - 112, 42) + 18;
    }
    if (hasCmd) { g.fillStyle = '#5fc8ff'; g.font = F(600, 26); g.fillText(`Open "${tabs[1][1]}" for the example settings.`, 56, H - 40); }
  } else {
    if (info.net) {
      g.fillStyle = '#3ddc84'; g.font = F(800, 30); g.fillText('Network details (example office)', 56, y); y += 46;
      for (const [k, v] of info.net) { g.fillStyle = '#9fb0c0'; g.font = F(600, 27); if (k) g.fillText(k, 56, y); g.fillStyle = '#eef2f6'; g.font = F(700, 27); g.fillText(v, 420, y); y += 38; }
      y += 14;
    }
    if (info.cmd) {
      g.fillStyle = '#3ddc84'; g.font = F(800, 30); g.fillText('Commands · ' + (info.shell || ''), 56, y); y += 18;
      // biggest font that fits, in one column or (for long lists of short lines) two
      const boxTop = y, boxH = H - 70 - boxTop, fullW = W - 160, colW = (W - 160) / 2 - 24; let fs = 26, lines, cols = 1;
      for (; fs >= 15; fs--) {
        g.font = `600 ${fs}px ${MONO}`;
        lines = info.cmd.flatMap(l => monoWrap(g, l, fullW)); if (lines.length * fs * 1.32 + 30 <= boxH) { cols = 1; break; }
        const l2 = info.cmd.flatMap(l => monoWrap(g, l, colW)); if (Math.ceil(l2.length / 2) * fs * 1.32 + 30 <= boxH) { lines = l2; cols = 2; break; }
      }
      const rows = Math.ceil(lines.length / cols);
      g.fillStyle = '#05080b'; rr(g, 56, boxTop, W - 112, Math.min(boxH, rows * fs * 1.32 + 30), 16); g.fill(); g.strokeStyle = 'rgba(95,200,255,.25)'; g.lineWidth = 2; g.stroke();
      if (cols === 2) { g.strokeStyle = 'rgba(95,200,255,.15)'; g.beginPath(); g.moveTo(W / 2, boxTop + 14); g.lineTo(W / 2, boxTop + rows * fs * 1.32 + 16); g.stroke(); }
      lines.forEach((l, i) => { const c = /^\s*(#|rem |!)/.test(l) ? '#7f9a86' : '#d8f5e3'; g.fillStyle = c; g.font = `600 ${fs}px ${MONO}`; const col = Math.floor(i / rows), r = i % rows; g.fillText(l, 80 + col * (W / 2 - 56), boxTop + 14 + fs + r * fs * 1.32); });
    }
    g.fillStyle = '#7d8894'; g.font = F(400, 22); g.fillText('Example settings for this training office. Exact commands vary by make and model.', 56, H - 32);
  }
  infoTex.needsUpdate = true;
}
export function showInfo(info, from) {
  const same = card.info === info && infoMesh.visible; card.info = info; if (!same) card.tab = 'about'; card.hover = null; drawCard();
  if (same) return;
  // centred in front of the viewer, so it is always readable
  const cam = headPos().clone(), dir = camera.getWorldDirection(new V3());
  infoMesh.position.copy(cam).addScaledVector(dir, renderer.xr.isPresenting ? .72 : .66);
  infoMesh.lookAt(cam); infoMesh.visible = true;
}
export function hideInfo() { infoMesh.visible = false; }
function cardPress(region) { if (region === 'close') hideInfo(); else if (region && region.startsWith('tab:')) { card.tab = region.slice(4); drawCard(); } }

/* ---------------- player profile + results, kept on this device ---------------- */
export const progress = { profile: null, results: {}, feedback: null, certId: null };
try { const s = JSON.parse(localStorage.getItem('ictlab.v1') || 'null'); if (s && typeof s === 'object') Object.assign(progress, s); } catch (e) { }
export function saveProgress() { try { localStorage.setItem('ictlab.v1', JSON.stringify(progress)); } catch (e) { } }
export function record(id, r) { progress.results[id] = { ...r, date: new Date().toISOString() }; saveProgress(); }

/* ---------------- labels shrink when close, grow when far ---------------- */
const _lp = new V3();
function scaleLabels() {
  const cam = headPos();
  for (const s of labels) { if (!s.visible) continue; const d = s.getWorldPosition(_lp).distanceTo(cam); const k = Math.min(1.6, Math.max(.42, d / 1.6)); s.scale.copy(s.userData.base).multiplyScalar(k); }
}
function updateUIHover() {
  let reg = null;
  for (const h of hands) if (h.active && h.hover?.type === 'panel' && h.hover.region) reg = h.hover.region;
  if (reg !== ui.hoverRegion) { ui.hoverRegion = reg; redraw(); }
  let creg = null; for (const h of hands) if (h.active && h.hover?.type === 'infocard') creg = h.hover.region || null;
  if (creg !== card.hover && infoMesh.visible) { card.hover = creg; drawCard(); }
  for (const b of ui.buttons) { const hv = hands.some(h => h.active && h.hover?.type === 'button' && h.hover.button === b); if (hv !== b.hover) { b.hover = hv; drawButton(b); } }
  renderer.domElement.style.cursor = mouseHand.hover && (!['panel', 'infocard'].includes(mouseHand.hover.type) || mouseHand.hover.region) ? 'pointer' : mouseHand.held ? 'grabbing' : '';
}

/* ---------------- main loop ---------------- */
let last = now(), rgbHue = 0;
export function start(extra) {
  renderer.setAnimationLoop(() => {
    const t = now(), dt = Math.min(.05, t - last); last = t;
    updateTweens(); updateTimers(); move(dt); scaleLabels();
    for (const h of hands) updateHand(h);
    updateUIHover();
    for (const sp of spinners) { if (!sp.owner.visible && sp.speed === 0) continue; sp.speed += ((power.on ? 28 : 0) - sp.speed) * Math.min(1, dt * (power.on ? 1.2 : .7)); if (sp.speed < .01 && !power.on) sp.speed = 0; sp.rotor.rotation.z += sp.speed * dt; }
    rgbHue = (rgbHue + dt * .05) % 1;
    rgbMats.forEach((m, i) => { if (power.on) { m.emissive.setHSL((rgbHue + i * .04) % 1, .9, .55); m.emissiveIntensity = 2.2; } else m.emissive.setRGB(0, 0, 0); });
    app.level?.update?.(dt, t);
    extra && extra(dt, t);
    if (!renderer.xr.isPresenting) controls.update();
    renderer.render(scene, camera);
  });
}
export const _cardTest = { tab(t) { card.tab = t; drawCard(); } };
