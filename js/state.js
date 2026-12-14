import { BUILDINGS, CHARACTERS, INITIAL_MISSIONS } from './data.js';
const SAVE_KEY = 'voz_y_espada_save_v1';
export const MAP_SIZE = 14;
export function createInitialTerrain() {
  const grid = Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(0));
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      if (x === 0 || y === 0 || x === MAP_SIZE - 1 || y === MAP_SIZE - 1) grid[y][x] = (x + y) % 3 === 0 ? 5 : 4;
      if (x === 12 && y >= 1 && y <= 12) grid[y][x] = 3;
      if (y === 7 && x >= 2 && x <= 11) grid[y][x] = 2;
      if (x >= 5 && x <= 7 && y >= 4 && y <= 6) grid[y][x] = 1;
    }
  }
  return grid;
}
export function createDefaultState() {
  const loyalty = {};
  for (const c of CHARACTERS) loyalty[c.id] = c.loyalty;
  return {
    version: 1, level: 1, xp: 0,
    resources: { oro: 260, reliquias: 3, fe: 10, madera: 120, piedra: 90, hierro: 30 },
    terrain: createInitialTerrain(),
    buildings: [{ uid: 1, id: 'casa_senorial', x: 6, y: 5 }],
    nextUid: 2,
    army: [{ uid: 101, templateId: 'sir_gawain' }, { uid: 102, templateId: 'juana' }, { uid: 103, templateId: 'soldado' }, { uid: 104, templateId: 'arquero' }],
    claimedMissions: [], battleWins: 0, loyalty, seenIntro: false,
    settings: { quality: 'alta', sound: true, fps: 60 }
  };
}
export class GameState {
  constructor() { this.data = this.load(); }
  load() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { const p = JSON.parse(raw); if (p && p.version === 1) return p; } } catch (_) {}
    return createDefaultState();
  }
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (_) {} }
  reset() { this.data = createDefaultState(); this.save(); }
  xpRequired() { return this.data.level * 100; }
  addXp(amount) {
    this.data.xp += amount;
    let leveledUp = false;
    while (this.data.xp >= this.xpRequired()) { this.data.xp -= this.xpRequired(); this.data.level += 1; leveledUp = true; }
    return leveledUp;
  }
  getPopulation() {
    let cap = 10;
    for (const b of this.data.buildings) { const def = BUILDINGS.find((d) => d.id === b.id); if (def && b.id !== 'casa_senorial') cap += def.pob || 0; }
    return { used: 6 + this.data.army.length * 2, cap };
  }
  canAfford(cost) {
    const r = this.data.resources;
    for (const [k, v] of Object.entries(cost)) { if ((r[k] || 0) < v) return false; }
    return true;
  }
  spend(cost) {
    if (!this.canAfford(cost)) return false;
    for (const [k, v] of Object.entries(cost)) this.data.resources[k] -= v;
    return true;
  }
  hasBuildingAt(x, y) { return this.data.buildings.some((b) => b.x === x && b.y === y); }
  isTileBuildable(x, y) {
    if (x < 1 || y < 1 || x >= MAP_SIZE - 1 || y >= MAP_SIZE - 1) return false;
    const t = this.data.terrain[y][x];
    if (t === 3 || t === 4 || t === 5) return false;
    return !this.hasBuildingAt(x, y);
  }
  collectEconomyTick() {
    const mult = this.data.level >= 3 ? 1.15 : 1;
    for (const b of this.data.buildings) {
      const def = BUILDINGS.find((d) => d.id === b.id);
      if (!def || !def.yield) continue;
      for (const [k, v] of Object.entries(def.yield)) this.data.resources[k] = (this.data.resources[k] || 0) + Math.round(v * mult);
    }
  }
  isMissionComplete(m) {
    if (m.reqType === 'build') return this.data.buildings.filter((b) => b.id === m.reqTarget).length >= m.reqCount;
    if (m.reqType === 'build_set') return m.reqTargets.every((tid) => this.data.buildings.some((b) => b.id === tid));
    if (m.reqType === 'battle_wins') return this.data.battleWins >= m.reqCount && this.data.buildings.some((b) => b.id === 'cuartel');
    return false;
  }
  getActiveMissions() { return INITIAL_MISSIONS.filter((m) => !this.data.claimedMissions.includes(m.id)); }
}
