// Generic "put the parts in the right place, in the right order" engine with green/red feedback and hints.
import { THREE, V3, Q, scene, register, labelSprite, tween, cancelTween, isTweening, sfx, haptic, setRay, lc, GREEN, RED, AMBER, HOVER, COL, now } from './core.js';

const ghostMat = new THREE.MeshBasicMaterial({ color: 0xffc247, transparent: true, opacity: .35, depthWrite: false });

export class Assembly {
  // o: { root, container, S, slots, frames:{name:{group, top}}, labelW, say(msg,color), onChange(), onComplete() }
  constructor(o) { Object.assign(this, { S: 1, labelW: .16, active: false }, o); this.parts = []; this.ghost = null; this.hintPart = null; this.resetScore(); }
  resetScore() { this.stepMistakes = 0; this.total = 0; this.hints = 0; this.hintOffered = false; this.hintShown = false; }
  build() {
    const { container, slots } = this;
    this.root.updateMatrixWorld(true);
    slots.forEach((s, i) => { s.index = i; s.quat = s.quat || new THREE.Quaternion(); s.filled = false; });
    for (const s of slots) {
      const p = s.build();
      const matMap = new Map();
      p.traverse(o => { if (o.isMesh && !o.userData.shared) { const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map(m => { if (m.userData.rgb || m.userData.shared) return m; if (!matMap.has(m)) matMap.set(m, m.clone()); return matMap.get(m); }); o.material = Array.isArray(o.material) ? nm : nm[0]; } });
      const part = { obj: p, kind: s.kind, name: s.name, home: s, mats: [...matMap.values()].filter(m => 'emissive' in m && !m.userData.led), state: 'installed', tail: p.tail };
      register(p, { type: 'part', part });
      p.updateMatrixWorld(true);
      const box = new THREE.Box3(); p.traverse(o => { if (o.isMesh && !o.userData.noBox) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      part.box = box; part.center = box.getCenter(new V3()); part.size = box.getSize(new V3());
      // resting pose on the bench / staging table
      const [bx, bz, rx, ry, rz, fr = 'bench'] = s.bench; const f = this.frames[fr];
      const want = f.group.localToWorld(new V3(bx, 0, bz));
      const q = f.group.getWorldQuaternion(new THREE.Quaternion()).multiply(Q(rx, ry, rz));
      this.root.add(p); p.position.copy(want); p.quaternion.copy(q); p.scale.setScalar(this.S); p.updateMatrixWorld(true);
      const wb = new THREE.Box3(); p.traverse(o => { if (o.isMesh && !o.userData.noBox) wb.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); });
      const wc = wb.getCenter(new V3());
      p.position.x += want.x - wc.x; p.position.z += want.z - wc.z; p.position.y += f.top + .002 - wb.min.y;
      part.bench = { pos: p.position.clone(), quat: q.clone() };
      part.labelPos = new V3(want.x, f.top + (wb.max.y - wb.min.y) + .05, want.z);
      // invisible target zone where the part belongs
      const zone = new THREE.Mesh(new THREE.BoxGeometry(part.size.x + .012, part.size.y + .012, part.size.z + .012), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff }));
      zone.position.copy(s.pos).add(part.center.clone().applyQuaternion(s.quat)); zone.quaternion.copy(s.quat);
      zone.userData.slot = s; zone.renderOrder = 3; container.add(zone);
      s.zone = zone; s.radius = part.size.length() / 2 * this.S; s.part = part;
      part.label = labelSprite(s.short, this.labelW, s.info || null); part.label.position.copy(part.labelPos); part.label.visible = false; this.root.add(part.label);
      this.parts.push(part);
    }
  }
  currentSlot() { return this.slots.find(s => !s.filled); }
  worldCenter(part, out = new V3()) { return out.copy(part.center).applyMatrix4(part.obj.matrixWorld); }
  install(part, slot, instant = false) {
    slot.filled = true; slot.occupant = part; part.state = 'installed'; part.slot = slot;
    this.container.attach(part.obj);
    const fin = () => { (slot.reveal || []).forEach(m => m.visible = true); if (part.tail) part.tail.visible = false; slot.onInstalled?.(part); };
    if (instant) { part.obj.position.copy(slot.pos); part.obj.quaternion.copy(slot.quat); part.obj.scale.set(1, 1, 1); fin(); return; }
    tween(part.obj, { pos: slot.pos, quat: slot.quat, scale: new V3(1, 1, 1), dur: .45, done: () => { fin(); this.flash(part, GREEN, 1.6); this.zoneFlash(slot.zone, GREEN); } });
  }
  assembleAll() { this.clearHint(); for (const p of this.parts) { cancelTween(p.obj); this.install(p, p.home, true); } }
  returnToBench(part, delay = 0) {
    this.root.attach(part.obj); part.state = 'returning';
    tween(part.obj, { pos: part.bench.pos, quat: part.bench.quat, scale: new V3(this.S, this.S, this.S), dur: .75, arc: .12, delay, done: () => { part.state = 'bench'; } });
  }
  // take everything apart in reverse order; returns seconds until done
  disassemble(start = .5, step = .32) {
    this.clearHint(); this.resetScore(); let d = start;
    this.slots.forEach(s => (s.reveal || []).forEach(m => m.visible = false));
    [...this.slots].reverse().forEach(s => { const p = s.occupant; s.filled = false; s.occupant = null; s.onRemoved?.(); if (!p) return; if (p.tail) p.tail.visible = true; this.returnToBench(p, d); d += step; });
    return d + .8;
  }
  restart() {
    this.clearHint(); this.resetScore();
    for (const s of this.slots) { s.filled = false; s.occupant = null; (s.reveal || []).forEach(m => m.visible = false); s.onRemoved?.(); }
    for (const p of this.parts) { if (p.tail) p.tail.visible = true; if (p.state !== 'bench') this.returnToBench(p); }
  }
  flash(part, color, dur) { part.flash = { color, t0: now(), dur }; }
  zoneFlash(zone, color) { zone.userData.flash = { color, t0: now(), dur: .9 }; }
  targets() { return this.active ? this.parts.filter(p => p.state === 'bench').map(p => p.obj) : []; }
  grab(hand, part) {
    if (!this.active || part.state !== 'bench') return;
    cancelTween(part.obj); part.state = 'held'; hand.held = part; hand.grabT = now(); part.label.visible = false;
    sfx.pick(); haptic(hand, .3, 40);
    if (hand.type === 'xr') {
      hand.ctrl.attach(part.obj); const o = part.obj;
      const c = part.center.clone().multiply(o.scale).applyQuaternion(o.quaternion);
      tween(o, { pos: new V3(0, 0, -.16).sub(c), dur: .25 });
    } else {
      this.root.attach(part.obj); hand.holdDist = Math.min(1.4, Math.max(.45, this.camDist(part) * .7));
    }
    this.say(`Holding: ${part.name}. Place it where it belongs.`, COL.info);
  }
  camDist(part) { return this.camera.position.distanceTo(this.worldCenter(part)); }
  activeZones() { return this.slots.filter(s => !s.filled).map(s => s.zone); }
  pickZone(hand, part) {
    const zs = this.activeZones(), tmp = new V3(), pc = this.worldCenter(part, new V3());
    if (hand.type === 'xr') {
      let best = null, bd = 1e9;
      for (const z of zs) { const d = z.getWorldPosition(tmp).distanceTo(pc), s = z.userData.slot, lim = Math.max(.07, s.radius * .55); if (d < lim) { const sc = d - (s.kind === part.kind ? 1 : 0); if (sc < bd) { bd = sc; best = z; } } }
      if (best) return best;
    }
    const rc = setRay(hand); const hits = rc.intersectObjects(zs, false).filter(h => h.distance < 7);
    if (!hits.length) return null; const m = hits.find(h => h.object.userData.slot.kind === part.kind); return (m || hits[0]).object;
  }
  updateHeld(hand) {
    const p = hand.held; if (!p) return;
    hand.previewZone = this.pickZone(hand, p);
    if (hand.type === 'mouse' && !isTweening(p.obj)) {
      const o = p.obj; let target, tq = null;
      if (hand.previewZone) { target = hand.previewZone.getWorldPosition(new V3()); tq = hand.previewZone.getWorldQuaternion(new THREE.Quaternion()); }
      else { const rc = setRay(hand); target = rc.ray.at(hand.holdDist, new V3()); }
      if (tq) o.quaternion.slerp(tq, .3); else o.quaternion.slerp(p.bench.quat, .15);
      const ws = tq ? this.container.getWorldScale(new V3()).x : this.S; o.scale.lerp(new V3(ws, ws, ws), .3);
      const c = p.center.clone().multiply(o.scale).applyQuaternion(o.quaternion);
      o.position.lerp(target.sub(c), .35);
    }
  }
  release(hand) {
    const p = hand.held; if (!p) return;
    const zone = hand.previewZone || this.pickZone(hand, p);
    hand.held = null; hand.previewZone = null; cancelTween(p.obj); this.root.attach(p.obj);
    const ok = this.evaluate(p, zone);
    if (zone) haptic(hand, ok ? .5 : 1, ok ? 60 : 220);
  }
  dropHeld(hand) { const p = hand.held; if (!p) return; hand.held = null; hand.previewZone = null; this.returnToBench(p); }
  evaluate(part, zone) {
    if (!zone) { this.returnToBench(part); this.say('Put back on the table. Aim at where it belongs to install it.'); return false; }
    const slot = zone.userData.slot, cur = this.currentSlot();
    const okKind = slot.kind === part.kind;
    const inOrder = this.slots.every(s => s.filled || s.index >= slot.index || s.kind === part.kind);
    if (okKind && inOrder) {
      this.install(part, slot); sfx.ok(); this.stepMistakes = 0; this.clearHint();
      if (this.currentSlot()) this.say(`Correct: ${part.name} installed.`, COL.green);
      else { this.onComplete?.(); this.say('Correct! Every part is in place.', COL.green); }
      this.onChange?.(); return true;
    }
    this.stepMistakes++; this.total++;
    this.flash(part, RED, 1.1); this.zoneFlash(zone, RED); sfx.bad();
    const reason = okKind ? `Right place, wrong order. The ${lc(cur.name)} has to go in first.`
      : part.kind === cur.kind ? `That is not where the ${lc(part.name)} goes.`
      : `Not yet. The next part to install is the ${lc(cur.name)}.`;
    this.returnToBench(part, .35);
    if (this.stepMistakes > 2 && !this.hintShown) { this.hintOffered = true; this.say(reason + ' Stuck? Press Show hint.', COL.red); }
    else this.say(reason, COL.red);
    this.onChange?.(); return false;
  }
  showHint() {
    const cur = this.currentSlot(); if (!cur) return;
    this.hintShown = true; this.hints++;
    this.hintPart = this.parts.find(p => p.kind === cur.kind && p.state === 'bench') || this.parts.find(p => p.kind === cur.kind && p.state !== 'installed');
    this.ghost = cur.part.obj.clone(true);
    this.ghost.traverse(o => { if (o.isMesh) { if (o.userData.noGhost) o.visible = false; else { o.material = ghostMat; o.castShadow = false; } } if (o.isSprite) o.visible = false; });
    this.ghost.position.copy(cur.pos); this.ghost.quaternion.copy(cur.quat); this.ghost.scale.set(1, 1, 1); this.container.add(this.ghost);
    this.say('Follow the yellow outline. The right part is pulsing on the table.', COL.amber); this.onChange?.();
  }
  clearHint() { if (this.ghost) { this.ghost.parent?.remove(this.ghost); this.ghost = null; } this.hintPart = null; this.hintShown = false; this.hintOffered = false; }
  setEmissive(part, color, k) {
    const key = color ? color.getHexString() + (k * 50 | 0) : 'none'; if (part.emKey === key) return; part.emKey = key;
    for (const m of part.mats) { if (color) { m.emissive.copy(color); m.emissiveIntensity = k; } else { m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 1; } }
  }
  updateFX(t, hands) {
    const hovered = new Set(hands.filter(h => h.active && h.hover?.type === 'part').map(h => h.hover.part));
    for (const p of this.parts) {
      let c = null, k = 0;
      if (p.flash) { const f = (t - p.flash.t0) / p.flash.dur; if (f >= 1) p.flash = null; else { c = p.flash.color; k = .9 * (1 - f) * (.75 + .25 * Math.sin(t * 20)); } }
      if (!c && p === this.hintPart && p.state === 'bench') { c = AMBER; k = .25 + .25 * Math.sin(t * 5); }
      if (!c && hovered.has(p)) { c = HOVER; k = .22; }
      if (!c && hands.some(h => h.held === p)) { c = HOVER; k = .12; }
      this.setEmissive(p, c, k);
      p.label.visible = p.state === 'bench' && this.active;
    }
    for (const s of this.slots) {
      const z = s.zone, m = z.material, f = z.userData.flash;
      if (f) { const u = (t - f.t0) / f.dur; if (u >= 1) z.userData.flash = null; else { m.color.copy(f.color); m.opacity = .4 * (1 - u); continue; } }
      const prev = hands.some(h => h.previewZone === z);
      m.color.set(0xffffff); m.opacity = prev ? .12 + .05 * Math.sin(t * 8) : 0;
    }
    ghostMat.opacity = .22 + .16 * Math.sin(t * 4);
  }
}
