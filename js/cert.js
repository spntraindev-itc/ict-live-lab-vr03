// Certificate artwork, a tiny PDF writer (no library needed) and the download dialog.
import { progress, saveProgress, renderer, rr, wrapText, F } from './core.js';

export const CREDIT = 'Created by Omar & Yahya @BISAD 2026';
const CW = 2000, CH = 1414;   // A4 landscape proportions

function certId() {
  if (!progress.certId) { const d = new Date(), c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let r = ''; for (let i = 0; i < 5; i++) r += c[Math.floor(Math.random() * c.length)]; progress.certId = `ICT-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${r}`; saveProgress(); }
  return progress.certId;
}
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const mins = s => `${Math.floor(s / 60)} min ${s % 60} s`;
export function achievements() {
  const R = progress.results, out = [];
  out.push(['PC Build Lab: desktop computer assembly', R.pc ? `${stars(R.pc.stars)}   ${mins(R.pc.time)} · ${R.pc.mistakes} mistakes` : 'Not completed yet', !!R.pc]);
  out.push(['Office Network Lab: install, cable, configure', R.office ? `${stars(R.office.stars)}   ${mins(R.office.time)} · ${R.office.mistakes} mistakes` : 'Not completed yet', !!R.office]);
  out.push(['Knowledge quiz: PC and office networks', R.quiz ? `${R.quiz.score} / ${R.quiz.total}  (${Math.round(100 * R.quiz.score / R.quiz.total)}%)` : 'Not completed yet', !!R.quiz]);
  return out;
}
export function drawCertificate(canvas = document.createElement('canvas')) {
  canvas.width = CW; canvas.height = CH; const g = canvas.getContext('2d'), P = progress.profile || {};
  g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, CW, CH);
  // border
  g.fillStyle = '#0f4f4a'; g.fillRect(0, 0, CW, 34); g.fillRect(0, CH - 34, CW, 34); g.fillRect(0, 0, 34, CH); g.fillRect(CW - 34, 0, 34, CH);
  g.strokeStyle = '#c9a44c'; g.lineWidth = 6; g.strokeRect(64, 64, CW - 128, CH - 128); g.lineWidth = 2; g.strokeRect(80, 80, CW - 160, CH - 160);
  // corner circuit motif
  g.strokeStyle = 'rgba(15,79,74,.18)'; g.lineWidth = 5;
  for (const [cx, cy, sx, sy] of [[80, 80, 1, 1], [CW - 80, 80, -1, 1], [80, CH - 80, 1, -1], [CW - 80, CH - 80, -1, -1]]) for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(cx + sx * (40 + i * 34), cy); g.lineTo(cx + sx * (40 + i * 34), cy + sy * (60 + i * 26)); g.lineTo(cx + sx * (120 + i * 34), cy + sy * (140 + i * 26)); g.stroke(); g.beginPath(); g.arc(cx + sx * (120 + i * 34), cy + sy * (140 + i * 26), 8, 0, 7); g.stroke(); }
  g.textAlign = 'center';
  g.fillStyle = '#0f4f4a'; g.font = F(800, 46); g.fillText('ICT LIVE LAB VR', CW / 2, 230);
  g.fillStyle = '#1b2430'; g.font = '700 108px Georgia, "Times New Roman", serif'; g.fillText('Certificate of Achievement', CW / 2, 370);
  g.fillStyle = '#5b6672'; g.font = F(400, 40); g.fillText('This certifies that', CW / 2, 470);
  g.fillStyle = '#0f4f4a'; g.font = 'italic 700 110px Georgia, "Times New Roman", serif'; g.fillText(P.name || 'Your name', CW / 2, 600);
  g.strokeStyle = '#c9a44c'; g.lineWidth = 3; g.beginPath(); g.moveTo(CW / 2 - 560, 630); g.lineTo(CW / 2 + 560, 630); g.stroke();
  g.fillStyle = '#3d4a58'; g.font = F(600, 38); g.fillText([P.age ? `Age ${P.age}` : '', P.grade ? `Class / grade ${P.grade}` : ''].filter(Boolean).join('   ·   '), CW / 2, 690);
  g.fillStyle = '#5b6672'; g.font = F(400, 38); g.fillText('has taken part in hands-on virtual-reality ICT training and achieved:', CW / 2, 770);
  g.textAlign = 'left';
  achievements().forEach(([t, r, ok], i) => {
    const y = 860 + i * 92; g.fillStyle = ok ? '#e5f4ec' : '#f1f0ec'; rr(g, 300, y - 58, CW - 600, 76, 18); g.fill();
    g.fillStyle = ok ? '#18a85a' : '#a3a8ae'; g.beginPath(); g.arc(350, y - 20, 22, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = F(800, 28); g.textAlign = 'center'; g.fillText(ok ? '✓' : '–', 350, y - 10); g.textAlign = 'left';
    g.fillStyle = '#1b2430'; g.font = F(700, 34); g.fillText(t, 395, y - 8);
    g.fillStyle = ok ? '#0f4f4a' : '#8a939c'; g.font = F(600, 34); g.textAlign = 'right'; g.fillText(r, CW - 330, y - 8); g.textAlign = 'left';
  });
  // seal
  const sx = CW - 330, sy = CH - 250; g.fillStyle = '#c9a44c'; g.beginPath(); for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, r = i % 2 ? 112 : 126; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.closePath(); g.fill();
  g.fillStyle = '#0f4f4a'; g.beginPath(); g.arc(sx, sy, 96, 0, 7); g.fill(); g.fillStyle = '#f5e7c0'; g.textAlign = 'center'; g.font = F(800, 30); g.fillText('ICT', sx, sy - 18); g.fillText('LIVE LAB', sx, sy + 20); g.font = F(600, 22); g.fillText('VR · 2026', sx, sy + 54);
  // footer
  g.textAlign = 'left'; g.fillStyle = '#1b2430'; g.font = F(700, 32); g.fillText(new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), 200, CH - 230);
  g.strokeStyle = '#9aa3ad'; g.lineWidth = 2; g.beginPath(); g.moveTo(200, CH - 210); g.lineTo(620, CH - 210); g.stroke(); g.fillStyle = '#5b6672'; g.font = F(400, 26); g.fillText('Date', 200, CH - 175);
  g.fillStyle = '#1b2430'; g.font = 'italic 700 46px Georgia, "Times New Roman", serif'; g.fillText('Omar & Yahya', 760, CH - 232);
  g.beginPath(); g.moveTo(760, CH - 210); g.lineTo(1220, CH - 210); g.stroke(); g.fillStyle = '#5b6672'; g.font = F(400, 26); g.fillText('Game creators · BISAD 2026', 760, CH - 175);
  g.fillStyle = '#7d8894'; g.font = F(400, 24); g.fillText(`Certificate ID ${certId()}   ·   ${CREDIT}`, 200, CH - 110);
  return canvas;
}
function drawFeedbackPage(canvas = document.createElement('canvas')) {
  canvas.width = CW; canvas.height = CH; const g = canvas.getContext('2d'), P = progress.profile || {}, fb = progress.feedback, R = progress.results;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, CW, CH); g.fillStyle = '#0f4f4a'; g.fillRect(0, 0, CW, 24);
  g.fillStyle = '#1b2430'; g.font = F(800, 64); g.fillText('Learner report and feedback', 140, 180);
  g.fillStyle = '#5b6672'; g.font = F(400, 34); g.fillText(`${P.name || ''}${P.age ? ' · age ' + P.age : ''}${P.grade ? ' · class / grade ' + P.grade : ''}   ·   ${certId()}`, 140, 240);
  let y = 340; g.fillStyle = '#0f4f4a'; g.font = F(800, 40); g.fillText('Results', 140, y); y += 60;
  g.font = F(400, 34); g.fillStyle = '#1b2430';
  achievements().forEach(([t, r]) => { g.fillText(`${t}:  ${r}`, 160, y); y += 52; });
  if (R.quiz?.wrong?.length) { y += 10; g.fillStyle = '#5b6672'; g.font = F(600, 30); g.fillText('Quiz topics to review:', 160, y); y += 46; g.font = F(400, 30); R.quiz.wrong.slice(0, 6).forEach(w => { y = wrapText(g, '• ' + w, 180, y, CW - 360, 40); }); }
  y += 30; g.fillStyle = '#0f4f4a'; g.font = F(800, 40); g.fillText('Feedback', 140, y); y += 60;
  g.fillStyle = '#1b2430'; g.font = F(400, 34);
  if (!fb) g.fillText('No feedback given.', 160, y);
  else {
    const rows = [['Enjoyment', '★'.repeat(fb.stars || 0) + '☆'.repeat(5 - (fb.stars || 0))], ['Favourite game', fb.fav || '–'], ['Ease of use', fb.ease || '–'], ['Learned about', (fb.learned || []).join(', ') || '–'], ['Comment', fb.comment || '–']];
    rows.forEach(([k, v]) => { g.fillStyle = '#5b6672'; g.fillText(k, 160, y); g.fillStyle = '#1b2430'; y = wrapText(g, v, 560, y, CW - 760, 46) + 8; });
  }
  g.fillStyle = '#7d8894'; g.font = F(400, 26); g.fillText(`ICT Live Lab VR   ·   ${CREDIT}`, 140, CH - 90);
  return canvas;
}

/* ---------- minimal PDF: each page is one full-page JPEG ---------- */
function jpegBytes(canvas) { const b64 = canvas.toDataURL('image/jpeg', .92).split(',')[1], bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
export function makePdf(canvases) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (id, ...body) => { offs[id] = len; push(`${id} 0 obj\n`); body.forEach(push); push('\nendobj\n'); };
  const PWt = 842, PHt = 595, n = canvases.length;
  push('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  canvases.forEach((c, i) => {
    const pid = 3 + i * 3, cid = pid + 1, iid = pid + 2, img = jpegBytes(c), content = `q ${PWt} 0 0 ${PHt} 0 0 cm /Im${i} Do Q`;
    obj(pid, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PWt} ${PHt}] /Resources << /XObject << /Im${i} ${iid} 0 R >> >> /Contents ${cid} 0 R >>`);
    obj(cid, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    obj(iid, `<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`, img, '\nendstream');
  });
  const count = 2 + n * 3, xref = len;
  let x = `xref\n0 ${count + 1}\n0000000000 65535 f \n`; for (let i = 1; i <= count; i++) x += `${String(offs[i]).padStart(10, '0')} 00000 n \n`;
  push(x + `trailer\n<< /Size ${count + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(len); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

/* ---------- saving: platform download capability when inside Claude, plain download elsewhere ---------- */
let dl = null;
try { const p = window.claude?.use?.('downloads'); if (p && p.then) p.then(d => { dl = d; }).catch(() => { }); } catch (e) { }
async function savePdf(bytes, name, status) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  if (dl) {
    try { await dl.save({ filename: name, data: blob }); status('Saved. Check your downloads.'); return; }
    catch (e) { if (e?.code === 'declined') { status('Download cancelled.'); return; } }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000); status('Saved. Check your downloads.');
}

/* ---------- dialog on the normal 2D page (VR is paused first) ---------- */
export function openCertificateDialog() {
  const s = renderer.xr.getSession?.(); if (s) { try { s.end(); } catch (e) { } }
  const m = document.getElementById('cert'), img = document.getElementById('certImg'), st = document.getElementById('certStatus');
  img.src = drawCertificate().toDataURL('image/jpeg', .9); st.textContent = '';
  m.hidden = false; document.getElementById('certDl').focus();
}
function initDialog() {
  const m = document.getElementById('cert'); if (!m) return;
  document.getElementById('certClose').onclick = () => { m.hidden = true; };
  document.getElementById('certDl').onclick = () => {
    const st = document.getElementById('certStatus'); st.textContent = 'Preparing PDF…';
    try {
      const pdf = makePdf([drawCertificate(), drawFeedbackPage()]);
      const nm = (progress.profile?.name || 'learner').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '_') || 'learner';
      savePdf(pdf, `ICT_Live_Lab_Certificate_${nm}.pdf`, t => st.textContent = t);
    } catch (e) { st.textContent = 'Sorry, the PDF could not be made on this device.'; }
  };
  addEventListener('keydown', e => { if (e.key === 'Escape') m.hidden = true; });
}
initDialog();
