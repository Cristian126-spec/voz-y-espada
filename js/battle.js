import { CHARACTERS, UNIT_TEMPLATES } from './data.js';
export const B_COLS = 8;
export const B_ROWS = 6;
export class TacticalBattle {
  constructor(state, atlas, sound, callbacks) {
    this.state = state; this.atlas = atlas; this.sound = sound; this.cb = callbacks;
    this.active = false; this.phase = 'deploy'; this.activeTab = 'mis-unidades';
    this.selectedRosterUid = null; this.selectedUnit = null; this.units = []; this.floatingTexts = []; this.atkBonus = 0;
  }
  start() {
    this.active = true; this.phase = 'deploy'; this.activeTab = 'mis-unidades';
    this.selectedRosterUid = this.state.data.army[0]?.uid || null; this.selectedUnit = null; this.floatingTexts = []; this.atkBonus = 0;
    const lv = this.state.data.level;
    this.units = [this.makeUnit('saqueador', 'enemy', 6, 1, lv), this.makeUnit('saqueador', 'enemy', 6, 4, lv), this.makeUnit('saqueador', 'enemy', 7, 2, lv + 1)];
    this.cb.onHudUpdate();
  }
  makeUnit(templateId, team, gx, gy, lvScale = 1) {
    const tpl = UNIT_TEMPLATES[templateId];
    const bonus = team === 'enemy' ? (lvScale - 1) * 4 : 0;
    return { uid: Math.random().toString(36).slice(2), templateId, name: tpl.name, spriteId: tpl.spriteId, team, gx, gy, hp: tpl.hp + bonus, maxHp: tpl.hp + bonus, atk: tpl.atk + Math.floor(bonus / 2), move: tpl.move, range: tpl.range, isHero: !!tpl.isHero, charId: tpl.charId || null, moved: false, acted: false, skillUsed: false, animFrame: 0 };
  }
  isDeployed(rosterUid) { return this.units.some((u) => u.rosterUid === rosterUid); }
  unitAt(gx, gy) { return this.units.find((u) => u.hp > 0 && u.gx === gx && u.gy === gy) || null; }
  handleTileClick(gx, gy) {
    if (!this.active || gx < 0 || gy < 0 || gx >= B_COLS || gy >= B_ROWS) return;
    if (this.phase === 'deploy') {
      if (gx > 1) { this.cb.toast('Despliega tus unidades en las casillas azules de la izquierda.'); return; }
      if (this.unitAt(gx, gy)) return;
      if (!this.selectedRosterUid) { this.cb.toast('Selecciona una unidad de "Mis unidades" abajo.'); return; }
      const rosterItem = this.state.data.army.find((a) => a.uid === this.selectedRosterUid);
      if (!rosterItem || this.isDeployed(rosterItem.uid)) { this.cb.toast('Esa unidad ya está desplegada.'); return; }
      const u = this.makeUnit(rosterItem.templateId, 'player', gx, gy);
      u.rosterUid = rosterItem.uid;
      this.units.push(u);
      this.sound.playBuild();
      const next = this.state.data.army.find((a) => !this.isDeployed(a.uid));
      this.selectedRosterUid = next ? next.uid : null;
      this.cb.onHudUpdate();
      return;
    }
    if (this.phase !== 'player') return;
    const clicked = this.unitAt(gx, gy);
    if (clicked && clicked.team === 'player') { this.selectedUnit = clicked; this.sound.playClick(); this.cb.onHudUpdate(); return; }
    if (!this.selectedUnit) return;
    const su = this.selectedUnit;
    const dist = Math.abs(su.gx - gx) + Math.abs(su.gy - gy);
    if (clicked && clicked.team === 'enemy' && !su.acted && dist <= su.range) {
      this.performAttack(su, clicked, 1); su.acted = true; su.moved = true; this.checkBattleEnd(); this.cb.onHudUpdate(); return;
    }
    if (!clicked && !su.moved && dist <= su.move) { su.gx = gx; su.gy = gy; su.moved = true; this.sound.playClick(); this.cb.onHudUpdate(); }
  }
  performAttack(attacker, target, mult = 1) {
    const dmg = Math.round((attacker.atk + (attacker.team === 'player' ? this.atkBonus : 0)) * mult);
    target.hp = Math.max(0, target.hp - dmg);
    attacker.animFrame = 3;
    setTimeout(() => { attacker.animFrame = 0; }, 280);
    this.sound.playHit();
    this.floatingTexts.push({ gx: target.gx, gy: target.gy, text: `-${dmg}`, color: '#ff5252', ttl: 0.9 });
  }
  useHeroSkill() {
    if (this.phase !== 'player' || !this.selectedUnit || !this.selectedUnit.isHero || this.selectedUnit.skillUsed) return;
    const u = this.selectedUnit;
    const ch = CHARACTERS.find((c) => c.id === u.charId);
    if (!ch) return;
    if (this.state.data.resources.fe < ch.skillCostFe) { this.cb.toast(`Necesitas ${ch.skillCostFe} de Fe.`); return; }
    this.state.data.resources.fe -= ch.skillCostFe;
    u.skillUsed = true;
    this.sound.playFaith();
    if (ch.id === 'juana') {
      for (const ally of this.units) { if (ally.team === 'player' && ally.hp > 0) { ally.hp = Math.min(ally.maxHp, ally.hp + 18); this.floatingTexts.push({ gx: ally.gx, gy: ally.gy, text: '+18 PV', color: '#81c784', ttl: 1.0 }); } }
      this.atkBonus += 4;
      this.cb.toast('¡Luz de las Voces! Aliados curados y +4 ATQ.');
    } else if (ch.id === 'sir_gawain') {
      const enemy = this.units.find((e) => e.team === 'enemy' && e.hp > 0 && (Math.abs(e.gx - u.gx) + Math.abs(e.gy - u.gy)) <= u.range + 1);
      if (enemy) { this.performAttack(u, enemy, 2); this.cb.toast('¡Golpe de la Mesa! Daño doble.'); }
      else { this.state.data.resources.fe += ch.skillCostFe; u.skillUsed = false; this.cb.toast('Acércate a un enemigo para usar Golpe de la Mesa.'); return; }
    } else { this.atkBonus += 3; this.cb.toast('¡Estandarte Real! +3 ATQ a todo el ejército.'); }
    this.checkBattleEnd(); this.cb.onHudUpdate();
  }
  startCombat() {
    if (!this.units.some((u) => u.team === 'player')) { this.cb.toast('Despliega al menos una unidad antes de iniciar.'); return; }
    this.phase = 'player'; this.selectedUnit = this.units.find((u) => u.team === 'player') || null; this.cb.onHudUpdate();
  }
  endPlayerTurn() {
    if (this.phase !== 'player') return;
    this.phase = 'enemy'; this.selectedUnit = null; this.cb.onHudUpdate();
    setTimeout(() => {
      if (!this.active) return;
      const enemies = this.units.filter((u) => u.team === 'enemy' && u.hp > 0);
      for (const e of enemies) {
        const players = this.units.filter((u) => u.team === 'player' && u.hp > 0);
        if (!players.length) break;
        players.sort((a, b) => (Math.abs(a.gx - e.gx) + Math.abs(a.gy - e.gy)) - (Math.abs(b.gx - e.gx) + Math.abs(b.gy - e.gy)));
        const target = players[0];
        let dist = Math.abs(target.gx - e.gx) + Math.abs(target.gy - e.gy);
        for (let step = 0; step < e.move && dist > e.range; step++) {
          const dx = Math.sign(target.gx - e.gx); const dy = Math.sign(target.gy - e.gy);
          const nx = dx !== 0 && !this.unitAt(e.gx + dx, e.gy) ? e.gx + dx : e.gx;
          const ny = nx === e.gx && dy !== 0 && !this.unitAt(e.gx, e.gy + dy) ? e.gy + dy : e.gy;
          if (nx === e.gx && ny === e.gy) break;
          e.gx = nx; e.gy = ny; dist = Math.abs(target.gx - e.gx) + Math.abs(target.gy - e.gy);
        }
        if (dist <= e.range) this.performAttack(e, target, 1);
      }
      if (!this.checkBattleEnd()) {
        for (const u of this.units) { u.moved = false; u.acted = false; }
        this.phase = 'player'; this.selectedUnit = this.units.find((u) => u.team === 'player' && u.hp > 0) || null; this.cb.onHudUpdate();
      }
    }, 550);
  }
  checkBattleEnd() {
    const aliveP = this.units.some((u) => u.team === 'player' && u.hp > 0);
    const aliveE = this.units.some((u) => u.team === 'enemy' && u.hp > 0);
    if (!aliveE) { this.phase = 'ended'; this.active = false; this.cb.onEnd(true); return true; }
    if (!aliveP) { this.phase = 'ended'; this.active = false; this.cb.onEnd(false); return true; }
    return false;
  }
  update(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) { this.floatingTexts[i].ttl -= dt; if (this.floatingTexts[i].ttl <= 0) this.floatingTexts.splice(i, 1); }
  }
}
