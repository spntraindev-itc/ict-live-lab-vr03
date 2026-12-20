// Game 3 — Knowledge quiz in the finished office: multiple choice, true/false, put-in-order, match-up, number pad and point-at-it questions.
import { V3, ui, redraw, setButtons, placePanel, setView, region, F, rr, wrapText, sfx, record, GREEN, RED, COL, hands, app } from './core.js';
import { officeLevel } from './office.js';

const QUESTIONS = [
  { t: 'mc', topic: 'CPU', q: 'Which part is the "brain" of the computer that runs every program?', o: ['Processor (CPU)', 'Memory (RAM)', 'Hard drive', 'Power supply'], a: 0, ex: 'The CPU does the calculations for every program. RAM only holds the work in progress.' },
  { t: 'tf', topic: 'RAM', q: 'RAM keeps your files saved when the computer is switched off.', a: false, ex: 'False. RAM empties when power is lost. Files are kept on the SSD or hard drive.' },
  { t: 'order', topic: 'PC build order', q: 'Put these PC build steps in the right order.', items: ['Power supply', 'Motherboard', 'Processor (CPU)', 'Side panel'], ex: 'The PSU goes in first, then the motherboard, then the CPU onto the board. The side panel is always last.' },
  { t: 'find', topic: 'Firewall', q: 'Point at the FIREWALL in the office and click it.', find: 'firewall', ex: 'The firewall is in the network cabinet, between the router (above) and the switch (below).' },
  { t: 'mc', topic: 'ONT', q: 'Which device turns the internet provider\'s fibre signal into a normal network signal?', o: ['Fibre box (ONT)', 'Network switch', 'Printer', 'NVR'], a: 0, ex: 'The ONT is the internet provider\'s box at the end of the fibre-optic cable.' },
  { t: 'num', topic: 'Subnets', q: 'How many usable host addresses are in a /24 network such as 192.168.10.0/24?', a: 254, ex: '256 addresses minus the network address (.0) and the broadcast address (.255) leaves 254.' },
  { t: 'match', topic: 'Network devices', q: 'Match each network device to its job.', pairs: [['Router', 'Connects the office to the internet'], ['Switch', 'Connects devices inside the office'], ['Access point', 'Provides Wi-Fi'], ['NVR', 'Records the CCTV cameras']], ex: 'Router: outside world. Switch: inside the office. Access point: wireless. NVR: video recording.' },
  { t: 'tf', topic: 'PoE', q: 'PoE lets one network cable carry both data and power.', a: true, ex: 'True. Power over Ethernet powers cameras, access points and door readers through their network cable.' },
  { t: 'mc', topic: 'DHCP', q: 'What does DHCP do?', o: ['Gives devices IP addresses automatically', 'Turns names into IP addresses', 'Blocks hackers', 'Records CCTV video'], a: 0, ex: 'DHCP hands out addresses. DNS turns names into addresses, and the firewall blocks unwanted traffic.' },
  { t: 'find', topic: 'Access point', q: 'Point at the Wi-Fi ACCESS POINT and click it.', find: 'ap', ex: 'The access point is the white disc on the ceiling in the middle of the office.' },
  { t: 'mc', topic: 'Subnet mask', q: 'Which subnet mask matches a /24 network?', o: ['255.255.255.0', '255.255.0.0', '255.255.255.255', '0.0.0.0'], a: 0, ex: '/24 means 24 network bits: three octets of 255, then 0.' },
  { t: 'order', topic: 'Network path', q: 'Put the path from the internet to the office in order.', items: ['Internet', 'Router', 'Firewall', 'Switch'], ex: 'Internet → router → firewall → switch, and from the switch out to every device.' },
  { t: 'tf', topic: 'Broadcast address', q: 'The address 192.168.10.255 can be given to a laptop in a /24 network.', a: false, ex: 'False. .255 is the broadcast address of a /24 network; no device can use it.' },
  { t: 'mc', topic: 'Graphics card', q: 'Which part draws the picture you see on the monitor?', o: ['Graphics card (GPU)', 'CPU cooler', 'Power supply', 'M.2 SSD'], a: 0, ex: 'The graphics card creates the image and sends it to the monitor.' },
  { t: 'find', topic: 'NVR', q: 'Point at the device that RECORDS the CCTV cameras and click it.', find: 'nvr', ex: 'The NVR is in the network cabinet, just above the server.' },
  { t: 'match', topic: 'PC parts', q: 'Match each PC part to its job.', pairs: [['CPU', 'Runs the programs'], ['RAM', 'Short-term working memory'], ['SSD', 'Keeps files when power is off'], ['Power supply', 'Powers all the parts']], ex: 'CPU thinks, RAM remembers for now, the SSD stores for good, the PSU powers everything.' },
  { t: 'num', topic: 'Default gateway', q: 'Our office gateway is 192.168.10.? Type the last number.', a: 1, ex: 'The firewall LAN port is the default gateway: 192.168.10.1.' },
  { t: 'mc', topic: 'Wi-Fi security', q: 'Which Wi-Fi security is the safest choice?', o: ['WPA3', 'WEP', 'Open, no password', 'Hidden network name, no password'], a: 0, ex: 'WPA3 (or WPA2-AES) encrypts Wi-Fi. WEP is broken, and hiding the name does not protect anything.' },
];
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const S = { list: [], i: 0, score: 0, answered: false, ok: false, pick: null, seq: [], sel: null, pairs: {}, num: '', disp: [], done: false, wrong: [] };
const cur = () => S.list[S.i];

function prep() {
  const q = cur(); Object.assign(S, { answered: false, ok: false, pick: null, seq: [], sel: null, pairs: {}, num: '' });
  if (q.t === 'mc') S.disp = shuffle([0, 1, 2, 3]);
  if (q.t === 'order') S.disp = (() => { let d; do d = shuffle([0, 1, 2, 3]); while (d.every((v, k) => v === k)); return d; })();
  if (q.t === 'match') S.disp = shuffle([0, 1, 2, 3]);
  buttons(); redraw();
}
function start() { S.list = shuffle(QUESTIONS); S.i = 0; S.score = 0; S.done = false; S.wrong = []; prep(); }
function finish(ok) {
  S.answered = true; S.ok = ok; if (ok) { S.score++; sfx.ok(); } else { sfx.bad(); S.wrong.push(cur().topic + ': ' + cur().ex); }
  buttons(); redraw();
}
function next() {
  if (S.i + 1 >= S.list.length) { S.done = true; record('quiz', { score: S.score, total: S.list.length, wrong: S.wrong }); sfx.win(); buttons(); redraw(); return; }
  S.i++; prep();
}
function ready() { const q = cur(); return q.t === 'order' ? S.seq.length === 4 : q.t === 'match' ? Object.keys(S.pairs).length === 4 : q.t === 'num' ? S.num.length > 0 : false; }
function check() {
  const q = cur(); if (S.answered || !ready()) return;
  if (q.t === 'order') finish(S.seq.every((v, k) => v === k));
  else if (q.t === 'match') finish(Object.entries(S.pairs).every(([l, r]) => +l === r));
  else if (q.t === 'num') finish(+S.num === q.a);
}
function buttons() {
  if (S.done) return setButtons([{ id: 'feedback', label: 'Feedback + certificate', primary: true }, { id: 'qrestart', label: 'Try again' }, { id: 'menu', label: 'Main menu' }]);
  const q = cur(), needsCheck = ['order', 'match', 'num'].includes(q.t);
  const first = S.answered ? { id: 'next', label: S.i + 1 >= S.list.length ? 'See my score' : 'Next question', primary: true } : needsCheck ? { id: 'check', label: 'Check answer', enabled: ready(), primary: ready() } : { id: 'x', label: q.t === 'find' ? 'Click it in the room' : 'Pick an answer', enabled: false };
  setButtons([first, { id: 'qrestart', label: 'Restart quiz' }, { id: 'menu', label: 'Main menu' }]);
}

/* ---------- drawing ---------- */
function tile(g, id, x, y, w, h, text, st = '', px = 30) {
  const hv = id && !S.answered ? region(id, x, y, w, h) : false;
  const fill = { ok: 'rgba(61,220,132,.3)', bad: 'rgba(255,90,90,.3)', sel: 'rgba(255,194,71,.25)', dim: 'rgba(255,255,255,.03)' }[st] || (hv ? 'rgba(95,200,255,.2)' : 'rgba(255,255,255,.07)');
  const line = { ok: '#3ddc84', bad: '#ff6b6b', sel: '#ffc247', dim: 'rgba(255,255,255,.08)' }[st] || (hv ? '#5fc8ff' : 'rgba(255,255,255,.16)');
  g.fillStyle = fill; rr(g, x, y, w, h, 16); g.fill(); g.strokeStyle = line; g.lineWidth = 3; g.stroke();
  g.fillStyle = st === 'dim' ? '#56616d' : '#eef2f6'; g.font = F(700, px); g.textAlign = 'center'; g.textBaseline = 'middle';
  let p = px; while (g.measureText(text).width > w - 24 && p > 18) { p -= 2; g.font = F(700, p); }
  g.fillText(text, x + w / 2, y + h / 2 + 1); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
const PAIR_COL = ['#5fc8ff', '#ffc247', '#c78bff', '#ff8a3d'];
function draw(g) {
  g.fillStyle = '#8fa3b8'; g.font = F(600, 30); g.fillText('ICT Live Lab · Game 3 · Knowledge quiz', 56, 76);
  if (S.done) {
    const pct = Math.round(100 * S.score / S.list.length), st = pct >= 85 ? 3 : pct >= 60 ? 2 : 1;
    g.fillStyle = '#eef2f6'; g.font = F(800, 64); g.fillText('Quiz complete!', 56, 170);
    g.fillStyle = '#3ddc84'; g.font = F(800, 120); g.fillText(`${S.score} / ${S.list.length}`, 56, 320);
    g.fillStyle = '#ffc247'; g.font = F(800, 60); g.fillText('★'.repeat(st) + '☆'.repeat(3 - st) + `   ${pct}%`, 56, 410);
    g.fillStyle = '#c9d4de'; g.font = F(400, 30); wrapText(g, S.wrong.length ? `Topics to review: ${[...new Set(S.wrong.map(w => w.split(':')[0]))].join(', ')}.` : 'A perfect score: every answer was right!', 56, 480, 1150, 40);
    g.fillStyle = '#9fb0c0'; g.font = F(600, 28); g.fillText('Next: tell us what you thought and collect your certificate.', 56, 620);
    return;
  }
  const q = cur();
  g.fillStyle = '#9fb0c0'; g.font = F(600, 28); g.textAlign = 'right'; g.fillText(`Question ${S.i + 1} of ${S.list.length}   ·   Score ${S.score}`, 1224, 76); g.textAlign = 'left';
  const kind = { mc: 'Multiple choice', tf: 'True or false', order: 'Put in order', match: 'Match up', num: 'Type the number', find: 'Find it in the room' }[q.t];
  g.fillStyle = '#5fc8ff'; g.font = F(800, 26); g.fillText(kind, 56, 128);
  g.fillStyle = '#eef2f6'; g.font = F(800, 40); let y = wrapText(g, q.q, 56, 178, 1168, 48);
  y = Math.max(y, 236);
  if (q.t === 'mc') S.disp.forEach((oi, k) => { const x = 56 + (k % 2) * 592, yy = y + Math.floor(k / 2) * 110; tile(g, 'o' + oi, x, yy, 576, 94, q.o[oi], S.answered ? (oi === q.a ? 'ok' : oi === S.pick ? 'bad' : 'dim') : ''); });
  if (q.t === 'tf') [true, false].forEach((v, k) => tile(g, 't' + (v ? 1 : 0), 56 + k * 592, y + 10, 576, 170, v ? 'True' : 'False', S.answered ? (v === q.a ? 'ok' : v === S.pick ? 'bad' : 'dim') : '', 56));
  if (q.t === 'order') {
    S.disp.forEach((it, k) => { const used = S.seq.includes(it); tile(g, used ? null : 'p' + it, 56 + k * 296, y, 280, 84, q.items[it], used ? 'dim' : ''); });
    g.fillStyle = '#9fb0c0'; g.font = F(600, 26); g.fillText('Your order:', 56, y + 132);
    for (let k = 0; k < 4; k++) { const it = S.seq[k]; tile(g, null, 56 + k * 296, y + 150, 280, 84, it === undefined ? `${k + 1}` : `${k + 1}. ${q.items[it]}`, S.answered ? (it === k ? 'ok' : 'bad') : it === undefined ? 'dim' : 'sel'); }
    if (!S.answered && S.seq.length) tile(g, 'clear', 1064, y + 102, 160, 40, 'Clear', '', 22);
  }
  if (q.t === 'match') {
    const used = Object.values(S.pairs);
    q.pairs.forEach(([l], i) => { const p = S.pairs[i]; const st = S.answered ? (p === i ? 'ok' : 'bad') : S.sel === i ? 'sel' : ''; tile(g, 'L' + i, 56, y + i * 92, 400, 78, l, st); if (p !== undefined) { g.fillStyle = PAIR_COL[i]; g.beginPath(); g.arc(470, y + i * 92 + 39, 12, 0, 7); g.fill(); } });
    S.disp.forEach((ri, k) => { const li = Object.keys(S.pairs).find(l => S.pairs[l] === ri); const st = S.answered ? (li !== undefined && +li === ri ? 'ok' : 'bad') : ''; tile(g, 'R' + ri, 560, y + k * 92, 664, 78, q.pairs[ri][1], st, 26); if (li !== undefined) { g.fillStyle = PAIR_COL[+li]; g.beginPath(); g.arc(548, y + k * 92 + 39, 12, 0, 7); g.fill(); g.strokeStyle = PAIR_COL[+li]; g.lineWidth = 3; g.beginPath(); g.moveTo(482, y + +li * 92 + 39); g.lineTo(536, y + k * 92 + 39); g.stroke(); } });
    if (!S.answered) { g.fillStyle = '#7d8894'; g.font = F(400, 22); g.fillText('Click a device on the left, then its job on the right. Click a device again to undo.', 56, y + 392); }
  }
  if (q.t === 'num') {
    tile(g, null, 56, y, 360, 110, S.num || ' ', S.answered ? (S.ok ? 'ok' : 'bad') : 'sel', 64);
    if (S.answered && !S.ok) { g.fillStyle = '#3ddc84'; g.font = F(800, 36); g.fillText(`Answer: ${q.a}`, 56, y + 170); }
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'C'];
    keys.forEach((k, i) => tile(g, 'n' + k, 520 + (i % 3) * 140, y + Math.floor(i / 3) * 86, 128, 74, k, '', 38));
  }
  if (q.t === 'find') { g.fillStyle = '#c9d4de'; g.font = F(400, 30); wrapText(g, 'Turn around and look for it. Use the green floor circles to walk closer, then point at the device and click (or pull the trigger).', 56, y + 10, 1150, 40); }
  if (S.answered) { g.fillStyle = S.ok ? '#3ddc84' : '#ff6b6b'; g.font = F(800, 30); const yy = 640; g.fillText(S.ok ? 'Correct!' : 'Not quite.', 56, yy); g.fillStyle = '#d6dee6'; g.font = F(400, 26); wrapText(g, cur().ex, 230, yy, 1000, 32); }
}

/* ---------- input ---------- */
function onRegion(id) {
  if (S.done || S.answered) return; const q = cur();
  if (q.t === 'mc' && id[0] === 'o') { S.pick = +id.slice(1); finish(S.pick === q.a); return; }
  if (q.t === 'tf' && id[0] === 't') { S.pick = id === 't1'; finish(S.pick === q.a); return; }
  if (q.t === 'order') { if (id === 'clear') S.seq = []; else if (id[0] === 'p') { const it = +id.slice(1); if (!S.seq.includes(it)) S.seq.push(it); } }
  if (q.t === 'match') {
    if (id[0] === 'L') { const i = +id.slice(1); if (S.pairs[i] !== undefined) { delete S.pairs[i]; S.sel = null; } else S.sel = S.sel === i ? null : i; }
    if (id[0] === 'R' && S.sel !== null) { const r = +id.slice(1); for (const k of Object.keys(S.pairs)) if (S.pairs[k] === r) delete S.pairs[k]; S.pairs[S.sel] = r; S.sel = null; }
  }
  if (q.t === 'num' && id[0] === 'n') { const k = id.slice(1); if (k === '⌫') S.num = S.num.slice(0, -1); else if (k === 'C') S.num = ''; else if (S.num.length < 4) S.num += k; }
  buttons(); redraw();
}
function onPress(hand, h) {
  const q = cur(); if (S.done || S.answered || q.t !== 'find' || h.type !== 'part') return;
  const p = h.part, ok = p.home.id === q.find || p.kind === q.find, asm = officeLevel.asm;
  asm.flash(p, ok ? GREEN : RED, 1.4);
  if (!ok) { const right = asm.parts.find(x => x.home.id === q.find || x.kind === q.find); if (right) asm.flash(right, GREEN, 2.5); }
  finish(ok);
}

export const quizLevel = {
  id: 'quiz', title: 'Knowledge quiz', bounds: officeLevel.bounds, debug: S,
  enter() {
    officeLevel.showWorld(true);
    setView(new V3(.15, 1.7, .75), new V3(-.3, 1.45, -1.8));
    placePanel(new V3(-.1, 1.98, -1.85), new V3(0, 1.5, 0));
    ui.draw = draw; start();
  },
  resume() { ui.draw = draw; buttons(); redraw(); },
  leave() { officeLevel.hideWorld(); },
  targets() { const q = cur(); return !S.done && q && q.t === 'find' && !S.answered ? officeLevel.asm.parts.map(p => p.obj) : []; },
  onPress, onRegion,
  onButton(id) { if (id === 'next') next(); else if (id === 'check') check(); else if (id === 'qrestart') start(); else if (id === 'feedback') app.openFeedback?.(); },
  update(dt, t) { officeLevel.update(dt, t); officeLevel.asm.updateFX(t, hands); },
};
