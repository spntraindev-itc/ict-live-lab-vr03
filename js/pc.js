// Level 1 — PC Build Lab: assemble a desktop computer, power it on, watch it boot.
import {
  THREE, V3, Q, RoundedBoxGeometry, scene, camera, sun, tex, std, B, C, add, rr, noise, brushed, wrapText, F, fmtTime, rnd,
  makeTable, makeFan, rgbMat, cable, braidMat, gold, chrome, black, labelSprite, register, sfx, setPowerFX, power,
  tween, after, ui, redraw, setButtons, placePanel, setView, hands, COL, now, makePad, setBase, record
} from './core.js';
import { INFO } from './info.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Assembly } from './assembly.js';

const S = 1.25;   // training model at 125% of real size
export const root = new THREE.Group(); root.visible = false; scene.add(root);

/* ---------------- textures ---------------- */
const floorTex = tex(1024, 1024, (g, W, H) => {
  const rows = 8, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 400;
    while (x < W) {
      const len = 300 + rnd() * 380, l = 34 + rnd() * 10;
      g.fillStyle = `hsl(28,${28 + rnd() * 10}%,${l}%)`; g.fillRect(x, r * rh, len, rh);
      for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(60,35,15,${.08 + rnd() * .12})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const yy = r * rh + rnd() * rh; g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + rnd() * 8 - 4, x + len * .6, yy + rnd() * 8 - 4, x + len, yy + rnd() * 6 - 3); g.stroke(); }
      g.fillStyle = 'rgba(20,12,6,.55)'; g.fillRect(x, r * rh, 2, rh); x += len;
    }
    g.fillStyle = 'rgba(20,12,6,.6)'; g.fillRect(0, r * rh, W, 2);
  }
  noise(g, W, H, 9000, .05);
}, [5, 5]);
export const oakTex = tex(1024, 512, (g, W, H) => {
  g.fillStyle = '#b48a5e'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${90 + rnd() * 40},${55 + rnd() * 25},${25},${.12 + rnd() * .2})`; g.lineWidth = .6 + rnd() * 2.2; g.beginPath(); const y = rnd() * H; g.moveTo(0, y); for (let x = 0; x <= W; x += 64) g.lineTo(x, y + Math.sin(x * .006 + i) * 6 + rnd() * 3); g.stroke(); }
  noise(g, W, H, 6000, .05);
});
export const matTex = tex(1024, 512, (g, W, H) => {
  g.fillStyle = '#4a6472'; g.fillRect(0, 0, W, H); noise(g, W, H, 14000, .06);
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5;
  for (let x = 32; x < W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 32; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = 'rgba(255,230,120,.85)'; g.font = F(800, 26); g.fillText('ESD-SAFE WORK AREA', 30, H - 26);
  g.beginPath(); g.arc(W - 60, H - 40, 18, 0, 7); g.fill();
});
const boardTex = tex(1024, 1280, (g, W, H) => {
  const X = x => (x + 0.122) / 0.244 * W, Y = y => (0.1525 - y) / 0.305 * H, L = v => v / 0.244 * W;
  g.fillStyle = '#15171a'; g.fillRect(0, 0, W, H); noise(g, W, H, 12000, .04);
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < 320; i++) {
    let x = rnd() * W, y = rnd() * H; g.strokeStyle = `rgba(72,80,92,${.3 + rnd() * .35})`; g.lineWidth = 1 + rnd() * 2.2;
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { const a = Math.floor(rnd() * 8) * Math.PI / 4, len = 20 + rnd() * 130; x += Math.cos(a) * len; y += Math.sin(a) * len; g.lineTo(x, y); } g.stroke();
  }
  g.strokeStyle = 'rgba(105,114,126,.6)'; g.lineWidth = 1.6;
  for (let i = 0; i < 30; i++) { const y0 = Y(0.105) + i * 8; g.beginPath(); g.moveTo(X(-0.01), y0); g.lineTo(X(0.012), y0); g.lineTo(X(0.022), y0 + 14); g.lineTo(X(0.03), y0 + 14); g.stroke(); }
  for (let i = 0; i < 16; i++) { const x0 = X(-0.08) + i * 10; g.beginPath(); g.moveTo(x0, Y(0.035)); g.lineTo(x0, Y(-0.0)); g.lineTo(x0 + 18, Y(-0.03)); g.lineTo(x0 + 18, Y(-0.04)); g.stroke(); }
  for (let i = 0; i < 26; i++) { const r = 14 + (i % 3) * 3; g.fillStyle = 'rgba(60,62,68,.9)'; g.fillRect(X(-0.105) + (i % 2) * 28, Y(0.12) + Math.floor(i / 2) * 30, r, r); }
  for (let i = 0; i < 160; i++) { const cx = X(-0.035) + (rnd() - .5) * L(0.09), cy = Y(0.065) + (rnd() - .5) * L(0.09); g.fillStyle = rnd() > .5 ? 'rgba(150,130,90,.9)' : 'rgba(40,40,44,.95)'; g.fillRect(cx, cy, 6 + rnd() * 6, 3 + rnd() * 3); }
  g.strokeStyle = 'rgba(235,235,235,.75)'; g.fillStyle = 'rgba(235,235,235,.9)'; g.lineWidth = 2.2;
  const rect = (x, y, w, h) => g.strokeRect(X(x - w / 2), Y(y + h / 2), L(w), L(h));
  const t = (s, x, y, px = 18, rot = 0) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.font = F(600, px); g.fillText(s, 0, 0); g.restore(); };
  rect(-0.035, 0.065, 0.05, 0.05); t('CPU1  LGA-TRAIN', -0.062, 0.094);
  ['DIMM_A1', 'DIMM_A2', 'DIMM_B1', 'DIMM_B2'].forEach((s, i) => t(s, 0.031 + i * 0.012, 0.145, 15, Math.PI / 2));
  rect(-0.045, -0.05, 0.092, 0.012); t('PCIEX16_1', -0.088, -0.037);
  rect(-0.075, -0.1, 0.028, 0.011); t('PCIEX1_1', -0.088, -0.088, 15);
  rect(-0.035, -0.015, 0.084, 0.024); t('M2_1  PCIe 4.0 x4', -0.07, 0.003, 16);
  t('ATX_PWR 24-PIN', 0.096, 0.072, 15, Math.PI / 2); t('CPU_PWR 8P', -0.116, 0.128, 15);
  t('SATA6G 1-4', 0.1, -0.096, 14, Math.PI / 2); t('CPU_FAN', 0.0, 0.142, 15); t('CHA_FAN1', 0.085, -0.15, 14); t('BAT', 0.0, -0.108, 15);
  t('PC BUILD LAB · TRAINING BOARD', -0.11, -0.135, 22); t('Rev 1.02  ATX', -0.11, -0.146, 15);
  [[-0.115, 0.145], [0, 0.145], [0.115, 0.145], [-0.115, 0.02], [0.115, -0.03], [-0.115, -0.14], [0, -0.14], [0.115, -0.14]].forEach(([x, y]) => {
    g.fillStyle = '#c9ced5'; g.beginPath(); g.arc(X(x), Y(y), 15, 0, 7); g.fill(); g.fillStyle = '#0b0c0e'; g.beginPath(); g.arc(X(x), Y(y), 8, 0, 7); g.fill();
  });
});
const cpuTex = tex(512, 512, (g, W, H) => {
  brushed(g, W, H, '#c7ccd2', .1);
  g.fillStyle = 'rgba(40,44,50,.85)'; g.font = F(800, 46); g.fillText('X-CORE 9', 60, 150);
  g.font = F(600, 30); g.fillText('8 cores · 16 threads', 60, 210); g.fillText('4.2 GHz · 65 W', 60, 255);
  g.font = F(400, 24); g.fillText('TRAINING CPU  SR-7XQ2', 60, 320); g.fillText('L2401B917  ·  MALAY', 60, 356);
  g.strokeStyle = 'rgba(40,44,50,.5)'; g.lineWidth = 6; g.strokeRect(20, 20, W - 40, H - 40);
});
const ramTex = tex(256, 1216, (g, W, H) => {
  g.fillStyle = '#25282e'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.02 + rnd() * .03})`; g.fillRect(0, i * 30, W, 2); }
  g.fillStyle = '#3a3f47'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 120 + k * 170); g.lineTo(W, 60 + k * 170); g.lineTo(W, 90 + k * 170); g.lineTo(0, 150 + k * 170); g.fill(); }
  g.save(); g.translate(W / 2 + 20, H / 2); g.rotate(-Math.PI / 2);
  g.fillStyle = '#eef2f6'; g.font = F(800, 70); g.textAlign = 'center'; g.fillText('DDR5 · 16 GB', 0, -10);
  g.font = F(600, 38); g.fillStyle = '#ff8a3d'; g.fillText('6000 MT/s  CL30', 0, 46); g.restore();
});
const ssdTex = tex(1024, 280, (g, W, H) => {
  g.fillStyle = '#111317'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#ff8a3d'; g.fillRect(0, 0, 18, H);
  g.fillStyle = '#eef2f6'; g.font = F(800, 64); g.fillText('NVMe SSD 1 TB', 70, 110);
  g.font = F(600, 34); g.fillStyle = '#aab6c2'; g.fillText('M.2 2280 · PCIe 4.0 x4 · 7000 MB/s', 70, 170);
  g.font = F(400, 26); g.fillText('S/N 50026B7686A1  ·  Do not remove label', 70, 225);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (rnd() > .45) { g.fillStyle = '#e8e8e8'; g.fillRect(860 + i * 14, 80 + j * 14, 13, 13); }
});
const psuTex = tex(1024, 960, (g, W, H) => {
  g.fillStyle = '#141518'; g.fillRect(0, 0, W, H); noise(g, W, H, 9000, .05);
  g.fillStyle = '#d6dbe1'; g.font = F(800, 110); g.fillText('750 W', 70, 220);
  g.font = F(600, 48); g.fillStyle = '#e1b84a'; g.fillText('80 PLUS GOLD', 74, 300);
  g.fillStyle = '#9aa6b2'; g.font = F(600, 40); g.fillText('Fully modular power supply', 74, 370);
  g.strokeStyle = '#4b525c'; g.lineWidth = 3; g.strokeRect(70, 450, W - 140, 380);
  const rows = [['DC output', '+3.3V', '+5V', '+12V', '-12V', '+5Vsb'], ['Max load', '20A', '20A', '62.5A', '0.3A', '3A']];
  g.font = F(400, 32); rows.forEach((r, i) => r.forEach((c, j) => { g.fillStyle = '#c3cbd4'; g.fillText(c, 95 + j * 150, 520 + i * 70); }));
  g.fillText('AC input 100–240 V~ 10A 50/60 Hz', 95, 720); g.fillText('Total output: 750 W max', 95, 785);
});
const grillTex = tex(512, 512, (g, W, H) => {
  g.fillStyle = '#141518'; g.fillRect(0, 0, W, H); g.strokeStyle = '#2f333a'; g.lineWidth = 10;
  for (let r = 40; r < 240; r += 32) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, 7); g.stroke(); }
  for (let a = 0; a < 8; a++) { g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(a * .785) * 240, H / 2 + Math.sin(a * .785) * 240); g.stroke(); }
});
const modTex = tex(512, 320, (g, W, H) => {
  g.fillStyle = '#141518'; g.fillRect(0, 0, W, H);
  const port = (x, y, n) => { for (let i = 0; i < n; i++) { g.fillStyle = '#050506'; g.fillRect(x + (i % (n / 2)) * 22, y + Math.floor(i / (n / 2)) * 22, 18, 18); } };
  port(30, 40, 24); port(330, 40, 8); port(330, 140, 8); port(30, 160, 12); port(30, 240, 6); port(330, 240, 8);
  g.fillStyle = '#9aa6b2'; g.font = F(600, 18); g.fillText('MB 24P', 30, 30); g.fillText('CPU 8P', 330, 30); g.fillText('PCIE', 330, 135); g.fillText('SATA / PERIF', 30, 152);
});
const hddTex = tex(1024, 700, (g, W, H) => {
  brushed(g, W, H, '#b9bec5', .08);
  g.fillStyle = '#f2f2ee'; rr(g, 60, 60, W - 120, H - 200, 14); g.fill();
  g.fillStyle = '#1d2b3a'; g.font = F(800, 72); g.fillText('2 TB SATA HDD', 100, 160);
  g.font = F(600, 36); g.fillStyle = '#3b4b5c'; g.fillText('3.5-inch · 7200 RPM · 256 MB cache · 6 Gb/s', 100, 220);
  g.font = F(400, 28); g.fillText('Handle with care. Do not drop.', 100, 280); g.fillText('S/N ZFL3K8QW   Firmware SC60', 100, 330);
  for (let i = 0; i < 70; i++) { g.fillStyle = '#111'; g.fillRect(100 + i * 9, 380, rnd() > .5 ? 4 : 2, 90); }
});
const gpuEdgeTex = tex(1024, 128, (g, W, H) => {
  g.fillStyle = '#1b1e23'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#2c3138'; for (let i = 0; i < 30; i++) g.fillRect(i * 36, 0, 2, H);
  g.fillStyle = '#eef2f6'; g.font = F(800, 54); g.fillText('GRAPHICS  12 GB', 60, 84);
  g.fillStyle = '#ff8a3d'; g.font = F(600, 40); g.fillText('GDDR6 · 192-bit', 560, 84);
});
const backplateTex = tex(1024, 448, (g, W, H) => {
  brushed(g, W, H, '#2a2e34', .07);
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3;
  for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 90, 0); g.lineTo(i * 90 + 160, H); g.stroke(); }
  g.fillStyle = 'rgba(238,242,246,.75)'; g.font = F(800, 52); g.fillText('PC BUILD LAB', 620, 260);
});
const finTex = tex(64, 512, (g, W, H) => { for (let x = 0; x < W; x += 4) { g.fillStyle = x % 8 ? '#9ea4ab' : '#3a3f45'; g.fillRect(x, 0, 4, H); } }, [8, 1]);
export const meshTex = tex(512, 512, (g, W, H) => {
  g.fillStyle = '#1e2024'; g.fillRect(0, 0, W, H); g.fillStyle = '#050607';
  for (let y = 0; y < H; y += 14) for (let x = (y / 14) % 2 ? 7 : 0; x < W; x += 14) { g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); }
}, [4, 4]);
const rearTex = tex(512, 560, (g, W, H) => {
  g.fillStyle = '#1b1d21'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#08090a'; g.fillRect(300, 60, 80, 190);
  for (let i = 0; i < 7; i++) g.fillRect(70 + i * 30, 300, 18, 140);
  g.beginPath(); g.arc(150, 140, 75, 0, 7); g.fill();
  for (let r = 18; r < 75; r += 14) { g.strokeStyle = '#1b1d21'; g.lineWidth = 4; g.beginPath(); g.arc(150, 140, r, 0, 7); g.stroke(); }
  g.fillStyle = '#08090a'; g.fillRect(60, 470, 190, 80);
});
const coolerTopTex = tex(256, 512, (g, W, H) => {
  brushed(g, W, H, '#2b2f35', .06);
  g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center';
  g.fillStyle = '#e8ecf0'; g.font = F(800, 48); g.fillText('TOWER-120', 0, 0);
  g.fillStyle = '#ff8a3d'; g.font = F(600, 26); g.fillText('4 heat pipes · 220 W TDP', 0, 44); g.restore();
});

/* ---------------- room ---------------- */
const floor = add(root, new THREE.PlaneGeometry(12, 12), std(0xffffff, .62, 0, { map: floorTex }), 0, 0, 0, -Math.PI / 2); floor.castShadow = false;
const wallMat = std(0xc4bfb5, .92);
[[0, 1.5, -3.2, 0], [-3.2, 1.5, 0, Math.PI / 2], [3.2, 1.5, 0, -Math.PI / 2], [0, 1.5, 3.2, Math.PI]].forEach(([x, y, z, ry]) => {
  const w = add(root, new THREE.PlaneGeometry(6.4, 3), wallMat, x, y, z, 0, ry); w.castShadow = false;
  const b = add(root, B(6.4, .09, .02), std(0xeeeae2, .6), 0, 0, 0); b.position.set(x, .045, z); b.rotation.y = ry; b.translateZ(.01);
});
add(root, new THREE.PlaneGeometry(6.4, 6.4), std(0xe9e6df, .95), 0, 3, 0, Math.PI / 2).castShadow = false;
for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(root, B(1.1, .02, .55), new THREE.MeshBasicMaterial({ color: 0xfff6e8 }), x * 1.1, 2.99, z * 1.1);
add(root, B(2.2, .9, .02), std(0x2d3138, .7), -0.6, 1.75, -3.18);
const posterTex = tex(1024, 640, (g, W, H) => {
  g.fillStyle = '#11151b'; g.fillRect(0, 0, W, H); g.fillStyle = '#3ddc84'; g.font = F(800, 70); g.fillText('Build order', 60, 110);
  g.fillStyle = '#dfe6ee'; g.font = F(600, 34);
  ['1 Power supply', '2 Motherboard', '3 CPU', '4–5 Memory', '6 CPU cooler', '7 M.2 SSD', '8 Graphics card', '9 Hard drive', '10–11 Power cables', '12 Side panel'].forEach((s, i) => g.fillText(s, 60 + (i > 4 ? 470 : 0), 200 + (i % 5) * 80));
});
add(root, new THREE.PlaneGeometry(1.2, .75), std(0xffffff, .8, 0, { map: posterTex }), 2.25, 1.6, -3.18);
makePad(root, 'Workbench', -.45, -.05, new V3(-1.05, .8, -.35));
makePad(root, 'PC close-up', .5, -.35, new V3(.95, 1.0, -1.15));
makePad(root, 'Start', .15, .55, new V3(0, 1.3, -1.6), [new V3(.05, 1.62, -1.55), new V3(0, 1.45, 0)]);
const fill = new THREE.PointLight(0xdde8ff, 1.2, 4, 1.6); fill.position.set(-0.6, 1.9, 0.3); root.add(fill);

/* ---------------- furniture ---------------- */
const desk = makeTable(1.6, .75, .74, std(0xffffff, .55, 0, { map: oakTex }));
desk.position.set(0.62, 0, -1.0); desk.rotation.y = -0.33; root.add(desk);
const bench = makeTable(1.5, .75, .76, std(0x9aa1a8, .6, .3));
bench.position.set(-1.05, 0, -0.35); bench.rotation.y = 1.13; root.add(bench);
add(bench, B(1.46, .003, .71), std(0xffffff, .85, 0, { map: matTex }), 0, .7615, 0).castShadow = false;
root.updateMatrixWorld(true);

/* ---------------- the case ---------------- */
const caseGroup = new THREE.Group(); caseGroup.scale.setScalar(S);
caseGroup.position.set(0.38, 0.74, -0.02); desk.add(caseGroup);
const steel = std(0x1b1d21, .45, .7), inner = std(0x17191c, .6, .55);
add(caseGroup, B(.42, .46, .006), inner, 0, .23, -.102);
add(caseGroup, B(.42, .006, .21), [steel, steel, std(0xffffff, .55, .5, { map: meshTex }), steel, steel, steel], 0, .457, 0);
add(caseGroup, B(.42, .006, .21), steel, 0, .003, 0);
const frontMesh = meshTex.clone(); frontMesh.needsUpdate = true; frontMesh.repeat.set(2, 4);
add(caseGroup, B(.012, .46, .21), [std(0xffffff, .55, .5, { map: frontMesh }), steel, steel, steel, steel, steel], .204, .23, 0);
add(caseGroup, B(.006, .46, .21), [steel, std(0xffffff, .6, .5, { map: rearTex }), steel, steel, steel, steel], -.207, .23, 0);
add(caseGroup, B(.42, .012, .006), steel, 0, .451, .102); add(caseGroup, B(.42, .012, .006), steel, 0, .009, .102);
add(caseGroup, B(.012, .46, .006), steel, .198, .23, .102); add(caseGroup, B(.012, .46, .006), steel, -.204, .23, .102);
for (const x of [-.17, .17]) for (const z of [-.08, .08]) add(caseGroup, C(.012, .012, 20), std(0x0c0c0d, .8), x, -.006, z);
add(caseGroup, B(.004, .44, .008), rgbMat(), .197, .23, .085);
const brass = std(0xc8a24a, .3, 1);
[[-0.115, 0.145], [0, 0.145], [0.115, 0.145], [-0.115, 0.02], [0.115, -0.03], [-0.115, -0.14], [0, -0.14], [0.115, -0.14]].forEach(([x, y]) => add(caseGroup, C(.0032, .007, 12), brass, -.045 + x, .27 + y, -.0955, Math.PI / 2));
for (const y of [.42, .3, .18]) add(caseGroup, B(.012, .045, .004), std(0x0a0a0a, .9), .095, y, -.097);
const rail = std(0x2b2e33, .5, .7);
for (const z of [-.06, .045]) add(caseGroup, B(.15, .004, .01), rail, .12, .031, z);
add(caseGroup, B(.004, .05, .12), rail, .2, .055, -.01);
const f1 = makeFan(.12); f1.rotation.y = Math.PI / 2; f1.position.set(.185, .325, 0); caseGroup.add(f1);
const f2 = makeFan(.12); f2.rotation.y = Math.PI / 2; f2.position.set(.185, .195, 0); caseGroup.add(f2);
const f3 = makeFan(.12, false); f3.rotation.y = -Math.PI / 2; f3.position.set(-.19, .36, 0); caseGroup.add(f3);
const powerBtn = add(caseGroup, C(.009, .004, 32), std(0x2a2d32, .3, .8), .165, .462, .04);
const powerRingMat = std(0x222222, .3, 0, { emissive: 0x000000 });
add(caseGroup, new THREE.TorusGeometry(.0105, .0012, 8, 32), powerRingMat, .165, .4625, .04, Math.PI / 2);
register(powerBtn, { type: 'power' });
add(caseGroup, C(.004, .003, 20), std(0x2a2d32, .3, .8), .165, .461, .01);
const caseCables = new THREE.Group(); caseGroup.add(caseCables);

/* ---------------- component builders ---------------- */
function buildPSU() {
  const g = new THREE.Group(), body = std(0x16171a, .55, .35);
  add(g, B(.15, .086, .14), [std(0xffffff, .6, .2, { map: modTex }), body, body, std(0xffffff, .5, .3, { map: grillTex }), std(0xffffff, .55, .3, { map: psuTex }), body]);
  add(g, B(.004, .028, .038), black, -.077, .018, -.035);
  add(g, B(.004, .012, .016), std(0x880000, .4), -.077, .018, .012);
  return g;
}
function buildBoard() {
  const g = new THREE.Group(), edge = std(0x0d0e10, .7);
  add(g, B(.244, .305, .0016), [edge, edge, edge, edge, new THREE.MeshStandardMaterial({ map: boardTex, roughness: .6, metalness: .2 }), edge]);
  const sx = -.035, sy = .065;
  add(g, B(.034, .034, .0016), std(0x8a6f3c, .35, .8), sx, sy, .0016);
  add(g, B(.045, .006, .004), chrome, sx, sy + .0195, .0028); add(g, B(.045, .006, .004), chrome, sx, sy - .0195, .0028);
  add(g, B(.006, .045, .004), chrome, sx + .0195, sy, .0028); add(g, B(.006, .045, .004), chrome, sx - .0195, sy, .0028);
  add(g, C(.0012, .05, 8), chrome, sx + .026, sy, .003);
  const hs = std(0x2b2f35, .32, .85), groove = std(0x111316, .6);
  add(g, B(.085, .022, .028), hs, sx, .112, .0148); add(g, B(.02, .072, .028), hs, -.087, .06, .0148);
  for (let i = 0; i < 5; i++) add(g, B(.086, .0012, .002), groove, sx, .104 + i * .004, .0288);
  add(g, B(.022, .15, .038), std(0x1d2024, .4, .65), -.111, .065, .0198);
  add(g, B(.0222, .15, .004), std(0xff8a3d, .4, .2, { emissive: 0x401800 }), -.111, .065, .0385);
  const slotMat = std(0x2b2e33, .6), slotAlt = std(0x40464e, .6), latch = std(0x9aa0a8, .5);
  [.035, .047, .059, .071].forEach((x, i) => { add(g, B(.0062, .133, .0072), i % 2 ? slotAlt : slotMat, x, .055, .0044); add(g, B(.0066, .006, .009), latch, x, .124, .0053); add(g, B(.0066, .006, .009), latch, x, -.014, .0053); });
  add(g, B(.0098, .052, .014), black, .112, .04, .0078);
  add(g, B(.019, .0085, .012), black, -.095, .14, .0068);
  add(g, B(.089, .0075, .011), std(0x16181b, .5), -.045, -.05, .0063);
  add(g, B(.091, .0088, .0094), chrome, -.045, -.05, .0055);
  add(g, B(.025, .0075, .011), std(0x16181b, .5), -.075, -.1, .0063);
  add(g, B(.004, .022, .004), black, -.077, -.015, .0028);
  add(g, C(.0025, .004, 12), brass, .005, -.015, .0028, Math.PI / 2);
  add(g, B(.05, .045, .012), std(0x2b2f35, .28, .9), .06, -.09, .0068);
  add(g, B(.03, .006, .0005), std(0xff8a3d, .4, .2, { emissive: 0x401800 }), .06, -.09, .013);
  for (let i = 0; i < 4; i++) add(g, B(.008, .0055, .009), black, .114, -.115 - i * .009, .0053);
  add(g, C(.01, .003, 24), chrome, .02, -.125, .0024, Math.PI / 2);
  const cap = std(0x1b1b1d, .3, .6);
  for (let i = 0; i < 9; i++) add(g, C(.0033, .008, 12), cap, -.07 + i * .0075, .029, .0048, Math.PI / 2);
  for (let i = 0; i < 6; i++) add(g, C(.0035, .009, 12), std(0xc9a43a, .3, .9), -.112 + (i % 2) * .01, -.11 - Math.floor(i / 2) * .011, .0053, Math.PI / 2);
  return g;
}
function buildCPU() {
  const g = new THREE.Group(), side = std(0xc8ccd2, .3, 1);
  add(g, B(.0375, .0375, .0012), std(0x2f6b3a, .55, .15), 0, 0, .0006);
  add(g, B(.03, .03, .003), [side, side, side, side, new THREE.MeshStandardMaterial({ map: cpuTex, roughness: .26, metalness: 1 }), side], 0, 0, .0027);
  add(g, new THREE.CircleGeometry(.0025, 3), gold, -.0165, -.0165, .00125, 0, 0, Math.PI / 4);
  return g;
}
function buildRAM() {
  const g = new THREE.Group();
  add(g, B(.0012, .133, .031), std(0x1e5b33, .55), 0, 0, .0155);
  add(g, B(.0014, .12, .004), gold, 0, 0, .002);
  const sp = std(0x2a2d33, .35, .85), lab = new THREE.MeshStandardMaterial({ map: ramTex, roughness: .4, metalness: .7 });
  add(g, B(.0016, .133, .028), [lab, sp, sp, sp, sp, sp], .0016, 0, .019);
  add(g, B(.0016, .133, .028), [sp, lab, sp, sp, sp, sp], -.0016, 0, .019);
  add(g, B(.0046, .133, .005), rgbMat(), 0, 0, .0355);
  return g;
}
function buildCooler() {
  const g = new THREE.Group();
  add(g, B(.04, .04, .008), std(0xd0d4d9, .22, 1), 0, 0, .004);
  add(g, B(.078, .012, .004), std(0x24262a, .4, .8), 0, 0, .0095);
  const cu = std(0xc87533, .26, 1);
  for (const dx of [-.012, -.004, .004, .012]) add(g, C(.003, .152, 14), cu, dx, 0, .083, Math.PI / 2);
  const fins = []; for (let i = 0; i < 55; i++) { const f = B(.05, .125, .0004); f.translate(0, 0, .035 + i * .0022); fins.push(f); }
  add(g, mergeGeometries(fins), std(0xd9dde2, .3, 1));
  const capM = std(0x1a1c1f, .4, .6);
  add(g, B(.052, .127, .004), [capM, capM, capM, capM, new THREE.MeshStandardMaterial({ map: coolerTopTex, roughness: .4, metalness: .6 }), capM], 0, 0, .157);
  const fan = makeFan(.12); fan.rotation.y = Math.PI / 2; fan.position.set(.0375, 0, .095); g.add(fan);
  return g;
}
function buildM2() {
  const g = new THREE.Group();
  add(g, B(.08, .022, .0008), std(0x1a3d2a, .55), 0, 0, .0004);
  add(g, B(.006, .02, .00085), gold, -.037, 0, .0004);
  add(g, B(.066, .02, .0014), [black, black, black, black, new THREE.MeshStandardMaterial({ map: ssdTex, roughness: .5 }), black], .004, 0, .0015);
  return g;
}
function buildGPU() {
  const g = new THREE.Group(), L = .27, cx = .05, H = .117, cz = .0665;
  add(g, B(L, .0016, H), std(0x1a1d20, .6), cx, 0, cz);
  add(g, B(.085, .0017, .009), gold, 0, 0, .0045);
  const bpM = std(0x2a2e34, .35, .8);
  add(g, B(L, .003, H), [bpM, bpM, new THREE.MeshStandardMaterial({ map: backplateTex, roughness: .35, metalness: .8 }), bpM, bpM, bpM], cx, .0025, cz);
  add(g, B(L - .012, .024, H - .008), std(0xffffff, .4, .8, { map: finTex }), cx, -.014, cz);
  const sh = new THREE.Shape(); sh.moveTo(-L / 2, -H / 2); sh.lineTo(L / 2, -H / 2); sh.lineTo(L / 2, H / 2); sh.lineTo(-L / 2, H / 2); sh.closePath();
  for (const dx of [-.09, 0, .09]) { const h = new THREE.Path(); h.absarc(dx, 0, .042, 0, Math.PI * 2, true); sh.holes.push(h); }
  add(g, new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelThickness: .001, bevelSize: .001, bevelSegments: 2 }), std(0x1c1f24, .38, .45), cx, -.03, cz, Math.PI / 2);
  for (const dx of [-.09, 0, .09]) { const f = makeFan(.08, false); f.rotation.x = Math.PI / 2; f.position.set(cx + dx, -.03, cz); g.add(f); }
  const edgeM = std(0x1c1f24, .38, .45);
  add(g, B(L, .03, .004), [edgeM, edgeM, edgeM, edgeM, new THREE.MeshStandardMaterial({ map: gpuEdgeTex, roughness: .4, metalness: .4 }), edgeM], cx, -.018, cz + H / 2 + .002);
  add(g, B(L, .03, .004), edgeM, cx, -.018, cz - H / 2 + .004);
  add(g, B(.14, .004, .003), rgbMat(), cx - .02, -.033, cz + H / 2 + .0035);
  add(g, B(.002, .02, .12), chrome, -.087, -.008, .068);
  for (let i = 0; i < 4; i++) add(g, B(.003, .008, .014), black, -.089, -.006, .025 + i * .024);
  add(g, B(.022, .008, .009), black, .13, -.005, .1295);
  return g;
}
function buildHDD() {
  const g = new THREE.Group(), al = std(0xb9bec5, .32, .9);
  add(g, B(.147, .026, .101), [al, al, new THREE.MeshStandardMaterial({ map: hddTex, roughness: .4, metalness: .6 }), std(0x1f4a35, .6), al, al]);
  add(g, B(.003, .006, .016), black, -.0745, -.006, -.03); add(g, B(.003, .006, .024), black, -.0745, -.006, .0);
  return g;
}
function buildPlug(w, h, r) {
  const g = new THREE.Group();
  add(g, B(w, h, .02), std(0x111214, .5, .1), 0, 0, .01);
  add(g, B(w * .4, .004, .006), std(0x111214, .5, .1), 0, h / 2 + .002, .012);
  const tail = cable([[0, 0, .019], [0, 0, .04], [.004, -.004, .065]], r, braidMat); g.add(tail);
  g.tail = tail; return g;
}
function buildPanel() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1f262e, roughness: .04, metalness: 0, transparent: true, opacity: .26, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 2, depthWrite: false });
  const gm = add(g, B(.41, .45, .004), glass); gm.castShadow = false; gm.renderOrder = 2;
  const fr = std(0x0b0c0d, .5, .4);
  add(g, B(.415, .012, .0045), fr, 0, .2215, 0); add(g, B(.415, .012, .0045), fr, 0, -.2215, 0);
  add(g, B(.012, .455, .0045), fr, .2015, 0, 0); add(g, B(.012, .455, .0045), fr, -.2015, 0, 0);
  for (const x of [-.19, .19]) for (const y of [-.21, .21]) add(g, C(.006, .006, 18), chrome, x, y, .004, Math.PI / 2);
  return g;
}

/* ---------------- slots ---------------- */
const bp = (x, y, z) => new V3(-.045 + x, .27 + y, -.088 + z);
const R = Math.PI / 2;
const slots = [
  { id: 'psu', kind: 'psu', name: 'Power supply (PSU)', short: 'Power supply', pos: new V3(-.12, .0495, -.01), build: buildPSU, bench: [-.2, -.18, 0, 0, 0], label: [-.33, .06, .17], hint: 'The PSU sits flat in the bottom-rear corner of the case, with its fan facing down and its label facing you.', post: 'Power supply: 750 W, rails stable' },
  { id: 'board', kind: 'board', name: 'Motherboard', short: 'Motherboard', pos: bp(0, 0, 0), build: buildBoard, bench: [-.52, -.08, -R, 0, 0], label: [.33, .25, .17], hint: 'Line the motherboard up with the brass standoffs on the back wall, with the orange I/O cover toward the rear of the case.', post: 'Motherboard: PC Build Lab ATX training board' },
  { id: 'cpu', kind: 'cpu', name: 'Processor (CPU)', short: 'Processor', pos: bp(-.035, .065, .0028), build: buildCPU, bench: [-.62, .25, -R, 0, 0], label: [-.33, .32, .17], hint: 'The CPU drops into the square socket near the top of the board. Match the gold triangle on the chip to the corner mark.', post: 'CPU: X-Core 9, 8 cores @ 4.2 GHz' },
  { id: 'ramA', kind: 'ram', name: 'Memory stick (RAM) #1', short: 'Memory #1', pos: bp(.047, .055, .003), build: buildRAM, bench: [-.24, .23, 0, 0, R], label: [.33, .45, .17], hint: 'Memory goes in the long slots to the right of the CPU. Use slot A2, the second slot from the CPU.', post: 'Memory: slot A2, 16 GB DDR5' },
  { id: 'ramB', kind: 'ram', name: 'Memory stick (RAM) #2', short: 'Memory #2', pos: bp(.071, .055, .003), build: buildRAM, bench: [-.24, .3, 0, 0, R], label: [.33, .39, .17], hint: 'The second stick goes in slot B2, the slot furthest from the CPU, so the pair runs in dual channel.', post: 'Memory: slot B2, 16 GB DDR5 (dual channel)' },
  { id: 'cooler', kind: 'cooler', name: 'CPU cooler', short: 'CPU cooler', pos: bp(-.035, .065, .007), build: buildCooler, bench: [.06, .12, -R, 0, 0], label: [-.33, .39, .17], hint: 'The cooler sits directly on top of the CPU, with its fan facing the front of the case.', post: 'CPU fan: 1250 RPM, CPU 38 °C' },
  { id: 'm2', kind: 'm2', name: 'M.2 NVMe SSD', short: 'M.2 SSD', pos: bp(-.035, -.015, .0032), build: buildM2, bench: [-.44, .26, -R, 0, 0], label: [-.33, .25, .17], hint: 'The M.2 slot is the small horizontal connector between the CPU socket and the long graphics card slot.', post: 'Boot drive: NVMe SSD 1 TB' },
  { id: 'gpu', kind: 'gpu', name: 'Graphics card (GPU)', short: 'Graphics card', pos: bp(-.045, -.05, .0068), build: buildGPU, bench: [.1, -.2, 0, 0, 0], label: [-.33, .18, .17], hint: 'The graphics card goes in the long steel-reinforced PCIe x16 slot under the M.2 slot, fans facing down.', post: 'Graphics: 12 GB GDDR6 on PCIe x16' },
  { id: 'hdd', kind: 'hdd', name: 'Hard drive (HDD)', short: 'Hard drive', pos: new V3(.12, .046, -.01), build: buildHDD, bench: [-.2, .08, 0, 0, 0], label: [.33, .06, .17], hint: 'The 3.5-inch hard drive rests on the rails of the drive cage at the front-bottom of the case.', post: 'Storage: SATA HDD 2 TB on port 1' },
  { id: 'p24', kind: 'p24', name: '24-pin motherboard power cable', short: '24-pin power', pos: bp(.112, .04, .0148), build: () => buildPlug(.0105, .052, .008), bench: [.34, .24, 0, R, 0], label: [.33, .32, .17], hint: 'The wide 24-pin plug goes into the tall connector on the right edge of the motherboard.', post: 'Board power: 24-pin connected' },
  { id: 'p8', kind: 'p8', name: '8-pin CPU power cable', short: '8-pin CPU power', pos: bp(-.095, .14, .0128), build: () => buildPlug(.0195, .009, .0045), bench: [.5, .24, 0, R, 0], label: [-.33, .46, .17], hint: 'The 8-pin CPU power plug goes into the small connector in the top-left corner of the motherboard.', post: 'CPU power: 8-pin connected' },
  { id: 'panel', kind: 'panel', name: 'Glass side panel', short: 'Side panel', pos: new V3(0, .23, .107), build: buildPanel, bench: [.5, -.31, 0, 0, 0], label: [.33, .14, .17], hint: 'Close the case: the glass side panel covers the open side of the case that faces you.', post: 'Chassis: side panel closed, airflow OK' },
];
const sataRed = std(0xb5121b, .5, .1), flat = std(0x101113, .6, .1);
slots.find(s => s.id === 'p24').reveal = [cable([[.067, .31, -.053], [.07, .31, -.02], [.11, .25, .03], [.11, .15, .04], [.03, .1, .05], [-.044, .06, .035]], .0075, braidMat)];
slots.find(s => s.id === 'p8').reveal = [cable([[-.14, .41, -.059], [-.14, .43, -.03], [-.17, .42, .075], [-.17, .25, .08], [-.14, .12, .075], [-.06, .075, .06], [-.044, .065, .045]], .0045, braidMat)];
slots.find(s => s.id === 'hdd').reveal = [cable([[.046, .05, -.035], [.035, .08, -.06], [.055, .12, -.075], [.069, .135, -.078]], .0025, sataRed), cable([[.046, .04, .012], [0, .036, .03], [-.044, .04, .02]], .003, flat)];
slots.find(s => s.id === 'gpu').reveal = [cable([[.04, .215, .047], [.04, .23, .07], [.115, .2, .066], [.115, .12, .066], [.02, .1, .066], [-.044, .07, .05]], .005, braidMat)];
slots.forEach(s => (s.reveal || []).forEach(m => { m.visible = false; caseCables.add(m); }));
slots.forEach(s => s.info = INFO[s.kind]);

/* ---------------- state ---------------- */
const state = { phase: 'intro', t0: 0, tEnd: 0, msg: '', msgColor: COL.mute, boot: 0, beeped: false, screenOffAt: 0 };
function say(msg, color = COL.mute) { state.msg = msg; state.msgColor = color; if (active) redraw(); }
let active = false;
const asm = new Assembly({
  root, container: caseGroup, S, slots, camera, labelW: .16,
  frames: { bench: { group: bench, top: 0.763 } },
  say, onChange: () => { refreshButtons(); redraw(); },
  onComplete: () => { state.phase = 'power'; asm.active = false; },
});
asm.build();

/* ---------------- monitor, keyboard, mouse ---------------- */
const SW = 1280, SH = 720;
const screenTex = tex(SW, SH, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH); });
const scr = screenTex.userData.ctx;
const monitor = new THREE.Group(); monitor.position.set(-.38, .74, -.18); desk.add(monitor);
const alu = std(0x8d939b, .35, .9);
add(monitor, new RoundedBoxGeometry(.625, .37, .022, 2, .004), std(0x0d0e10, .45, .3), 0, .33, 0);
add(monitor, B(.3, .2, .035), std(0x15161a, .5, .3), 0, .32, -.024);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(.606, .341), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
screen.position.set(0, .335, .0115); monitor.add(screen);
add(monitor, B(.05, .23, .02), alu, 0, .135, -.05); add(monitor, new RoundedBoxGeometry(.24, .012, .18, 2, .004), alu, 0, .006, -.04);
const monLedMat = std(0x111111, .3, 0, { emissive: 0x000000 });
add(monitor, new THREE.SphereGeometry(.0025, 10, 10), monLedMat, .29, .152, .012);
const kb = new THREE.Group(); kb.position.set(-.36, .74, .17); desk.add(kb);
add(kb, new RoundedBoxGeometry(.44, .016, .14, 2, .004), std(0x1a1b1e, .5, .4), 0, .008, 0);
const keys = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 18; c++) { if (r === 5 && c > 3 && c < 11 && c !== 4) continue; const w = r === 5 && c === 4 ? .124 : .0175; const k = new THREE.BoxGeometry(w, .008, .0175); k.translate(-.2 + c * .0205 + (r === 5 && c === 4 ? .053 : 0), .02, -.055 + r * .021); keys.push(k); }
add(kb, mergeGeometries(keys), std(0x2a2c31, .55, .1));
const mouse = add(desk, new THREE.SphereGeometry(.03, 24, 16), std(0x1d1e21, .35, .2), -.02, .755, .18); mouse.scale.set(1, .55, 1.6);
add(desk, new RoundedBoxGeometry(.26, .003, .21, 2, .001), std(0x24272c, .9), -.02, .7415, .17).castShadow = false;
add(desk, C(.045, .1, 24, .04), std(0x7f5a3a, .8), -.72, .79, -.2);
const plant = new THREE.Group(); plant.position.set(-.72, .84, -.2); desk.add(plant);
for (let i = 0; i < 9; i++) { const l = add(plant, new THREE.SphereGeometry(.045, 10, 8), std(0x3f7d3a, .7), 0, .02, 0); l.scale.set(.35, 1.2, .12); l.rotation.set(rnd() - .5, i * .7, rnd() * .8 - .4); l.translateY(.04); }

/* ---------------- callouts for the tour ---------------- */
const callouts = new THREE.Group(); caseGroup.add(callouts);
for (const s of slots) {
  const lp = new V3(...s.label); const sp = labelSprite(s.short, .16, s.info); sp.position.copy(lp); sp.scale.set(.19 / S, .038 / S, 1); setBase(sp); callouts.add(sp);
  const anchor = s.zone.position.clone();
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([anchor, new V3(lp.x * .82, lp.y, lp.z * .9), lp]), new THREE.LineBasicMaterial({ color: 0xdfe8f0, transparent: true, opacity: .7, depthTest: false })); ln.renderOrder = 9; callouts.add(ln);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.0035, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3ddc84, depthTest: false })); dot.position.copy(anchor); dot.renderOrder = 9; callouts.add(dot);
}

/* ---------------- panel ---------------- */
function drawPanel(g) {
  const cur = asm.currentSlot();
  g.fillStyle = '#8fa3b8'; g.font = F(600, 30); g.fillText('ICT Live Lab · Game 1 · Desktop PC', 56, 76);
  let y = 150, title = '', body = '';
  if (state.phase === 'intro') { title = 'A complete, working PC'; body = 'Study it first: every label shows where a part lives. When you are ready, take it apart and rebuild it in the right order. Correct parts glow green, wrong ones glow red.'; }
  else if (state.phase === 'disassembling') { title = 'Taking it apart…'; body = 'Watch where each part comes from. Everything is being laid out on the workbench to your left.'; }
  else if (state.phase === 'build' && !cur) { title = 'All parts installed'; }
  else if (state.phase === 'build') { title = `Step ${cur.index + 1} of ${slots.length}`; body = `Install the ${cur.name.charAt(0).toLowerCase() + cur.name.slice(1)}. Grab it from the workbench and place it in the case.`; }
  else if (state.phase === 'power') { title = 'Ready to power on'; body = 'Every part is installed. Press the round power button on top of the case.'; }
  else if (state.phase === 'booting') { title = 'Powering on…'; body = 'Watch the monitor: the PC checks every component before Windows starts.'; }
  else if (state.phase === 'done') { const stars = asm.total === 0 && asm.hints === 0 ? 3 : asm.total <= 3 ? 2 : 1; title = 'Build complete'; body = `Windows started correctly and every component passed its check. Time ${fmtTime(state.tEnd - state.t0)} · ${asm.total} mistake${asm.total === 1 ? '' : 's'} · ${asm.hints} hint${asm.hints === 1 ? '' : 's'}. Rating: ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`; }
  g.fillStyle = '#eef2f6'; g.font = F(800, 58); g.fillText(title, 56, y); y += 62;
  g.fillStyle = '#c9d4de'; g.font = F(400, 32); y = wrapText(g, body, 56, y, 644, 42) + 6;
  if (state.phase === 'build' || state.phase === 'power') {
    const done = slots.filter(s => s.filled).length;
    g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, 56, y, 644, 16, 8); g.fill();
    g.fillStyle = '#3ddc84'; rr(g, 56, y, Math.max(16, 644 * done / slots.length), 16, 8); g.fill(); y += 56;
    g.fillStyle = '#9fb0c0'; g.font = F(600, 28);
    g.fillText(`Mistakes this step ${asm.stepMistakes}   ·   Total ${asm.total}   ·   ${fmtTime(now() - state.t0)}`, 56, y); y += 34;
  }
  if (state.msg) { g.font = F(600, 30); g.fillStyle = state.msgColor; y = wrapText(g, state.msg, 56, y + 18, 644, 38); }
  if (asm.hintShown && cur && state.phase === 'build') { g.fillStyle = 'rgba(255,179,0,.14)'; const hy = y + 4; rr(g, 46, hy, 664, 128, 18); g.fill(); g.fillStyle = '#ffc247'; g.font = F(800, 28); g.fillText('Hint', 66, hy + 38); g.font = F(400, 27); g.fillStyle = '#ffe2a3'; wrapText(g, cur.hint, 66, hy + 74, 624, 34); }
  const x0 = 760; g.font = F(800, 30); g.fillStyle = '#eef2f6'; g.fillText('Build checklist', x0, 76);
  const intro = state.phase === 'intro' || state.phase === 'disassembling';
  slots.forEach((s, i) => {
    const yy = 124 + i * 41, isCur = cur === s && state.phase === 'build', done = s.filled && !intro;
    g.fillStyle = done ? '#3ddc84' : isCur ? '#ffc247' : '#56616d'; g.beginPath(); g.arc(x0 + 12, yy - 10, 11, 0, 7); g.fill();
    g.fillStyle = '#0b0f14'; g.font = F(800, 16); g.textAlign = 'center'; g.fillText(done ? '✓' : String(i + 1), x0 + 12, yy - 4); g.textAlign = 'left';
    g.fillStyle = isCur ? '#ffe2a3' : done ? '#cfe9da' : '#a9b6c2'; g.font = F(isCur ? 800 : 400, 27); g.fillText(s.short, x0 + 36, yy);
  });
}
function refreshButtons() {
  if (!active) return;
  const p = state.phase;
  if (p === 'intro') setButtons([{ id: 'apart', label: 'Take it apart', primary: true }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'disassembling' || p === 'booting') setButtons([{ id: 'x', label: 'Please wait', enabled: false }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'build') setButtons([{ id: 'hint', label: asm.hintShown ? 'Hint shown' : 'Show hint', enabled: asm.hintOffered && !asm.hintShown, primary: asm.hintOffered && !asm.hintShown }, { id: 'restart', label: 'Restart' }, { id: 'show', label: 'See finished PC' }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'power') setButtons([{ id: 'restart', label: 'Restart' }, { id: 'menu', label: 'Main menu' }]);
  else if (p === 'done') setButtons([{ id: 'again', label: 'Build again', primary: true }, { id: 'show', label: 'Reset view' }, { id: 'menu', label: 'Main menu' }]);
}

/* ---------------- monitor screens ---------------- */
let screenMode = 'off';
function drawWallpaper(g) {
  const gr = g.createLinearGradient(0, 0, SW, SH); gr.addColorStop(0, '#0a1e46'); gr.addColorStop(.55, '#0f4c8a'); gr.addColorStop(1, '#0b2a5e'); g.fillStyle = gr; g.fillRect(0, 0, SW, SH);
  for (let i = 0; i < 5; i++) { const rg = g.createRadialGradient(780 + i * 40, 330 - i * 10, 10, 780 + i * 40, 330, 330 - i * 40); rg.addColorStop(0, `rgba(120,200,255,${.28 - i * .04})`); rg.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = rg; g.beginPath(); g.ellipse(760, 360, 420 - i * 50, 190 - i * 20, -.5 + i * .2, 0, 7); g.fill(); }
}
export function drawDesktop(g, W, H, title, lines, ok = true) {
  const sx = W / SW; g.save(); g.scale(sx, sx);
  drawWallpaper(g);
  g.fillStyle = 'rgba(28,32,40,.86)'; g.fillRect(0, SH - 58, SW, 58);
  ['#4aa3ff', '#ffc247', '#3ddc84', '#ff6b6b', '#b88cff', '#5fd3e0'].forEach((c, i) => { g.fillStyle = c; rr(g, SW / 2 - 170 + i * 58, SH - 47, 36, 36, 9); g.fill(); });
  g.fillStyle = '#eef2f6'; g.font = F(600, 20); g.textAlign = 'right'; const d = new Date(); g.fillText(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), SW - 24, SH - 33); g.fillText(d.toLocaleDateString(), SW - 24, SH - 10); g.textAlign = 'left';
  ['This PC', 'Recycle Bin', 'Documents'].forEach((s, i) => { g.fillStyle = 'rgba(255,255,255,.85)'; rr(g, 34, 30 + i * 100, 50, 46, 8); g.fill(); g.fillStyle = '#eef2f6'; g.font = F(400, 16); g.textAlign = 'center'; g.fillText(s, 59, 96 + i * 100); g.textAlign = 'left'; });
  if (title) {
    const wx = 330, wy = 150, ww = 620, wh = 110 + lines.length * 44 + 20;
    g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, wx + 8, wy + 12, ww, wh, 16); g.fill();
    g.fillStyle = '#f4f6f9'; rr(g, wx, wy, ww, wh, 16); g.fill();
    g.fillStyle = '#1b2430'; g.font = F(800, 32); g.fillText(title, wx + 34, wy + 60);
    lines.forEach((s, i) => { g.fillStyle = ok ? '#18a85a' : '#d33b3b'; g.font = F(800, 26); g.fillText(ok ? '✓' : '✕', wx + 36, wy + 112 + i * 44); g.fillStyle = '#3d4a58'; g.font = F(400, 24); g.fillText(s, wx + 72, wy + 112 + i * 44); });
  }
  g.restore();
}
function drawScreen(mode, k = 0) {
  screenMode = mode; const g = scr; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#000'; g.fillRect(0, 0, SW, SH);
  if (mode === 'nosignal') { g.fillStyle = '#1b1f26'; rr(g, SW / 2 - 200, SH / 2 - 50, 400, 100, 14); g.fill(); g.fillStyle = '#c9d4de'; g.font = F(600, 34); g.textAlign = 'center'; g.fillText('No signal', SW / 2, SH / 2 + 12); }
  if (mode === 'post') {
    g.fillStyle = '#05070a'; g.fillRect(0, 0, SW, SH);
    g.fillStyle = '#eef2f6'; g.font = F(800, 38); g.fillText('ICT LIVE LAB  UEFI  v2.14', 60, 80);
    g.fillStyle = '#9fb0c0'; g.font = F(400, 26); g.fillText('Power-on self-test', 60, 120);
    const n = Math.min(slots.length, Math.floor(k / .3));
    g.font = '26px "Courier New", monospace';
    for (let i = 0; i < n; i++) { const yy = 180 + i * 38; g.fillStyle = '#c9d4de'; g.fillText(slots[i].post, 60, yy); g.fillStyle = '#3ddc84'; g.fillText('[ OK ]', SW - 190, yy); }
    if (n >= slots.length) { g.fillStyle = '#3ddc84'; g.font = F(800, 30); g.fillText('All 12 components passed.  Booting from NVMe SSD…', 60, SH - 40); }
  }
  if (mode === 'boot') {
    for (let i = 0; i < 6; i++) { const a = k * 5 - i * .38; g.fillStyle = `rgba(255,255,255,${1 - i * .15})`; g.beginPath(); g.arc(SW / 2 + Math.cos(a) * 34, 420 + Math.sin(a) * 34, 5.5, 0, 7); g.fill(); }
    g.fillStyle = '#eef2f6'; g.font = F(400, 32); g.textAlign = 'center'; g.fillText('Starting Windows', SW / 2, 540);
  }
  if (mode === 'desktop') drawDesktop(g, SW, SH, 'This PC is fully assembled', ['12 components installed and working', 'Look at the labels to see where each part lives']);
  if (mode === 'success') drawDesktop(g, SW, SH, 'System check passed', ['Processor, memory and storage detected', 'Graphics card and display working', 'Fans spinning, temperatures normal', 'Windows started correctly']);
  screenTex.needsUpdate = true;
}
function setPower(on) {
  setPowerFX(on);
  powerRingMat.emissive.set(on ? 0x2aa8ff : 0x000000); powerRingMat.emissiveIntensity = on ? 2.5 : 0;
  monLedMat.emissive.set(on ? 0x2aa8ff : 0xff8a00); monLedMat.emissiveIntensity = on ? 1.6 : .6;
}

/* ---------------- phases ---------------- */
function startIntro() {
  state.phase = 'intro'; state.msg = ''; asm.active = false;
  asm.assembleAll(); callouts.visible = true; setPower(true); drawScreen('desktop'); refreshButtons(); redraw();
}
function disassemble() {
  state.phase = 'disassembling'; callouts.visible = false; setPower(false); drawScreen('nosignal'); state.screenOffAt = now() + 2.5;
  tween(caseGroup, { quat: new THREE.Quaternion(), dur: .6 });
  const d = asm.disassemble();
  after(d, () => { if (state.phase !== 'disassembling') return; state.phase = 'build'; asm.active = true; state.t0 = now(); say('Start with the power supply. It goes in first so its cables can be routed later.'); refreshButtons(); });
  refreshButtons(); redraw();
}
function restartBuild() {
  for (const h of hands) if (h.held) { asm.dropHeld(h); }
  asm.restart(); state.phase = 'build'; asm.active = true; state.t0 = now(); setPower(false); drawScreen('off');
  say('Restarted. Begin again with the power supply.'); refreshButtons();
}
function powerOn() {
  if (state.phase !== 'power') return;
  state.phase = 'booting'; state.boot = now(); setPower(true); sfx.click(); refreshButtons(); redraw();
}
function updateBoot() {
  if (state.screenOffAt && now() > state.screenOffAt) { state.screenOffAt = 0; if (screenMode === 'nosignal') drawScreen('off'); }
  if (state.phase !== 'booting') return;
  const k = now() - state.boot;
  if (k < .8) { if (screenMode !== 'off') drawScreen('off'); }
  else if (k < 5.2) { if (!state.beeped) { state.beeped = true; sfx.post(); } drawScreen('post', k - .8); }
  else if (k < 5.8) { if (screenMode !== 'off') drawScreen('off'); }
  else if (k < 9.4) drawScreen('boot', k - 5.8);
  else { state.beeped = false; drawScreen('success'); state.phase = 'done'; state.tEnd = now(); state.msg = ''; sfx.win(); const stars = asm.total === 0 && asm.hints === 0 ? 3 : asm.total <= 3 ? 2 : 1; record('pc', { stars, time: Math.round(state.tEnd - state.t0), mistakes: asm.total, hints: asm.hints }); refreshButtons(); redraw(); }
}

/* ---------------- level interface ---------------- */
let lastPanel = 0;
export const pcLevel = {
  id: 'pc', title: 'PC Build Lab', root, bounds: [-2.9, 2.9, -2.9, 2.9], state, asm, powerOn, startIntro, disassemble,
  enter() {
    active = true; root.visible = true;
    sun.position.set(1.2, 3.2, 1.4); sun.target.position.set(0, 0, -.8);
    scene.background.set(0x2a2d33);
    setView(new V3(-0.2, 1.62, 1.05), new V3(-0.25, 1.05, -0.75));
    placePanel(new V3(.05, 1.62, -1.55), new V3(0, 1.45, 0));
    ui.draw = drawPanel; startIntro();
  },
  resume() { ui.draw = drawPanel; placePanel(new V3(.05, 1.62, -1.55), new V3(0, 1.45, 0)); refreshButtons(); redraw(); },
  leave() { for (const h of hands) if (h.held) asm.dropHeld(h); active = false; asm.active = false; root.visible = false; setPower(false); },
  targets() { const t = asm.targets(); if (state.phase === 'power') t.push(powerBtn); return t; },
  onPress(hand, h) { if (h.type === 'part') asm.grab(hand, h.part); else if (h.type === 'power') powerOn(); },
  onRelease(hand) { asm.release(hand); },
  updateHeld(hand) { asm.updateHeld(hand); },
  dropHeld(hand) { asm.dropHeld(hand); },
  onButton(id) {
    if (id === 'apart' || id === 'again') disassemble();
    else if (id === 'hint') asm.showHint();
    else if (id === 'restart') restartBuild();
    else if (id === 'show') startIntro();
  },
  // results for the certificate
  result() { return { stars: 0 }; },
  update(dt, t) {
    asm.updateFX(t, hands); updateBoot();
    if (state.phase === 'power') { powerRingMat.emissive.set(0xffb300); powerRingMat.emissiveIntensity = 1.2 + Math.sin(t * 6); }
    if (state.phase === 'intro') caseGroup.rotation.y = Math.sin(t * .35) * .3;
    if (state.phase === 'power') for (const h of hands) if (h.type === 'xr' && h.active && h.grip.getWorldPosition(new V3()).distanceTo(powerBtn.getWorldPosition(new V3())) < .05) powerOn();
    if ((state.phase === 'build' || state.phase === 'power') && t - lastPanel > 1) { lastPanel = t; redraw(); }
  },
};
