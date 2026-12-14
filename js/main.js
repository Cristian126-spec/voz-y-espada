import { AssetAtlas } from './atlas.js';
import { SoundEngine } from './audio.js';
import { BUILDINGS, CHARACTERS, INITIAL_MISSIONS, LEVEL_UNLOCKS, STORY_SCENES, UNIT_TEMPLATES } from './data.js';
import { GameState, MAP_SIZE } from './state.js';
import { B_COLS, B_ROWS, TacticalBattle } from './battle.js';

const CANVAS_W = 960, CANVAS_H = 540, TILE_W = 64, TILE_H = 32;
const TERRAIN_IDS = ['tile_pasto', 'tile_piedra', 'tile_camino', 'tile_agua', 'tile_roble', 'tile_rocas'];
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;

const atlas = new AssetAtlas();
const sound = new SoundEngine();
const state = new GameState();
sound.enabled = state.data.settings.sound;

const cam = { x: CANVAS_W * 0.5, y: 120, zoom: 1.0, targetX: null, targetY: null };
const pointers = new Map();
let dragOrigin = null, dragMoved = false, pinchStartDist = 0, pinchStartZoom = 1;
let mode = 'kingdom', pendingBuildId = null, hoverTile = { x: -1, y: -1 }, paused = false;
let dialogQueue = [], dialogOnDone = null, dialogGotoTile = null;

const terrainCache = document.createElement('canvas');
terrainCache.width = 1100; terrainCache.height = 620;
const terrainCtx = terrainCache.getContext('2d');
terrainCtx.imageSmoothingEnabled = false;
const CACHE_OX = terrainCache.width * 0.5, CACHE_OY = 80;
let terrainDirty = true;

const npcs = [
  { spriteId: 'sprite_sir_gawain', x: 6.2, y: 6.2, tx: 7.5, ty: 6.0, frame: 0, timer: 0 },
  { spriteId: 'sprite_juana', x: 5.5, y: 6.5, tx: 5.5, ty: 4.5, frame: 0, timer: 0 },
  { spriteId: 'sprite_maese_thibault', x: 6.8, y: 5.8, tx: 6.8, ty: 7.0, frame: 0, timer: 0 }
];

const battle = new TacticalBattle(state, atlas, sound, { toast, onHudUpdate: () => renderBattleHud(), onEnd: (won) => handleBattleEnd(won) });

function isoToLocal(gx, gy, out) { out.x = (gx - gy) * (TILE_W * 0.5); out.y = (gx + gy) * (TILE_H * 0.5); }
function screenToIso(sx, sy, ox, oy, zoom) {
  const lx = (sx - ox) / zoom, ly = (sy - oy) / zoom;
  return { x: Math.floor((lx / (TILE_W * 0.5) + ly / (TILE_H * 0.5)) * 0.5), y: Math.floor((ly / (TILE_H * 0.5) - lx / (TILE_W * 0.5)) * 0.5) };
}
function rebuildTerrainCache() {
  terrainCtx.clearRect(0, 0, terrainCache.width, terrainCache.height);
  const pos = { x: 0, y: 0 };
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
    isoToLocal(x, y, pos);
    atlas.draw(terrainCtx, TERRAIN_IDS[state.data.terrain[y][x]] || 'tile_pasto', 0, CACHE_OX + pos.x, CACHE_OY + pos.y + TILE_H, 1, false);
  }
  terrainDirty = false;
}
function toast(msg) {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg; box.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
function updateHud() {
  const r = state.data.resources;
  document.getElementById('hud-oro').textContent = r.oro;
  document.getElementById('hud-reliquias').textContent = r.reliquias;
  document.getElementById('hud-fe').textContent = r.fe;
  document.getElementById('hud-madera').textContent = r.madera;
  document.getElementById('hud-piedra').textContent = r.piedra;
  document.getElementById('hud-hierro').textContent = r.hierro;
  const pob = state.getPopulation();
  document.getElementById('hud-pob').textContent = `${pob.used}/${pob.cap}`;
  document.getElementById('hud-nivel').textContent = state.data.level;
  document.getElementById('hud-xp-bar').style.width = `${Math.min(100, Math.round((state.data.xp / state.xpRequired()) * 100))}%`;
  const activeMissions = state.getActiveMissions();
  const readyCount = activeMissions.filter((m) => state.isMissionComplete(m)).length;
  document.getElementById('badge-missions').textContent = readyCount > 0 ? `✓${readyCount}` : activeMissions.length;
}
function hydrateHudIcons() { document.querySelectorAll('[data-icon]').forEach((img) => { const url = atlas.getUrl(img.dataset.icon); if (url) img.src = url; }); }
function grantXp(amount) {
  const leveled = state.addXp(amount); updateHud();
  if (leveled) {
    sound.playLevelUp();
    const lv = state.data.level;
    openModal(`¡Nuevo nivel! — Nivel ${lv}`, `<div style="text-align:center;padding:10px;"><p style="font-size:18px;color:var(--gold);font-weight:bold;">Has alcanzado el Nivel ${lv}</p><p><strong>Desbloqueado:</strong> ${LEVEL_UNLOCKS[lv] || 'Nuevas bonificaciones de feudo y prestigio real.'}</p><button class="btn-medieval primary" id="btn-lvl-ok">¡Por Valombre!</button></div>`);
    document.getElementById('btn-lvl-ok').onclick = closeModal;
  }
}
async function startDialog(scenes, onDone = null, gotoTile = null) {
  dialogQueue = [...scenes]; dialogOnDone = onDone; dialogGotoTile = gotoTile;
  document.getElementById('dialog-overlay').classList.remove('hidden');
  await showNextDialogLine();
}
async function showNextDialogLine() {
  if (!dialogQueue.length) { document.getElementById('dialog-overlay').classList.add('hidden'); if (dialogOnDone) dialogOnDone(); return; }
  const line = dialogQueue.shift();
  const ch = CHARACTERS.find((c) => c.id === line.char) || CHARACTERS[0];
  await Promise.all([atlas.loadAsset(line.bg), atlas.loadAsset(ch.portraitId)]);
  document.getElementById('dialog-bg').src = atlas.getUrl(line.bg);
  document.getElementById('dialog-portrait').src = atlas.getUrl(ch.portraitId);
  document.getElementById('dialog-speaker').textContent = ch.name;
  document.getElementById('dialog-role').textContent = ch.title;
  document.getElementById('dialog-text').textContent = line.text;
  const gotoBtn = document.getElementById('btn-dialog-goto');
  if (dialogGotoTile && dialogQueue.length === 0) {
    gotoBtn.classList.remove('hidden');
    gotoBtn.onclick = () => { document.getElementById('dialog-overlay').classList.add('hidden'); panCameraToTile(dialogGotoTile[0], dialogGotoTile[1]); };
  } else gotoBtn.classList.add('hidden');
}
function panCameraToTile(gx, gy) {
  const pos = { x: 0, y: 0 }; isoToLocal(gx, gy, pos);
  cam.targetX = CANVAS_W * 0.5 - pos.x * cam.zoom; cam.targetY = CANVAS_H * 0.5 - pos.y * cam.zoom;
  toast('Cámara centrada en el objetivo.');
}
function openModal(title, htmlBody, tabs = null, onTabClick = null) {
  document.getElementById('modal-title').textContent = title;
  const tabsEl = document.getElementById('modal-tabs');
  if (tabs && tabs.length) {
    tabsEl.classList.remove('hidden');
    tabsEl.innerHTML = tabs.map((t, i) => `<button class="tab-btn ${i === 0 ? 'active' : ''}" data-tab="${t}">${t}</button>`).join('');
    tabsEl.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.onclick = () => { sound.playClick(); tabsEl.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active')); btn.classList.add('active'); if (onTabClick) onTabClick(btn.dataset.tab); };
    });
  } else { tabsEl.classList.add('hidden'); tabsEl.innerHTML = ''; }
  document.getElementById('modal-body').innerHTML = htmlBody;
  document.getElementById('modal-overlay').classList.remove('hidden');
}
function closeModal() { sound.playClick(); document.getElementById('modal-overlay').classList.add('hidden'); }
function openShop(initialCat = 'Viviendas') {
  const cats = ['Viviendas', 'Producción', 'Reino', 'Militar', 'Ofertas'];
  const renderCat = (cat) => {
    const items = BUILDINGS.filter((b) => !b.unique && b.cat === cat);
    document.getElementById('modal-body').innerHTML = `<div class="grid-cards">${items.map((b) => {
      const locked = state.data.level < b.levelReq;
      const can = !locked && state.canAfford(b.cost);
      const costStr = Object.entries(b.cost).map(([k, v]) => `${v} ${k}`).join(' · ');
      return `<div class="item-card"><img class="thumb" src="${atlas.getUrl(b.spriteId)}" alt="${b.name}" /><strong>${b.name}</strong><small>${b.desc}</small><small style="color:var(--gold-soft)">Costo: ${costStr}</small>${locked ? `<button class="btn-medieval" disabled>🔒 Requiere Nv.${b.levelReq}</button>` : `<button class="btn-medieval primary" data-buy="${b.id}" ${can ? '' : 'disabled'}>Construir</button>`}</div>`;
    }).join('')}</div>`;
    document.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.onclick = () => { pendingBuildId = btn.dataset.buy; closeModal(); document.getElementById('build-banner').classList.remove('hidden'); document.getElementById('build-banner-text').textContent = `Toca una casilla libre para construir: ${BUILDINGS.find((x) => x.id === pendingBuildId).name}`; };
    });
  };
  openModal('Tienda de Construcción', '', cats, renderCat); renderCat(initialCat);
}
function openMissions() {
  const active = state.getActiveMissions();
  if (!active.length) { openModal('Misiones de Valombre', '<p>¡Todas las misiones iniciales de Maese Thibault han sido completadas!</p>'); return; }
  openModal('Misiones — Maese Thibault', active.map((m) => {
    const done = state.isMissionComplete(m);
    return `<div class="item-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong>${m.title}</strong><span style="color:${done ? '#81c784' : 'var(--gold-soft)'}">${done ? '✓ Completada' : 'En progreso'}</span></div><p style="margin:2px 0;font-size:13px;">${m.desc}</p><small>Recompensa: ${m.reward.oro} Oro, ${m.reward.fe} Fe, ${m.reward.reliquias} Reliquia(s), ${m.reward.xp} XP</small><div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;"><button class="btn-medieval" data-brief="${m.id}">💬 Consultar a Thibault</button><button class="btn-medieval" data-goto="${m.gotoTile.join(',')}">📍 Ir allí</button>${done ? `<button class="btn-medieval primary" data-claim="${m.id}">🎁 Cobrar</button>` : ''}</div></div>`;
  }).join(''));
  document.querySelectorAll('[data-goto]').forEach((btn) => { btn.onclick = () => { const [gx, gy] = btn.dataset.goto.split(',').map(Number); closeModal(); panCameraToTile(gx, gy); }; });
  document.querySelectorAll('[data-brief]').forEach((btn) => { btn.onclick = () => { const m = INITIAL_MISSIONS.find((x) => x.id === btn.dataset.brief); closeModal(); startDialog([{ bg: 'bg_salon_feudo', char: 'maese_thibault', text: m.intro }], null, m.gotoTile); }; });
  document.querySelectorAll('[data-claim]').forEach((btn) => {
    btn.onclick = () => {
      const m = INITIAL_MISSIONS.find((x) => x.id === btn.dataset.claim);
      if (!m || state.data.claimedMissions.includes(m.id)) return;
      state.data.claimedMissions.push(m.id);
      state.data.resources.oro += m.reward.oro; state.data.resources.fe += m.reward.fe; state.data.resources.reliquias += m.reward.reliquias;
      sound.playCoin(); state.save(); closeModal(); toast(`¡Misión completada: ${m.title}!`); grantXp(m.reward.xp); updateHud();
    };
  });
}
async function openHeroes() {
  openModal('Mesa Redonda y Corte', '<p>Cargando retratos...</p>');
  await Promise.all(CHARACTERS.map((c) => atlas.loadAsset(c.portraitId)));
  document.getElementById('modal-body').innerHTML = `<div class="grid-cards">${CHARACTERS.map((c) => {
    const loy = state.data.loyalty[c.id] ?? c.loyalty;
    return `<div class="item-card"><img class="portrait-thumb" src="${atlas.getUrl(c.portraitId)}" alt="${c.name}" /><strong>${c.name}</strong><small style="color:var(--gold-soft)">${c.title}</small><small>${c.bio}</small>${c.skillName ? `<small><strong>Habilidad (${c.skillCostFe} Fe):</strong> ${c.skillName}</small>` : ''}<div style="font-size:12px;">Lealtad: ${loy}%</div><div class="loyalty-bar"><div class="loyalty-fill" style="width:${loy}%"></div></div></div>`;
  }).join('')}</div>`;
}
function openSettings() {
  const s = state.data.settings;
  openModal('Ajustes y Crónicas', `<div style="display:grid;gap:10px;"><label style="display:flex;justify-content:space-between;align-items:center;"><span>Calidad gráfica</span><select id="set-quality" class="btn-medieval"><option value="alta" ${s.quality === 'alta' ? 'selected' : ''}>Alta</option><option value="baja" ${s.quality === 'baja' ? 'selected' : ''}>Baja</option></select></label><label style="display:flex;justify-content:space-between;align-items:center;"><span>Límite de FPS</span><select id="set-fps" class="btn-medieval"><option value="60" ${s.fps === 60 ? 'selected' : ''}>60 FPS</option><option value="30" ${s.fps === 30 ? 'selected' : ''}>30 FPS</option></select></label><label style="display:flex;justify-content:space-between;align-items:center;"><span>Sonido WebAudio</span><button id="set-sound" class="btn-medieval">${s.sound ? '🔊 Activado' : '🔇 Silencio'}</button></label><div style="border-top:1px solid rgba(212,175,55,0.3);padding-top:8px;font-size:13px;"><strong>Créditos:</strong> Basado en <em>La muerte de Arturo</em> (Thomas Malory) y <em>Recuerdos personales de Juana de Arco</em> (Mark Twain).</div><div style="display:flex;gap:8px;justify-content:flex-end;"><button id="btn-save-now" class="btn-medieval primary">💾 Guardar ahora</button><button id="btn-reset-save" class="btn-medieval danger">Reiniciar partida</button></div></div>`);
  document.getElementById('set-quality').onchange = (e) => { s.quality = e.target.value; state.save(); };
  document.getElementById('set-fps').onchange = (e) => { s.fps = Number(e.target.value); state.save(); };
  document.getElementById('set-sound').onclick = (e) => { s.sound = !s.sound; sound.enabled = s.sound; e.target.textContent = s.sound ? '🔊 Activado' : '🔇 Silencio'; state.save(); };
  document.getElementById('btn-save-now').onclick = () => { state.save(); toast('Partida guardada en localStorage.'); };
  document.getElementById('btn-reset-save').onclick = () => { state.reset(); terrainDirty = true; updateHud(); closeModal(); toast('Partida reiniciada.'); };
}
function enterBattleMode() {
  mode = 'battle'; pendingBuildId = null;
  document.getElementById('build-banner').classList.add('hidden');
  document.getElementById('hud-bottom').classList.add('hidden');
  document.getElementById('battle-hud').classList.remove('hidden');
  battle.start();
}
function exitBattleMode() {
  mode = 'kingdom';
  document.getElementById('battle-hud').classList.add('hidden');
  document.getElementById('hud-bottom').classList.remove('hidden');
  updateHud();
}
function handleBattleEnd(won) {
  exitBattleMode();
  if (won) {
    state.data.battleWins += 1; state.data.resources.oro += 90; state.data.resources.reliquias += 1;
    state.data.loyalty.sir_gawain = Math.min(100, state.data.loyalty.sir_gawain + 5);
    state.save(); sound.playLevelUp(); toast('¡Victoria táctica! +90 Oro, +1 Reliquia, +60 XP.'); grantXp(60);
    if (state.data.battleWins === 1) startDialog(STORY_SCENES.victory_skirmish);
  } else toast('Retirada táctica. Reagrupa tus tropas en el Cuartel.');
}
function renderBattleHud() {
  const phaseEl = document.getElementById('battle-phase-label');
  const startBtn = document.getElementById('btn-start-combat');
  const endTurnBtn = document.getElementById('btn-end-turn');
  if (battle.phase === 'deploy') { phaseEl.textContent = 'Fase de Despliegue — Toca casillas azules para colocar unidades'; startBtn.classList.remove('hidden'); endTurnBtn.classList.add('hidden'); }
  else if (battle.phase === 'player') { phaseEl.textContent = `Tu Turno — Fe disponible: ${state.data.resources.fe}`; startBtn.classList.add('hidden'); endTurnBtn.classList.remove('hidden'); }
  else { phaseEl.textContent = 'Turno Enemigo...'; startBtn.classList.add('hidden'); endTurnBtn.classList.add('hidden'); }
  const infoEl = document.getElementById('battle-selected-info');
  if (battle.selectedUnit) {
    const u = battle.selectedUnit; const ch = u.charId ? CHARACTERS.find((c) => c.id === u.charId) : null;
    infoEl.innerHTML = `${u.name} (PV ${u.hp}/${u.maxHp} · ATQ ${u.atk}) ` + (ch && ch.skillName && !u.skillUsed && battle.phase === 'player' ? `<button id="btn-hero-skill" class="btn-medieval primary" style="min-height:34px;padding:4px 10px;">✨ ${ch.skillName} (${ch.skillCostFe} Fe)</button>` : '');
    const skBtn = document.getElementById('btn-hero-skill'); if (skBtn) skBtn.onclick = () => battle.useHeroSkill();
  } else infoEl.textContent = battle.phase === 'deploy' ? 'Elige una unidad y toca una casilla azul' : 'Toca una unidad aliada';
  const cardsRow = document.getElementById('battle-cards-row');
  if (battle.activeTab === 'mis-unidades') {
    cardsRow.innerHTML = state.data.army.map((item) => {
      const tpl = UNIT_TEMPLATES[item.templateId]; const deployed = battle.isDeployed(item.uid); const sel = battle.selectedRosterUid === item.uid;
      return `<div class="unit-card ${sel ? 'selected' : ''}" data-roster="${item.uid}"><div class="unit-card-title">${tpl.name} ${deployed ? '✓' : ''}</div><div>PV: ${tpl.hp} · ATQ: ${tpl.atk}</div><div style="color:var(--gold-soft)">Costo: ${tpl.cost > 0 ? tpl.cost + ' Oro' : 'Héroe'}</div></div>`;
    }).join('');
    cardsRow.querySelectorAll('[data-roster]').forEach((el) => { el.onclick = () => { battle.selectedRosterUid = Number(el.dataset.roster); renderBattleHud(); }; });
  } else {
    cardsRow.innerHTML = [UNIT_TEMPLATES.soldado, UNIT_TEMPLATES.arquero].map((tpl) => `<div class="unit-card" data-recruit="${tpl.id}"><div class="unit-card-title">+ ${tpl.name}</div><div>PV: ${tpl.hp} · ATQ: ${tpl.atk}</div><div style="color:var(--gold-soft)">Reclutar: ${tpl.cost} Oro</div></div>`).join('');
    cardsRow.querySelectorAll('[data-recruit]').forEach((el) => {
      el.onclick = () => {
        const tpl = UNIT_TEMPLATES[el.dataset.recruit];
        if (!state.spend({ oro: tpl.cost })) { toast('Oro insuficiente para reclutar.'); return; }
        const uid = Date.now() + Math.floor(Math.random() * 999);
        state.data.army.push({ uid, templateId: tpl.id }); battle.selectedRosterUid = uid; sound.playCoin(); updateHud(); toast(`${tpl.name} reclutado.`);
        battle.activeTab = 'mis-unidades';
        document.querySelectorAll('[data-btab]').forEach((b) => b.classList.toggle('active', b.dataset.btab === 'mis-unidades'));
        renderBattleHud();
      };
    });
  }
}
function getCanvasCoords(clientX, clientY) { const r = canvas.getBoundingClientRect(); return { x: ((clientX - r.left) / r.width) * CANVAS_W, y: ((clientY - r.top) / r.height) * CANVAS_H }; }
canvas.addEventListener('pointerdown', (e) => {
  sound.unlock(); canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) { dragOrigin = { x: e.clientX, y: e.clientY, camX: cam.x, camY: cam.y }; dragMoved = false; }
  else if (pointers.size === 2) { const pts = [...pointers.values()]; pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y); pinchStartZoom = cam.zoom; }
});
canvas.addEventListener('pointermove', (e) => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const cpos = getCanvasCoords(e.clientX, e.clientY);
  if (mode === 'kingdom') hoverTile = screenToIso(cpos.x, cpos.y, cam.x, cam.y, cam.zoom);
  if (mode === 'kingdom' && pointers.size === 1 && dragOrigin) {
    const dx = e.clientX - dragOrigin.x, dy = e.clientY - dragOrigin.y;
    if (Math.hypot(dx, dy) > 6) dragMoved = true;
    const rect = canvas.getBoundingClientRect();
    cam.targetX = null; cam.targetY = null;
    cam.x = dragOrigin.camX + (dx / rect.width) * CANVAS_W; cam.y = dragOrigin.camY + (dy / rect.height) * CANVAS_H;
  } else if (mode === 'kingdom' && pointers.size === 2 && pinchStartDist > 0) {
    const pts = [...pointers.values()]; const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    cam.zoom = Math.max(0.65, Math.min(2.0, pinchStartZoom * (d / pinchStartDist)));
  }
});
canvas.addEventListener('pointerup', (e) => {
  const wasTap = !dragMoved && pointers.size <= 1;
  pointers.delete(e.pointerId); if (pointers.size === 0) dragOrigin = null;
  if (!wasTap) return;
  const cpos = getCanvasCoords(e.clientX, e.clientY);
  if (mode === 'battle') { const tile = screenToIso(cpos.x, cpos.y, CANVAS_W * 0.5, 130, 1.15); battle.handleTileClick(tile.x, tile.y); return; }
  if (pendingBuildId) {
    const tile = screenToIso(cpos.x, cpos.y, cam.x, cam.y, cam.zoom);
    const def = BUILDINGS.find((b) => b.id === pendingBuildId);
    if (!state.isTileBuildable(tile.x, tile.y)) { toast('Casilla ocupada o no construible.'); return; }
    if (!state.spend(def.cost)) { toast('Recursos insuficientes.'); return; }
    state.data.buildings.push({ uid: state.data.nextUid++, id: def.id, x: tile.x, y: tile.y });
    pendingBuildId = null; document.getElementById('build-banner').classList.add('hidden');
    sound.playBuild(); state.save(); toast(`${def.name} construido.`); grantXp(def.xp); updateHud();
  }
});
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'kingdom') cam.zoom = Math.max(0.65, Math.min(2.0, cam.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); }, { passive: false });

function drawIsoDiamond(cx, cy, strokeColor, fillColor, scale = 1) {
  const hw = TILE_W * 0.5 * scale, hh = TILE_H * 0.5 * scale;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + hw, cy + hh); ctx.lineTo(cx, cy + hh * 2); ctx.lineTo(cx - hw, cy + hh); ctx.closePath();
  if (fillColor) { ctx.fillStyle = fillColor; ctx.fill(); }
  if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = 1.5; ctx.stroke(); }
}
const tmpPos = { x: 0, y: 0 };
function renderKingdom() {
  ctx.fillStyle = '#142018'; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  if (terrainDirty) rebuildTerrainCache();
  ctx.save(); ctx.translate(Math.round(cam.x), Math.round(cam.y)); ctx.scale(cam.zoom, cam.zoom);
  ctx.drawImage(terrainCache, -CACHE_OX, -CACHE_OY);
  if (pendingBuildId && hoverTile.x >= 0 && hoverTile.y >= 0 && hoverTile.x < MAP_SIZE && hoverTile.y < MAP_SIZE) {
    isoToLocal(hoverTile.x, hoverTile.y, tmpPos);
    const ok = state.isTileBuildable(hoverTile.x, hoverTile.y);
    drawIsoDiamond(tmpPos.x, tmpPos.y, ok ? '#81c784' : '#ef5350', ok ? 'rgba(129,199,132,0.3)' : 'rgba(239,83,80,0.3)');
  }
  const sorted = [...state.data.buildings].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const b of sorted) {
    isoToLocal(b.x, b.y, tmpPos);
    const sx = cam.x + tmpPos.x * cam.zoom, sy = cam.y + tmpPos.y * cam.zoom;
    if (sx < -160 || sx > CANVAS_W + 160 || sy < -160 || sy > CANVAS_H + 160) continue;
    const def = BUILDINGS.find((d) => d.id === b.id);
    if (def) atlas.draw(ctx, def.spriteId, 0, tmpPos.x, tmpPos.y + TILE_H + 8, 0.85, false);
  }
  for (const n of npcs) { isoToLocal(n.x, n.y, tmpPos); atlas.draw(ctx, n.spriteId, n.frame, tmpPos.x, tmpPos.y + TILE_H, 1.35, n.tx < n.x); }
  ctx.restore();
}
function renderBattle() {
  ctx.fillStyle = '#18222e'; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const ox = CANVAS_W * 0.5, oy = 130, sc = 1.15;
  for (let y = 0; y < B_ROWS; y++) for (let x = 0; x < B_COLS; x++) {
    isoToLocal(x, y, tmpPos); const sx = ox + tmpPos.x * sc, sy = oy + tmpPos.y * sc;
    atlas.draw(ctx, (x + y) % 2 === 0 ? 'tile_pasto' : 'tile_camino', 0, sx, sy + TILE_H * sc, sc, false);
    if (battle.phase === 'deploy' && x <= 1) drawIsoDiamond(sx, sy, '#64b5f6', 'rgba(100,181,246,0.28)', sc);
    else if (battle.phase === 'player' && battle.selectedUnit) {
      const su = battle.selectedUnit, dist = Math.abs(su.gx - x) + Math.abs(su.gy - y), occ = battle.unitAt(x, y);
      if (occ && occ.team === 'enemy' && !su.acted && dist <= su.range) drawIsoDiamond(sx, sy, '#ff5252', 'rgba(255,82,82,0.35)', sc);
      else if (!occ && !su.moved && dist > 0 && dist <= su.move) drawIsoDiamond(sx, sy, '#64b5f6', 'rgba(100,181,246,0.25)', sc);
    }
  }
  const alive = battle.units.filter((u) => u.hp > 0).sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  for (const u of alive) {
    isoToLocal(u.gx, u.gy, tmpPos);
    const sx = ox + tmpPos.x * sc, sy = oy + tmpPos.y * sc + TILE_H * sc * 0.7;
    if (battle.selectedUnit === u) drawIsoDiamond(ox + tmpPos.x * sc, oy + tmpPos.y * sc, '#ffd54f', 'rgba(255,213,79,0.25)', sc);
    atlas.draw(ctx, u.spriteId, u.animFrame, sx, sy, 1.55, u.team === 'enemy');
    const bw = 34; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(sx - bw / 2, sy - 54, bw, 5);
    ctx.fillStyle = u.team === 'player' ? '#4caf50' : '#ef5350'; ctx.fillRect(sx - bw / 2, sy - 54, Math.round(bw * (u.hp / u.maxHp)), 5);
  }
  for (const ft of battle.floatingTexts) {
    isoToLocal(ft.gx, ft.gy, tmpPos); ctx.font = 'bold 16px Georgia'; ctx.fillStyle = ft.color; ctx.textAlign = 'center';
    ctx.fillText(ft.text, ox + tmpPos.x * sc, oy + tmpPos.y * sc - 20 * (1 - ft.ttl));
  }
}

let lastTime = performance.now(), accum = 0, slowFrames = 0, econTimer = 0;
function gameLoop(now) {
  requestAnimationFrame(gameLoop);
  if (paused) { lastTime = now; return; }
  const rawDt = Math.min(0.1, (now - lastTime) / 1000); lastTime = now;
  if (rawDt > 0.045 && state.data.settings.quality === 'alta') {
    if (++slowFrames > 45) { state.data.settings.quality = 'baja'; state.data.settings.fps = 30; toast('Modo calidad baja activado automáticamente para mayor fluidez.'); }
  } else slowFrames = Math.max(0, slowFrames - 1);
  const targetStep = 1 / (state.data.settings.fps || 60);
  accum += rawDt; if (accum < targetStep * 0.9) return;
  const dt = accum; accum = 0;
  if (cam.targetX !== null && cam.targetY !== null) {
    cam.x += (cam.targetX - cam.x) * Math.min(1, dt * 8); cam.y += (cam.targetY - cam.y) * Math.min(1, dt * 8);
    if (Math.hypot(cam.targetX - cam.x, cam.targetY - cam.y) < 1.5) { cam.x = cam.targetX; cam.y = cam.targetY; cam.targetX = null; cam.targetY = null; }
  }
  if (mode === 'kingdom' && state.data.settings.quality !== 'baja') {
    for (const n of npcs) {
      const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
      if (d < 0.08) { n.tx = 4 + Math.random() * 5; n.ty = 4 + Math.random() * 5; n.frame = 0; }
      else { n.x += (dx / d) * dt * 0.65; n.y += (dy / d) * dt * 0.65; if ((n.timer += dt) > 0.25) { n.timer = 0; n.frame = n.frame === 1 ? 2 : 1; } }
    }
  }
  if ((econTimer += dt) >= 10) { econTimer = 0; state.collectEconomyTick(); updateHud(); }
  if (mode === 'battle') { battle.update(dt); renderBattle(); } else renderKingdom();
}

document.getElementById('btn-shop').onclick = () => { sound.unlock(); sound.playClick(); openShop(); };
document.getElementById('btn-missions').onclick = () => { sound.unlock(); sound.playClick(); openMissions(); };
document.getElementById('btn-heroes').onclick = () => { sound.unlock(); sound.playClick(); openHeroes(); };
document.getElementById('btn-battle').onclick = () => { sound.unlock(); sound.playClick(); enterBattleMode(); };
document.getElementById('btn-settings').onclick = () => { sound.unlock(); sound.playClick(); openSettings(); };
document.getElementById('btn-modal-close').onclick = closeModal;
document.getElementById('btn-dialog-next').onclick = () => { sound.playClick(); showNextDialogLine(); };
document.getElementById('btn-cancel-build').onclick = () => { pendingBuildId = null; document.getElementById('build-banner').classList.add('hidden'); };
document.getElementById('btn-start-combat').onclick = () => { sound.playClick(); battle.startCombat(); };
document.getElementById('btn-end-turn').onclick = () => { sound.playClick(); battle.endPlayerTurn(); };
document.getElementById('btn-retreat').onclick = () => { sound.playClick(); handleBattleEnd(false); };
document.querySelectorAll('[data-btab]').forEach((btn) => {
  btn.onclick = () => { sound.playClick(); battle.activeTab = btn.dataset.btab; document.querySelectorAll('[data-btab]').forEach((b) => b.classList.toggle('active', b === btn)); renderBattleHud(); };
});
document.getElementById('btn-fullscreen').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.().catch(() => {}); };
document.addEventListener('visibilitychange', () => { paused = document.hidden; if (paused) state.save(); });
setInterval(() => state.save(), 30000);

(async function boot() {
  const bar = document.getElementById('loading-bar'), status = document.getElementById('loading-status');
  await atlas.init((p) => { bar.style.width = `${Math.round(p * 100)}%`; status.textContent = `Cargando atlas (${Math.round(p * 100)}%)...`; });
  hydrateHudIcons(); updateHud(); document.getElementById('loading-screen').classList.add('hidden');
  requestAnimationFrame(gameLoop);
  if (!state.data.seenIntro) { state.data.seenIntro = true; state.save(); startDialog(STORY_SCENES.intro); }
})();
