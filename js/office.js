// Level 2 — Office Network Lab: install the network gear, cable it, configure IP / DHCP / DNS / Wi-Fi / firewall, then go live.
import {
  THREE, V3, Q, RoundedBoxGeometry, scene, camera, renderer, sun, tex, std, B, C, add, rr, noise, brushed, wrapText, F, fmtTime, rnd,
  makeTable, makeFan, cable, polyCable, chrome, black, labelSprite, setLabel, register, sfx, setPowerFX, haptic,
  after, clearTimers, ui, redraw, setButtons, placePanel, setView, hands, region, COL, now, GREEN, RED, makePad, record, hideInfo
} from './core.js';
import { INFO } from './info.js';
import { Assembly } from './assembly.js';
import { drawDesktop, oakTex } from './pc.js';

export const root = new THREE.Group(); root.visible = false; scene.add(root);
const H_TRAY = 2.72;

/* ---------------- textures ---------------- */
const carpetTex = tex(512, 512, (g, W, H) => {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const l = 30 + ((i + j) % 2) * 4; g.fillStyle = `hsl(212,12%,${l}%)`; g.fillRect(i * 256, j * 256, 256, 256);
    for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(255,255,255,${.03 + rnd() * .04})`; g.lineWidth = 1; g.beginPath(); const y = j * 256 + rnd() * 256; g.moveTo(i * 256, y); g.lineTo(i * 256 + 256, y + rnd() * 4 - 2); g.stroke(); }
  }
  noise(g, W, H, 26000, .07); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256); g.strokeRect(256, 256, 256, 256);
}, [6, 6]);
const ceilTex = tex(256, 256, (g, W, H) => { g.fillStyle = '#ecebe6'; g.fillRect(0, 0, W, H); noise(g, W, H, 4000, .05); g.strokeStyle = '#c8c6bf'; g.lineWidth = 6; g.strokeRect(0, 0, W, H); }, [11, 10]);
const rackHoleTex = tex(64, 512, (g, W, H) => { g.fillStyle = '#2a2d32'; g.fillRect(0, 0, W, H); g.fillStyle = '#0b0c0e'; for (let y = 6; y < H; y += 21) g.fillRect(22, y, 20, 12); }, [1, 6]);
const tvTex = tex(1280, 720), tvG = tvTex.userData.ctx;
const boardTex = tex(1200, 800, (g, W, H) => {
  g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1d4f91'; g.fillStyle = '#1d4f91'; g.lineWidth = 4; g.font = '600 34px "Comic Sans MS", "Segoe Print", cursive';
  g.fillText('Small office network', 40, 60);
  const box = (x, y, t, c = '#1d4f91') => { g.strokeStyle = c; g.fillStyle = c; g.strokeRect(x - 85, y - 28, 170, 56); g.font = '600 24px "Comic Sans MS", "Segoe Print", cursive'; g.textAlign = 'center'; g.fillText(t, x, y + 8); g.textAlign = 'left'; };
  const ln = (a, b, c, d) => { g.strokeStyle = '#555'; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  box(600, 120, 'Internet', '#2a7bd6'); ln(600, 148, 600, 192); box(600, 220, 'Router', '#c33'); ln(600, 248, 600, 292); box(600, 320, 'Firewall', '#c33'); ln(600, 348, 600, 392); box(600, 420, 'PoE switch', '#1a8f4a');
  const kids = [['Server', 130], ['NVR + CCTV', 330], ['Wi-Fi AP', 530], ['Printer', 730], ['Desk PCs', 930], ['Door access', 1110]];
  kids.forEach(([t, x]) => { ln(600, 448, x, 560); box(x, 590, t, '#444'); });
  g.fillStyle = '#c33'; g.font = '600 24px "Comic Sans MS", "Segoe Print", cursive';
  g.fillText('LAN 192.168.10.0/24   GW .1   Server/DNS .10   DHCP .100–.200', 60, 720);
});

/* ---------------- room ---------------- */
const RX0 = -3.2, RX1 = 3.4, RZ0 = -3.3, RZ1 = 2.6, RH = 3.0;
add(root, new THREE.PlaneGeometry(RX1 - RX0, RZ1 - RZ0), std(0xffffff, .95, 0, { map: carpetTex }), (RX0 + RX1) / 2, 0, (RZ0 + RZ1) / 2, -Math.PI / 2).castShadow = false;
add(root, new THREE.PlaneGeometry(RX1 - RX0, RZ1 - RZ0), std(0xffffff, .95, 0, { map: ceilTex }), (RX0 + RX1) / 2, RH, (RZ0 + RZ1) / 2, Math.PI / 2).castShadow = false;
const wallM = std(0xe7e3da, .92), accentM = std(0x3d6b73, .9);
const wall = (w, x, z, ry, m = wallM) => { const p = add(root, new THREE.PlaneGeometry(w, RH), m, x, RH / 2, z, 0, ry); p.castShadow = false; const s = add(root, B(w, .08, .02), std(0x5b5f66, .6), 0, 0, 0); s.position.set(x, .04, z); s.rotation.y = ry; s.translateZ(.01); };
wall(RX1 - RX0, (RX0 + RX1) / 2, RZ0, 0, accentM); wall(RZ1 - RZ0, RX0, (RZ0 + RZ1) / 2, Math.PI / 2); wall(RZ1 - RZ0, RX1, (RZ0 + RZ1) / 2, -Math.PI / 2); wall(RX1 - RX0, (RX0 + RX1) / 2, RZ1, Math.PI);
for (const [x, z] of [[-1.6, -1.6], [1.2, -1.6], [-1.6, .9], [1.2, .9]]) add(root, B(1.2, .02, .6), new THREE.MeshBasicMaterial({ color: 0xfff8ee }), x, RH - .01, z).castShadow = false;
// window on the front wall
const win = new THREE.Group(); win.position.set(.4, 1.55, RZ1 - .01); win.rotation.y = Math.PI; root.add(win);
const skyTex = tex(512, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9cc9f0'); gr.addColorStop(1, '#e8f2fa'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#b9c7cf'; for (let i = 0; i < 9; i++) { const h = 40 + rnd() * 90; g.fillRect(i * 60, H - h, 50, h); } });
add(win, new THREE.PlaneGeometry(2.4, 1.3), new THREE.MeshBasicMaterial({ map: skyTex, toneMapped: false }), 0, 0, -.005).castShadow = false;
const wf = std(0x2b2e33, .5, .5);
add(win, B(2.5, .05, .06), wf, 0, .675, 0); add(win, B(2.5, .05, .06), wf, 0, -.675, 0); add(win, B(.05, 1.4, .06), wf, -1.225, 0, 0); add(win, B(.05, 1.4, .06), wf, 1.225, 0, 0); add(win, B(.04, 1.3, .05), wf, 0, 0, 0);
const winLight = new THREE.PointLight(0xdbeaff, 1.4, 6, 1.4); winLight.position.set(.4, 1.8, 1.8); root.add(winLight);
const fillL = new THREE.PointLight(0xfff3e0, 1.0, 7, 1.5); fillL.position.set(0, 2.6, -1.2); root.add(fillL);
// whiteboard with the network sketch
const wb = new THREE.Group(); wb.position.set(RX0 + .02, 1.55, -2.05); wb.rotation.y = Math.PI / 2; root.add(wb);
add(wb, B(1.24, .84, .02), std(0xb8bcc2, .4, .7), 0, 0, 0); add(wb, new THREE.PlaneGeometry(1.2, .8), std(0xffffff, .35, 0, { map: boardTex }), 0, 0, .011);
// cable tray around the walls
const trayPath = [new V3(RX0 + .12, H_TRAY, RZ1 - .3), new V3(RX0 + .12, H_TRAY, RZ0 + .12), new V3(RX1 - .12, H_TRAY, RZ0 + .12), new V3(RX1 - .12, H_TRAY, RZ1 - .3)];
const trayM = std(0x9aa0a8, .45, .8);
for (let i = 0; i < 3; i++) {
  const a = trayPath[i], b = trayPath[i + 1], len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5), ang = Math.atan2(b.x - a.x, b.z - a.z);
  for (const off of [-.1, .1]) { const r = add(root, B(.008, .05, len), trayM, 0, 0, 0); r.position.copy(mid).add(new V3(off * Math.cos(ang), .0, -off * Math.sin(ang))); r.rotation.y = ang; r.castShadow = false; }
  const bt = add(root, B(.2, .006, len), trayM, 0, 0, 0); bt.position.copy(mid).add(new V3(0, -.025, 0)); bt.rotation.y = ang; bt.castShadow = false;
  for (let k = .3; k < len; k += .8) { const h = add(root, B(.006, .28, .006), trayM, 0, 0, 0); h.position.copy(a.clone().lerp(b, k / len)).add(new V3(0, .14, 0)); }
}

/* ---------------- door ---------------- */
const doorPivot = new THREE.Group(); doorPivot.position.set(RX0 + .04, 0, 1.3); root.add(doorPivot);
add(doorPivot, B(.04, 2.05, .9), std(0x8a6a4a, .55, 0, { map: oakTex }), 0, 1.025, .45);
add(doorPivot, C(.012, .12, 12), chrome, .05, 1.0, .8, Math.PI / 2, 0, 0);
const jamb = std(0x2b2e33, .5, .4);
add(root, B(.08, 2.12, .05), jamb, RX0 + .02, 1.06, 1.27); add(root, B(.08, 2.12, .05), jamb, RX0 + .02, 1.06, 2.23); add(root, B(.08, .06, 1.01), jamb, RX0 + .02, 2.12, 1.75);
add(root, B(.05, .04, .25), std(0x9aa0a8, .4, .8), RX0 + .05, 2.07, 1.95);   // mag lock
let doorOpen = 0, doorTarget = 0;

/* ---------------- the network cabinet ---------------- */
const CAB_X = -1.7, CAB_Z = -3.075, Y0 = .80, U = .04445, ZF = -2.875;
const cab = new THREE.Group(); root.add(cab);
const cabM = std(0x1c1e22, .45, .6);
add(cab, B(.6, .64, .015), cabM, CAB_X, 1.07, RZ0 + .01);
add(cab, B(.015, .64, .45), cabM, CAB_X - .3, 1.07, CAB_Z); add(cab, B(.015, .64, .45), cabM, CAB_X + .3, 1.07, CAB_Z);
add(cab, B(.6, .015, .45), cabM, CAB_X, .7575 + .0, CAB_Z); add(cab, B(.6, .02, .45), cabM, CAB_X, 1.38, CAB_Z);
for (const x of [-.2325, .2325]) { const r = add(cab, B(.018, .55, .01), std(0xffffff, .5, .6, { map: rackHoleTex }), CAB_X + x, Y0 + .27, ZF - .006); r.castShadow = false; add(cab, B(.018, .55, .01), std(0x2a2d32, .5, .6), CAB_X + x, Y0 + .27, CAB_Z - .15); }
// open glass door
const cabDoor = new THREE.Group(); cabDoor.position.set(CAB_X - .3, 1.07, ZF + .02); cabDoor.rotation.y = -2.4; root.add(cabDoor);
add(cabDoor, B(.6, .64, .012), new THREE.MeshPhysicalMaterial({ color: 0x223038, transparent: true, opacity: .3, roughness: .05, clearcoat: 1, depthWrite: false }), .3, 0, 0).castShadow = false;
add(cabDoor, B(.6, .03, .02), cabM, .3, .31, 0); add(cabDoor, B(.6, .03, .02), cabM, .3, -.31, 0); add(cabDoor, B(.03, .64, .02), cabM, .585, 0, 0);
const uC = (u, n = 1) => Y0 + (u - 1) * U + n * U / 2;    // centre height of a device that starts at rack unit u and is n units tall
const brushTex = tex(512, 64, (g, W, H) => { g.fillStyle = '#16181b'; g.fillRect(0, 0, W, H); g.fillStyle = '#050505'; g.fillRect(30, 22, W - 60, 20); for (let x = 32; x < W - 32; x += 3) { g.fillStyle = '#222'; g.fillRect(x, 24, 1, 16); } });
for (const u of [5, 7]) add(cab, B(.483, U * .95, .05), [cabM, cabM, cabM, cabM, std(0xffffff, .6, .3, { map: brushTex }), cabM], CAB_X, uC(u), ZF - .025);
add(cab, B(.45, .006, .3), std(0x2a2d32, .5, .6), CAB_X, uC(10) - U / 2, ZF - .15);

/* ---------------- ports (sockets you connect cables to) ---------------- */
const ports = new Map();
const portLedOff = 0x0b0f0c;
function port(parent, id, label, x, y, z, { n = [0, 0, 1], poe = false, dev = '', type = 'rj45', part = null } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const nrm = new V3(...n); g.quaternion.setFromUnitVectors(new V3(0, 0, 1), nrm);
  if (type === 'power') { add(g, B(.03, .026, .006), std(0x0c0c0d, .6), 0, 0, 0); add(g, B(.022, .016, .003), std(0x020202, .8), 0, 0, .002).userData.noBox = true; }
  else if (type === 'fiber') { add(g, B(.012, .012, .006), std(0x1a6fd8, .5), 0, 0, 0); }
  else {
    add(g, B(.0145, .0125, .005), std(0x5a5f66, .4, .6), 0, 0, 0); add(g, B(.0115, .0095, .003), std(0x030303, .8), 0, -.0005, .0012);
    if (poe) add(g, B(.0145, .0015, .0005), std(0xff8a3d, .5, 0, { emissive: 0x552000 }), 0, -.0082, .0025);
  }
  const led = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: portLedOff, roughness: .3 }); led.userData.shared = true; led.userData.led = true;
  add(g, B(.004, .0025, .0008), led, .004, .0085, .0025);
  const p = { id, label, dev, poe, type, obj: g, led, used: null, part, n: nrm }; ports.set(id, p); return p;
}
function portWorld(p, out = new V3()) { return p.obj.getWorldPosition(out); }
function portNormal(p) { return p.n.clone().applyQuaternion(p.obj.parent.getWorldQuaternion(new THREE.Quaternion())).normalize(); }
function portLive(p) { return !p.part || p.part.state === 'installed'; }

// fixed: ISP fibre box (ONT), PDU, wall jacks
const ont = new THREE.Group(); ont.position.set(CAB_X - .08, uC(10) - U / 2 + .02, ZF - .075); root.add(ont);
const ontTex = tex(512, 96, (g, W, H) => { g.fillStyle = '#f1f1ef'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b2430'; g.font = F(800, 34); g.fillText('ISP FIBRE · ONT', 20, 60); g.fillStyle = '#2a7bd6'; g.fillRect(W - 90, 30, 60, 30); });
add(ont, new RoundedBoxGeometry(.2, .035, .15, 2, .005), [std(0xf1f1ef, .5), std(0xf1f1ef, .5), std(0xf1f1ef, .5), std(0xf1f1ef, .5), std(0xffffff, .5, 0, { map: ontTex }), std(0xf1f1ef, .5)], 0, 0, 0);
const ontLed = std(0x111, .3, 0, { emissive: 0x000000 }); add(ont, B(.006, .004, .002), ontLed, -.08, .008, .076);
port(ont, 'ont.lan', 'ISP fibre box (ONT) · LAN port', .05, 0, .076, { dev: 'ont' });
root.add(cable([[CAB_X - .14, uC(10) - U / 2 + .02, ZF - .15], [CAB_X - .2, 1.3, ZF - .25], [CAB_X - .26, 1.6, RZ0 + .03], [CAB_X - .26, H_TRAY, RZ0 + .1]], .003, std(0xf2c230, .5)));
const pduTex = tex(1024, 96, (g, W, H) => { g.fillStyle = '#121316'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9d4de'; g.font = F(800, 30); g.fillText('PDU  ·  INPUT', 30, 60); for (let i = 0; i < 6; i++) { g.fillStyle = '#000'; g.fillRect(380 + i * 100, 22, 60, 52); } });
add(cab, B(.483, U * .95, .1), [cabM, cabM, cabM, cabM, std(0xffffff, .6, .3, { map: pduTex }), cabM], CAB_X, uC(12), ZF - .05);
port(root, 'pdu.in', 'Cabinet PDU · power input', CAB_X - .19, uC(12), ZF + .003, { dev: 'pdu', type: 'power' });
const jackTex = tex(128, 128, (g) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 128, 128); });
function wallJack(id, label, x, y, z, ry, live = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; root.add(g);
  add(g, new RoundedBoxGeometry(.086, .086, .01, 2, .003), std(0xf4f4f2, .5), 0, 0, .005);
  const sp = labelSprite(label.split(' · ')[0], .13, INFO.jack); sp.position.set(0, .1, .03); g.add(sp); sp.userData.jackLabel = true;
  return live ? port(g, id, label, -.018, 0, .011, { dev: 'jack' }) : (add(g, B(.0145, .0125, .004), std(0x5a5f66, .4, .6), -.018, 0, .011), null);
}
wallJack('jack.desk1', 'Desk 1 jack · wired PC', 1.35, .3, RZ0 + .005, 0);
wallJack('jack.printer', 'Printer jack · wall port', -.02, .3, RZ0 + .005, 0);
wallJack('jack.desk3', 'Desk 3 jack · wired PC', RX1 - .005, .3, -2.1, -Math.PI / 2);
wallJack('', 'Desk 2 jack (spare)', 2.9, .3, RZ0 + .005, 0, false);

/* ---------------- device builders ---------------- */
function panelTex(w, h, draw) { return tex(w, h, draw); }
function rackBody(g, uN, depth, frontTex, color = 0x1d1f23) {
  const m = std(color, .45, .6), h = uN * U - .002;
  add(g, B(.44, h, depth), [m, m, m, m, std(0xffffff, .5, .5, { map: frontTex }), m], 0, 0, 0);
  const ear = std(0x2b2e33, .45, .7);
  for (const sx of [-1, 1]) { add(g, B(.022, h, .003), ear, sx * .2305, 0, depth / 2 - .0015); for (const yy of uN > 1 ? [-h / 4, h / 4] : [0]) add(g, C(.0035, .004, 12), chrome, sx * .233, yy, depth / 2 + .001, Math.PI / 2); }
}
function frontTex(label, sub, accent = '#3ddc84', dark = '#1d1f23') {
  return panelTex(1024, 104, (g, W, H) => { brushed(g, W, H, dark, .05); g.fillStyle = accent; g.fillRect(18, 18, 8, H - 36); g.fillStyle = '#e8ecf0'; g.font = F(800, 34); g.fillText(label, 40, 50); g.fillStyle = '#8fa0b0'; g.font = F(600, 22); g.fillText(sub, 40, 82); });
}
const statusLeds = [];
function statusLed(g, x, y, z, color = 0x3ddc84) { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x000000, roughness: .3 }); m.userData.shared = true; m.userData.led = true; add(g, B(.004, .004, .001), m, x, y, z); statusLeds.push({ m, color: new THREE.Color(color) }); return m; }

function buildUPS() {
  const g = new THREE.Group(), m = std(0x18191c, .5, .3);
  const t = panelTex(256, 512, (c, W, H) => { c.fillStyle = '#18191c'; c.fillRect(0, 0, W, H); c.fillStyle = '#0d1a12'; rr(c, 40, 50, 176, 90, 10); c.fill(); c.fillStyle = '#3ddc84'; c.font = F(800, 30); c.fillText('230V 98%', 56, 110); c.fillStyle = '#e8ecf0'; c.font = F(800, 30); c.fillText('UPS 1500VA', 40, 210); c.fillStyle = '#8fa0b0'; c.font = F(600, 20); c.fillText('Line-interactive', 40, 245); c.fillStyle = '#000'; for (let i = 0; i < 3; i++) c.fillRect(70 + i * 40, 380, 26, 30); });
  add(g, new RoundedBoxGeometry(.18, .4, .42, 3, .01), [m, m, m, m, std(0xffffff, .55, .2, { map: t }), m], 0, 0, 0);
  statusLed(g, -.05, .14, .211);
  port(g, 'ups.out', 'UPS · power output', 0, -.12, .212, { dev: 'ups', type: 'power' });
  return g;
}
function buildServer() {
  const g = new THREE.Group(); const d = .4;
  const t = panelTex(1024, 208, (c, W, H) => { brushed(c, W, H, '#202328', .05); for (let i = 0; i < 4; i++) { c.fillStyle = '#121418'; rr(c, 260 + i * 140, 30, 128, 150, 6); c.fill(); c.fillStyle = '#2a2e34'; for (let k = 0; k < 8; k++) c.fillRect(270 + i * 140, 50 + k * 15, 108, 6); } c.fillStyle = '#e8ecf0'; c.font = F(800, 34); c.fillText('EDGE SERVER', 30, 70); c.fillStyle = '#8fa0b0'; c.font = F(600, 22); c.fillText('DHCP · DNS · Files', 30, 105); c.fillStyle = '#4aa3ff'; c.fillRect(30, 130, 180, 6); });
  rackBody(g, 2, d, t, 0x202328);
  statusLed(g, -.19, .02, d / 2 + .001, 0x4aa3ff); statusLed(g, -.18, .02, d / 2 + .001);
  port(g, 'server.nic', 'Server · network port (NIC 1)', .17, -.01, d / 2 + .003, { dev: 'server' });
  add(g, B(.0145, .0125, .004), std(0x5a5f66, .4, .6), .19, -.01, d / 2 + .002);
  return g;
}
function buildNVR() {
  const g = new THREE.Group(); const d = .3;
  const t = panelTex(1024, 208, (c, W, H) => { brushed(c, W, H, '#1b1d21', .05); c.fillStyle = '#e8ecf0'; c.font = F(800, 34); c.fillText('NVR · 8 CH', 30, 70); c.fillStyle = '#8fa0b0'; c.font = F(600, 22); c.fillText('Video recorder · 4 TB', 30, 105); c.fillStyle = '#c33'; c.beginPath(); c.arc(60, 150, 14, 0, 7); c.fill(); c.fillStyle = '#121418'; for (let i = 0; i < 2; i++) { rr(c, 520 + i * 200, 40, 180, 130, 6); c.fill(); } });
  rackBody(g, 2, d, t);
  statusLed(g, -.18, .02, d / 2 + .001); statusLed(g, -.17, .02, d / 2 + .001, 0xff3030);
  port(g, 'nvr.lan', 'NVR · LAN port', .17, -.01, d / 2 + .003, { dev: 'nvr' });
  return g;
}
function buildSwitch() {
  const g = new THREE.Group(); const d = .25;
  const t = panelTex(1024, 104, (c, W, H) => { brushed(c, W, H, '#1d1f23', .05); c.fillStyle = '#e8ecf0'; c.font = F(800, 22); c.fillText('16-PORT', 18, 40); c.fillText('POE SWITCH', 18, 66); c.fillStyle = '#ff8a3d'; c.font = F(800, 16); c.fillText('PoE+ 1–8', 300, 22); c.fillStyle = '#8fa0b0'; c.fillText('9–16', 680, 22); c.fillText('UPLINK', 860, 22); for (let i = 0; i < 16; i++) { c.fillStyle = i < 8 ? '#ff8a3d' : '#8fa0b0'; c.font = F(600, 14); c.fillText(String(i + 1), 247 + i * 44, 96); } });
  rackBody(g, 1, d, t);
  statusLed(g, -.2, .01, d / 2 + .001);
  for (let i = 0; i < 16; i++) port(g, `sw.${i + 1}`, `Switch port ${i + 1}${i < 8 ? ' · PoE' : i === 15 ? ' · uplink' : ''}`, -.112 + i * .0193, -.002, d / 2 + .003, { dev: 'switch', poe: i < 8 });
  for (let i = 0; i < 2; i++) add(g, B(.014, .009, .004), std(0x9aa0a8, .3, .8), .2 - i * .018, 0, d / 2 + .002);
  return g;
}
function buildFirewall() {
  const g = new THREE.Group(); const d = .25;
  rackBody(g, 1, d, frontTex('FIREWALL', 'Next-gen security appliance', '#ff4d4d'), 0x24181a);
  statusLed(g, -.2, .01, d / 2 + .001);
  [['fw.wan', 'Firewall · WAN port'], ['fw.lan', 'Firewall · LAN port'], ['fw.dmz', 'Firewall · DMZ port'], ['fw.mgmt', 'Firewall · MGMT port']].forEach(([id, l], i) => port(g, id, l, .06 + i * .026, -.002, d / 2 + .003, { dev: 'firewall' }));
  const lt = labelTexSmall(['WAN', 'LAN', 'DMZ', 'MGMT']); add(g, new THREE.PlaneGeometry(.11, .01), new THREE.MeshBasicMaterial({ map: lt, transparent: true }), .099, .0155, d / 2 + .0025).userData.noBox = true;
  return g;
}
function buildRouter() {
  const g = new THREE.Group(); const d = .22;
  rackBody(g, 1, d, frontTex('ROUTER', 'Branch router · 1 WAN · 4 LAN', '#f2c230'), 0x1d2026);
  statusLed(g, -.2, .01, d / 2 + .001);
  port(g, 'router.wan', 'Router · WAN port (internet)', .03, -.002, d / 2 + .003, { dev: 'router' });
  add(g, new THREE.TorusGeometry(.0105, .0012, 6, 24), std(0xf2c230, .4, 0, { emissive: 0x3a2a00 }), .03, -.002, d / 2 + .002).userData.noBox = true;
  for (let i = 0; i < 4; i++) port(g, `router.lan${i + 1}`, `Router · LAN ${i + 1}`, .065 + i * .021, -.002, d / 2 + .003, { dev: 'router' });
  const lt = labelTexSmall(['WAN', 'LAN1', 'LAN2', 'LAN3', 'LAN4'], .033); add(g, new THREE.PlaneGeometry(.13, .01), new THREE.MeshBasicMaterial({ map: lt, transparent: true }), .085, .0155, d / 2 + .0025).userData.noBox = true;
  return g;
}
function labelTexSmall(words) { return tex(512, 40, (c, W, H) => { c.fillStyle = '#e8ecf0'; c.font = F(800, 26); c.textAlign = 'center'; words.forEach((w, i) => c.fillText(w, (i + .5) * W / words.length, 30)); }); }
function buildAP() {
  const g = new THREE.Group();
  add(g, C(.11, .035, 48, .1), std(0xf3f4f2, .45, .05), 0, -.0175, 0);
  add(g, C(.06, .004, 32), std(0xd8dad6, .4), 0, -.036, 0);
  const ring = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, roughness: .3 }); ring.userData.shared = true; ring.userData.led = true;
  add(g, new THREE.TorusGeometry(.03, .003, 8, 32), ring, 0, -.038, 0, Math.PI / 2); g.userData.ring = ring;
  add(g, B(.08, .004, .08), std(0x9aa0a8, .4, .7), 0, -.002, 0);
  port(g, 'ap.eth', 'Wi-Fi access point · PoE port', .108, -.018, 0, { n: [1, 0, 0], dev: 'ap' });
  return g;
}
let camN = 0;
function buildCamera() {
  const g = new THREE.Group(); const id = camN++ ? 'camB' : 'camA';
  const w = std(0xf0f1ef, .4, .1);
  add(g, C(.045, .01, 24), w, 0, 0, .005, Math.PI / 2);
  add(g, C(.012, .1, 12), w, 0, -.01, .055, Math.PI / 2 + .35);
  const head = new THREE.Group(); head.position.set(0, -.03, .11); head.rotation.x = .35; g.add(head);
  add(head, new RoundedBoxGeometry(.07, .07, .19, 3, .015), w, 0, 0, .05);
  add(head, C(.026, .01, 24), std(0x08090a, .1, .6), 0, 0, .146, Math.PI / 2);
  add(head, C(.016, .012, 24), std(0x101824, .05, .9), 0, 0, .15, Math.PI / 2);
  add(head, B(.09, .006, .2), w, 0, .04, .06);
  statusLed(head, .024, -.024, .146, 0xff3030);
  port(g, `${id}.eth`, 'CCTV camera · PoE port', 0, -.045, .03, { n: [0, -1, 0], dev: 'camera' });
  return g;
}
function buildReader() {
  const g = new THREE.Group();
  const t = panelTex(256, 400, (c, W, H) => { c.fillStyle = '#1c1f24'; c.fillRect(0, 0, W, H); c.fillStyle = '#0c0e10'; rr(c, 30, 40, 196, 120, 14); c.fill(); c.strokeStyle = '#5fc8ff'; c.lineWidth = 6; for (let r = 20; r < 60; r += 16) { c.beginPath(); c.arc(128, 100, r, -1, 1); c.stroke(); } c.fillStyle = '#d6dde5'; for (let i = 0; i < 12; i++) { rr(c, 46 + (i % 3) * 60, 190 + Math.floor(i / 3) * 48, 44, 36, 6); c.fill(); } });
  add(g, new RoundedBoxGeometry(.085, .135, .028, 2, .006), [std(0x1c1f24, .4, .3), std(0x1c1f24, .4, .3), std(0x1c1f24, .4, .3), std(0x1c1f24, .4, .3), std(0xffffff, .4, .2, { map: t }), std(0x1c1f24, .4, .3)], 0, 0, .014);
  const led = new THREE.MeshStandardMaterial({ color: 0x222, emissive: 0x000000 }); led.userData.shared = true; led.userData.led = true; g.userData.led = led;
  add(g, B(.05, .005, .002), led, 0, .059, .029);
  port(g, 'door.eth', 'Door access controller · PoE port', 0, -.069, .014, { n: [0, -1, 0], dev: 'door' });
  return g;
}
const prnScreen = tex(256, 160);
function buildPrinter() {
  const g = new THREE.Group(), body = std(0xe9eae7, .5, .05), dark = std(0x2b2e33, .5, .2);
  add(g, new RoundedBoxGeometry(.5, .32, .44, 3, .015), body, 0, -.05, 0);
  add(g, B(.48, .06, .42), body, 0, .14, -.005);                     // scanner
  add(g, B(.46, .02, .4), dark, 0, .18, -.01);                       // lid
  add(g, B(.36, .012, .2), dark, 0, .03, .14);                       // output tray
  for (let i = 0; i < 2; i++) add(g, B(.44, .07, .006), std(0xd9dad6, .55), 0, -.13 - i * .08, .222);
  const scr = add(g, new THREE.PlaneGeometry(.1, .062), new THREE.MeshBasicMaterial({ map: prnScreen, toneMapped: false }), .15, .14, .214, -.5);
  scr.material.userData.shared = true;
  const t = panelTex(512, 64, (c) => { c.fillStyle = '#e9eae7'; c.fillRect(0, 0, 512, 64); c.fillStyle = '#2b2e33'; c.font = F(800, 30); c.fillText('MFP · print · scan · copy', 16, 44); });
  add(g, new THREE.PlaneGeometry(.26, .032), new THREE.MeshBasicMaterial({ map: t }), -.09, .11, .2215);
  const paper = add(g, B(.21, .002, .29), std(0xffffff, .8), 0, .042, .05); paper.visible = false; g.userData.paper = paper; paper.userData.noBox = true;
  return g;
}
function drawPrinterScreen(msg, color = '#3ddc84') { const c = prnScreen.userData.ctx; c.fillStyle = '#0c1118'; c.fillRect(0, 0, 256, 160); c.fillStyle = color; c.font = F(800, 30); c.textAlign = 'center'; c.fillText(msg, 128, 92); c.textAlign = 'left'; prnScreen.needsUpdate = true; }

/* ---------------- desks, PCs, laptops ---------------- */
const endpoints = [];
function screenSet(e, mode) { e.mode = mode; const g = e.tex.userData.ctx, W = 640, H = 360; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (mode === 'nonet') drawDesktop(g, W, H, 'No network', [e.wifi ? 'Wi-Fi: no networks found' : 'Ethernet: cable unplugged'], false); if (mode === 'ok') drawDesktop(g, W, H, e.wifi ? 'Wi-Fi: Office · connected' : 'Ethernet · connected', [`IPv4 ${e.ip}  (DHCP)`, 'Gateway 192.168.10.1', 'DNS 192.168.10.10', e.extra || 'Internet: OK']); e.tex.needsUpdate = true; }
function chair(parent, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); const m = std(0x24272c, .6, .2);
  for (let i = 0; i < 5; i++) { const a = add(g, B(.03, .02, .3), std(0x3a3d42, .4, .7), 0, .05, 0); a.rotation.y = i * 1.2566; a.translateZ(.15); }
  add(g, C(.02, .38, 12), std(0x3a3d42, .4, .8), 0, .25, 0);
  add(g, new RoundedBoxGeometry(.48, .07, .46, 3, .02), m, 0, .47, 0); add(g, new RoundedBoxGeometry(.46, .55, .06, 3, .02), m, 0, .8, .23);
}
function desk(x, z, ry, n, kind) {
  const d = makeTable(1.4, .7, .74, std(0xffffff, .55, 0, { map: oakTex })); d.position.set(x, 0, z); d.rotation.y = ry; root.add(d);
  chair(d, -.05, .65, 0);
  const st = tex(640, 360); const e = { n, wifi: kind === 'laptop', tex: st, ip: '', mode: 'off' }; endpoints.push(e);
  if (kind === 'pc') {
    const mon = new THREE.Group(); mon.position.set(-.15, .74, -.15); d.add(mon);
    add(mon, new RoundedBoxGeometry(.56, .33, .02, 2, .004), std(0x0d0e10, .45, .3), 0, .3, 0);
    add(mon, new THREE.PlaneGeometry(.54, .304), new THREE.MeshBasicMaterial({ map: st, toneMapped: false }), 0, .305, .0105).castShadow = false;
    add(mon, B(.04, .2, .02), std(0x8d939b, .35, .9), 0, .12, -.04); add(mon, B(.2, .012, .16), std(0x8d939b, .35, .9), 0, .006, -.04);
    const tw = add(d, new RoundedBoxGeometry(.19, .42, .4, 2, .006), std(0x1b1d21, .45, .5), .5, .95, -.08);
    add(d, B(.006, .38, .3), std(0x223038, .1, 0, { transparent: true, opacity: .5 }), .405, .95, -.08);
    add(d, B(.42, .015, .13), std(0x1a1b1e, .5, .4), -.15, .75, .15); add(d, new THREE.SphereGeometry(.028, 16, 12), std(0x1d1e21, .35, .2), .15, .755, .16).scale.set(1, .55, 1.6);
    e.tower = tw;
  } else {
    const lp = new THREE.Group(); lp.position.set(0, .74, 0); d.add(lp);
    add(lp, new RoundedBoxGeometry(.34, .018, .24, 2, .004), std(0xa7acb3, .35, .8), 0, .009, 0);
    add(lp, B(.3, .002, .1), std(0x2a2c31, .6), 0, .019, -.03);
    const lid = new THREE.Group(); lid.position.set(0, .018, -.12); lid.rotation.x = -.28; lp.add(lid);
    add(lid, new RoundedBoxGeometry(.34, .23, .008, 2, .003), std(0xa7acb3, .35, .8), 0, .115, 0);
    add(lid, new THREE.PlaneGeometry(.32, .18), new THREE.MeshBasicMaterial({ map: st, toneMapped: false }), 0, .12, .0045).castShadow = false;
  }
  add(d, C(.05, .1, 20, .045), std(0xe9e6df, .6), -.55, .79, -.2);
  const sp = labelSprite(`Desk ${n} · ${kind === 'pc' ? 'wired PC' : 'Wi-Fi laptop'}`, .24, kind === 'pc' ? INFO.pc : INFO.laptop); sp.position.set(0, 1.45, -.1); d.add(sp); e.label = sp;
  screenSet(e, 'off'); return d;
}
desk(.85, -2.9, 0, 1, 'pc'); desk(2.4, -2.9, 0, 2, 'laptop'); desk(3.0, -1.6, -Math.PI / 2, 3, 'pc'); desk(3.0, .1, -Math.PI / 2, 4, 'laptop');
endpoints[0].ip = '192.168.10.101'; endpoints[1].ip = '192.168.10.103'; endpoints[2].ip = '192.168.10.102'; endpoints[3].ip = '192.168.10.104';
// desk leads from the wall jacks to the PCs (pre-patched)
const grey = std(0x8f969e, .5, .1);
root.add(cable([[1.332, .3, RZ0 + .02], [1.33, .2, RZ0 + .2], [1.35, .4, -2.85], [1.35, .75, -2.98]], .0028, grey));
root.add(cable([[RX1 - .02, .3, -2.118], [RX1 - .2, .2, -2.1], [RX1 - .35, .5, -2.1], [RX1 - .48, .75, -2.1]], .0028, grey));
// printer cabinet + TV dashboard
add(root, B(.6, .5, .5), std(0xd9d6cf, .6), -.45, .25, -3.03);
const tv = new THREE.Group(); tv.position.set(RX1 - .03, 1.95, -.45); tv.rotation.y = -Math.PI / 2; root.add(tv);
add(tv, new RoundedBoxGeometry(1.24, .72, .04, 2, .006), std(0x0c0d0f, .4, .3), 0, 0, 0);
add(tv, new THREE.PlaneGeometry(1.2, .675), new THREE.MeshBasicMaterial({ map: tvTex, toneMapped: false }), 0, 0, .021).castShadow = false;
const feedRT = [0, 1].map(() => { const rt = new THREE.WebGLRenderTarget(384, 216); rt.texture.colorSpace = THREE.SRGBColorSpace; return rt; });
const feedPlanes = feedRT.map((rt, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.4125, .232), new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false })); m.position.set(.356, i ? -.131 : .122, .0225); m.visible = false; tv.add(m); return m; });
const feedCams = [new THREE.PerspectiveCamera(72, 16 / 9, .05, 20), new THREE.PerspectiveCamera(72, 16 / 9, .05, 20)];
feedCams[0].position.set(2.95, 2.45, -3.1); feedCams[0].lookAt(.3, .7, -1.2);
feedCams[1].position.set(-3.0, 2.45, -.3); feedCams[1].lookAt(-1.6, .9, 1.4);
feedCams.forEach(c => root.add(c));

/* ---------------- slots: where each device belongs ---------------- */
const staging = makeTable(2.1, .8, .76, std(0x9aa1a8, .6, .3)); staging.position.set(-1.9, 0, -.55); staging.rotation.y = 1.26; root.add(staging);
const floorSpot = new THREE.Group(); floorSpot.position.set(-.95, 0, -1.3); floorSpot.rotation.y = .6; root.add(floorSpot);
const rackPos = (u, n, depth, dx = 0) => new V3(CAB_X + dx, uC(u, n), ZF - depth / 2);
const slots = [
  { id: 'ups', kind: 'ups', name: 'UPS (battery backup)', short: 'UPS', pos: new V3(-2.3, .2, -3.06), build: buildUPS, bench: [0, 0, 0, 0, 0, 'floor'], label: [-2.55, .62, -2.85], hint: 'The UPS stands on the floor to the left of the network cabinet. Heavy batteries always go low.' },
  { id: 'server', kind: 'server', name: 'Edge server', short: 'Server', pos: rackPos(1, 2, .4), build: buildServer, bench: [-.72, -.16, 0, 0, 0], label: [-2.45, .8, -2.8], hint: 'The 2U server goes at the bottom of the cabinet (units 1–2). Heavy kit goes low.' },
  { id: 'nvr', kind: 'nvr', name: 'NVR (CCTV recorder)', short: 'NVR', pos: rackPos(3, 2, .3), build: buildNVR, bench: [-.22, -.2, 0, 0, 0], label: [-2.45, .92, -2.8], hint: 'The NVR sits directly above the server, in units 3–4.' },
  { id: 'switch', kind: 'switch', name: 'PoE network switch', short: 'PoE switch', pos: rackPos(6, 1, .25), build: buildSwitch, bench: [.27, -.22, 0, 0, 0], label: [-2.45, 1.04, -2.8], hint: 'The switch goes in unit 6, between the two black brush panels.' },
  { id: 'firewall', kind: 'firewall', name: 'Firewall', short: 'Firewall', pos: rackPos(8, 1, .25), build: buildFirewall, bench: [-.72, .22, 0, 0, 0], label: [-2.45, 1.16, -2.8], hint: 'The firewall goes in unit 8, just above the upper brush panel.' },
  { id: 'router', kind: 'router', name: 'Router', short: 'Router', pos: rackPos(9, 1, .22), build: buildRouter, bench: [-.22, .22, 0, 0, 0], label: [-2.45, 1.28, -2.8], hint: 'The router goes in unit 9, directly under the shelf with the ISP fibre box.' },
  { id: 'ap', kind: 'ap', name: 'Wi-Fi access point', short: 'Wi-Fi AP', pos: new V3(.4, RH - .004, -1.0), build: buildAP, bench: [.12, .22, 0, 0, 0], label: [.4, 2.62, -1.0], hint: 'The access point mounts on the ceiling in the middle of the office, so the Wi-Fi reaches every desk.' },
  { id: 'cam1', kind: 'cam', name: 'CCTV camera (office)', short: 'Camera 1', pos: new V3(3.05, 2.55, RZ0 + .03), quat: Q(0, -.65, 0), build: buildCamera, bench: [.36, .2, 0, 0, 0], label: [2.75, 2.3, -3.1], hint: 'Camera 1 goes high on the back wall in the right-hand corner, watching the desks.' },
  { id: 'cam2', kind: 'cam', name: 'CCTV camera (entrance)', short: 'Camera 2', pos: new V3(RX0 + .03, 2.55, -.4), quat: Q(0, .95, 0), build: buildCamera, bench: [.54, .2, 0, 0, 0], label: [-2.9, 2.3, -.4], hint: 'Camera 2 goes high on the left wall, pointing at the entrance door.' },
  { id: 'door', kind: 'door', name: 'Door access controller', short: 'Door access', pos: new V3(RX0 + .005, 1.25, 1.05), quat: Q(0, Math.PI / 2, 0), build: buildReader, bench: [.72, .2, 0, 0, 0], label: [-2.95, 1.55, 1.05], hint: 'The badge reader mounts on the left wall right beside the entrance door, at hand height.' },
  { id: 'printer', kind: 'printer', name: 'Printer / scanner', short: 'Printer', pos: new V3(-.45, .5 + .21, -3.03), build: buildPrinter, bench: [.78, -.15, 0, 0, 0], label: [-.45, 1.15, -2.95], hint: 'The printer goes on the low cabinet on the back wall, between the network cabinet and desk 1.' },
];
let quiet = false;   // true while the quiz borrows this room: no labels
let state = { phase: 'intro', t0: 0, tEnd: 0, msg: '', msgColor: COL.mute, links: [], cfg: {}, q: 0, qMist: 0, qHint: false, qFlash: null, live: {}, tests: [], run: 0, pending: null, pendingHand: null, cMist: 0, cHintOffered: false, cHint: false, cableMist: 0, cfgMist: 0, cfgHints: 0, cableHints: 0 };
let active = false;
function say(msg, color = COL.mute) { state.msg = msg; state.msgColor = color; if (active) redraw(); }
slots.forEach(s => s.info = INFO[s.kind]);
const asm = new Assembly({
  root, container: root, S: 1, slots, camera, labelW: .2,
  frames: { bench: { group: staging, top: .763 }, floor: { group: floorSpot, top: 0 } },
  say, onChange: () => { refreshButtons(); redraw(); },
  onComplete: () => { asm.active = false; after(1.2, () => { if (state.phase === 'install') startCable(); }); },
});
asm.build();
slots.find(s => s.id === 'printer').reveal = [cable([[-.0, .3, RZ0 + .02], [-.05, .2, RZ0 + .25], [-.2, .45, -2.95], [-.3, .6, -3.12]], .0028, grey)];
slots.forEach(s => (s.reveal || []).forEach(m => { m.visible = false; root.add(m); }));
for (const p of ports.values()) { if (!p.part) { const part = asm.parts.find(pt => { let o = p.obj; while (o) { if (o === pt.obj) return true; o = o.parent; } return false; }); if (part) p.part = part; } }
const occ = id => slots.find(s => s.id === id).occupant;
const camPort = id => { const p = occ(id); return p ? [...ports.values()].find(x => x.part === p) : null; };

/* ---------------- tour labels ---------------- */
const tour = new THREE.Group(); root.add(tour);
function tourLabel(text, lp, anchor, info) {
  const sp = labelSprite(text, .26, info); sp.position.copy(lp); tour.add(sp);
  if (anchor) { const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([anchor, lp]), new THREE.LineBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: .7, depthTest: false })); ln.renderOrder = 9; tour.add(ln); }
}
for (const s of slots) tourLabel(s.short, new V3(...s.label), s.zone.position.clone(), s.info);
tourLabel('ISP fibre box', new V3(-2.45, 1.4, -2.8), ont.position.clone(), INFO.ont);
tourLabel('Cabinet PDU', new V3(-2.45, 1.52, -2.8), new V3(CAB_X - .19, uC(12), ZF), INFO.pdu);
tourLabel('Status screen', new V3(RX1 - .25, 2.42, -.45), null, INFO.tv);
tourLabel('Network plan', new V3(RX0 + .25, 2.1, -2.05), null, INFO.board2);
// teleport spots so players can walk right up to the equipment
makePad(root, 'Network cabinet', -1.7, -2.05, new V3(-1.7, 1.05, -3.1));
makePad(root, 'Desks', 1.6, -1.6, new V3(1.9, 1.0, -2.9));
makePad(root, 'Door', -2.3, 1.0, new V3(-3.2, 1.2, 1.4));
makePad(root, 'Status screen', 2.0, -.45, new V3(RX1, 1.9, -.45));
makePad(root, 'Whiteboard', -2.3, -1.4, new V3(RX0, 1.5, -2.05));
makePad(root, 'Start', .15, .45, new V3(-.1, 1.6, -1.85), [new V3(-.1, 1.98, -1.85), new V3(0, 1.5, 0)]);

/* ---------------- cabling ---------------- */
const CABLE_COL = { power: 0x111214, wan: 0xf2c230, link: 0x2fbf5a, lan: 0x2f7de1, poe: 0x8a5cf0, desk: 0x8f969e };
const any = (dev, poe) => ({ dev, poe });
const tasks = [
  { id: 'pwr', name: 'Power the cabinet: connect the UPS output to the cabinet PDU input.', short: 'UPS → cabinet PDU', a: 'ups.out', b: 'pdu.in', col: 'power', r: .006, hint: 'The power socket is low on the front of the UPS. The PDU input is on the far left of the top unit in the cabinet.' },
  { id: 'wan', name: 'Bring in the internet: ISP fibre box (ONT) → router WAN port.', short: 'ONT → router WAN', a: 'ont.lan', b: 'router.wan', col: 'wan', hint: 'The ONT is the white box on the shelf. Its port connects to the router port with the yellow ring (WAN).' },
  { id: 'rf', name: 'Router LAN 1 → firewall WAN, so all traffic passes the firewall.', short: 'Router → firewall', a: 'router.lan1', b: 'fw.wan', col: 'link', hint: 'Use the router port labelled LAN1 and the firewall port labelled WAN.' },
  { id: 'fs', name: 'Firewall LAN → the switch. Port 16 is the uplink.', short: 'Firewall → switch', a: 'fw.lan', b: any('switch'), col: 'link', hint: 'Use the firewall port labelled LAN, and the switch uplink, port 16 (far right).' },
  { id: 'srv', name: 'Connect the server to the switch.', short: 'Server → switch', a: 'server.nic', b: any('switch'), col: 'lan', hint: 'The server network port is on the right of its front panel. Any free switch port from 9 to 15 is ideal.' },
  { id: 'nvr', name: 'Connect the NVR (CCTV recorder) to the switch.', short: 'NVR → switch', a: 'nvr.lan', b: any('switch'), col: 'lan', hint: 'The NVR network port is on the right of its front panel. Use a free switch port from 9 to 15.' },
  { id: 'ap', name: 'Connect the Wi-Fi access point. It is powered over the cable (PoE).', short: 'Wi-Fi AP → PoE port', a: 'ap.eth', b: any('switch', true), col: 'poe', hint: 'The AP port is on the edge of the ceiling disc. It must go to an orange PoE port, 1 to 8.' },
  { id: 'c1', name: 'Connect camera 1 (office) to a PoE switch port.', short: 'Camera 1 → PoE port', a: () => camPort('cam1'), b: any('switch', true), col: 'poe', hint: 'The camera port is under its wall mount. Cameras need power over the cable: orange ports 1 to 8.' },
  { id: 'c2', name: 'Connect camera 2 (entrance) to a PoE switch port.', short: 'Camera 2 → PoE port', a: () => camPort('cam2'), b: any('switch', true), col: 'poe', hint: 'Camera 2 is on the left wall. Use another free orange PoE port, 1 to 8.' },
  { id: 'dr', name: 'Connect the door access controller (PoE).', short: 'Door access → PoE port', a: 'door.eth', b: any('switch', true), col: 'poe', hint: 'The port is under the badge reader next to the door. It needs a PoE port, 1 to 8.' },
  { id: 'prn', name: 'Patch the printer wall jack to the switch.', short: 'Printer jack → switch', a: 'jack.printer', b: any('switch'), col: 'lan', hint: 'The printer jack is the white wall plate low on the back wall next to the printer. Patch it to a free switch port 9–15.' },
  { id: 'd1', name: 'Patch the desk 1 wall jack to the switch.', short: 'Desk 1 jack → switch', a: 'jack.desk1', b: any('switch'), col: 'desk', hint: 'The desk 1 plate is low on the back wall under desk 1. Patch it to a free switch port.' },
  { id: 'd3', name: 'Patch the desk 3 wall jack to the switch.', short: 'Desk 3 jack → switch', a: 'jack.desk3', b: any('switch'), col: 'desk', hint: 'The desk 3 plate is low on the right-hand wall under desk 3. Patch it to a free switch port.' },
];
const cablesG = new THREE.Group(); root.add(cablesG);
const specMatch = (spec, p) => !p ? false : typeof spec === 'string' ? p.id === spec : typeof spec === 'function' ? spec() === p : p.dev === spec.dev && (!spec.poe || p.poe);
const specDesc = spec => typeof spec === 'object' ? (spec.poe ? 'a PoE switch port' : 'a switch port') : null;
function trayProject(p) { let best = null; let acc = 0; for (let i = 0; i < trayPath.length - 1; i++) { const a = trayPath[i], b = trayPath[i + 1], ab = b.clone().sub(a), L = ab.length(); const t = Math.max(0, Math.min(1, new V3(p.x - a.x, 0, p.z - a.z).dot(new V3(ab.x, 0, ab.z)) / (L * L))); const q = a.clone().addScaledVector(ab, t); const d = Math.hypot(q.x - p.x, q.z - p.z); if (!best || d < best.d) best = { d, s: acc + t * L, q, i }; acc += L; } return best; }
function routePoints(pa, pb, k) {
  const A = portWorld(pa), Bp = portWorld(pb), A1 = A.clone().addScaledVector(portNormal(pa), .06), B1 = Bp.clone().addScaledVector(portNormal(pb), .06);
  if (A.distanceTo(Bp) < 1.6) return { direct: true, pts: [A, A1, A1.clone().lerp(B1, .5).add(new V3(0, -.06, .05 + k * .004)), B1, Bp] };
  const h = H_TRAY - .01 + (k % 6) * .008, pa1 = trayProject(A1), pb1 = trayProject(B1);
  const pts = [A, A1, new V3(A1.x, h, A1.z), new V3(pa1.q.x, h, pa1.q.z)];
  const [s0, s1] = [pa1.s, pb1.s]; let acc = 0; const verts = [];
  for (let i = 0; i < trayPath.length; i++) { if (i) acc += trayPath[i].distanceTo(trayPath[i - 1]); verts.push({ s: acc, v: trayPath[i] }); }
  const inner = verts.filter(v => v.s > Math.min(s0, s1) && v.s < Math.max(s0, s1)); if (s0 > s1) inner.reverse();
  inner.forEach(v => pts.push(new V3(v.v.x, h, v.v.z)));
  pts.push(new V3(pb1.q.x, h, pb1.q.z), new V3(B1.x, h, B1.z), B1, Bp);
  const out = [pts[0]]; for (const p of pts.slice(1)) if (p.distanceTo(out[out.length - 1]) > .01) out.push(p);
  return { direct: false, pts: out };
}
function makeCable(pa, pb, col, k, r = .0032) {
  const { direct, pts } = routePoints(pa, pb, k); const mat = std(CABLE_COL[col] ?? col, .55, .05);
  const m = direct ? cable(pts, r, mat) : polyCable(pts, r, mat, .06); cablesG.add(m); return m;
}
function connect(task, pa, pb, instant) {
  const m = makeCable(pa, pb, task.col, state.links.length, task.r);
  pa.used = task.id; pb.used = task.id; state.links.push({ task: task.id, a: pa, b: pb, mesh: m });
  if (!instant) { m.userData.flash = { color: GREEN, t0: now() }; }
}
function clearCables() { for (const l of state.links) { cablesG.remove(l.mesh); l.mesh.geometry.dispose(); } state.links = []; for (const p of ports.values()) p.used = null; }
function cableTask() { return tasks.find(t => !state.links.some(l => l.task === t.id)); }
function freeMatch(spec) { if (typeof spec === 'object') return [...ports.values()].filter(p => specMatch(spec, p) && !p.used && portLive(p)).sort((a, b) => b.id === 'sw.16' ? 1 : a.id === 'sw.16' ? -1 : (+a.id.split('.')[1] || 0) - (+b.id.split('.')[1] || 0))[0]; return typeof spec === 'function' ? spec() : ports.get(spec); }
function hintPorts() { const t = cableTask(); if (!t || !state.cHint) return []; const a = freeMatch(t.a); let b = freeMatch(t.b); if (t.id === 'fs' && !ports.get('sw.16').used) b = ports.get('sw.16'); return [a, b].filter(Boolean); }
function tryConnect(pa, pb) {
  const t = cableTask(); if (!t) return;
  const ok = (specMatch(t.a, pa) && specMatch(t.b, pb)) || (specMatch(t.a, pb) && specMatch(t.b, pa));
  if (ok && !pa.used && !pb.used) {
    connect(t, pa, pb); sfx.plug(); sfx.ok(); state.cMist = 0; state.cHint = false; state.cHintOffered = false;
    say(`Correct: ${t.short} connected.`, COL.green);
    if (!cableTask()) after(1.2, () => { if (state.phase === 'cable') startConfig(); });
    refreshButtons(); return true;
  }
  let reason;
  if (pa.used || pb.used) reason = `${(pa.used ? pa : pb).label} is already in use.`;
  else {
    const sw = pa.dev === 'switch' ? pa : pb.dev === 'switch' ? pb : null, other = sw === pa ? pb : pa;
    if (sw && typeof t.b === 'object' && t.b.poe && specMatch(t.a, other) && !sw.poe) reason = `Port ${sw.id.split('.')[1]} has no PoE, so the ${other.dev === 'camera' ? 'camera' : other.dev === 'ap' ? 'access point' : 'door controller'} would get no power. Use an orange port, 1 to 8.`;
    else { const fut = tasks.find(x => x !== t && !state.links.some(l => l.task === x.id) && ((specMatch(x.a, pa) && specMatch(x.b, pb)) || (specMatch(x.a, pb) && specMatch(x.b, pa)))); reason = fut ? `Right link, wrong order. First: ${t.short}.` : `That link is not part of this network. Next: ${t.short}.`; }
  }
  state.cMist++; state.cableMist++;
  const m = makeCable(pa, pb, 0xff3030, 20); m.userData.flash = { color: RED, t0: now(), kill: true };
  sfx.bad();
  if (state.cMist > 2 && !state.cHint) { state.cHintOffered = true; say(reason + ' Stuck? Press Show hint.', COL.red); } else say(reason, COL.red);
  refreshButtons(); return false;
}
// cable being carried from the first port to the hand
const lead = add(root, new THREE.CylinderGeometry(.003, .003, 1, 8, 1, true), std(0xffc247, .5, 0, { emissive: 0x332200 }), 0, 0, 0); lead.visible = false; lead.castShadow = false;
const ringGeo = new THREE.TorusGeometry(.014, .0022, 8, 28);
const hoverRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x5fc8ff, depthTest: false })); hoverRing.renderOrder = 11; hoverRing.visible = false; root.add(hoverRing);
const pendRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffc247, depthTest: false })); pendRing.renderOrder = 11; pendRing.visible = false; root.add(pendRing);
const hintRings = [0, 1].map(() => { const r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffb300, depthTest: false, transparent: true })); r.renderOrder = 11; r.visible = false; root.add(r); return r; });
const tip = labelSprite('', .2); tip.visible = false; root.add(tip);
function placeRing(r, p, scale = 1) { r.position.copy(portWorld(p)).addScaledVector(portNormal(p), .004); r.quaternion.setFromUnitVectors(new V3(0, 0, 1), portNormal(p)); r.scale.setScalar(scale); r.visible = true; }

/* ---------------- configuration questions ---------------- */
const QS = [
  { key: 'WAN', q: 'How should the router\'s WAN port get its internet address?', o: ['Automatically from the ISP (DHCP or PPPoE)', 'Static 192.168.10.1, same as the office LAN', 'Leave the WAN port switched off', 'Copy the server address 192.168.10.10'], why: ['', 'The WAN side faces the ISP. Reusing the LAN range on it breaks routing.', 'With WAN off, nothing in the office reaches the internet.', 'Two devices with one address cause an IP conflict.'], plan: 'WAN: address from the ISP', hint: 'The ISP owns the WAN side and hands out that address. Your private 192.168.10.x range lives only inside the office.' },
  { key: 'Mask', q: 'The office LAN is 192.168.10.0/24. Which subnet mask is /24?', o: ['255.255.255.0', '255.255.0.0', '255.255.255.255', '0.0.0.0'], why: ['', '255.255.0.0 is /16: 65,534 hosts, far too wide.', '255.255.255.255 is /32: a single host, no network at all.', '0.0.0.0 means "everything"; it is not a usable LAN mask.'], plan: 'LAN: 192.168.10.0 / 255.255.255.0', hint: '/24 means the first 24 bits are the network: three full octets of 255, then 0.' },
  { key: 'Gateway', q: 'The firewall LAN port is the default gateway. Which address should it use?', o: ['192.168.10.1', '192.168.10.0', '192.168.10.255', '8.8.8.8'], why: ['', '.0 is the network address itself; no device can use it.', '.255 is the broadcast address of a /24; no device can use it.', '8.8.8.8 is a public internet address, not part of your LAN.'], plan: 'Gateway (firewall LAN): 192.168.10.1', hint: 'By convention the gateway takes the first usable address in the subnet.' },
  { key: 'Server IP', q: 'The server will run DHCP and DNS. What address should it have?', o: ['Static 192.168.10.10', 'Automatic (DHCP): let it change', 'Static 192.168.20.10', 'Static 192.168.10.255'], why: ['', 'The DHCP server cannot lease an address to itself, and clients need a DNS address that never moves.', '192.168.20.x is a different subnet; clients could not reach it without routing.', '.255 is the broadcast address.'], plan: 'Server / DNS: 192.168.10.10 (static)', hint: 'Infrastructure that others point to (DNS, DHCP, gateway) always gets a fixed address inside the LAN.' },
  { key: 'DHCP pool', q: 'Which DHCP pool should the server hand out to PCs and laptops?', o: ['192.168.10.100 – 192.168.10.200', '192.168.10.1 – 192.168.10.254', '192.168.20.100 – 192.168.20.200', '192.168.10.250 – 192.168.10.300'], why: ['', 'That pool includes .1 (gateway) and .10 (server): clients would collide with them.', 'Wrong subnet: those clients could not talk to the gateway.', '.300 does not exist; each octet stops at 255.'], plan: 'DHCP pool: .100 – .200', hint: 'Keep the pool inside 192.168.10.x and clear of the fixed addresses (.1, .10, .20–.40).' },
  { key: 'DHCP options', q: 'What must DHCP give every client along with its address?', o: ['Mask 255.255.255.0 · gateway .1 · DNS .10', 'Only the IP address', 'Gateway .10 · DNS .1', 'Gateway 8.8.8.8 · no DNS'], why: ['', 'Without a gateway and DNS, clients can only reach their own subnet and cannot resolve names.', 'Swapped: .1 is the gateway (firewall) and .10 is DNS (server).', 'A gateway must be on the local subnet, and clients need DNS to use names.'], plan: 'DHCP options: GW .1 · DNS .10', hint: 'Clients need four things: address, mask, gateway (the firewall) and DNS (the server).' },
  { key: 'DNS', q: 'Staff need office names (server.office.local) and internet names. How is DNS set up?', o: ['Server hosts office.local and forwards the rest to 1.1.1.1', 'Clients use only 1.1.1.1 public DNS', 'No DNS: staff type IP addresses', 'Server forwards everything to 192.168.10.255'], why: ['', 'Public DNS does not know your internal office.local names.', 'People cannot remember addresses, and many services need names.', 'A broadcast address is not a DNS server.'], plan: 'DNS: office.local, forwarder 1.1.1.1', hint: 'Internal names are answered by the office server; anything it does not know is forwarded to an internet resolver.' },
  { key: 'Fixed IPs', q: 'Shared devices need addresses that never change. Which plan?', o: ['Printer .20 · NVR .30 · cameras .31–.32 · door .40', 'Leave them all on DHCP', 'Printer .150 (inside the DHCP pool)', 'Give them all 192.168.10.10'], why: ['', 'If the printer or cameras change address, PCs and the NVR lose them.', 'An address inside the pool may also be leased to a laptop: conflict.', 'Every device needs its own unique address.'], plan: 'Fixed: printer .20 · NVR .30 · cams .31–.32 · door .40', hint: 'Use reservations or static addresses outside the pool (.100–.200), one per device.' },
  { key: 'Wi-Fi', q: 'How should the Wi-Fi access point be secured for staff laptops?', o: ['SSID "Office" · WPA3/WPA2-AES · strong passphrase', 'Open network, no password', 'WEP with password 12345', 'Hidden SSID with no password'], why: ['', 'Anyone nearby could join the office network.', 'WEP can be broken in minutes, and 12345 is guessable.', 'Hiding the name does not encrypt anything.'], plan: 'Wi-Fi: Office · WPA3/WPA2', hint: 'Pick the option with modern encryption (WPA2 or WPA3) and a strong passphrase.' },
  { key: 'Firewall', q: 'Which firewall policy fits a small office?', o: ['Allow LAN → internet, block unsolicited internet → LAN', 'Allow everything in both directions', 'Block all outbound traffic', 'Forward every port to the server'], why: ['', 'That makes the firewall useless.', 'Staff could not browse, email or update software.', 'This exposes the server to the whole internet.'], plan: 'Firewall: outbound allowed, inbound blocked', hint: 'Staff start connections outward; nobody on the internet should start connections inward.' },
  { key: 'Door', q: 'How should the door access controller be set up?', o: ['Staff badges 07:00–19:00, every event logged', 'Door always unlocked', 'One shared PIN for everyone, no log', 'Admin password left at the factory default'], why: ['', 'Then the access system protects nothing.', 'A shared code cannot be revoked per person, and nothing is audited.', 'Default passwords are public: anyone could reprogram the door.'], plan: 'Door: badges 07–19, events logged', hint: 'Each person gets their own badge, access is limited to working hours, and every swipe is logged.' },
];
QS.forEach((q, i) => { const sh = (i * 3 + 1) % 4; q.order = [0, 1, 2, 3].map(k => (k + sh) % 4); });

/* ---------------- TV dashboard ---------------- */
let tvMode = 'off';
const NODES = { inet: [120, 130, 'Internet'], ont: [120, 230, 'ONT'], router: [120, 330, 'Router'], fw: [120, 430, 'Firewall'], sw: [380, 430, 'PoE switch'], server: [380, 140, 'Server'], nvr: [600, 140, 'NVR'], ap: [620, 300, 'Wi-Fi AP'], prn: [620, 430, 'Printer'], d1: [380, 600, 'Desk 1 PC'], d3: [560, 600, 'Desk 3 PC'], door: [720, 600, 'Door'], l2: [740, 250, 'Laptop 2'], l4: [740, 350, 'Laptop 4'], c1: [740, 110, 'Camera 1'], c2: [740, 175, 'Camera 2'] };
const EDGES = [['inet', 'ont'], ['ont', 'router'], ['router', 'fw'], ['fw', 'sw'], ['sw', 'server'], ['sw', 'nvr'], ['sw', 'ap'], ['sw', 'prn'], ['sw', 'd1'], ['sw', 'd3'], ['sw', 'door'], ['ap', 'l2'], ['ap', 'l4'], ['nvr', 'c1'], ['nvr', 'c2']];
function drawTV(mode = tvMode) {
  tvMode = mode; const g = tvG, W = 1280, H = 720;
  g.fillStyle = '#0b1016'; g.fillRect(0, 0, W, H); g.textAlign = 'left';
  g.fillStyle = '#eef2f6'; g.font = F(800, 34); g.fillText('Office network', 40, 56);
  g.fillStyle = '#8fa3b8'; g.font = F(600, 22); g.fillText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), W - 120, 56);
  if (mode === 'off') { g.fillStyle = '#56616d'; g.font = F(800, 60); g.textAlign = 'center'; g.fillText('Network offline', W / 2, H / 2); g.textAlign = 'left'; }
  if (mode === 'plan') {
    g.fillStyle = '#8fa3b8'; g.font = F(600, 24); g.fillText('IP plan being configured', 40, 96);
    QS.forEach((q, i) => { const y = 150 + i * 50, done = state.cfg[q.key]; g.fillStyle = done ? '#3ddc84' : '#3a434e'; g.beginPath(); g.arc(56, y - 9, 11, 0, 7); g.fill(); g.fillStyle = done ? '#dfe9f2' : '#56616d'; g.font = F(done ? 600 : 400, 28); g.fillText(done ? q.plan : `${q.key}: not set`, 82, y); });
  }
  if (mode === 'live') {
    g.fillStyle = '#8fa3b8'; g.font = F(600, 22); g.fillText('Live status', 40, 94);
    const L = state.live;
    for (const [a, b] of EDGES) { const A = NODES[a], Bn = NODES[b], up = L[a] && L[b]; g.strokeStyle = up ? '#2fbf5a' : '#2a323c'; g.lineWidth = up ? 5 : 3; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(Bn[0], Bn[1]); g.stroke(); }
    for (const [k, [x, y, t]] of Object.entries(NODES)) { const up = L[k]; g.fillStyle = up ? '#123a24' : '#1a2028'; rr(g, x - 62, y - 22, 124, 44, 12); g.fill(); g.strokeStyle = up ? '#3ddc84' : '#3a434e'; g.lineWidth = 3; g.stroke(); g.fillStyle = up ? '#e9fff2' : '#6c7783'; g.font = F(700, 19); g.textAlign = 'center'; g.fillText(t, x, y + 7); g.textAlign = 'left'; }
    g.fillStyle = '#8fa3b8'; g.font = F(600, 20); g.fillText('CCTV · camera 1', 808, 104); g.fillText('CCTV · camera 2', 808, 374);
    for (const y of [110, 380]) { g.fillStyle = '#05070a'; g.fillRect(800, y, 440, 248); if (!L.c1 && y === 110 || !L.c2 && y === 380) { g.fillStyle = '#3a434e'; g.font = F(700, 24); g.textAlign = 'center'; g.fillText('No video', 1020, y + 130); g.textAlign = 'left'; } }
  }
  tvTex.needsUpdate = true;
}

/* ---------------- power, LEDs, endpoints ---------------- */
function setLive(on) {
  for (const s of statusLeds) { s.m.emissive.copy(on ? s.color : new THREE.Color(0)); s.m.emissiveIntensity = on ? 2 : 1; }
  ontLed.emissive.set(on ? 0x3ddc84 : 0); ontLed.emissiveIntensity = 2;
}
function endpointsOff(mode = 'off') { endpoints.forEach(e => screenSet(e, mode)); drawPrinterScreen(mode === 'off' ? '' : 'Offline', '#ff6b6b'); }
function allLiveFlags(v) { for (const k of Object.keys(NODES)) state.live[k] = v; }

/* ---------------- panel ---------------- */
const PHASES = [['install', 'Install devices', () => `${slots.filter(s => s.filled).length}/${slots.length}`], ['cable', 'Connect cables', () => `${state.links.length}/${tasks.length}`], ['config', 'Configure IP, DHCP, DNS', () => `${Object.keys(state.cfg).length}/${QS.length}`], ['golive', 'Go live and test', () => '']];
const TESTS = ['Cabinet powered from the UPS', 'Internet link up on the router', 'Firewall online, policy loaded', 'Switch up · PoE devices powered', 'Server: DHCP and DNS running', 'Desk PCs got DHCP addresses', 'Laptops joined Wi-Fi "Office"', 'DNS: server.office.local resolves', 'Printer test page printed', 'Both CCTV cameras recording', 'Badge test: door unlocked'];
function phaseIndex() { return PHASES.findIndex(p => p[0] === state.phase); }
function drawPanel(g) {
  g.fillStyle = '#8fa3b8'; g.font = F(600, 30); g.fillText('ICT Live Lab · Game 2 · Small office network', 56, 76);
  const p = state.phase; let y = 150, title = '', body = '';
  const totalMist = asm.total + state.cableMist + state.cfgMist, totalHints = asm.hints + state.cableHints + state.cfgHints;
  if (p === 'intro') { title = 'A working small-office network'; body = 'Internet → router → firewall → PoE switch → server, CCTV, Wi-Fi, printer, desks and door access. Look around: every device is labelled and the wall screen shows live status. Then take it apart and rebuild it.'; }
  else if (p === 'disassembling') { title = 'Taking it down…'; body = 'Cables are unplugged and the equipment goes to the staging table on your left. The UPS is on the floor in front of it.'; }
  else if (p === 'install' && !asm.currentSlot()) { title = 'All devices installed'; body = 'Next: connect the cables.'; }
  else if (p === 'install') { const cur = asm.currentSlot(); title = `Install ${slots.filter(s => s.filled).length + 1} of ${slots.length}`; body = `Mount the ${cur.name.charAt(0).toLowerCase() + cur.name.slice(1)}. Grab it from the staging table and place it where it belongs.`; }
  else if (p === 'cable' && !cableTask()) { title = 'All cables connected'; body = 'Next: configure the network.'; }
  else if (p === 'cable') { const t = cableTask(); title = `Cable ${state.links.length + 1} of ${tasks.length}`; body = t.name + ' Point at one port and click, then click the other end.'; }
  else if (p === 'config') { const q = QS[state.q]; title = `Setting ${state.q + 1} of ${QS.length} · ${q.key}`; g.fillStyle = '#eef2f6'; g.font = F(800, 50); g.fillText(title, 56, y); y += 50; g.fillStyle = '#c9d4de'; g.font = F(600, 30); y = wrapText(g, q.q, 56, y, 660, 38) - 6;
    q.order.forEach((oi, k) => { const yy = y + k * 72, hv = region('opt' + oi, 56, yy, 660, 62), fl = state.qFlash && state.qFlash.i === oi ? state.qFlash.c : null, hintC = state.qHint && oi === 0;
      g.fillStyle = fl === 'g' ? 'rgba(61,220,132,.35)' : fl === 'r' ? 'rgba(255,90,90,.35)' : hintC ? 'rgba(255,179,0,.22)' : hv ? 'rgba(95,200,255,.2)' : 'rgba(255,255,255,.06)'; rr(g, 56, yy, 660, 62, 14); g.fill();
      g.strokeStyle = fl === 'g' ? '#3ddc84' : fl === 'r' ? '#ff6b6b' : hintC ? '#ffc247' : hv ? '#5fc8ff' : 'rgba(255,255,255,.14)'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#eef2f6'; g.font = F(600, 25); g.fillText(q.o[oi], 76, yy + 40); });
    y += 4 * 72 + 4;
    if (state.msg) { g.font = F(600, 24); g.fillStyle = state.msgColor; wrapText(g, state.msg, 56, y + 10, 660, 30); }
    drawSide(g); return;
  }
  else if (p === 'ready') { title = 'Ready to go live'; body = 'Everything is installed, cabled and configured. Press Go live to power the network and run the tests.'; }
  else if (p === 'golive') { title = 'Going live…'; body = 'Watch the desks, the printer, the door and the status screen on the right-hand wall.'; }
  else if (p === 'done') { const stars = totalMist === 0 && totalHints === 0 ? 3 : totalMist <= 5 ? 2 : 1; title = 'The office is online'; body = `All 11 tests passed. Time ${fmtTime(state.tEnd - state.t0)} · ${totalMist} mistake${totalMist === 1 ? '' : 's'} · ${totalHints} hint${totalHints === 1 ? '' : 's'}. Rating: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`; }
  g.fillStyle = '#eef2f6'; g.font = F(800, 54); g.fillText(title, 56, y); y += 56;
  g.fillStyle = '#c9d4de'; g.font = F(400, 30); y = wrapText(g, body, 56, y, 660, 38) + 4;
  if (p === 'install' || p === 'cable') {
    const sm = p === 'install' ? asm.stepMistakes : state.cMist;
    g.fillStyle = '#9fb0c0'; g.font = F(600, 26); g.fillText(`Mistakes this step ${sm}   ·   Total ${totalMist}   ·   ${fmtTime(now() - state.t0)}`, 56, y + 10); y += 44;
  }
  if (state.msg) { g.font = F(600, 28); g.fillStyle = state.msgColor; y = wrapText(g, state.msg, 56, y + 12, 660, 34); }
  const hintText = p === 'install' && asm.hintShown ? asm.currentSlot()?.hint : p === 'cable' && state.cHint ? cableTask()?.hint : null;
  if (hintText) { g.fillStyle = 'rgba(255,179,0,.14)'; rr(g, 46, y, 680, 118, 18); g.fill(); g.fillStyle = '#ffc247'; g.font = F(800, 26); g.fillText('Hint', 66, y + 34); g.font = F(400, 25); g.fillStyle = '#ffe2a3'; wrapText(g, hintText, 66, y + 68, 640, 31); }
  if (p === 'golive' || p === 'done') { const x0 = 760; g.font = F(800, 30); g.fillStyle = '#eef2f6'; g.fillText('Go-live tests', x0, 76); TESTS.forEach((t, i) => { const yy = 124 + i * 44, ok = state.tests[i]; g.fillStyle = ok ? '#3ddc84' : '#3a434e'; g.beginPath(); g.arc(x0 + 12, yy - 9, 11, 0, 7); g.fill(); g.fillStyle = '#0b0f14'; g.font = F(800, 15); g.textAlign = 'center'; g.fillText(ok ? '✓' : '', x0 + 12, yy - 3); g.textAlign = 'left'; g.fillStyle = ok ? '#cfe9da' : '#7d8894'; g.font = F(400, 24); g.fillText(t, x0 + 34, yy); }); return; }
  drawSide(g);
}
function drawSide(g) {
  const x0 = 760, pi = phaseIndex(), intro = state.phase === 'intro' || state.phase === 'disassembling';
  g.font = F(800, 28); g.fillStyle = '#eef2f6'; g.fillText('Stages', x0, 76);
  PHASES.forEach(([id, t, n], i) => { const yy = 118 + i * 36, done = !intro && (pi > i || (state.phase === 'ready' && i < 3)), cur = pi === i; g.fillStyle = done ? '#3ddc84' : cur ? '#ffc247' : '#6c7783'; g.font = F(cur ? 800 : 600, 24); g.fillText(`${i + 1}  ${t}`, x0, yy); if (!intro && (cur || done)) { g.textAlign = 'right'; g.fillText(n(), 1220, yy); g.textAlign = 'left'; } });
  let items = [];
  if (state.phase === 'install') items = slots.map(s => [s.short, s.filled, s === asm.currentSlot()]);
  else if (state.phase === 'cable') { const cur = cableTask(); items = tasks.map(t => [t.short, state.links.some(l => l.task === t.id), t === cur]); }
  else if (state.phase === 'config') items = QS.map((q, i) => [state.cfg[q.key] ? q.plan : q.key, !!state.cfg[q.key], i === state.q]);
  else if (intro) items = [['LAN 192.168.10.0/24', false], ['Gateway (firewall) .1', false], ['Server · DHCP · DNS .10', false], ['Printer .20 · NVR .30', false], ['Cameras .31–.32 · door .40', false], ['DHCP pool .100–.200', false], ['Wi-Fi "Office" · WPA3', false]];
  items.forEach(([t, done, cur], i) => { const yy = 290 + i * (items.length > 11 ? 31 : 34); g.fillStyle = done ? '#3ddc84' : cur ? '#ffc247' : '#3a434e'; g.beginPath(); g.arc(x0 + 9, yy - 8, 8, 0, 7); g.fill(); g.fillStyle = cur ? '#ffe2a3' : done ? '#cfe9da' : intro ? '#a9b6c2' : '#8a96a2'; g.font = F(cur ? 800 : 400, items.length > 11 ? 20 : 22); let s = t; while (g.measureText(s).width > 450 && s.length > 4) s = s.slice(0, -2); if (s !== t) s += '…'; g.fillText(s, x0 + 26, yy); });
}
function refreshButtons() {
  if (!active) return;
  const p = state.phase;
  const hintOn = p === 'install' ? asm.hintOffered && !asm.hintShown : p === 'cable' ? state.cHintOffered && !state.cHint : p === 'config' ? state.qMist > 2 && !state.qHint : false;
  if (p === 'intro') setButtons([{ id: 'apart', label: 'Take it apart', primary: true }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'disassembling' || p === 'golive') setButtons([{ id: 'x', label: 'Please wait', enabled: false }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'install' || p === 'cable' || p === 'config') setButtons([{ id: 'hint', label: 'Show hint', enabled: hintOn, primary: hintOn }, { id: 'restart', label: 'Restart stage' }, { id: 'show', label: 'See it working' }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'ready') setButtons([{ id: 'live', label: 'Go live', primary: true }, { id: 'restart', label: 'Redo settings' }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'done') setButtons([{ id: 'again', label: 'Build again', primary: true }, { id: 'show', label: 'Reset view' }, { id: 'menu', label: 'Main menu' }]);
}

/* ---------------- phases ---------------- */
function connectAll() { clearCables(); for (const t of tasks) { const a = freeMatch(t.a); let b = t.id === 'fs' ? ports.get('sw.16') : freeMatch(t.b); if (a && b) connect(t, a, b, true); } }
function goLiveInstant() {
  QS.forEach(q => state.cfg[q.key] = true); allLiveFlags(true); state.tests = TESTS.map(() => true);
  setLive(true); setPowerFX(true); endpoints.forEach(e => screenSet(e, 'ok')); drawPrinterScreen('Ready');
  apRing(true); feedPlanes.forEach(f => f.visible = true); drawTV('live'); readerLed(0x3ddc84);
}
function apRing(on) { const ap = occ('ap'); if (ap) { const m = ap.obj.userData.ring; m.emissive.set(on ? 0x2aa8ff : 0); m.emissiveIntensity = on ? 2.5 : 1; } }
function readerLed(c) { const d = occ('door'); if (d) { d.obj.userData.led.emissive.set(c); d.obj.userData.led.emissiveIntensity = 2.5; } }
function startIntro() {
  state.run++; clearTimers(); state.phase = 'intro'; state.msg = ''; asm.active = false; endPending();
  asm.assembleAll(); connectAll(); goLiveInstant(); tour.visible = true; endpoints.forEach(e => e.label.visible = true);
  doorTarget = 0; refreshButtons(); redraw();
}
function resetCounters() { Object.assign(state, { cMist: 0, cHintOffered: false, cHint: false, cableMist: 0, cfgMist: 0, cfgHints: 0, cableHints: 0, qMist: 0, qHint: false, q: 0, cfg: {}, tests: [] }); }
function takeDown() {
  state.run++; clearTimers(); endPending(); tour.visible = false; resetCounters();
  clearCables(); setLive(false); setPowerFX(false); allLiveFlags(false); endpointsOff('off'); feedPlanes.forEach(f => f.visible = false); drawTV('off'); apRing(false); readerLed(0x000000);
}
function disassemble() {
  takeDown(); state.phase = 'disassembling';
  const d = asm.disassemble(.4, .28); const run = state.run;
  after(d, () => { if (state.run !== run) return; state.phase = 'install'; asm.active = true; state.t0 = now(); say('Start with the UPS: power protection goes in first, on the floor by the cabinet.'); refreshButtons(); });
  refreshButtons(); redraw();
}
function startCable() { state.phase = 'cable'; asm.active = false; state.cMist = 0; say('All devices are mounted. Now cable them up, starting with power.', COL.green); refreshButtons(); }
function startConfig() { state.phase = 'config'; endPending(); state.q = 0; state.qMist = 0; state.qHint = false; state.msg = ''; setLive(true); setPowerFX(true); endpointsOff('nonet'); drawTV('plan'); say('Cabling done and the cabinet is powered. Now configure the network. Pick the right setting each time.', COL.green); refreshButtons(); }
function answer(oi) {
  const q = QS[state.q]; if (!q || state.qFlash) return;
  if (oi === 0) {
    state.cfg[q.key] = true; state.qFlash = { i: oi, c: 'g' }; sfx.ok(); say(`Correct: ${q.plan}.`, COL.green); drawTV('plan');
    after(1.0, () => { state.qFlash = null; state.q++; state.qMist = 0; state.qHint = false; if (state.q >= QS.length) { state.phase = 'ready'; say('All settings saved. Press Go live.', COL.green); } else state.msg = ''; refreshButtons(); redraw(); });
  } else {
    state.qMist++; state.cfgMist++; state.qFlash = { i: oi, c: 'r' }; sfx.bad();
    say(q.why[oi] + (state.qMist > 2 && !state.qHint ? ' Stuck? Press Show hint.' : ''), COL.red);
    after(.7, () => { state.qFlash = null; redraw(); });
  }
  refreshButtons(); redraw();
}
function goLive() {
  state.phase = 'golive'; state.tests = []; allLiveFlags(false); drawTV('live'); const run = state.run;
  const step = (i, t, fn) => after(t, () => { if (state.run !== run) return; fn && fn(); state.tests[i] = true; sfx.click(); drawTV('live'); redraw(); });
  step(0, .6, () => { setPowerFX(true); setLive(true); });
  step(1, 1.6, () => { state.live.inet = state.live.ont = state.live.router = true; });
  step(2, 2.6, () => { state.live.fw = true; });
  step(3, 3.6, () => { state.live.sw = true; apRing(true); readerLed(0x2aa8ff); });
  step(4, 4.6, () => { state.live.server = state.live.nvr = true; });
  step(5, 5.8, () => { state.live.d1 = state.live.d3 = true; screenSet(endpoints[0], 'ok'); screenSet(endpoints[2], 'ok'); });
  step(6, 7.0, () => { state.live.ap = state.live.l2 = state.live.l4 = true; screenSet(endpoints[1], 'ok'); screenSet(endpoints[3], 'ok'); });
  step(7, 8.2, () => { endpoints.forEach(e => { e.extra = 'server.office.local → 192.168.10.10'; screenSet(e, 'ok'); }); });
  step(8, 9.4, () => { state.live.prn = true; drawPrinterScreen('Printing…'); const pr = occ('printer'); if (pr) { const pp = pr.obj.userData.paper; pp.visible = true; pp.position.z = -.05; pp.userData.anim = now(); } });
  step(9, 11.0, () => { state.live.c1 = state.live.c2 = true; feedPlanes.forEach(f => f.visible = true); drawPrinterScreen('Ready'); });
  step(10, 12.4, () => { state.live.door = true; readerLed(0x3ddc84); sfx.unlock(); doorTarget = 1.15; after(2.2, () => { doorTarget = 0; }); });
  after(14.6, () => { if (state.run !== run) return; endpoints.forEach(e => { e.extra = ''; }); state.phase = 'done'; state.tEnd = now(); state.msg = ''; sfx.win(); const tm = asm.total + state.cableMist + state.cfgMist, th = asm.hints + state.cableHints + state.cfgHints; record('office', { stars: tm === 0 && th === 0 ? 3 : tm <= 5 ? 2 : 1, time: Math.round(state.tEnd - state.t0), mistakes: tm, hints: th }); refreshButtons(); redraw(); });
  refreshButtons(); redraw();
}
function restartStage() {
  if (state.phase === 'install') { for (const h of hands) if (h.held) asm.dropHeld(h); asm.restart(); asm.active = true; say('Install restarted. Begin with the UPS.'); }
  else if (state.phase === 'cable') { clearCables(); endPending(); state.cMist = 0; state.cHint = false; state.cHintOffered = false; say('All cables removed. Start again with power.'); }
  else if (state.phase === 'config' || state.phase === 'ready') { state.phase = 'config'; state.cfg = {}; state.q = 0; state.qMist = 0; state.qHint = false; drawTV('plan'); say('Settings cleared. Start again with the WAN.'); }
  refreshButtons(); redraw();
}

/* ---------------- port picking ---------------- */
function endPending() { state.pending = null; state.pendingHand = null; lead.visible = false; pendRing.visible = false; }
function pickPort(ray) {
  if (state.phase !== 'cable') return null;
  let best = null, bs = 1, tmp = new V3();
  for (const p of ports.values()) {
    if (!portLive(p) || !p.obj.visible) continue;
    portWorld(p, tmp); const v = tmp.clone().sub(ray.origin), t = v.dot(ray.direction); if (t <= .05) continue;
    const d = v.addScaledVector(ray.direction, -t).length(), tol = .011 + .009 * t, s = d / tol;
    if (s < bs) { bs = s; best = { hover: { type: 'port', port: p }, dist: t }; }
  }
  return best;
}

/* ---------------- level interface ---------------- */
let lastPanel = 0, frame = 0;
export const officeLevel = {
  id: 'office', title: 'Office Network Lab', root, bounds: [-3.0, 3.2, -3.1, 2.4],
  showWorld(q = true) { quiet = q; root.visible = true; sun.position.set(1.5, 4.5, 2.5); sun.target.position.set(0, 0, -.8); scene.background.set(0x222429); startIntro(); tour.visible = !q; endpoints.forEach(e => e.label.visible = !q); root.traverse(o => { if (o.userData.jackLabel) o.visible = !q; }); },
  hideWorld() { quiet = false; state.run++; clearTimers(); root.visible = false; setPowerFX(false); }, state, asm, tasks, QS, ports, answer, tryConnect, goLive, startIntro, disassemble, cableTask, freeMatch, specMatch,
  enter() {
    active = true; quiet = false; root.visible = true; root.traverse(o => { if (o.userData.jackLabel) o.visible = true; });
    sun.position.set(1.5, 4.5, 2.5); sun.target.position.set(0, 0, -.8);
    scene.background.set(0x222429);
    setView(new V3(.15, 1.7, .75), new V3(-.3, 1.45, -1.8));
    placePanel(new V3(-.1, 1.98, -1.85), new V3(0, 1.5, 0));
    ui.draw = drawPanel; startIntro();
  },
  resume() { ui.draw = drawPanel; refreshButtons(); redraw(); },
  leave() { for (const h of hands) if (h.held) asm.dropHeld(h); state.run++; clearTimers(); endPending(); active = false; asm.active = false; root.visible = false; setPowerFX(false); },
  targets() { return asm.targets(); },
  pick(ray) { return pickPort(ray); },
  onPress(hand, h) {
    if (h.type === 'part') asm.grab(hand, h.part);
    else if (h.type === 'port') {
      const p = h.port;
      if (!state.pending) { state.pending = p; state.pendingHand = hand; sfx.pick(); haptic(hand, .3, 30); say(`Selected ${p.label}. Now click the other end.`, COL.info); }
      else if (state.pending === p) { endPending(); say('Cancelled.'); }
      else { const a = state.pending; endPending(); const ok = tryConnect(a, p); haptic(hand, ok ? .5 : 1, ok ? 60 : 220); }
    }
  },
  onRelease(hand) { asm.release(hand); },
  updateHeld(hand) { asm.updateHeld(hand); },
  dropHeld(hand) { asm.dropHeld(hand); },
  onRegion(id) { if (state.phase === 'config' && id.startsWith('opt')) answer(+id.slice(3)); },
  onButton(id) {
    if (id === 'apart' || id === 'again') disassemble();
    else if (id === 'show') startIntro();
    else if (id === 'restart') restartStage();
    else if (id === 'live') goLive();
    else if (id === 'hint') {
      if (state.phase === 'install') asm.showHint();
      else if (state.phase === 'cable') { state.cHint = true; state.cableHints++; say('The two pulsing rings show where this cable goes.', COL.amber); }
      else if (state.phase === 'config') { state.qHint = true; state.cfgHints++; say(QS[state.q].hint, COL.amber); }
      refreshButtons(); redraw();
    }
  },
  update(dt, t) {
    frame++;
    asm.updateFX(t, hands);
    // port hover / pending visuals
    const hv = hands.find(h => h.active && h.hover?.type === 'port');
    if (hv) { placeRing(hoverRing, hv.hover.port, 1.1); setLabel(tip, hv.hover.port.label + (hv.hover.port.used ? ' · in use' : '')); tip.position.copy(portWorld(hv.hover.port)).add(new V3(0, .06, 0)).addScaledVector(portNormal(hv.hover.port), .05); tip.visible = true; }
    else { hoverRing.visible = false; tip.visible = false; }
    if (state.pending) {
      placeRing(pendRing, state.pending, 1.25); const a = portWorld(state.pending), b = state.pendingHand.point.clone(); const len = a.distanceTo(b);
      if (len > .01) { lead.visible = true; lead.position.copy(a).lerp(b, .5); lead.scale.set(1, len, 1); lead.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize()); }
    }
    const hp = hintPorts(); hintRings.forEach((r, i) => { if (hp[i]) { placeRing(r, hp[i], 1.4 + .3 * Math.sin(t * 6)); r.material.opacity = .6 + .4 * Math.sin(t * 6); } else r.visible = false; });
    // cable flashes
    for (const m of [...cablesG.children]) { const f = m.userData.flash; if (!f) continue; const u = (t - f.t0) / 1.2; if (u >= 1) { m.userData.flash = null; m.material.emissive.set(0); if (f.kill) { cablesG.remove(m); m.geometry.dispose(); } } else { m.material.emissive.copy(f.color); m.material.emissiveIntensity = (1 - u) * 1.2; } }
    // port LEDs blink when the network is live
    const liveNet = state.tests[3] || state.phase === 'intro' || state.phase === 'done' || state.phase === 'config' || state.phase === 'ready';
    for (const p of ports.values()) { const on = liveNet && p.used && p.type !== 'power'; const blink = on && Math.sin(t * 9 + p.id.length * 3.1 + (p.id.charCodeAt(p.id.length - 1) || 0)) > -.3; p.led.emissive.set(on ? (blink ? 0x3ddc84 : 0x0d3a20) : portLedOff); p.led.emissiveIntensity = on ? 2 : 1; }
    // door + printer paper
    doorOpen += (doorTarget - doorOpen) * Math.min(1, dt * 3); doorPivot.rotation.y = doorOpen;
    const pr = occ('printer'); if (pr) { const pp = pr.obj.userData.paper; if (pp.userData.anim) { const u = Math.min(1, (t - pp.userData.anim) / 2.5); pp.position.z = -.05 + u * .2; if (u >= 1) pp.userData.anim = 0; } if (state.phase === 'disassembling' || state.phase === 'install') pp.visible = false; }
    // live CCTV feeds
    if (feedPlanes[0].visible && frame % 6 === 0) {
      const xr = renderer.xr.enabled, old = renderer.getRenderTarget(), uv = ui.group.visible; renderer.xr.enabled = false; ui.group.visible = false; tour.visible = false;
      feedPlanes.forEach(f => f.visible = false); feedCams.forEach((c, i) => { renderer.setRenderTarget(feedRT[i]); renderer.render(scene, c); }); feedPlanes.forEach(f => f.visible = true);
      renderer.setRenderTarget(old); renderer.xr.enabled = xr; ui.group.visible = uv; tour.visible = state.phase === 'intro' && !quiet;
    }
    if (t - lastPanel > 1) { lastPanel = t; if (state.phase === 'install' || state.phase === 'cable') redraw(); if (tvMode === 'live' && frame % 4 === 0) drawTV('live'); }
  },
};
