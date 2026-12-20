// ICT Live Lab VR — menu, player details, feedback form, certificate, and switching between games.
import { app, ui, redraw, setButtons, region, F, rr, wrapText, start, power, setView, V3, progress, saveProgress, hideInfo, showInfo, _cardTest } from './core.js';
import { INFO } from './info.js';
import { pcLevel } from './pc.js';
import { officeLevel } from './office.js';
import { quizLevel } from './quiz.js';
import { CREDIT, drawCertificate, openCertificateDialog, achievements, makePdf } from './cert.js';

const GAMES = [
  { id: 'pc', level: pcLevel, n: 1, title: 'PC Build Lab', line: 'Assemble a desktop computer and boot it', facts: '12 parts · power-on test' },
  { id: 'office', level: officeLevel, n: 2, title: 'Office Network Lab', line: 'Build, cable and configure a small office', facts: '11 devices · 13 cables · IP, DHCP, DNS' },
  { id: 'quiz', level: quizLevel, n: 3, title: 'Knowledge Quiz', line: 'Test what you learned in 6 question styles', facts: '18 questions · certificate at the end' },
];
let current = null, screen = null;
const proxy = { update: (dt, t) => current?.update(dt, t), targets: () => [] };
const sc = (draw, buttons) => { ui.draw = draw; app.level = proxy; setButtons(buttons); redraw(); };

/* ---------------- shared on-panel keyboard ---------------- */
const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM-.'];
function keyboard(g, y0, done = 'Next') {
  ROWS.forEach((r, ri) => { const w = 96, gap = 8, x0 = (1280 - r.length * (w + gap) + gap) / 2; [...r].forEach((c, i) => key(g, 'k:' + c, x0 + i * (w + gap), y0 + ri * 76, w, 66, c)); });
  const y = y0 + 4 * 76; key(g, 'k:SPACE', 236, y, 420, 66, 'Space'); key(g, 'k:BACK', 668, y, 170, 66, '⌫ Delete'); key(g, 'k:NEXT', 850, y, 194, 66, done, true);
}
function key(g, id, x, y, w, h, t, accent) {
  const hv = region(id, x, y, w, h); g.fillStyle = hv ? (accent ? '#5cf09f' : '#3a4656') : accent ? '#3ddc84' : 'rgba(255,255,255,.09)'; rr(g, x, y, w, h, 12); g.fill();
  g.fillStyle = accent ? '#06210f' : '#eef2f6'; g.font = F(700, 30); g.textAlign = 'center'; g.fillText(t, x + w / 2, y + h / 2 + 10); g.textAlign = 'left';
}
const cap = s => s.replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
function typeInto(val, k, kind) {
  if (k === 'BACK') return val.slice(0, -1);
  const c = k === 'SPACE' ? ' ' : k;
  if (kind === 'age') return /\d/.test(c) && val.length < 2 ? val + c : val;
  if (kind === 'name') { if (!/[A-Z \-.]/.test(c) || val.length >= 28 || (c === ' ' && (!val || val.endsWith(' ')))) return val; return cap((val + c).toLowerCase()); }
  if (kind === 'grade') return val.length < 12 && !(c === ' ' && (!val || val.endsWith(' '))) ? val + c : val;
  if (kind === 'comment') { if (val.length >= 120) return val; const s = val + (c === ' ' ? ' ' : c.toLowerCase()); return s.replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()); }
  return val;
}

/* ---------------- player details ---------------- */
const draft = { name: '', age: '', grade: '' }; let field = 'name';
const validProfile = () => draft.name.trim().length >= 2 && +draft.age >= 4 && +draft.age <= 99 && draft.grade.trim().length >= 1;
function drawProfile(g) {
  g.fillStyle = '#3ddc84'; g.font = F(800, 52); g.fillText('Your details', 56, 92);
  g.fillStyle = '#9fb0c0'; g.font = F(400, 24); g.fillText('Used only for your certificate. They stay on this device.', 380, 88);
  const F3 = [['name', 'Name', 56, 600], ['age', 'Age', 672, 160], ['grade', 'Class / grade', 848, 376]];
  for (const [k, lab, x, w] of F3) {
    const hv = region('f:' + k, x, 118, w, 104), on = field === k;
    g.fillStyle = on ? 'rgba(61,220,132,.14)' : hv ? 'rgba(95,200,255,.12)' : 'rgba(255,255,255,.06)'; rr(g, x, 118, w, 104, 16); g.fill();
    g.strokeStyle = on ? '#3ddc84' : 'rgba(255,255,255,.16)'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#9fb0c0'; g.font = F(600, 22); g.fillText(lab, x + 18, 148);
    g.fillStyle = '#eef2f6'; g.font = F(700, 38); g.fillText((draft[k] || '') + (on && Math.floor(performance.now() / 500) % 2 ? '|' : ''), x + 18, 200);
  }
  keyboard(g, 248, field === 'grade' ? 'Done' : 'Next');
}
function showProfile() {
  screen = 'profile'; Object.assign(draft, progress.profile || { name: '', age: '', grade: '' }); field = 'name';
  sc(drawProfile, profButtons());
}
const profButtons = () => [{ id: 'psave', label: 'Save details', enabled: validProfile(), primary: validProfile() }, progress.profile ? { id: 'pmenu', label: 'Back' } : {}];
function profileKey(k) {
  if (k === 'NEXT') { if (field === 'grade' && validProfile()) return app.onButton('psave'); field = field === 'name' ? 'age' : 'grade'; }
  else draft[field] = typeInto(draft[field], k, field);
  setButtons(profButtons()); redraw();
}

/* ---------------- menu ---------------- */
function drawMenu(g) {
  g.fillStyle = '#3ddc84'; g.font = F(800, 62); g.fillText('ICT Live Lab VR', 56, 104);
  g.fillStyle = '#9fb0c0'; g.font = F(600, 24); g.fillText('Version VR03a  ·  ' + CREDIT, 60, 142);
  const P = progress.profile;
  if (P) { g.textAlign = 'right'; g.fillStyle = '#eef2f6'; g.font = F(700, 28); g.fillText(P.name, 1080, 88); g.fillStyle = '#9fb0c0'; g.font = F(400, 22); g.fillText(`Age ${P.age} · ${P.grade}`, 1080, 120); g.textAlign = 'left'; const hv = region('edit', 1100, 66, 124, 60); g.fillStyle = hv ? '#3a4656' : 'rgba(255,255,255,.08)'; rr(g, 1100, 66, 124, 60, 14); g.fill(); g.fillStyle = '#eef2f6'; g.font = F(700, 24); g.fillText('Edit', 1135, 104); }
  GAMES.forEach((G, i) => {
    const x = 56 + i * 396, y = 180, w = 380, h = 380, hv = region('go-' + G.id, x, y, w, h), R = progress.results[G.id];
    g.fillStyle = hv ? 'rgba(61,220,132,.16)' : 'rgba(255,255,255,.06)'; rr(g, x, y, w, h, 24); g.fill();
    g.strokeStyle = hv ? '#3ddc84' : 'rgba(255,255,255,.16)'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#8fa3b8'; g.font = F(600, 24); g.fillText(`Game ${G.n}`, x + 26, y + 46);
    if (R) { g.fillStyle = '#3ddc84'; g.font = F(800, 24); g.textAlign = 'right'; g.fillText(G.id === 'quiz' ? `✓ ${R.score}/${R.total}` : `✓ ${'★'.repeat(R.stars)}`, x + w - 24, y + 46); g.textAlign = 'left'; }
    g.fillStyle = '#eef2f6'; g.font = F(800, 38); wrapText(g, G.title, x + 26, y + 104, w - 52, 44);
    g.fillStyle = '#c9d4de'; g.font = F(400, 27); wrapText(g, G.line, x + 26, y + 200, w - 52, 34);
    g.fillStyle = '#9fb0c0'; g.font = F(600, 22); wrapText(g, G.facts, x + 26, y + 300, w - 52, 28);
    g.fillStyle = hv ? '#3ddc84' : '#6b7b8c'; g.font = F(800, 26); g.fillText('Play ›', x + w - 100, y + h - 24);
  });
  g.fillStyle = '#7d8894'; g.font = F(400, 22); wrapText(g, 'Walk: left thumbstick or W A S D · Turn: right thumbstick · Bring this panel to you: A / X button or P · Click any ⓘ label to learn more · Your details and results stay on this device.', 56, 600, 1168, 30);
}
export function showMenu() {
  hideInfo();
  if (!progress.profile) return showProfile();
  screen = 'menu'; sc(drawMenu, [current ? { id: 'resume', label: 'Back to game', primary: true } : {}, { id: 'cert', label: 'My certificate' }]);
}

/* ---------------- feedback ---------------- */
const fb = { stars: 0, fav: '', ease: '', learned: [], comment: '' };
function chip(g, id, x, y, w, t, on) { const hv = region(id, x, y, w, 56); g.fillStyle = on ? 'rgba(61,220,132,.3)' : hv ? 'rgba(95,200,255,.2)' : 'rgba(255,255,255,.07)'; rr(g, x, y, w, 56, 28); g.fill(); g.strokeStyle = on ? '#3ddc84' : 'rgba(255,255,255,.16)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#eef2f6'; g.font = F(700, 25); g.textAlign = 'center'; g.fillText(t, x + w / 2, y + 37); g.textAlign = 'left'; }
function drawFeedback(g) {
  g.fillStyle = '#3ddc84'; g.font = F(800, 50); g.fillText('Your feedback', 56, 88);
  g.fillStyle = '#9fb0c0'; g.font = F(400, 24); g.fillText('It is printed on page 2 of your certificate PDF for your teacher.', 440, 84);
  const q = (t, y) => { g.fillStyle = '#eef2f6'; g.font = F(700, 28); g.fillText(t, 56, y); };
  q('How much did you enjoy ICT Live Lab?', 150);
  for (let i = 1; i <= 5; i++) { const x = 600 + (i - 1) * 92, hv = region('s' + i, x, 108, 80, 64); g.fillStyle = i <= fb.stars ? '#ffc247' : hv ? '#8a7a4a' : '#3a434e'; g.font = F(800, 62); g.fillText('★', x + 12, 164); }
  q('Favourite game', 230); ['PC Build', 'Office Network', 'Quiz'].forEach((t, i) => chip(g, 'fav:' + t, 360 + i * 270, 192, 250, t, fb.fav === t));
  q('How easy was it to use?', 310); ['Easy', 'OK', 'Hard'].forEach((t, i) => chip(g, 'ease:' + t, 460 + i * 180, 272, 160, t, fb.ease === t));
  q('What did you learn? (pick any)', 390); ['PC parts', 'Networking', 'IP and DHCP', 'Security'].forEach((t, i) => chip(g, 'l:' + t, 56 + i * 296, 412, 280, t, fb.learned.includes(t)));
  q('Comment (optional)', 530);
  const hv = region('comment', 56, 548, 1168, 84); g.fillStyle = hv ? 'rgba(95,200,255,.14)' : 'rgba(255,255,255,.06)'; rr(g, 56, 548, 1168, 84, 16); g.fill();
  g.fillStyle = fb.comment ? '#eef2f6' : '#7d8894'; g.font = F(fb.comment ? 600 : 400, 26); wrapText(g, fb.comment || 'Click here to type a comment', 76, 582, 1120, 30);
}
const fbButtons = () => [{ id: 'fsend', label: 'Get my certificate', enabled: fb.stars > 0, primary: fb.stars > 0 }, { id: 'fskip', label: 'Skip feedback' }, { id: 'menu', label: 'Main menu' }];
function showFeedback() { if (!progress.profile) return showProfile(); screen = 'feedback'; Object.assign(fb, progress.feedback || { stars: 0, fav: '', ease: '', learned: [], comment: '' }); sc(drawFeedback, fbButtons()); }
function drawComment(g) {
  g.fillStyle = '#3ddc84'; g.font = F(800, 46); g.fillText('Type your comment', 56, 84);
  g.fillStyle = 'rgba(255,255,255,.06)'; rr(g, 56, 106, 1168, 120, 16); g.fill();
  g.fillStyle = '#eef2f6'; g.font = F(600, 30); wrapText(g, fb.comment + (Math.floor(performance.now() / 500) % 2 ? '|' : ''), 76, 150, 1120, 36);
  g.fillStyle = '#7d8894'; g.font = F(400, 20); g.textAlign = 'right'; g.fillText(`${fb.comment.length}/120`, 1214, 220); g.textAlign = 'left';
  keyboard(g, 248, 'Done');
}

/* ---------------- certificate ---------------- */
let certCanvas = null;
function drawCert(g) {
  g.drawImage(certCanvas, 150, 14, 980, 693);
  if (!achievements().some(a => a[2])) { g.fillStyle = 'rgba(11,15,20,.8)'; rr(g, 300, 300, 680, 110, 20); g.fill(); g.fillStyle = '#ffc247'; g.font = F(700, 28); g.textAlign = 'center'; g.fillText('Finish a game to earn your first achievement.', 640, 365); g.textAlign = 'left'; }
}
function showCert() { if (!progress.profile) return showProfile(); screen = 'cert'; certCanvas = drawCertificate(); sc(drawCert, [{ id: 'pdf', label: 'Download PDF', primary: true }, { id: 'menu', label: 'Main menu' }, { id: 'fback', label: 'Change feedback' }]); }

/* ---------------- routing ---------------- */
export function select(id) {
  hideInfo(); const L = GAMES.find(g => g.id === id).level;
  current?.leave(); current = L; screen = null; app.level = L; L.enter();
}
function resume() { screen = null; app.level = current; current.resume(); }
app.openFeedback = showFeedback;
app.onButton = id => {
  if (id === 'menu') return showMenu();
  if (screen === 'menu') { if (id === 'resume') resume(); if (id === 'cert') showCert(); return; }
  if (screen === 'profile') { if (id === 'psave' && validProfile()) { progress.profile = { name: draft.name.trim(), age: draft.age, grade: draft.grade.trim() }; progress.certId = null; saveProgress(); showMenu(); } if (id === 'pmenu') showMenu(); return; }
  if (screen === 'feedback') { if (id === 'fsend') { progress.feedback = { ...fb, learned: [...fb.learned] }; saveProgress(); showCert(); } if (id === 'fskip') showCert(); return; }
  if (screen === 'comment') return;
  if (screen === 'cert') { if (id === 'pdf') openCertificateDialog(); if (id === 'fback') showFeedback(); return; }
  current?.onButton(id);
};
app.onRegion = id => {
  if (screen === 'menu') { if (id.startsWith('go-')) select(id.slice(3)); if (id === 'edit') showProfile(); return; }
  if (screen === 'profile') { if (id.startsWith('f:')) { field = id.slice(2); redraw(); } if (id.startsWith('k:')) profileKey(id.slice(2)); return; }
  if (screen === 'feedback') {
    if (id[0] === 's' && id.length === 2) fb.stars = +id[1];
    else if (id.startsWith('fav:')) fb.fav = id.slice(4); else if (id.startsWith('ease:')) fb.ease = id.slice(5);
    else if (id.startsWith('l:')) { const t = id.slice(2); fb.learned = fb.learned.includes(t) ? fb.learned.filter(x => x !== t) : [...fb.learned, t]; }
    else if (id === 'comment') { screen = 'comment'; sc(drawComment, [{ id: 'cdone', label: 'Done', primary: true }]); return; }
    setButtons(fbButtons()); redraw(); return;
  }
  if (screen === 'comment') { if (id.startsWith('k:')) { const k = id.slice(2); if (k === 'NEXT') { screen = 'feedback'; sc(drawFeedback, fbButtons()); return; } fb.comment = typeInto(fb.comment, k, 'comment'); redraw(); } return; }
  if (!screen) current?.onRegion?.(id);
};
const _ob = app.onButton; app.onButton = id => { if (screen === 'comment' && id === 'cdone') { screen = 'feedback'; sc(drawFeedback, fbButtons()); return; } _ob(id); };

// blinking caret on typing screens
setInterval(() => { if (screen === 'profile' || screen === 'comment') redraw(); }, 500);

select('office'); showMenu();
start();
document.getElementById('load')?.remove();
window.__game = { showInfo, INFO, _cardTest, makePdf, drawCertificate, pc: pcLevel, office: officeLevel, quiz: quizLevel, select, showMenu, app, power, progress, view: (a, b) => setView(new V3(...a), new V3(...b)) };
