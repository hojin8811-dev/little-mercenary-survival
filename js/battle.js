/* ============================================================
   《꼬마용병생존기》 v1 — 실시간 난타전 엔진 (Canvas)
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS;
  const UI = GS.UI;
  const Battle = GS.Battle = {};

  const TAU = Math.PI * 2;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  let B = null;
  let canvas = null, ctx = null, rafId = 0, lastT = 0;
  let W = 390, H = 430, DPR = 1;

  /* ---------------- 시작 ---------------- */
  Battle.start = function (cfg) {
    const stage = GS.STAGES[cfg.stageNo - 1];
    const isBounty = !!cfg.isBounty;
    const st = GS.state;
    canvas = document.getElementById('battleCanvas');
    ctx = canvas.getContext('2d');

    // 준비물 소모
    let shieldPct = 0, scroll = cfg.scroll || 'none';
    if (cfg.tent && (st.items.tent || 0) > 0) { st.items.tent -= 1; shieldPct = 0.18; }
    if (scroll !== 'none' && (st.items[scroll] || 0) > 0) { st.items[scroll] -= 1; } else { scroll = 'none'; }
    GS.save();

    const waveData = isBounty ? Battle.buildBountyWaves(cfg.stageNo) : GS.buildWaves(stage);

    preloadArt();
    B = {
      stageNo: cfg.stageNo, isBounty: isBounty, stage: stage,
      name: isBounty ? '일일 현상수배' : '스테이지 ' + stage.no + ' · ' + stage.name,
      waveGroups: waveData.perWave, totalWaves: waveData.totalWaves, waveIndex: 0,
      allies: [], enemies: [], shots: [], nums: [], fx: [],
      loot: { bone: 0, claw: 0, stone: 0 },
      time: 0, speed: 1, paused: false, auto: !!st.settings.auto,
      over: false, win: false, endT: 0, waveTimer: 0, betweenWaves: false,
      shake: 0, scroll: scroll, shieldPct: shieldPct, gomaDown: false,
      cds: { 1: 2.5, 2: 6, 3: 4 }, pending: [], bubbleT: 3, lastHit: 0, lastEnemyDamage: 0,
      potions: st.items.potion || 0, kills: 0
    };
    st.settings.speed = st.settings.speed || 1;
    B.speed = st.settings.speed;

    document.getElementById('bossBar').hidden = true;
    document.getElementById('potionLeft').textContent = B.potions;
    document.getElementById('btnSpeed').textContent = '▶ ×' + B.speed;
    document.getElementById('btnAuto').textContent = B.auto ? '🤖 자동 ON' : '🤖 자동 OFF';
    document.getElementById('bhStage').textContent = B.name;
    setWaveLabel();
    UI.show('scr-battle', { noStack: false });
    resize();
    buildAllies();
    if (scroll === 'scrollVolley') { scheduleVolley(0.8); }
    if (scroll === 'scrollShield') { B.shieldBuff = 12; }
    if (scroll === 'scrollCharge') { B.chargeBuff = 12; }
    spawnWave(0);
    showMsg(isBounty ? '현상수배 시작!' : '웨이브 1!', 1.4);
    lastT = 0;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  };

  Battle.buildBountyWaves = function (stageNo) {
    const def = GS.bountyToday().def;
    const no = def.stageNo;
    const groups = [];
    for (let w = 0; w < 2; w++) {
      const g = [];
      const n = 4 + w;
      for (let i = 0; i < n; i++) g.push({ type: def.enemy, y: 0.14 + (i * 0.18) % 0.72, delay: i * 0.25 });
      groups.push(g);
    }
    const bossType = no <= 10 ? 'goblinBrute' : 'wolfWhite';
    groups.push([{ type: bossType, y: 0.5, delay: 0.2 }]);
    return { perWave: groups, totalWaves: 3 };
  };

  /* ---------------- 아군 편성 ---------------- */
  function buildAllies() {
    const units = [];
    GS.state.squad.forEach(function (uid, slot) {
      const u = uid ? GS.state.units[uid] : null;
      if (!u) return;
      const s = GS.statsOf(u);
      units.push({ slot: slot, unit: u, s: s, cls: s.cls, range: s.range });
    });
    // 뒤에서부터(원거리) 배치
    const sorted = units.slice().sort(function (a, b) { return b.range - a.range; });
    const groundTop = H * 0.30, groundBot = H - 22;
    sorted.forEach(function (item, i) {
      const r = item.range;
      let x;
      const col = (i % 3) - 1;
      if (r >= 120) x = W * 0.16 + col * 15;
      else if (r >= 60) x = W * 0.25 + col * 15;
      else x = W * 0.32 + col * 15;
      const y = groundTop + 52 + ((i * 0.618) % 1) * (groundBot - groundTop - 72);
      const hp = item.s.maxHp;
      const shield = Math.round(hp * B.shieldPct);
      B.allies.push({
        side: 'ally', uid: item.unit.uid, unit: item.unit, stats: item.s,
        name: item.s.name, cls: item.cls, icon: item.s.icon,
        hp: hp, maxHp: hp, shield: shield,
        x: x, y: y, homeX: x, homeY: y,
        range: item.range, atk: item.s.atk, def: item.s.def,
        aspd: item.s.aspd, spd: item.s.spd, size: item.s.size,
        color: item.s.color, accent: item.s.accent || '#fff',
        alive: true, atkTimer: rnd(0.2, 0.9), anim: 0, lunge: 0, hit: 0,
        buffAtk: 1, buffSpd: 1, buffDef: 1, chargeCd: rnd(5, 9),
        bubble: null, step: rnd(0, 6), death: 0, downedAt: 0
      });
    });
    B.goma = B.allies.find(function (a) { return a.unit.core && a.unit.base === 'goma'; }) || B.allies[0];
  }

  /* ---------------- 크기 ---------------- */
  function resize() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(300, r.width); H = Math.max(300, r.height);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // 배치 재계산은 시작 시만 (게임 중에는 그대로)
  }
  window.addEventListener('resize', function () { if (B && !B.over) { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(2, window.devicePixelRatio || 1); canvas.width = W * DPR; canvas.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); } });

  /* ---------------- 웨이브 ---------------- */
  function spawnWave(i) {
    B.waveIndex = i;
    B.betweenWaves = false;
    const group = B.waveGroups[i] || [];
    B.spawnQueue = group.map(function (g) { return { g: g, t: (g.delay || 0) + 0.35 }; });
    setWaveLabel();
    if (i > 0) showMsg('웨이브 ' + (i + 1) + '!', 1.2);
  }

  function setWaveLabel() {
    document.getElementById('bhWave').textContent = '웨이브 ' + Math.min(B.waveIndex + 1, B.totalWaves) + ' / ' + B.totalWaves;
  }

  function makeEnemy(type, yPct) {
    const base = GS.ENEMIES[type];
    const sc = GS.enemyScale(B.stageNo);
    const hp = Math.round(base.hp * sc.hp);
    const ey = H * 0.30 + 54 + clamp(yPct, 0, 1) * (H * 0.66 - 74);
    return {
      side: 'enemy', type: type, name: base.name,
      hp: hp, maxHp: hp, atk: Math.round(base.atk * sc.atk), def: Math.round(base.def * sc.def),
      aspd: base.aspd, range: base.range, spd: base.spd,
      x: W - rnd(20, 62), y: ey,
      size: base.size, color: base.color, boss: !!base.boss, img: base.img,
      alive: true, atkTimer: rnd(0.4, 1.2), anim: 0, lunge: 0, hit: 0, step: rnd(0, 6),
      exp: base.exp, gold: base.gold, loot: base.loot || {}, laneY: ey
    };
  }

  /* ---------------- 입력 ---------------- */
  Battle.skill = function (n) {
    if (!B || B.over || B.paused) return;
    if (B.cds[n] > 0) { UI.toast('아직 쿨타임입니다.'); return; }
    const sk = GS.SKILLS[n - 1];
    B.cds[n] = sk.cd;
    if (n === 1) {
      const targets = B.enemies.filter(function (e) { return e.alive; });
      if (!targets.length) return;
      targets.sort(function (a, b) { return b.hp - a.hp; });
      const t = targets[0];
      const g = B.goma;
      if (g && g.alive) {
        slantDash(g, t);
        damage(t, g.atk * 5, true, '#ffe36e');
        B.enemies.forEach(function (e) {
          if (e !== t && e.alive && dist(e, t) < 70) damage(e, g.atk * 2.1, false, '#ffd166');
        });
        slashFx(t.x, t.y, 70, '#ffe36e');
        g.bubble = { text: '머리! 손목! 허리!', t: 1.8 };
        showCutin(GS.CORE[0].portrait, '검도 머리치기 일섬', '머리! 손목! 허리!');
        B.shake = Math.max(B.shake, 12);
      }
    } else if (n === 2) {
      B.allies.forEach(function (a) {
        if (a.alive) { a.buffAtk = Math.max(a.buffAtk, 1.3); a.buffSpd = Math.max(a.buffSpd, 1.45); a.chargeBuff = 10; }
      });
      B.chargeBuff = 10;
      B.allies.forEach(function (a) { if (a.alive) a.bubble = { text: '돌격!!', t: 1.1 }; });
      if (B.goma) B.goma.bubble = { text: '전군 돌격! 따라와!', t: 1.8 };
      for (let i = 0; i < 8; i++) B.fx.push({ type: 'dust', x: rnd(W * .2, W * .8), y: rnd(H * .4, H * .9), t: 0, life: .6, r: rnd(8, 18) });
      showMsg('전군 돌격!', 1.1);
      showCutin(GS.CORE[1].portrait, '전군 돌격', '어든: "방패벽! 따라와!"');
    } else if (n === 3) {
      scheduleVolley(0);
      scheduleVolley(0.35);
      scheduleVolley(0.7);
      if (B.goma) B.goma.bubble = { text: '일제 사격! 쏴라!', t: 1.8 };
      showMsg('일제 사격!', 1.1);
      showCutin(GS.CORE[2].portrait, '일제 사격', '소피: "바람 왼쪽 2도. 쏴!"');
    }
  };

  function scheduleVolley(delay) {
    B.pending.push({ t: delay, fn: function () {
      const ranged = B.allies.filter(function (a) { return a.alive && (a.range >= 100); });
      const targets = B.enemies.filter(function (e) { return e.alive; });
      if (!targets.length) return;
      const shooters = ranged.length ? ranged : B.allies.filter(function (a) { return a.alive; });
      shooters.forEach(function (sh, i) {
        const t = targets[Math.floor(Math.random() * targets.length)];
        const dmg = Math.max(12, (sh.atk || 20) * 1.15);
        B.shots.push({ type: 'arrow', x: sh.x + 8, y: sh.y - 10, tx: t.x, ty: t.y, t: 0,
          dur: 0.28 + Math.random() * 0.12, target: t, dmg: dmg, aoe: 0, side: 'ally', color: '#ffe8a3' });
        sh.anim = 0.18;
      });
    } });
  }

  Battle.speedToggle = function () {
    if (!B) return;
    B.speed = B.speed === 1 ? 2 : 1;
    GS.state.settings.speed = B.speed; GS.save();
    document.getElementById('btnSpeed').textContent = '▶ ×' + B.speed;
  };
  Battle.autoToggle = function () {
    if (!B) return;
    B.auto = !B.auto;
    GS.state.settings.auto = B.auto; GS.save();
    document.getElementById('btnAuto').textContent = B.auto ? '🤖 자동 ON' : '🤖 자동 OFF';
  };
  Battle.pause = function (on) {
    if (!B || B.over) return;
    B.paused = on == null ? !B.paused : on;
    if (on === false && B.paused) B.paused = false;
    document.getElementById('btnPause').textContent = B.paused ? '▶' : '⏸';
  };
  Battle.potion = function () {
    if (!B || B.over) return;
    if (B.potions <= 0) { UI.toast('물약이 없습니다. 상점에서 사세요.'); return; }
    B.potions -= 1;
    GS.state.items.potion = Math.max(0, (GS.state.items.potion || 0) - 1);
    GS.save();
    B.allies.forEach(function (a) {
      if (a.alive) {
        a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.3);
        B.fx.push({ type: 'heal', x: a.x, y: a.y, t: 0, life: .7, r: 16 });
      }
    });
    document.getElementById('potionLeft').textContent = B.potions;
    showMsg('회복 물약!', 0.9);
    UI.renderTop();
  };

  /* ---------------- 데미지 ---------------- */
  function damage(t, raw, crit, color) {
    if (!t || !t.alive) return;
    const def = t.side === 'enemy' ? t.def : t.def * (t.buffDef || 1) * (B.shieldBuff > 0 ? 1.5 : 1);
    let dmg = Math.max(3, raw - def * 0.55);
    if (crit) dmg = Math.round(dmg * 1.25);
    dmg = Math.round(dmg * rnd(0.9, 1.12));
    if (t.side === 'ally' && t.shield > 0) {
      const ab = Math.min(t.shield, dmg);
      t.shield -= ab; dmg -= ab;
      if (dmg <= 0) { t.hit = 0.12; return; }
    }
    t.hp -= dmg;
    t.hit = 0.16;
    B.lastHit = B.time;
    if (t.side === 'enemy') B.lastEnemyDamage = B.time;
    B.nums.push({ x: t.x + rnd(-6, 6), y: t.y - t.size - 10, text: (crit ? '★' : '') + dmg, t: 0, life: 0.8, color: color || (t.side === 'enemy' ? '#ffe08a' : '#ff8b8b'), vy: -34, size: crit ? 16 : 12 });
    if (t.hp <= 0) {
      t.hp = 0; t.alive = false; t.death = 0;
      if (t.side === 'enemy') {
        B.kills++;
        Object.keys(t.loot || {}).forEach(function (k) { B.loot[k] = (B.loot[k] || 0) + t.loot[k]; });
        B.loot.bone = B.loot.bone || 0;
        for (let i = 0; i < 5; i++) B.fx.push({ type: 'puff', x: t.x + rnd(-8, 8), y: t.y + rnd(-10, 6), t: 0, life: .5, r: rnd(4, 9), color: t.color });
        if (t.boss) { B.shake = 16; showMsg('보스 처치!', 1.4); }
      } else if (t.unit && t.unit.base === 'goma') {
        B.gomaDown = true;
      }
    }
  }

  function heal(t, amount) {
    if (!t || !t.alive) return;
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + amount);
    const got = Math.round(t.hp - before);
    if (got > 0) B.nums.push({ x: t.x + rnd(-5, 5), y: t.y - t.size - 10, text: '+' + got, t: 0, life: .85, color: '#8ff0bc', vy: -30, size: 12 });
  }

  function slantDash(a, t) {
    a.dash = { x0: a.x, y0: a.y, x1: t.x - 26, y1: t.y, t: 0, dur: 0.22 };
    B.fx.push({ type: 'line', x0: a.x, y0: a.y, x1: t.x, y1: t.y, t: 0, life: 0.3, color: '#fff3c0', w: 5 });
  }

  function slashFx(x, y, r, color) {
    B.fx.push({ type: 'slash', x: x, y: y, r: r, t: 0, life: 0.42, color: color, rot: rnd(-0.6, 0.6) });
  }

  /* ---------------- 루프 ---------------- */
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    if (!B) return;
    if (!lastT) lastT = ts;
    let dt = (ts - lastT) / 1000;
    lastT = ts;
    dt = Math.min(dt, 0.05);
    if (!B.paused && !B.over) {
      step(dt * B.speed);
    }
    if (B.over) {
      B.endT += dt;
      if (B.endT > 1.0 && !B.resultShown) { B.resultShown = true; finish(); }
    }
    draw();
    updateHud();
  }

  function step(dt) {
    B.time += dt;
    // 쿨타임
    for (let k = 1; k <= 3; k++) if (B.cds[k] > 0) B.cds[k] = Math.max(0, B.cds[k] - dt);
    if (B.chargeBuff > 0) B.chargeBuff -= dt;
    if (B.shieldBuff > 0) B.shieldBuff -= dt;
    // 예약
    for (let i = B.pending.length - 1; i >= 0; i--) {
      B.pending[i].t -= dt;
      if (B.pending[i].t <= 0) { const fn = B.pending[i].fn; B.pending.splice(i, 1); fn(); }
    }
    // 자동 스킬
    if (B.auto) {
      const alive = B.enemies.filter(function (e) { return e.alive; }).length;
      if (B.cds[1] <= 0 && alive >= 1) Battle.skill(1);
      else if (B.cds[3] <= 0 && alive >= 3) Battle.skill(3);
      else if (B.cds[2] <= 0 && alive >= 4) Battle.skill(2);
    }
    // 스폰
    if (B.spawnQueue && B.spawnQueue.length) {
      for (let i = B.spawnQueue.length - 1; i >= 0; i--) {
        B.spawnQueue[i].t -= dt;
        if (B.spawnQueue[i].t <= 0) {
          const e = makeEnemy(B.spawnQueue[i].g.type, B.spawnQueue[i].g.y);
          B.enemies.push(e);
          B.spawnQueue.splice(i, 1);
          if (e.boss) {
            showMsg(e.name + ' 등장!', 1.5);
            document.getElementById('bossBar').hidden = false;
            document.getElementById('bossName').textContent = e.name;
          }
        }
      }
    }
    // 아군 행동
    B.allies.forEach(function (a) { if (a.alive) allyTick(a, dt); else a.death += dt; });
    // 적 행동
    B.enemies.forEach(function (e) { if (e.alive) enemyTick(e, dt); });
    separate(B.allies, 24, 29);
    separate(B.enemies, 24, 27);
    // 탄환
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i];
      s.t += dt;
      const p = Math.min(1, s.t / s.dur);
      s.x = s.x + 0; // 위치는 그리기에서 보간
      if (p >= 1) {
        if (s.side === 'ally') {
          if (s.type === 'heal') {
            heal(s.target, s.dmg);
          } else if (s.aoe > 0) {
            B.enemies.forEach(function (e) {
              if (e.alive && dist(e, { x: s.tx, y: s.ty }) < s.aoe) damage(e, s.dmg, false, '#ffbe6e');
            });
            B.fx.push({ type: 'boom', x: s.tx, y: s.ty, t: 0, life: .45, r: s.aoe, color: s.color || '#ffb86b' });
          } else {
            if (s.target && s.target.alive) damage(s.target, s.dmg, false, s.color);
            else {
              const cand = B.enemies.filter(function (e) { return e.alive; })
                .sort(function (a, b) { return dist(a, { x: s.tx, y: s.ty }) - dist(b, { x: s.tx, y: s.ty }); })[0];
              if (cand && dist(cand, { x: s.tx, y: s.ty }) < 30) damage(cand, s.dmg, false, s.color);
            }
          }
        } else {
          if (s.target && s.target.alive) damage(s.target, s.dmg, false, '#ff9d9d');
        }
        B.shots.splice(i, 1);
      }
    }
    // 숫자/이펙트
    B.nums.forEach(function (n) { n.t += dt; n.y += n.vy * dt; n.vy += 40 * dt; });
    B.nums = B.nums.filter(function (n) { return n.t < n.life; });
    B.fx.forEach(function (f) { f.t += dt; });
    B.fx = B.fx.filter(function (f) { return f.t < f.life; });
    B.allies.forEach(function (a) {
      a.anim = Math.max(0, a.anim - dt);
      a.hit = Math.max(0, a.hit - dt);
      if (a.bubble) { a.bubble.t -= dt; if (a.bubble.t <= 0) a.bubble = null; }
      if (a.dash) {
        a.dash.t += dt;
        const p = Math.min(1, a.dash.t / a.dash.dur);
        a.x = a.dash.x0 + (a.dash.x1 - a.dash.x0) * p;
        a.y = a.dash.y0 + (a.dash.y1 - a.dash.y0) * p;
        if (p >= 1) a.dash = null;
      }
    });
    B.enemies.forEach(function (e) { e.anim = Math.max(0, e.anim - dt); e.hit = Math.max(0, e.hit - dt); });
    // 대화
    B.bubbleT -= dt;
    if (B.bubbleT <= 0) {
      B.bubbleT = rnd(5, 9);
      const cores = B.allies.filter(function (a) { return a.alive && a.stats.core; });
      if (cores.length) {
        const c = cores[Math.floor(Math.random() * cores.length)];
        const lines = c.stats.lines || [];
        if (lines.length) c.bubble = { text: lines[Math.floor(Math.random() * lines.length)], t: 2.4 };
      }
    }
    if (B.shake > 0) B.shake = Math.max(0, B.shake - dt * 30);
    // 시간 초과 안전장치
    if (B.time > 240 && !B.over) { B.over = true; B.win = false; showMsg('시간 초과…', 2); return; }
    // 승패
    const aliveEnemies = B.enemies.filter(function (e) { return e.alive; }).length;
    const aliveAllies = B.allies.filter(function (a) { return a.alive; }).length;
    if (B.gomaDown || (B.allies.length && aliveAllies === 0)) {
      if (!B.over) { B.over = true; B.win = false; showMsg('패배…', 2); }
      return;
    }
    const spawnLeft = B.spawnQueue && B.spawnQueue.length;
    if (aliveEnemies === 0 && !spawnLeft && !B.betweenWaves) {
      if (B.waveIndex < B.totalWaves - 1) {
        B.betweenWaves = true;
        B.waveTimer = 1.5;
        showMsg('웨이브 클리어!', 1.2);
        // 웨이브 간 회복
        B.allies.forEach(function (a) {
          if (a.alive) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.15);
          else if (!a.unit || a.unit.base !== 'goma') { a.alive = true; a.hp = Math.round(a.maxHp * 0.5); a.death = 0; B.fx.push({ type: 'heal', x: a.x, y: a.y, t: 0, life: .8, r: 18 }); }
        });
      } else if (!B.over) {
        B.over = true; B.win = true; showMsg('승리!', 2);
      }
    }
    if (B.betweenWaves) {
      B.waveTimer -= dt;
      if (B.waveTimer <= 0) spawnWave(B.waveIndex + 1);
    }
  }

  function separate(list, minX, minY) {
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; if (!b.alive) continue;
        const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
        if (dx < minX && dy < minY) {
          const s = b.y >= a.y ? 1 : -1;
          const push = 34 * 0.016;
          a.y -= s * push; b.y += s * push;
          if (dx < minX * 0.6) { a.x -= s * 0.3; b.x += s * 0.3; }
        }
      }
    }
  }

  function pickTarget(from, list, tauntBias) {
    let best = null, bestD = 1e9;
    for (let i = 0; i < list.length; i++) {
      const t = list[i]; if (!t.alive) continue;
      let d = Math.abs(t.x - from.x) + Math.abs(t.y - from.y) * 0.55;
      if (tauntBias && t.cls === 'tanker') d *= 0.55;
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  }

  function moveToward(a, t, dt, desiredGap) {
    const gap = desiredGap || (a.range * 0.82 + ((a.slot || 0) % 3) * 14);
    const dx = t.x - a.x;
    const adx = Math.abs(dx);
    const dy = t.y - a.y;
    const spd = a.spd * (a.buffSpd || 1) * (B.chargeBuff > 0 ? 1.2 : 1);
    let moved = false;
    if (adx > gap) { a.x += Math.sign(dx) * spd * 0.55 * dt; moved = true; }
    const homeY = a.homeY || a.y;
    const wantY = Math.abs(t.y - a.y) > 44 ? t.y : clamp(t.y, homeY - 34, homeY + 34);
    const ddy = wantY - a.y;
    if (Math.abs(ddy) > 4) { a.y += Math.sign(ddy) * Math.min(spd * 0.55 * dt, Math.abs(ddy)); moved = true; }
    const maxAdvance = a.range >= 100 ? (a.homeX || 60) + 70 : W - 50;
    a.x = Math.max(18, Math.min(Math.min(W - 52, maxAdvance), a.x));
    a.y = clamp(a.y, H * 0.30 + 40, H - 16);
    if (moved) a.step += dt * 12;
  }

  function allyTick(a, dt) {
    const enemies = B.enemies;
    let target = pickTarget(a, enemies, false);
    if (!target) return;
    // 기병 돌격
    if (a.cls === 'cavalry') {
      a.chargeCd -= dt;
      if (a.chargeCd <= 0 && Math.abs(target.x - a.x) > 90) {
        a.chargeCd = rnd(8, 11);
        const dx = target.x - a.x;
        B.fx.push({ type: 'line', x0: a.x, y0: a.y, x1: target.x, y1: a.y, t: 0, life: .3, color: '#ffcf9a', w: 7 });
        a.x = Math.max(a.x, Math.min(a.x + Math.sign(dx) * 120, target.x - 20));
        damage(target, a.atk * 2.2, true, '#ffb86b');
        B.shake = Math.max(B.shake, 5);
      }
    }
    const d = Math.abs(target.x - a.x) + Math.abs(target.y - a.y) * 0.4;
    if (a.range >= 100 && Math.abs(target.x - a.x) < a.range * 0.5) {
      a.x = Math.max(18, a.x - a.spd * 0.5 * dt);
    }
    const inRange = Math.abs(target.x - a.x) <= a.range && Math.abs(target.y - a.y) <= 62;
    if (!inRange) {
      moveToward(a, target, dt);
      return;
    }
    // 사제는 힐 우선
    if (a.cls === 'priest') {
      a.atkTimer -= dt;
      const hurt = B.allies.filter(function (x) { return x.alive && x.hp < x.maxHp * 0.92; })
        .sort(function (p, q) { return (p.hp / p.maxHp) - (q.hp / q.maxHp); })[0];
      if (hurt && a.atkTimer <= 0) {
        a.atkTimer = 2.1 / a.aspd;
        a.anim = .3;
        B.shots.push({ type: 'heal', x: a.x, y: a.y - 8, tx: hurt.x, ty: hurt.y, t: 0, dur: .34, target: hurt, dmg: Math.round(a.atk * 3 + hurt.maxHp * 0.10), side: 'ally', color: '#8ff0bc' });
        // heal 투사체는 도착 시 heal 처리
      }
      return;
    }
    a.atkTimer -= dt;
    if (a.atkTimer <= 0) {
      a.atkTimer = 1 / (a.aspd || 1) * 1.35;
      a.anim = .26;
      const atk = a.atk * (a.buffAtk || 1) * (B.chargeBuff > 0 ? 1.1 : 1);
      if (a.range >= 100) {
        const isMage = a.cls === 'mage';
        B.shots.push({
          type: isMage ? 'magic' : 'arrow', x: a.x + 8, y: a.y - 10, tx: target.x, ty: target.y,
          t: 0, dur: isMage ? 0.5 : 0.3, target: target, dmg: atk,
          aoe: isMage ? 46 : 0, side: 'ally', color: isMage ? '#7fe0ff' : '#ffe8a3'
        });
      } else {
        a.lunge = 1;
        damage(target, atk, Math.random() < 0.12, null);
        B.fx.push({ type: 'hit', x: target.x, y: target.y, t: 0, life: .2, r: 12, color: '#fff' });
      }
    }
  }

  function enemyTick(e, dt) {
    // 타겟: 어든(탱커) 우선
    let target = pickTarget(e, B.allies, true);
    if (!target) return;
    const impatient = (B.time - (B.lastEnemyDamage || 0)) > 5;
    const inRange = Math.abs(target.x - e.x) <= (impatient ? Math.min(e.range, 26) : e.range) && Math.abs(target.y - e.y) <= 44;
    if (!inRange) {
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      e.x += Math.sign(dx) * e.spd * (impatient ? 1.35 : 1) * dt;
      const lane = e.laneY || e.y;
      const wantY = Math.abs(target.y - e.y) > 44 ? target.y : clamp(target.y, lane - 30, lane + 30);
      const ddy = wantY - e.y;
      if (Math.abs(ddy) > 4) e.y += Math.sign(ddy) * Math.min(e.spd * 0.7 * dt, Math.abs(ddy));
      e.y = clamp(e.y, H * 0.30 + 40, H - 16);
      e.step += dt * 12;
      return;
    }
    e.atkTimer -= dt;
    if (e.atkTimer <= 0) {
      e.atkTimer = 1.6 / (e.aspd || 1);
      e.anim = .25;
      if (e.range >= 100) {
        B.shots.push({ type: 'earrow', x: e.x - 6, y: e.y - 10, tx: target.x, ty: target.y, t: 0, dur: .36, target: target, dmg: e.atk, side: 'enemy', color: '#c9f08a' });
      } else {
        e.lunge = 1;
        damage(target, e.atk, false, '#ff9d9d');
        if (e.boss) { B.shake = Math.max(B.shake, 6); }
      }
    }
  }

  /* ---------------- 그리기 ---------------- */
  function draw() {
    if (!ctx) return;
    const t = B.time;
    ctx.save();
    if (B.shake > 0.5) ctx.translate(rnd(-B.shake, B.shake) * 0.4, rnd(-B.shake, B.shake) * 0.3);
    drawBackground(t);
    // 유닛 정렬
    const all = B.allies.filter(function (a) { return a.alive; }).concat(B.enemies.filter(function (e) { return e.alive; }));
    all.sort(function (p, q) { return p.y - q.y; });
    all.forEach(function (u) { u.side === 'ally' ? drawAlly(u, t) : drawEnemy(u, t); });
    // 죽은 유닛 흔적
    B.allies.forEach(function (a) { if (!a.alive && a.death < 3) drawDowned(a); });
    // 탄환
    B.shots.forEach(function (s) { drawShot(s); });
    // 이펙트
    B.fx.forEach(function (f) { drawFx(f); });
    // 숫자
    B.nums.forEach(function (n) {
      const a = 1 - n.t / n.life;
      ctx.globalAlpha = a;
      ctx.font = '700 ' + n.size + 'px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.55)';
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
      ctx.globalAlpha = 1;
    });
    // 말풍선
    all.forEach(function (u) { if (u.bubble) drawBubble(u); });
    ctx.restore();
  }

  function drawBackground(t) {
    const wolf = B.stageNo > 10;
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.6);
    if (wolf) { sky.addColorStop(0, '#0c1430'); sky.addColorStop(0.6, '#1d2b52'); sky.addColorStop(1, '#2a3557'); }
    else { sky.addColorStop(0, '#131c3d'); sky.addColorStop(0.6, '#233258'); sky.addColorStop(1, '#31415f'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // 달
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = wolf ? '#f2e6ff' : '#ffe9ae';
    ctx.beginPath(); ctx.arc(W * 0.76, H * 0.13, 20, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.14;
    ctx.beginPath(); ctx.arc(W * 0.76, H * 0.13, 40, 0, TAU); ctx.fill();
    ctx.restore();
    // 별
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 26; i++) {
      const x = ((i * 97) % W), y = ((i * 53) % (H * 0.3));
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = 0.25 + 0.4 * tw;
      ctx.fillRect(x, y, 1.6, 1.6);
    }
    ctx.globalAlpha = 1;
    // 원경 나무
    ctx.fillStyle = wolf ? '#0e1830' : '#101c33';
    for (let i = 0; i < 9; i++) {
      const x = i * (W / 8) - 10;
      const h = 90 + ((i * 37) % 50);
      ctx.beginPath();
      ctx.moveTo(x, H * 0.32);
      ctx.lineTo(x + 22, H * 0.32 - h * 0.75);
      ctx.lineTo(x + 44, H * 0.32);
      ctx.closePath(); ctx.fill();
    }
    // 땅
    const g = ctx.createLinearGradient(0, H * 0.30, 0, H);
    if (wolf) { g.addColorStop(0, '#26314f'); g.addColorStop(1, '#151d33'); }
    else { g.addColorStop(0, '#2c3d3f'); g.addColorStop(1, '#17241f'); }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.32);
    ctx.quadraticCurveTo(W * 0.5, H * 0.27, W, H * 0.325);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // 땅 디테일
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 22; i++) {
      const x = (i * 71) % W, y = H * 0.36 + ((i * 47) % (H * 0.6));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y - 3); ctx.stroke();
    }
    // 원경 오브제: 고블린 부락 천막 / 늑대 숲 고목
    if (!wolf) {
      for (let i = 0; i < 3; i++) {
        const x = W * (0.58 + i * 0.16), y = H * 0.335;
        ctx.fillStyle = '#1a2436';
        ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x, y - 30); ctx.lineTo(x + 22, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#243149';
        ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x, y - 24); ctx.lineTo(x + 18, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,190,110,.75)';
        ctx.fillRect(x - 3, y - 8, 6, 8);
      }
      ctx.strokeStyle = '#1a2436'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.34); ctx.lineTo(W * 0.5, H * 0.26); ctx.stroke();
      ctx.fillStyle = '#5a2a2e';
      ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.26); ctx.lineTo(W * 0.5 + 16, H * 0.275); ctx.lineTo(W * 0.5, H * 0.29); ctx.closePath(); ctx.fill();
    } else {
      for (let i = 0; i < 4; i++) {
        const x = W * (0.5 + i * 0.13), y = H * 0.34;
        ctx.strokeStyle = '#141c30'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 54); ctx.stroke();
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(x + 2, y - 40); ctx.lineTo(x - 12, y - 58); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 2, y - 34); ctx.lineTo(x + 16, y - 50); ctx.stroke();
        ctx.fillStyle = '#182238';
        ctx.beginPath(); ctx.ellipse(x + 22, y + 4, 12, 5, 0, 0, TAU); ctx.fill();
      }
    }
    // 횃불 (아군 진영)
    for (let i = 0; i < 2; i++) {
      const x = 18 + i * W * 0.13, y = H * 0.4;
      ctx.fillStyle = '#5c4426'; ctx.fillRect(x - 1.5, y, 3, 20);
      const f = 0.7 + Math.sin(t * 9 + i * 2) * 0.3;
      const grd = ctx.createRadialGradient(x, y - 4, 0, x, y - 4, 16 * f);
      grd.addColorStop(0, 'rgba(255,214,120,.95)'); grd.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y - 4, 16 * f, 0, TAU); ctx.fill();
    }
  }

  /* --- 캐릭터 그리기 --- */

  /* ---------- 오리지널 SD 일러스트 리소스 ---------- */
  const IMG = {};
  const MINI = {};
  function img(path) {
    if (!path) return null;
    if (!IMG[path]) {
      const el = new Image();
      IMG[path] = { el: el, ok: false };
      el.onload = function () { IMG[path].ok = true; };
      el.src = path;
    }
    return IMG[path];
  }
  function preloadArt() {
    GS.CORE.forEach(function (c) { img(c.portrait); });
    Object.keys(GS.CLASSES).forEach(function (k) { img(GS.CLASSES[k].img); });
    Object.keys(GS.ENEMIES).forEach(function (k) { img(GS.ENEMIES[k].img); });
  }
  Battle.preloadArt = preloadArt;

  function drawSprite(path, x, y, h, flip, alpha) {
    const s = img(path);
    if (!s || !s.ok) return false;
    const w = s.el.width * h / s.el.height;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (flip) { ctx.translate(x, y); ctx.scale(-1, 1); ctx.drawImage(s.el, -w / 2, -h, w, h); }
    else { ctx.drawImage(s.el, x - w / 2, y - h, w, h); }
    ctx.restore();
    return true;
  }

  function drawBadge(path, x, y, r) {
    const s = img(path);
    if (!s || !s.ok) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = 'rgba(12,18,34,.94)'; ctx.fill();
    ctx.save(); ctx.clip();
    const im = s.el;
    const sw = Math.min(im.width, im.height * 0.68);
    ctx.drawImage(im, (im.width - sw) / 2, im.height * 0.015, sw, sw, x - r * 1.12, y - r * 1.12, r * 2.24, r * 2.24);
    ctx.restore();
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.strokeStyle = '#ffd873';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function hpBar(u, y) {
    const w = u.boss ? 48 : Math.max(20, u.size * 1.9);
    const pct = clamp(u.hp / u.maxHp, 0, 1);
    if (pct >= 0.999 && u.side === 'ally' && !(u.stats && u.stats.core)) return;
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(u.x - w / 2 - 1, y - 1, w + 2, 5);
    ctx.fillStyle = u.side === 'ally' ? (pct > 0.5 ? '#5ee08a' : pct > 0.25 ? '#f4c95d' : '#ef5b5b') : '#ff6b6b';
    ctx.fillRect(u.x - w / 2, y, w * pct, 3);
  }

  /* 병과별 미니 병사 (작아도 장비 실루엣이 확 보이게) */
  function miniCanvas(cls) {
    if (MINI[cls]) return MINI[cls];
    const c = document.createElement('canvas'); c.width = 68; c.height = 68;
    const m = c.getContext('2d');
    m.translate(32, 62); m.lineJoin = 'round'; m.lineCap = 'round';
    const skin = '#ffd9b0', armor = '#47639f', metal = '#dbe6fa', line = '#141b2e';
    function rr(x, y, w, h, r) { m.beginPath(); m.moveTo(x + r, y); m.arcTo(x + w, y, x + w, y + h, r); m.arcTo(x + w, y + h, x, y + h, r); m.arcTo(x, y + h, x, y, r); m.arcTo(x, y, x + w, y, r); m.closePath(); }
    m.fillStyle = 'rgba(0,0,0,.3)';
    m.beginPath(); m.ellipse(0, 0, 11, 3.6, 0, 0, TAU); m.fill();
    // 다리
    m.fillStyle = '#2b3450'; m.fillRect(-5.4, -11, 4.4, 11); m.fillRect(1.0, -11, 4.4, 11);
    // 몸통
    m.fillStyle = cls === 'priest' ? '#f4f0ff' : armor;
    m.strokeStyle = line; m.lineWidth = 1.4;
    rr(-7.4, -27, 14.8, 17, 3); m.fill(); m.stroke();
    m.fillStyle = cls === 'priest' ? '#ffd873' : 'rgba(0,0,0,.35)';
    m.fillRect(-7.4, -16.5, 14.8, 2.4);
    // 머리
    m.fillStyle = skin; m.beginPath(); m.arc(0, -34, 7.2, 0, TAU); m.fill(); m.stroke();
    m.fillStyle = '#1b2030'; m.fillRect(-3.6, -35.6, 2, 2.4); m.fillRect(1.6, -35.6, 2, 2.4);
    // 투구 / 모자
    if (cls === 'mage') {
      m.fillStyle = '#3457b8'; m.strokeStyle = line;
      m.beginPath(); m.moveTo(-9.5, -39); m.lineTo(0, -59); m.lineTo(9.5, -39); m.closePath(); m.fill(); m.stroke();
      m.fillStyle = '#f4c95d'; m.beginPath(); m.arc(0, -52, 1.8, 0, TAU); m.fill();
    } else if (cls === 'priest') {
      m.fillStyle = '#fff6d6'; m.beginPath(); m.arc(0, -34.6, 7.6, Math.PI, 0); m.fill();
      m.strokeStyle = 'rgba(255,236,150,.95)'; m.lineWidth = 1.6;
      m.beginPath(); m.arc(0, -46, 6.4, 0, TAU); m.stroke();
    } else if (cls === 'archer') {
      m.fillStyle = '#2f8f63'; m.beginPath(); m.arc(0, -34.6, 7.6, Math.PI, 0); m.fill(); m.stroke();
      m.fillStyle = '#2f8f63'; m.beginPath(); m.moveTo(-7.6, -35); m.lineTo(-12, -28); m.lineTo(-6, -28); m.closePath(); m.fill();
    } else {
      m.fillStyle = metal; m.beginPath(); m.arc(0, -34.6, 7.7, Math.PI, 0); m.fill(); m.stroke();
      m.fillStyle = metal; m.fillRect(-7.7, -35.4, 15.4, 2.2); m.strokeRect(-7.7, -35.4, 15.4, 2.2);
    }
    // 병과 장비: 작게 그려도 실루엣이 보이게 크게
    if (cls === 'shield' || cls === 'tanker') {
      m.fillStyle = '#5b80cc'; m.strokeStyle = line; m.lineWidth = 1.6;
      rr(2, -39, 16, 30, 3); m.fill(); m.stroke();
      m.fillStyle = '#ffd873'; m.beginPath(); m.arc(10, -24, 3.2, 0, TAU); m.fill();
      if (cls === 'tanker') { m.fillStyle = '#dbe6fa'; m.fillRect(-9, -37, 5, 8); }
    } else if (cls === 'mage') {
      m.strokeStyle = '#8a6a42'; m.lineWidth = 2.4;
      m.beginPath(); m.moveTo(11, -6); m.lineTo(11, -50); m.stroke();
      const g = m.createRadialGradient(11, -53, 0, 11, -53, 7.5);
      g.addColorStop(0, '#eaffff'); g.addColorStop(0.5, '#7fe0ff'); g.addColorStop(1, 'rgba(80,180,255,0)');
      m.fillStyle = g; m.beginPath(); m.arc(11, -53, 7.5, 0, TAU); m.fill();
    } else if (cls === 'crossbow') {
      m.strokeStyle = '#6d4c2a'; m.lineWidth = 3;
      m.beginPath(); m.moveTo(-2, -22); m.lineTo(26, -22); m.stroke();
      m.strokeStyle = '#e8eefc'; m.lineWidth = 2;
      m.beginPath(); m.moveTo(24, -32); m.quadraticCurveTo(32, -22, 24, -12); m.stroke();
      m.beginPath(); m.moveTo(-2, -22); m.lineTo(24, -22); m.strokeStyle = 'rgba(255,255,255,.7)'; m.lineWidth = 1; m.stroke();
    } else if (cls === 'priest') {
      m.strokeStyle = '#d9c27a'; m.lineWidth = 2.2;
      m.beginPath(); m.moveTo(10, -6); m.lineTo(10, -46); m.stroke();
      m.beginPath(); m.moveTo(4.5, -39); m.lineTo(15.5, -39); m.stroke();
      m.fillStyle = '#fff3c0'; m.beginPath(); m.arc(10, -46, 2.4, 0, TAU); m.fill();
    } else if (cls === 'cavalry') {
      m.fillStyle = '#8a5a34'; m.strokeStyle = line; m.lineWidth = 1.4;
      m.beginPath(); m.ellipse(2, -13, 11, 6, 0, 0, TAU); m.fill(); m.stroke();
      m.beginPath(); m.arc(12.5, -19, 4.6, 0, TAU); m.fill(); m.stroke();
      m.fillRect(-9, -10, 3, 10); m.fillRect(6, -10, 3, 10);
      m.strokeStyle = '#c9a25c'; m.lineWidth = 2.2;
      m.beginPath(); m.moveTo(-7, -31); m.lineTo(23, -48); m.stroke();
      m.fillStyle = '#e8eefc'; m.beginPath(); m.moveTo(25, -51); m.lineTo(20, -44); m.lineTo(27, -44); m.closePath(); m.fill();
    } else if (cls === 'spear') {
      m.strokeStyle = '#c9a25c'; m.lineWidth = 2.2;
      m.beginPath(); m.moveTo(4, -4); m.lineTo(25, -57); m.stroke();
      m.fillStyle = '#e8eefc'; m.beginPath(); m.moveTo(26, -61); m.lineTo(21, -50); m.lineTo(30, -53); m.closePath(); m.fill();
    } else if (cls === 'archer') {
      m.strokeStyle = '#c9a25c'; m.lineWidth = 2.4;
      m.beginPath(); m.arc(12, -24, 12, -1.1, 1.1); m.stroke();
      m.strokeStyle = 'rgba(255,255,255,.75)'; m.lineWidth = 1;
      m.beginPath(); m.moveTo(18, -35); m.lineTo(18, -13); m.stroke();
    } else {
      // 보병 · 단장: 반짝이는 검 + 작은 방패
      m.strokeStyle = '#dfe7ff'; m.lineWidth = 2.6;
      m.beginPath(); m.moveTo(6, -17); m.lineTo(19, -45); m.stroke();
      m.fillStyle = '#f4c95d'; m.fillRect(4, -19, 6, 2.2);
      m.fillStyle = '#5b80cc'; m.strokeStyle = line; m.lineWidth = 1.4;
      m.beginPath(); m.arc(-8, -22, 5.4, 0, TAU); m.fill(); m.stroke();
      if (cls === 'leader') {
        m.fillStyle = '#e8524a';
        m.beginPath(); m.moveTo(-7, -28); m.lineTo(-19, -23); m.lineTo(-7, -20); m.closePath(); m.fill();
      }
    }
    MINI[cls] = c;
    return c;
  }

  function drawMinis(a) {
    const c = miniCanvas(a.cls);
    const pos = [[-27, 2], [-36, 10], [-20, 12], [-31, -2]];
    const n = a.stats.core ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const bob = Math.sin(a.step + i * 1.6) * 0.7;
      ctx.drawImage(c, pos[i][0] - 10.5, pos[i][1] - 21 + bob, 21, 21);
    }
  }

  function drawFlag(x) {
    const sway = Math.sin(B.time * 3) * 2;
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 20, -6); ctx.lineTo(x - 20, -50); ctx.stroke();
    ctx.fillStyle = '#e8524a';
    ctx.beginPath();
    ctx.moveTo(x - 20, -50);
    ctx.quadraticCurveTo(x - 11, -49 + sway, x - 3, -48);
    ctx.lineTo(x - 5, -35);
    ctx.quadraticCurveTo(x - 12, -34 + sway, x - 20, -35);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(x - 12, -42, 2.2, 0, TAU); ctx.fill();
  }

  function drawAlly(a, t) {
    const bob = Math.sin(a.step) * 1.3;
    const core = !!(a.stats && a.stats.core);
    const path = (a.stats && (a.stats.portrait || a.stats.img)) || '';
    const hgt = core ? 49 : 36;
    if (a.lunge > 0) a.lunge = Math.max(0, a.lunge - 0.08);
    ctx.save();
    ctx.translate(a.x + (a.lunge > 0 ? 4 : 0), a.y + bob);
    // 진영 링 / 영웅 오라
    ctx.strokeStyle = core ? 'rgba(122,182,255,.75)' : 'rgba(122,182,255,.3)';
    ctx.lineWidth = core ? 1.7 : 1.1;
    ctx.beginPath(); ctx.ellipse(0, 0, core ? 21 : 16, 5, 0, 0, TAU); ctx.stroke();
    if (core) {
      const g = ctx.createRadialGradient(0, -20, 2, 0, -20, 28);
      g.addColorStop(0, 'rgba(122,182,255,.22)'); g.addColorStop(1, 'rgba(122,182,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -20, 28, 0, TAU); ctx.fill();
    }
    drawMinis(a);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(2, 1, 11, 3.4, 0, 0, TAU); ctx.fill();
    drawSprite(path, 0, 0, hgt, false, a.hit > 0 ? 0.6 : 1);
    if (a.hit > 0 && a.hit > 0.06) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, -hgt * 0.55, 13, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (core) drawFlag(0);
    ctx.restore();
    a.badgeY = a.y + bob - hgt - (core ? 13 : 10);
    a.badgeX = a.x;
    drawBadge(path, a.badgeX, a.badgeY, core ? 11.5 : 7.5);
    hpBar(a, a.y + bob - hgt - (core ? 6 : 5));
  }

  function drawShot(s) {
    const p = Math.min(1, s.t / s.dur);
    const x = s.x + (s.tx - s.x) * p;
    const y = s.y + (s.ty - s.y) * p - Math.sin(p * Math.PI) * (s.type === 'magic' ? 26 : 12);
    ctx.save();
    if (s.type === 'arrow' || s.type === 'earrow') {
      const ang = Math.atan2(s.ty - s.y, s.tx - s.x);
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = s.type === 'arrow' ? '#ffe8a3' : '#c9f08a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(2, -3); ctx.moveTo(6, 0); ctx.lineTo(2, 3); ctx.stroke();
    } else if (s.type === 'heal') {
      ctx.globalAlpha = 0.9;
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 9);
      grd.addColorStop(0, '#d8ffe9'); grd.addColorStop(1, 'rgba(79,209,139,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8ff0bc'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+', x, y + 3);
    } else if (s.type === 'magic') {
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 10);
      grd.addColorStop(0, '#e8fbff'); grd.addColorStop(0.5, '#7fe0ff'); grd.addColorStop(1, 'rgba(80,180,255,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawFx(f) {
    const p = f.t / f.life;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    if (f.type === 'slash') {
      ctx.translate(f.x, f.y); ctx.rotate(f.rot);
      ctx.strokeStyle = f.color; ctx.lineWidth = 6 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(0, 0, f.r * (0.6 + p * 0.6), -1.1, 1.1); ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.5; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(0, 0, f.r * (0.5 + p * 0.6), -1.0, 1.0); ctx.stroke();
    } else if (f.type === 'boom') {
      const r = f.r * (0.4 + p * 0.8);
      const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      grd.addColorStop(0, 'rgba(255,240,190,.95)'); grd.addColorStop(0.5, 'rgba(255,160,70,.7)'); grd.addColorStop(1, 'rgba(255,100,40,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.fill();
    } else if (f.type === 'line') {
      ctx.strokeStyle = f.color; ctx.lineWidth = f.w * (1 - p) + 1;
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke();
    } else if (f.type === 'hit') {
      ctx.strokeStyle = f.color; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * TAU + f.t * 6;
        ctx.beginPath(); ctx.moveTo(f.x + Math.cos(ang) * 4, f.y + Math.sin(ang) * 3);
        ctx.lineTo(f.x + Math.cos(ang) * (8 + p * 8), f.y + Math.sin(ang) * (6 + p * 6)); ctx.stroke();
      }
    } else if (f.type === 'puff' || f.type === 'dust') {
      ctx.fillStyle = f.color || '#9fb0cc';
      ctx.globalAlpha = (1 - p) * 0.6;
      ctx.beginPath(); ctx.arc(f.x, f.y - p * 10, f.r * (0.6 + p), 0, TAU); ctx.fill();
    } else if (f.type === 'heal') {
      ctx.strokeStyle = '#8ff0bc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y - p * 18, f.r * (0.5 + p * 0.5), 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  function drawShadow(u) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(0, 2, u.size * 0.85, u.size * 0.3, 0, 0, TAU); ctx.fill();
  }

  function drawHpBar(u) {
    const w = u.boss ? 44 : Math.max(22, u.size * 2.1);
    const y = u.y - u.size * 2.35;
    const pct = clamp(u.hp / u.maxHp, 0, 1);
    if (pct >= 0.999 && u.side === 'ally') return;
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(u.x - w / 2 - 1, y - 1, w + 2, 5);
    ctx.fillStyle = u.side === 'ally' ? (pct > 0.5 ? '#5ee08a' : pct > 0.25 ? '#f4c95d' : '#ef5b5b') : '#ff6b6b';
    ctx.fillRect(u.x - w / 2, y, w * pct, 3);
  }

  function drawBubble(u) {
    const txt = u.bubble.text;
    ctx.save();
    ctx.font = '11px "Jua", sans-serif';
    const tw = Math.min(164, ctx.measureText(txt).width + 16);
    const x = clamp(u.x, tw / 2 + 4, W - tw / 2 - 4);
    const y = Math.max(6, (u.badgeY != null ? u.badgeY : u.y - 46) - 27);
    ctx.fillStyle = 'rgba(255,253,243,.97)';
    ctx.strokeStyle = 'rgba(20,25,40,.7)';
    ctx.lineWidth = 1.2;
    roundRect(x - tw / 2, y, tw, 20, 8);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, y + 19); ctx.lineTo(x + 3, y + 25); ctx.lineTo(x + 5, y + 19); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#20263a';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, y + 10.5);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* 적 SD */
  function drawEnemy(e, t) {
    const bob = Math.sin(e.step + 1) * 1.2;
    const h = e.boss ? 70 : Math.max(30, e.size * 2.2);
    ctx.save();
    ctx.translate(e.x, e.y + bob);
    ctx.strokeStyle = e.boss ? 'rgba(255,110,110,.8)' : 'rgba(255,110,110,.28)';
    ctx.lineWidth = e.boss ? 1.8 : 1;
    ctx.beginPath(); ctx.ellipse(0, 0, e.boss ? 26 : 15, 5, 0, 0, TAU); ctx.stroke();
    if (!e.boss) {
      drawSprite(e.img, 20, 6, h * 0.55, true, 0.85);
      drawSprite(e.img, 32, 14, h * 0.42, true, 0.62);
    } else {
      drawSprite(e.img, 26, 8, h * 0.45, true, 0.7);
    }
    ctx.fillStyle = 'rgba(0,0,0,.32)';
    ctx.beginPath(); ctx.ellipse(0, 1, e.boss ? 20 : 11, 3.6, 0, 0, TAU); ctx.fill();
    drawSprite(e.img, 0, 0, h, true, e.hit > 0 ? 0.65 : 1);
    if (e.hit > 0 && e.hit > 0.06) {
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, -h * 0.5, 14, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.restore();
    e.badgeY = e.y + bob - h - (e.boss ? 14 : 8);
    e.badgeX = e.x;
    if (e.boss) drawBadge(e.img, e.x, e.badgeY, 14);
    hpBar(e, e.y + bob - h - 7);
  }

  function drawDowned(a) {
    if (a.death > 0.9) return;
    const p = a.death / 0.9;
    drawSprite((a.stats && (a.stats.portrait || a.stats.img)) || '', a.x, a.y + 6, 24, false, 0.55 * (1 - p));
  }

  /* ---------------- HUD ---------------- */
  function updateHud() {
    for (let k = 1; k <= 3; k++) {
      const btn = document.getElementById('sk' + k);
      const cdEl = document.getElementById('sk' + k + 'cd');
      if (!btn || !cdEl) continue;
      const cd = B.cds[k];
      if (cd > 0) { btn.classList.add('cooling'); btn.classList.remove('ready'); cdEl.textContent = Math.ceil(cd); }
      else { btn.classList.remove('cooling'); btn.classList.add('ready'); cdEl.textContent = ''; }
    }
    const boss = B.enemies.find(function (e) { return e.alive && e.boss; });
    const bar = document.getElementById('bossBar');
    if (boss) {
      bar.hidden = false;
      document.getElementById('bossFill').style.width = Math.max(0, (boss.hp / boss.maxHp) * 100) + '%';
    } else if (!B.spawnQueue || !B.spawnQueue.some(function (q) { return q.g.type.indexOf('boss') === 0; })) {
      bar.hidden = true;
    }
  }

  let cutinTimer = null;
  function showCutin(path, title, sub) {
    const el = document.getElementById('cutin');
    if (!el) return;
    document.getElementById('cutinImg').src = path;
    document.getElementById('cutinTitle').textContent = title;
    document.getElementById('cutinSub').textContent = sub || '';
    el.hidden = false;
    const card = el.querySelector('.cutin-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
    clearTimeout(cutinTimer);
    cutinTimer = setTimeout(function () { el.hidden = true; }, 1000);
  }
  Battle.showCutin = showCutin;

  let msgTimer = null;
  function showMsg(text, dur) {
    const el = document.getElementById('battleMsg');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { el.classList.remove('on'); }, (dur || 1) * 1000);
  }
  Battle.showMsg = showMsg;

  /* ---------------- 종료 ---------------- */
  function aliveList() { return B.allies.filter(function (a) { return a.alive; }); }

  function finish() {
    if (B.win) {
      const stageName = B.isBounty ? '일일 현상수배' : '스테이지 ' + B.stageNo + ' · ' + B.stage.name;
      if (B.isBounty) {
        const r = GS.completeBounty();
        GS.state.loseCount = GS.state.loseCount || 0;
        GS.save();
        UI.overlay('<div class="result-hero win"><div class="rh-emoji">📜</div><h3>현상수배 완료!</h3>' +
          '<p class="muted small">' + esc(stageName) + '</p></div>' +
          '<div class="reward-grid"><div class="reward-cell"><b>+' + GS.fmt(r.gold || 0) + '</b><small>💰 골드</small></div>' +
          '<div class="reward-cell"><b>💎 ' + (r.stone || 0) + ' + 🐾 2</b><small>전리품</small></div></div>' +
          '<p class="small muted" style="text-align:center">내일 다시 현상수배가 올라옵니다.</p>' +
          '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">마을로</button></div>');
      } else {
        const res = GS.clearStage(B.stageNo, B.loot);
        UI.showResult({
          stageName: stageName,
          reward: Object.assign({}, res.reward, { stone: res.reward.stone }),
          levelUps: res.levelUps,
          next: B.stageNo + 1
        });
      }
    } else {
      GS.failStage();
      UI.showFail({ stageName: B.name, stageNo: B.stageNo });
    }
  }

  Battle.stop = function () {
    if (B) { B.paused = true; }
    cancelAnimationFrame(rafId);
    rafId = 0;
    lastT = 0;
    document.getElementById('bossBar').hidden = true;
    document.getElementById('battleMsg').classList.remove('on');
    const ci = document.getElementById('cutin'); if (ci) ci.hidden = true;
    B = null;
  };

  Battle.state = function () { return B; };

  /* ---------------- 조작 ---------------- */
  window.addEventListener('resize', function () {
    if (!B || !canvas) return;
    const r = canvas.getBoundingClientRect();
    W = Math.max(300, r.width); H = Math.max(300, r.height);
  });

})(window);
