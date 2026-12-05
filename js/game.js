/* ============================================================
   《꼬마용병생존기》 v1 — 상태·세이브·성장
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS = global.GS || {};

  const SAVE_KEY = 'little-mercenary-survival-save';
  const SAVE_VER = 2;
  const ROOT = { bone: 0, claw: 0, stone: 0 };

  let uidSeq = 1;
  function uid(p) { return (p || 'u') + (Date.now().toString(36)) + (uidSeq++).toString(36); }

  GS.todayKey = function () {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  GS.baseOf = function (unit) {
    if (!unit) return null;
    return unit.core ? GS.CORE.find(function (c) { return c.id === unit.base; }) : GS.CLASSES[unit.base];
  };

  GS.unitName = function (unit) {
    if (!unit) return '';
    if (unit.core) return GS.baseOf(unit).name;
    const c = GS.baseOf(unit);
    return unit.nick || c.name;
  };

  GS.statsOf = function (unit) {
    const base = GS.baseOf(unit);
    if (!base) return null;
    const lvl = unit.lvl || 1;
    let atk = Math.round(base.atk * (1 + 0.075 * (lvl - 1)));
    let def = Math.round(base.def * (1 + 0.06 * (lvl - 1)));
    GS.gearOf(unit, 'weapon').forEach(function (g) {
      const d = GS.ITEMS[g.defId];
      if (d) atk += Math.round(d.atk * (1 + 0.12 * g.lvl));
    });
    GS.gearOf(unit, 'armor').forEach(function (g) {
      const d = GS.ITEMS[g.defId];
      if (d) def += Math.round(d.def * (1 + 0.12 * g.lvl));
    });
    const perm = (GS.state && GS.state.perm) || {};
    const pk = unit.core ? base.id : null;
    const hpMul = 1 + ((perm.allHp || 0) + (pk ? (perm[pk + 'Hp'] || 0) : 0)) / 100;
    if (pk) {
      atk = Math.round(atk * (1 + (perm[pk + 'Atk'] || 0) / 100));
      def = Math.round(def * (1 + (perm[pk + 'Def'] || 0) / 100));
    }
    return {
      maxHp: Math.round(base.hp * (1 + 0.10 * (lvl - 1)) * hpMul),
      atk: atk, def: def, aspd: base.aspd, range: base.range + (pk && (GS.state.engrave || {})[pk] === 'wolfFang' ? 35 : 0), spd: base.spd,
      size: base.size, color: base.color, accent: base.accent,
      name: GS.unitName(unit), role: base.role || '', cls: base.cls || unit.base,
      lines: base.lines || [], core: !!unit.core, key: base.key || unit.base,
      icon: base.icon || (unit.core ? 'star' : 'sword'), portrait: base.portrait || null, img: base.img || base.portrait || null
    };
  };

  GS.gearOf = function (unit, slot) {
    return (GS.state.gear || []).filter(function (g) {
      return g.equipped === unit.uid && GS.ITEMS[g.defId] && GS.ITEMS[g.defId].slot === slot;
    });
  };

  GS.power = function (unit) {
    const s = GS.statsOf(unit);
    if (!s) return 0;
    return Math.round(s.maxHp * 0.12 + s.atk * 14 + s.def * 12);
  };

  GS.squadPower = function () {
    return GS.state.squad.reduce(function (a, id) {
      const u = id && GS.state.units[id];
      return a + (u ? GS.power(u) : 0);
    }, 0);
  };

  /* ---------------- 새 게임 ---------------- */
  GS.newState = function () {
    const st = {
      v: SAVE_VER,
      gold: 600,
      mats: { bone: 5, claw: 2, stone: 1 },
      items: { potion: 2, tent: 1, scrollShield: 0, scrollVolley: 0, scrollCharge: 0 },
      units: {}, squad: [], roster: [], gear: [],
      cleared: {}, medals: 0, rank: 0, honor: {},
      bounty: { date: '', done: false },
      reroll: { date: '', count: 0 },
      hiredCand: { date: '', ids: [] },
      introSeen: false,
      formation: 'ironwall',
      barracks: { date: '', drill: 0, drills: 0, digs: 0, line: 0 },
      meals: { jjambap: 0, ration: 0, feast: 0 },
      camp: {}, campDebuff: 0,
      parts: {}, engrave: { goma: null, auden: null, sophie: null },
      perm: { allHp: 0, gomaHp: 0, gomaAtk: 0, gomaDef: 0, audenHp: 0, audenAtk: 0, audenDef: 0, sophieHp: 0, sophieAtk: 0, sophieDef: 0 },
      settings: { auto: false, speed: 1 },
      created: Date.now(), playSec: 0,
      winCount: 0, loseCount: 0
    };
    GS.CORE.forEach(function (c) {
      st.units[c.id] = { uid: c.id, base: c.id, core: true, lvl: 1, exp: 0, weapon: null, armor: null };
    });
    st.squad = ['goma', 'auden', 'sophie', null, null, null, null, null, null, null];
    return st;
  };

  /* ---------------- 저장/불러오기 ---------------- */
  function sanitize(st) {
    const base = GS.newState();
    if (!st || typeof st !== 'object') return base;
    // 새 게임과 합치고, 누락 필드 보정
    st.v = SAVE_VER;
    st.gold = Math.max(0, Number(st.gold) || 0);
    st.mats = Object.assign({}, ROOT, st.mats || {});
    st.items = Object.assign({}, base.items, st.items || {});
    st.units = st.units && typeof st.units === 'object' ? st.units : {};
    // 코어 보정
    GS.CORE.forEach(function (c) {
      if (!st.units[c.id]) st.units[c.id] = { uid: c.id, base: c.id, core: true, lvl: 1, exp: 0 };
      st.units[c.id].core = true;
    });
    st.squad = Array.isArray(st.squad) ? st.squad.slice(0, 10) : base.squad.slice();
    while (st.squad.length < 10) st.squad.push(null);
    st.squad[0] = 'goma'; st.squad[1] = 'auden'; st.squad[2] = 'sophie';
    for (let i = 3; i < 10; i++) {
      const id = st.squad[i];
      if (id && (!st.units[id] || st.units[id].core)) st.squad[i] = null;
    }
    st.roster = (Array.isArray(st.roster) ? st.roster : []).filter(function (id) { return st.units[id] && !st.units[id].core; });
    st.roster.forEach(function (id) {
      if (st.squad.indexOf(id) >= 0) st.roster.splice(st.roster.indexOf(id), 1);
    });
    st.gear = (Array.isArray(st.gear) ? st.gear : []).filter(function (g) { return g && GS.ITEMS[g.defId]; });
    st.gear.forEach(function (g) {
      g.lvl = Math.min(GS.ENHANCE_MAX, Math.max(0, g.lvl || 0));
      if (g.equipped && !st.units[g.equipped]) g.equipped = null;
    });
    st.cleared = st.cleared || {};
    st.honor = st.honor || {};
    st.bounty = Object.assign({ date: '', done: false }, st.bounty || {});
    st.reroll = Object.assign({ date: '', count: 0 }, st.reroll || {});
    st.hiredCand = Object.assign({ date: '', ids: [] }, st.hiredCand || {});
    st.settings = Object.assign({ auto: false, speed: 1 }, st.settings || {});
    st.formation = GS.FORMATIONS[st.formation] ? st.formation : 'ironwall';
    st.barracks = Object.assign({ date: '', drill: 0, drills: 0, digs: 0, line: 0 }, st.barracks || {});
    st.barracks.drill = Math.max(0, Math.min(100, Number(st.barracks.drill) || 0));
    st.meals = Object.assign({}, base.meals, st.meals || {});
    st.camp = st.camp && typeof st.camp === 'object' ? st.camp : {};
    st.pendingCamp = (GS.CAMP_STAGES.indexOf(Number(st.pendingCamp)) >= 0 && st.cleared[st.pendingCamp] && !st.camp[st.pendingCamp]) ? Number(st.pendingCamp) : 0;
    st.campDebuff = Number(st.campDebuff) || 0;
    st.parts = st.parts && typeof st.parts === 'object' ? st.parts : {};
    Object.keys(st.parts).forEach(function (k) { if (!GS.BOSS_PARTS[k]) delete st.parts[k]; else st.parts[k] = Math.max(0, Number(st.parts[k]) || 0); });
    st.engrave = Object.assign({ goma: null, auden: null, sophie: null }, st.engrave || {});
    Object.keys(st.engrave).forEach(function (k) { if (st.engrave[k] && !GS.BOSS_PARTS[st.engrave[k]]) st.engrave[k] = null; });
    st.perm = Object.assign({}, base.perm, st.perm || {});
    st.medals = Number(st.medals) || 0;
    st.rank = Math.min(GS.RANKS.length - 1, Math.max(0, Number(st.rank) || 0));
    return st;
  }

  GS.save = function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(GS.state)); }
    catch (e) { /* 저장 공간 부족 등은 조용히 무시 */ }
  };

  GS.load = function () {
    let raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try { return sanitize(JSON.parse(raw)); } catch (e) { return null; }
  };

  GS.hasSave = function () {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  };

  GS.reset = function () {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    GS.state = GS.newState();
    GS.save();
  };

  GS.startNew = function () {
    GS.state = GS.newState();
    GS.save();
  };

  /* ---------------- 자원 ---------------- */
  GS.addGold = function (n) { GS.state.gold = Math.max(0, GS.state.gold + Math.round(n)); };
  GS.spendGold = function (n) { if (GS.state.gold < n) return false; GS.state.gold -= n; return true; };
  GS.addMats = function (obj, mult) {
    mult = mult == null ? 1 : mult;
    Object.keys(obj || {}).forEach(function (k) {
      GS.state.mats[k] = Math.max(0, (GS.state.mats[k] || 0) + Math.round(obj[k] * mult));
    });
  };
  GS.hasMats = function (obj) {
    return Object.keys(obj || {}).every(function (k) { return (GS.state.mats[k] || 0) >= obj[k]; });
  };
  GS.spendMats = function (obj) {
    if (!GS.hasMats(obj)) return false;
    Object.keys(obj).forEach(function (k) { GS.state.mats[k] -= obj[k]; });
    return true;
  };

  GS.rankMult = function () { return GS.RANKS[GS.state.rank].mult; };
  GS.maxCleared = function () {
    return Object.keys(GS.state.cleared).filter(function (k) { return GS.state.cleared[k]; })
      .reduce(function (a, k) { return Math.max(a, Number(k)); }, 0);
  };
  GS.stageUnlocked = function (no) { return no <= 1 || !!GS.state.cleared[no - 1] || !!GS.state.cleared[no]; };

  /* ---------------- 유닛 생성/성장 ---------------- */
  GS.makeMerc = function (baseKey, lvl, nick) {
    const u = { uid: uid('m'), base: baseKey, core: false, lvl: lvl || 1, exp: 0, nick: nick || '', weapon: null, armor: null };
    GS.state.units[u.uid] = u;
    return u;
  };

  GS.gainExp = function (unit, amount) {
    if (!unit) return 0;
    const maxLvl = unit.core ? 40 : 30;
    let ups = 0;
    unit.exp = (unit.exp || 0) + amount;
    while (unit.lvl < maxLvl && unit.exp >= GS.unitExpNeed(unit.lvl)) {
      unit.exp -= GS.unitExpNeed(unit.lvl);
      unit.lvl += 1; ups++;
    }
    if (unit.lvl >= maxLvl) unit.exp = 0;
    return ups;
  };

  GS.squadUnits = function () {
    return GS.state.squad.map(function (id) { return id ? GS.state.units[id] : null; }).filter(Boolean);
  };

  /* ---------------- 고용 ---------------- */
  const NICK_A = ['붉은', '검은', '조용한', '날랜', '든든한', '굳은', '작은', '허름한', '젊은', '늙은'];
  const NICK_B = ['여우', '곰', '늑대', '매', '두더지', '고양이', '수달', '까마귀', '멧돼지', '부엉이'];

  GS.hireCandidates = function () {
    const st = GS.state;
    const today = GS.todayKey();
    if (st.reroll.date !== today) { st.reroll.date = today; st.reroll.count = 0; st.hiredCand = { date: today, ids: [] }; }
    if (!st.hiredCand || st.hiredCand.date !== today) st.hiredCand = { date: today, ids: [] };
    const maxLvl = Math.max(1, Math.min(18, 1 + Math.floor(GS.maxCleared() / 2)));
    const keys = Object.keys(GS.CLASSES);
    const seed = (st.reroll.count + 1) * 7 + GS.maxCleared() * 3 + Number(today.replace(/-/g, '').slice(6));
    const pick = [];
    for (let i = 0; i < 4; i++) {
      const k = keys[(seed + i * 3) % keys.length];
      const lvl = Math.max(1, Math.min(maxLvl, 1 + ((seed >> (i + 1)) % Math.min(3, maxLvl + 1))));
      const c = GS.CLASSES[k];
      const cost = Math.round((c.cost * 0.62 + lvl * 30) * (1 + (GS.state.rank * 0.15)));
      pick.push({
        key: k, base: c, lvl: lvl, cost: cost,
        nick: NICK_A[(seed + i * 5) % NICK_A.length] + ' ' + NICK_B[(seed + i * 3) % NICK_B.length],
        id: seed + '-' + i,
        hired: st.hiredCand.ids.indexOf(seed + '-' + i) >= 0
      });
    }
    return pick;
  };

  GS.hire = function (cand) {
    const st = GS.state;
    if (cand.hired) return { ok: false, msg: '이미 고용한 신병입니다. 명단을 갱신해 보세요.' };
    if (st.gold < cand.cost) return { ok: false, msg: '골드가 부족합니다.' };
    if (st.roster.length + GS.squadUnits().length - 3 >= 16) return { ok: false, msg: '주점이 꽉 찼습니다. 대기 명단을 정리하세요.' };
    st.gold -= cand.cost;
    if (cand.id) st.hiredCand.ids.push(cand.id);
    const u = GS.makeMerc(cand.key, cand.lvl, cand.nick);
    // 빈 자리에 자동 배치
    let placed = -1;
    for (let i = 3; i < 10; i++) if (!st.squad[i]) { st.squad[i] = u.uid; placed = i; break; }
    if (placed < 0) st.roster.push(u.uid);
    GS.save();
    return { ok: true, unit: u, placed: placed };
  };

  GS.rerollCost = function () { return 80 + GS.state.reroll.count * 60; };
  GS.reroll = function () {
    const st = GS.state;
    const cost = GS.rerollCost();
    if (st.gold < cost) return { ok: false, msg: '골드가 부족합니다.' };
    st.gold -= cost;
    st.reroll.count += 1;
    st.hiredCand = { date: GS.todayKey(), ids: [] };
    GS.save();
    return { ok: true };
  };

  GS.release = function (unitUid) {
    const st = GS.state;
    const i = st.roster.indexOf(unitUid);
    if (i < 0) return false;
    st.roster.splice(i, 1);
    (st.gear || []).forEach(function (g) { if (g.equipped === unitUid) g.equipped = null; });
    delete st.units[unitUid];
    GS.save();
    return true;
  };

  GS.assign = function (slot, unitUid) {
    const st = GS.state;
    if (slot < 3 || slot > 9) return false;
    // 이미 다른 자리에 있으면 비우기
    const prev = st.squad.indexOf(unitUid);
    if (prev >= 3) st.squad[prev] = null;
    const ri = st.roster.indexOf(unitUid);
    if (ri >= 0) st.roster.splice(ri, 1);
    const old = st.squad[slot];
    if (old) st.roster.push(old);
    st.squad[slot] = unitUid || null;
    GS.save();
    return true;
  };

  GS.unassign = function (slot) {
    const st = GS.state;
    if (slot < 3 || slot > 9) return false;
    const id = st.squad[slot];
    if (!id) return false;
    st.squad[slot] = null;
    if (st.roster.indexOf(id) < 0) st.roster.push(id);
    GS.save();
    return true;
  };

  GS.trainCost = function (unit) { return Math.round(90 + unit.lvl * 55); };
  GS.train = function (unit) {
    const cost = GS.trainCost(unit);
    if (unit.lvl >= 30) return { ok: false, msg: '이미 최고 레벨입니다.' };
    if (GS.state.gold < cost) return { ok: false, msg: '골드가 부족합니다.' };
    GS.state.gold -= cost;
    GS.gainExp(unit, GS.unitExpNeed(unit.lvl));
    GS.save();
    return { ok: true };
  };

  /* ---------------- 대장간 ---------------- */
  GS.craftCost = function (def) { return { gold: def.gold, mats: def.mats }; };
  GS.craft = function (defId) {
    const def = GS.ITEMS[defId];
    if (!def) return { ok: false, msg: '없는 제작법입니다.' };
    if (!GS.hasMats(def.mats)) return { ok: false, msg: '전리품이 부족합니다.' };
    if (GS.state.gold < def.gold) return { ok: false, msg: '골드가 부족합니다.' };
    GS.spendMats(def.mats);
    GS.state.gold -= def.gold;
    const g = { uid: uid('g'), defId: defId, lvl: 0, equipped: null };
    GS.state.gear.push(g);
    GS.save();
    return { ok: true, gear: g };
  };

  GS.enhanceCost = function (g) {
    const def = GS.ITEMS[g.defId];
    return { gold: Math.round(def.gold * 0.55 * (g.lvl + 1)), mats: { stone: 1 + Math.floor(g.lvl / 2) } };
  };
  GS.enhance = function (gearUid) {
    const g = (GS.state.gear || []).find(function (x) { return x.uid === gearUid; });
    if (!g) return { ok: false, msg: '장비를 찾을 수 없습니다.' };
    if (g.lvl >= GS.ENHANCE_MAX) return { ok: false, msg: '이미 +5 최고 강화입니다.' };
    const cost = GS.enhanceCost(g);
    if (GS.state.gold < cost.gold) return { ok: false, msg: '골드가 부족합니다.' };
    if (!GS.hasMats(cost.mats)) return { ok: false, msg: '마석이 부족합니다.' };
    GS.state.gold -= cost.gold;
    GS.spendMats(cost.mats);
    g.lvl += 1;
    GS.save();
    return { ok: true, gear: g };
  };

  GS.equip = function (gearUid, unitUid) {
    const g = (GS.state.gear || []).find(function (x) { return x.uid === gearUid; });
    const unit = GS.state.units[unitUid];
    if (!g || !unit) return { ok: false, msg: '대상을 찾을 수 없습니다.' };
    const slot = GS.ITEMS[g.defId].slot;
    // 같은 유닛의 같은 부위 장비는 해제
    GS.state.gear.forEach(function (x) {
      if (x.equipped === unitUid && GS.ITEMS[x.defId].slot === slot) x.equipped = null;
    });
    g.equipped = unitUid;
    GS.save();
    return { ok: true };
  };

  GS.unequip = function (gearUid) {
    const g = (GS.state.gear || []).find(function (x) { return x.uid === gearUid; });
    if (!g) return false;
    g.equipped = null; GS.save(); return true;
  };

  /* ---------------- 상점 ---------------- */
  GS.buy = function (itemId, qty) {
    qty = qty || 1;
    const it = GS.SHOP.find(function (x) { return x.id === itemId; });
    if (!it) return { ok: false, msg: '없는 상품입니다.' };
    const total = it.price * qty;
    if (GS.state.gold < total) return { ok: false, msg: '골드가 부족합니다.' };
    GS.state.gold -= total;
    GS.state.items[itemId] = (GS.state.items[itemId] || 0) + qty;
    GS.save();
    return { ok: true };
  };

  /* ---------------- 스테이지 결과 ---------------- */
  GS.stageReward = function (no, loot) {
    const stage = GS.STAGES[no - 1];
    const rank = GS.rankMult();
    const first = !GS.state.cleared[no];
    let gold = Math.round(stage.gold * rank);
    let stone = 0, bone = 0, claw = 0;
    // 전투 중 획득 전리품 합산
    bone += (loot && loot.bone) || 0;
    claw += (loot && loot.claw) || 0;
    stone += (loot && loot.stone) || 0;
    if (first) {
      gold += stage.firstBonus.gold;
      bone += stage.firstBonus.bone;
      claw += stage.firstBonus.claw;
      stone += stage.firstBonus.stone;
    }
    bone = Math.round(bone * rank);
    claw = Math.round(claw * rank);
    stone = Math.round(stone * rank);
    return { gold: gold, bone: bone, claw: claw, stone: stone, exp: stage.exp, first: first };
  };

  GS.clearStage = function (no, loot) {
    const st = GS.state;
    const rw = GS.stageReward(no, loot);
    st.gold += rw.gold;
    GS.addMats({ bone: rw.bone, claw: rw.claw, stone: rw.stone });
    const ups = [];
    GS.squadUnits().forEach(function (u) {
      const before = u.lvl;
      GS.gainExp(u, rw.exp);
      if (u.lvl > before) ups.push({ name: GS.unitName(u), lvl: u.lvl });
    });
    st.cleared[no] = true;
    st.winCount = (st.winCount || 0) + 1;
    const part = GS.partDrop(no);
    const camp = GS.CAMP_STAGES.indexOf(no) >= 0 && !st.camp[no];
    if (camp) st.pendingCamp = no;
    GS.save();
    return { reward: rw, levelUps: ups, part: part, camp: camp };
  };

  GS.failStage = function () {
    GS.state.loseCount = (GS.state.loseCount || 0) + 1;
    GS.save();
  };

  /* ---------------- 영주성 의뢰 ---------------- */
  GS.requestState = function (req) {
    if (GS.state.honor[req.id]) return 'done';
    return GS.maxCleared() >= req.need ? 'ready' : 'locked';
  };
  GS.claimRequest = function (req) {
    if (GS.requestState(req) !== 'ready') return { ok: false, msg: '아직 조건을 채우지 못했습니다.' };
    GS.state.honor[req.id] = true;
    GS.state.gold += req.gold;
    GS.state.medals += req.medal;
    GS.addMats(req.mats);
    GS.save();
    return { ok: true };
  };

  /* ---------------- 랭크 심사 ---------------- */
  GS.rankNext = function () {
    const next = GS.RANKS[GS.state.rank + 1];
    if (!next) return null;
    return { def: next, can: GS.maxCleared() >= next.needStage && GS.state.medals >= next.needMedal };
  };
  GS.rankUp = function () {
    const n = GS.rankNext();
    if (!n) return { ok: false, msg: '이미 최고 랭크 S급입니다.' };
    if (!n.can) return { ok: false, msg: '승급 조건을 채우지 못했습니다.' };
    GS.state.rank += 1;
    GS.state.medals -= n.def.needMedal;
    GS.save();
    return { ok: true, rank: GS.RANKS[GS.state.rank] };
  };

  /* ---------------- 일일 현상수배 ---------------- */
  GS.bountyToday = function () {
    const st = GS.state, today = GS.todayKey();
    if (st.bounty.date !== today) { st.bounty.date = today; st.bounty.done = false; }
    const idx = (Number(today.replace(/-/g, '')) + st.rank * 2) % GS.BOUNTIES.length;
    return { def: GS.BOUNTIES[idx], done: !!st.bounty.done };
  };
  GS.completeBounty = function () {
    const st = GS.state;
    if (st.bounty.done) return { ok: false };
    st.bounty.done = true;
    const gold = Math.round((280 + st.rank * 220) * GS.rankMult());
    const stone = 1 + st.rank;
    st.gold += gold;
    GS.addMats({ stone: stone, claw: 2 });
    GS.save();
    return { ok: true, gold: gold, stone: stone };
  };

  /* ============================================================
     v3 — 병영 (말년병장의 군대 짬바)
     ============================================================ */
  GS.barracksToday = function () {
    const st = GS.state, today = GS.todayKey();
    if (!st.barracks || st.barracks.date !== today) {
      st.barracks = { date: today, drill: (st.barracks && st.barracks.drill) || 0, drills: 0, digs: 0, line: (st.barracks && st.barracks.line) || 0 };
    }
    return st.barracks;
  };
  GS.drillLeft = function () { return Math.max(0, GS.BARRACKS.drillMax - GS.barracksToday().drills); };
  GS.drillCost = function () { const b = GS.barracksToday(); return 60 + b.drills * 45; };
  GS.drill = function () {
    const b = GS.barracksToday();
    if (b.drills >= GS.BARRACKS.drillMax) return { ok: false, msg: '오늘 점호는 다 섰습니다. 내일 다시!' };
    if (b.drill >= 100) return { ok: false, msg: '훈련도가 이미 100입니다.' };
    const cost = GS.drillCost();
    if (GS.state.gold < cost) return { ok: false, msg: '골드가 부족합니다.' };
    GS.state.gold -= cost;
    b.drills += 1;
    b.drill = Math.min(100, b.drill + GS.BARRACKS.drillStep);
    b.line = (b.line || 0) + 1;
    GS.save();
    const line = GS.BARRACKS.drillLines[b.line % GS.BARRACKS.drillLines.length];
    return { ok: true, line: line, drill: b.drill };
  };
  GS.digLeft = function () { const b = GS.barracksToday(); return Math.max(0, GS.BARRACKS.digStep - b.digs); };
  GS.digReward = function () { return Math.round(GS.BARRACKS.digBase + GS.maxCleared() * GS.BARRACKS.digPerStage + GS.state.rank * 40); };
  GS.dig = function () {
    const b = GS.barracksToday();
    if (b.digs >= GS.BARRACKS.digStep) return { ok: false, msg: '오늘 삽질은 끝났습니다. 허리가…' };
    b.digs += 1;
    const gold = GS.digReward();
    GS.state.gold += gold;
    GS.save();
    return { ok: true, gold: gold, left: GS.digLeft() };
  };
  GS.cook = function (mealId) {
    const m = GS.MEALS[mealId];
    if (!m) return { ok: false, msg: '없는 요리입니다.' };
    if (!GS.hasMats(m.mats)) return { ok: false, msg: '전리품 재료가 부족합니다.' };
    if (GS.state.gold < m.gold) return { ok: false, msg: '골드가 부족합니다.' };
    GS.spendMats(m.mats);
    GS.state.gold -= m.gold;
    GS.state.meals[mealId] = (GS.state.meals[mealId] || 0) + 1;
    GS.save();
    return { ok: true };
  };

  /* ---------- 진형 ---------- */
  GS.setFormation = function (key) {
    if (!GS.FORMATIONS[key]) return false;
    GS.state.formation = key;
    GS.save();
    return true;
  };

  /* ---------- 전투 버프 합산 ---------- */
  GS.battleBuffs = function (mealId) {
    const st = GS.state;
    const f = GS.FORMATIONS[st.formation] || GS.FORMATIONS.ironwall;
    const drill = GS.barracksToday().drill || 0;
    const out = {
      atk: 1 + drill * 0.003, def: 1, aspd: 1 + drill * 0.0012, spd: 1,
      crit: 0.14, rearDamage: 0, frontAtk: 1, shieldPct: 0, meal: null, formation: f.key, drill: drill
    };
    if (f.buffs.def) out.def += f.buffs.def;
    if (f.buffs.aspd) out.aspd += f.buffs.aspd;
    if (f.buffs.spd) out.spd += f.buffs.spd;
    if (f.buffs.crit) out.crit += f.buffs.crit;
    if (f.buffs.rearDamage) out.rearDamage += f.buffs.rearDamage;
    if (f.buffs.frontAtk) out.frontAtk = 1 + f.buffs.frontAtk;
    if (st.campDebuff) out.atk *= (1 - 0.15);
    const meal = GS.MEALS[mealId];
    if (meal) {
      out.meal = meal.id;
      if (meal.buff.atk) out.atk += meal.buff.atk;
      if (meal.buff.def) out.def += meal.buff.def;
      if (meal.buff.shield) out.shieldPct += meal.buff.shield;
    }
    return out;
  };

  /* ---------- 모닥불 야영 ---------- */
  GS.campPending = function () { return GS.state.pendingCamp || 0; };
  GS.campAvailable = function (no) {
    return GS.CAMP_STAGES.indexOf(no) >= 0 && !GS.state.camp[no] && !!GS.state.cleared[no];
  };
  GS.campChoose = function (no, key) {
    const st = GS.state;
    if (!GS.campAvailable(no)) return { ok: false, msg: '야영 이벤트가 없습니다.' };
    const out = { ok: true, key: key };
    if (key === 'armwrestle') {
      st.perm.audenHp = (st.perm.audenHp || 0) + 10;
      st.perm.audenAtk = (st.perm.audenAtk || 0) + 6;
      out.title = '어든 각성!'; out.emoji = 'fist';
      out.body = '어든 최대 체력 +10%, 공격력 +6% (영구)가 적용됐습니다.';
    } else if (key === 'cook') {
      if (Math.random() < 0.62) {
        st.perm.allHp = (st.perm.allHp || 0) + 4;
        GS.state.gold += 520;
        out.title = '소피의 대박 요리!'; out.emoji = 'pot';
        out.body = '전군 최대 체력 +4% (영구) · 골드 +520';
      } else {
        st.campDebuff = 1;
        out.title = '배탈…'; out.emoji = 'cross';
        out.body = '강고마가 밤새 화장실을 들락거렸습니다. 다음 전투 전군 공격력 -15%';
      }
    } else if (key === 'merchant') {
      out.title = '떠돌이 암상인'; out.emoji = 'pack';
      out.body = '할인 상품을 골라 보세요.';
      out.shop = true;
    } else return { ok: false, msg: '알 수 없는 선택입니다.' };
    st.camp[no] = key;
    st.pendingCamp = 0;
    GS.save();
    return out;
  };
  GS.merchantBuy = function (offerId) {
    const o = GS.MERCHANT_OFFERS.find(function (x) { return x.id === offerId; });
    if (!o) return { ok: false, msg: '없는 상품입니다.' };
    if (GS.state.gold < o.price) return { ok: false, msg: '골드가 부족합니다.' };
    GS.state.gold -= o.price;
    if (o.mats) GS.addMats(o.mats);
    if (o.gear) {
      GS.state.gear.push({ uid: uid('g'), defId: o.gear, lvl: o.lvl || 0, equipped: null });
    }
    GS.save();
    return { ok: true };
  };

  /* ---------- 보스 파츠 & 마석 각인 ---------- */
  GS.partDrop = function (stageNo) {
    const def = GS.PART_ORDER.map(function (k) { return GS.BOSS_PARTS[k]; }).find(function (p) { return p.stage === stageNo; });
    if (!def) return null;
    const first = !GS.state.parts[def.id];
    if (!first && Math.random() > 0.35) return null;
    GS.state.parts[def.id] = (GS.state.parts[def.id] || 0) + 1;
    GS.save();
    return def;
  };
  GS.engravePart = function (partId) {
    const p = GS.BOSS_PARTS[partId];
    if (!p) return { ok: false, msg: '없는 파츠입니다.' };
    if ((GS.state.parts[partId] || 0) <= 0) return { ok: false, msg: '보유한 파츠가 없습니다.' };
    if (GS.state.engrave[p.owner] === partId) return { ok: false, msg: '이미 각인되어 있습니다.' };
    GS.state.parts[partId] -= 1;
    GS.state.engrave[p.owner] = partId;
    GS.save();
    return { ok: true, part: p };
  };
  GS.unengrave = function (heroId) {
    const partId = GS.state.engrave[heroId];
    if (!partId) return { ok: false };
    GS.state.engrave[heroId] = null;
    GS.state.parts[partId] = (GS.state.parts[partId] || 0) + 1;
    GS.save();
    return { ok: true };
  };

  /* ---------------- 기타 ---------------- */
  GS.sellPrice = function (g) {
    const def = GS.ITEMS[g.defId];
    return Math.round(def.gold * 0.4 * (1 + 0.25 * (g.lvl || 0)));
  };
  GS.sellGear = function (gearUid) {
    const i = GS.state.gear.findIndex(function (x) { return x.uid === gearUid; });
    if (i < 0) return { ok: false };
    const g = GS.state.gear[i];
    if (g.equipped) return { ok: false, msg: '장착 중인 장비는 팔 수 없습니다.' };
    GS.state.gold += GS.sellPrice(g);
    GS.state.gear.splice(i, 1);
    GS.save();
    return { ok: true };
  };

  GS.fmt = function (n) {
    n = Math.round(n || 0);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

})(window);
