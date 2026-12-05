/* ============================================================
   《꼬마용병생존기》 v1 — 화면 UI
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS;
  const UI = GS.UI = {};

  const $ = function (sel) { return document.querySelector(sel); };
  const $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  UI.esc = esc;

  let toastTimer = null;
  UI.toast = function (msg, ms) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 1900);
  };

  /* ---------------- 화면 전환 ---------------- */
  let current = 'scr-title';
  const stack = [];
  UI.current = function () { return current; };

  UI.show = function (id, opts) {
    opts = opts || {};
    if (!opts.noStack && id !== current) stack.push(current);
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === id); });
    current = id;
    const tb = $('#topbar');
    tb.hidden = !(id === 'scr-castle' || id === 'scr-guild' || id === 'scr-tavern' || id === 'scr-forge' || id === 'scr-shop' || id === 'scr-stages' || id === 'scr-barracks');
    if (!tb.hidden) UI.renderTop();
    UI.render(id);
    const sc = $('#' + id + ' .scroll-body');
    if (sc && !opts.keepScroll) sc.scrollTop = 0;
  };

  UI.back = function () {
    const prev = stack.pop();
    if (prev && prev !== current) { UI.show(prev, { noStack: true }); return; }
    UI.show('scr-town', { noStack: true });
  };

  /* ---------------- 상단 바 ---------------- */
  UI.renderTop = function () {
    const st = GS.state;
    if (!st) return;
    const rank = GS.RANKS[st.rank];
    const rb = $('#tbRank');
    rb.textContent = rank.key;
    rb.dataset.rank = rank.key;
    $('#tbGold b').textContent = GS.fmt(st.gold);
    $('#tbBone b').textContent = GS.fmt(st.mats.bone);
    $('#tbClaw b').textContent = GS.fmt(st.mats.claw);
    $('#tbStone b').textContent = GS.fmt(st.mats.stone);
    const tw = { townGold: st.gold, townBone: st.mats.bone, townClaw: st.mats.claw, townStone: st.mats.stone };
    Object.keys(tw).forEach(function (k) {
      const el = document.getElementById(k);
      if (el) { const b = el.querySelector('b'); if (b) b.textContent = GS.fmt(tw[k]); }
    });
  };

  /* ---------------- 렌더 라우터 ---------------- */
  UI.render = function (id) {
    id = id || current;
    if (id === 'scr-town') UI.renderTown();
    else if (id === 'scr-castle') UI.renderCastle();
    else if (id === 'scr-guild') UI.renderGuild();
    else if (id === 'scr-tavern') UI.renderTavern();
    else if (id === 'scr-forge') UI.renderForge();
    else if (id === 'scr-shop') UI.renderShop();
    else if (id === 'scr-stages') UI.renderStages();
    else if (id === 'scr-barracks') UI.renderBarracks();
    else if (id === 'scr-battle' || id === 'scr-title' || id === 'scr-intro') { /* 별도 처리 */ }
    UI.renderTop();
  };

  UI.refresh = function () { UI.renderTop(); UI.render(current); };

  /* ---------------- 거점 (요새 로비) ---------------- */
  UI.renderTown = function () {
    const st = GS.state;
    const next = Math.min(20, GS.maxCleared() + 1);
    $('#advSub').textContent = GS.STAGES[next - 1].regionName + ' · 스테이지 ' + next;
    const readyReq = GS.REQUESTS.some(function (r) { return GS.requestState(r) === 'ready'; });
    $('#dotCastle').hidden = !readyReq;
    const rn = GS.rankNext();
    const bounty = GS.bountyToday();
    $('#dotGuild').hidden = !((rn && rn.can) || !bounty.done);
    $('#dotBarracks').hidden = !(GS.drillLeft() > 0 || GS.digLeft() > 0);

    const rank = GS.RANKS[st.rank];
    const rb = $('#townRank');
    if (rb) { rb.textContent = rank.key; rb.dataset.rank = rank.key; }

    // 출전 부대 요약
    const faces = GS.CORE.map(function (c) {
      return '<img src="' + c.portrait + '" alt="' + esc(c.name) + '">';
    }).join('');
    const filled = st.squad.filter(Boolean).length;
    const tf = $('#townFaces');
    if (tf) tf.innerHTML = faces;
    const ts = $('#townSquad');
    if (ts) ts.textContent = filled + '/10부대 출진';
    const tp = $('#townPower');
    if (tp) tp.textContent = GS.fmt(GS.squadPower());
    const trn = $('#townRankName');
    if (trn) trn.textContent = rank.name;

    // 오늘의 할 일 — 컴팩트 칩
    const td = $('#townDaily');
    if (td) {
      td.innerHTML = '<span class="tp-d-title">오늘의 할 일</span>' +
        '<div class="tp-d-chips">' +
        '<span class="tp-chip">' + GS.ic('helmet') + '점호 <b>' + GS.drillLeft() + '</b></span>' +
        '<span class="tp-chip">' + GS.ic('shovel') + '삽질 <b>' + GS.digLeft() + '</b></span>' +
        '<span class="tp-chip">' + GS.ic('magnifier') + '수배 <b>' + (bounty.done ? '완료' : '가능') + '</b></span>' +
        '<span class="tp-chip">' + GS.ic('map') + '모험 <b>' + next + '</b></span>' +
        '</div>';
    }
  };

  /* ---------------- 영주성 ---------------- */
  UI.renderCastle = function () {
    $('#medalCount').textContent = GS.state.medals;
    const box = $('#castleList');
    box.innerHTML = GS.REQUESTS.map(function (r) {
      const state = GS.requestState(r);
      const rw = [];
      rw.push(GS.ic('coin') + ' ' + GS.fmt(r.gold));
      rw.push(GS.ic('medal') + ' 훈장 ' + r.medal);
      Object.keys(r.mats).forEach(function (k) {
        rw.push(GS.ic({ bone: 'bone', claw: 'claw', stone: 'gem' }[k]) + ' ' + r.mats[k]);
      });
      return '<div class="panel req ' + (state === 'locked' ? 'locked' : '') + '">' +
        '<div class="req-ico">' + (state === 'done' ? GS.ic('check') : state === 'ready' ? GS.ic('scroll') : GS.ic('lock')) + '</div>' +
        '<div class="req-main"><b>' + esc(r.title) + '</b><p>' + esc(r.desc) + '</p>' +
        '<div class="req-rw">' + rw.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
        (state === 'locked' ? '<p class="small muted" style="margin-top:6px">조건: 스테이지 ' + r.need + ' 클리어</p>' : '') +
        '</div>' +
        '<div class="req-act">' + (state === 'done'
          ? '<span class="badge-done">완료</span>'
          : '<button class="btn btn-primary btn-mini" data-act="claim" data-a="' + r.id + '"' + (state === 'ready' ? '' : ' disabled') + '>보상</button>') +
        '</div></div>';
    }).join('');
  };

  /* ---------------- 용병소 ---------------- */
  UI.renderGuild = function () {
    const st = GS.state;
    const rank = GS.RANKS[st.rank];
    const rb = $('#guildRank');
    rb.textContent = rank.key; rb.dataset.rank = rank.key;
    $('#rankName').textContent = rank.name;
    $('#rankDesc').textContent = rank.desc;
    const next = GS.rankNext();
    const nb = $('#rankNext');
    if (!next) {
      nb.innerHTML = '<b>최고 등급 S급</b> — 대륙 최고의 용병단입니다.';
      $('#btnRankUp').disabled = true;
    } else {
      const c1 = GS.maxCleared() >= next.def.needStage;
      const c2 = st.medals >= next.def.needMedal;
      nb.innerHTML = '<b>' + next.def.key + '급 심사 조건</b><br>' +
        '<span class="' + (c1 ? 'ok' : 'no') + '">스테이지 ' + next.def.needStage + ' 클리어 ' + (c1 ? '✓' : '✗') + ' (현재 ' + GS.maxCleared() + ')</span><br>' +
        '<span class="' + (c2 ? 'ok' : 'no') + '">왕국 훈장 ' + next.def.needMedal + '개 ' + (c2 ? '✓' : '✗') + ' (현재 ' + st.medals + ')</span>';
      $('#btnRankUp').disabled = !next.can;
      $('#btnRankUp').textContent = next.can ? next.def.key + '급 심사 신청' : '조건 미달';
    }
    const b = GS.bountyToday();
    $('#bountyBox').innerHTML = '<div class="bounty-row"><b>' + GS.ic('magnifier') + ' ' + esc(b.def.name) + '</b>' +
      '<p>' + esc(b.def.desc) + '</p>' +
      '<p class="small" style="color:#ffdf9b">보상 ' + GS.ic('coin') + ' ' + GS.fmt(Math.round((280 + st.rank * 220) * GS.rankMult())) + ' · ' + GS.ic('gem') + ' ' + (1 + st.rank) + ' · ' + GS.ic('claw') + ' 2</p>' +
      (b.done
        ? '<p class="badge-done" style="align-self:flex-start;margin-top:4px">오늘 완료 — 내일 다시</p>'
        : '<button class="btn btn-primary" data-act="bounty" style="margin-top:6px">현상수배 출전</button>') +
      '</div>';
  };

  /* ---------------- 주점 ---------------- */
  UI.renderTavern = function () {
    const st = GS.state;
    // 코어
    const shortRole = { goma: '근접 딜러', auden: '탱커', sophie: '궁수' };
    $('#coreStrip').innerHTML = GS.CORE.map(function (c) {
      const u = st.units[c.id];
      return '<div class="core-mini"><img src="' + c.portrait + '" alt="' + esc(c.name) + '" onerror="this.style.visibility=\'hidden\'">' +
        '<b>' + esc(c.name) + '</b><small>Lv.' + u.lvl + ' · ' + shortRole[c.id] + '</small></div>';
    }).join('');

    // 고용
    const cands = GS.hireCandidates();
    $('#rerollCost').textContent = GS.fmt(GS.rerollCost());
    $('#hireList').innerHTML = cands.map(function (c, i) {
      const s = GS.CLASSES[c.key];
      const atk = Math.round(s.atk * (1 + 0.075 * (c.lvl - 1)));
      const hp = Math.round(s.hp * (1 + 0.10 * (c.lvl - 1)));
      return '<div class="panel hire-card' + (c.hired ? ' hired' : '') + '">' +
        '<div class="port-thumb"><img src="' + s.img + '" alt="' + esc(s.name) + '"></div>' +
        '<div class="hire-main"><b>' + esc(c.nick) + ' <span class="muted" style="font-size:12px">· ' + esc(s.name) + '</span></b>' +
        '<p>' + esc(s.desc) + '</p><div class="hire-tags"><span class="tag lv">Lv.' + c.lvl + '</span>' +
        '<span class="tag">공격 ' + atk + '</span><span class="tag">체력 ' + hp + '</span><span class="tag">' + esc(s.role) + '</span></div></div>' +
        (c.hired
          ? '<span class="badge-done">고용됨</span>'
          : '<button class="btn btn-gold btn-mini" data-act="hire" data-a="' + i + '">' + GS.ic('coin') + '<b>' + GS.fmt(c.cost) + '</b></button>') +
        '</div>';
    }).join('');

    // 편성
    const slots = st.squad.map(function (id, i) {
      const u = id ? st.units[id] : null;
      const isCore = i < 3;
      if (!u) {
        return '<button class="slot empty" data-act="slot" data-a="' + i + '">' +
          '<span class="slot-icon empty-ico">＋</span>' +
          '<span class="slot-body"><b style="color:#8d9bc4">' + (i + 1) + '부대 · 비어 있음</b><small>탭해서 용병을 배치하세요</small></span></button>';
      }
      const s = GS.statsOf(u);
      return '<button class="slot ' + (isCore ? 'core' : '') + '" data-act="slot" data-a="' + i + '">' +
        '<img class="slot-face big" src="' + (s.portrait || s.img) + '" alt="">' +
        '<span class="slot-body"><b>' + (isCore ? GS.ic('star') + ' ' : '') + esc(s.name) + '</b>' +
        '<small>' + (i + 1) + '부대 · ' + esc(u.core ? s.role : GS.CLASSES[u.base].name) + ' · Lv.' + u.lvl + '</small></span>' +
        '<span class="slot-lv">' + (i < 3 ? '고정' : '교체') + '</span></button>';
    }).join('');
    $('#squadSlots').innerHTML = slots;
    $('#squadPower').innerHTML = '<span>출진 전투력</span><b>' + GS.fmt(GS.squadPower()) + '</b>';

    // 대기 명단
    const ro = $('#rosterList');
    if (!st.roster.length) {
      ro.innerHTML = '<div class="empty-note">대기 중인 용병이 없습니다.<br>위 탭에서 신병을 고용해 보세요.</div>';
    } else {
      ro.innerHTML = st.roster.map(function (uid) {
        const u = st.units[uid];
        const s = GS.statsOf(u);
        return '<div class="panel gear-card"><div class="port-thumb round"><img src="' + (s.portrait || s.img) + '" alt=""></div>' +
          '<div class="gear-main"><b>' + esc(s.name) + ' <span class="muted" style="font-size:11.5px">' + esc(s.role) + '</span></b>' +
          '<small>Lv.' + u.lvl + ' · 공격 ' + s.atk + ' · 방어 ' + s.def + ' · 체력 ' + s.maxHp + '</small>' +
          '<div class="equip-row">' +
          '<button class="chip" data-act="train" data-a="' + uid + '">훈련 ' + GS.ic('coin') + GS.fmt(GS.trainCost(u)) + '</button>' +
          '<button class="chip" data-act="release" data-a="' + uid + '">해고</button>' +
          '</div></div></div>';
      }).join('');
    }
  };

  /* ---------------- 대장간 ---------------- */
  UI.renderForge = function () {
    const st = GS.state;
    // 제작
    $('#craftList').innerHTML = Object.keys(GS.ITEMS).map(function (id) {
      const d = GS.ITEMS[id];
      const mats = Object.keys(d.mats).map(function (k) {
        const have = st.mats[k] || 0;
        return '<span class="' + (have >= d.mats[k] ? 'enough' : 'lack') + '">' +
          GS.ic({ bone: 'bone', claw: 'claw', stone: 'gem' }[k]) + ' ' + d.mats[k] + ' (보유 ' + have + ')</span>';
      }).join('');
      const okMat = GS.hasMats(d.mats), okGold = st.gold >= d.gold;
      return '<div class="panel craft-card"><div class="craft-ico">' + GS.ic(d.icon) + '</div>' +
        '<div class="craft-main"><b>' + esc(d.name) + ' <span class="muted" style="font-size:11px">' + (d.slot === 'weapon' ? '무기' : '방어구') + ' · T' + d.tier + '</span></b>' +
        '<p>' + esc(d.desc) + '</p>' +
        '<div class="stat-line">' + (d.atk ? '공격 +' + d.atk : '방어 +' + d.def) + '</div>' +
        '<div class="craft-cost">' + mats + '<span class="' + (okGold ? 'enough' : 'lack') + '">' + GS.ic('coin') + ' ' + d.gold + '</span></div></div>' +
        '<button class="btn btn-mini ' + (okMat && okGold ? 'btn-primary' : '') + '" data-act="craft" data-a="' + id + '"' + (okMat && okGold ? '' : ' disabled') + '>제작</button>' +
        '</div>';
    }).join('');

    // 보유 장비
    const bag = $('#bagList');
    if (!st.gear.length) {
      bag.innerHTML = '<div class="empty-note">보유 장비가 없습니다.<br>전리품을 모아 제작해 보세요.</div>';
    } else {
      bag.innerHTML = st.gear.map(function (g) {
        const d = GS.ITEMS[g.defId];
        const owner = g.equipped ? st.units[g.equipped] : null;
        const stat = d.atk ? '공격 +' + Math.round(d.atk * (1 + 0.12 * g.lvl)) : '방어 +' + Math.round(d.def * (1 + 0.12 * g.lvl));
        const cost = GS.enhanceCost(g);
        return '<div class="panel gear-card"><div class="craft-ico">' + GS.ic(d.icon) + '</div>' +
          '<div class="gear-main"><b>' + esc(d.name) + ' <span class="gear-plus">+' + g.lvl + '</span></b>' +
          '<small>' + stat + ' · ' + (owner ? esc(GS.unitName(owner)) + ' 장착 중' : '미장착') + '</small>' +
          '<div class="equip-row">' +
          (g.lvl < GS.ENHANCE_MAX
            ? '<button class="chip" data-act="enhance" data-a="' + g.uid + '">강화 ' + GS.ic('coin') + GS.fmt(cost.gold) + ' ' + GS.ic('gem') + cost.mats.stone + '</button>'
            : '<span class="chip on">최고 강화 +5</span>') +
          '<button class="chip" data-act="sell" data-a="' + g.uid + '">판매 ' + GS.ic('coin') + GS.fmt(GS.sellPrice(g)) + '</button>' +
          '</div></div></div>';
      }).join('');
    }

    // 장착
    const eg = $('#engraveBox');
    if (eg) {
      const st2 = GS.state;
      const heroIds = ['goma', 'auden', 'sophie'];
      const partRow = GS.PART_ORDER.map(function (k) {
        const p = GS.BOSS_PARTS[k];
        const n = st2.parts[k] || 0;
        return '<span class="part-chip' + (n ? '' : ' empty') + '">' + GS.ic(p.icon) + ' ' + esc(p.name) + ' <b>×' + n + '</b></span>';
      }).join('');
      const cards = heroIds.map(function (hid) {
        const core = GS.CORE.find(function (c) { return c.id === hid; });
        const cur = st2.engrave[hid] ? GS.BOSS_PARTS[st2.engrave[hid]] : null;
        const mine = GS.PART_ORDER.map(function (k) { return GS.BOSS_PARTS[k]; }).filter(function (p) { return p.owner === hid; });
        const opts = mine.map(function (p) {
          const have = st2.parts[p.id] || 0;
          const on = st2.engrave[hid] === p.id;
          return '<button class="chip' + (on ? ' on' : '') + '" data-act="engrave" data-a="' + p.id + '"' + (on || !have ? ' disabled' : '') + '>' +
            GS.ic(p.icon) + ' ' + esc(p.effect) + ' <span class="muted">×' + have + '</span>' + (on ? ' ' + GS.ic('check') : '') + '</button>';
        }).join('');
        return '<div class="engrave-unit"><div class="equip-unit-top">' +
          '<span style="display:flex;align-items:center;gap:7px"><img class="slot-face" src="' + core.portrait + '" alt=""><b>' + esc(core.name) + '</b></span>' +
          '<small>' + (cur ? GS.ic(cur.icon) + ' ' + esc(cur.effect) : '각인 없음') + '</small></div>' +
          '<p class="small muted" style="margin:2px 0 6px">' + esc(cur ? cur.desc : (mine[0] ? mine[0].desc : '')) + '</p>' +
          '<div class="equip-row">' + opts + '</div>' +
          (cur ? '<button class="chip" data-act="unengrave" data-a="' + hid + '">각인 해제</button>' : '') +
          '</div>';
      }).join('');
      eg.innerHTML = '<div class="part-row">' + partRow + '</div>' +
        '<p class="small muted" style="margin:6px 0">보스(5·10·15·20)를 처치하면 전용 파츠를 얻습니다. 파츠를 모아 코어 3인방에게 각인하면 전투에서 고유 효과가 발동합니다.</p>' +
        '<div class="engrave-list">' + cards + '</div>';
    }

    const units = GS.squadUnits();
    $('#equipBox').innerHTML = units.map(function (u) {
      const s = GS.statsOf(u);
      function chip(slot) {
        const g = GS.gearOf(u, slot)[0];
        if (!g) return '<button class="chip empty" data-act="gearpick" data-a="' + u.uid + '" data-b="' + slot + '">' + (slot === 'weapon' ? '무기' : '방어구') + ' 없음</button>';
        const d = GS.ITEMS[g.defId];
        return '<button class="chip on" data-act="gearpick" data-a="' + u.uid + '" data-b="' + slot + '">' + GS.ic(d.icon) + ' ' + esc(d.name) + ' +' + g.lvl + '</button>';
      }
      return '<div class="equip-unit"><div class="equip-unit-top"><span style="display:flex;align-items:center;gap:7px"><img class="slot-face" src="' + (s.portrait || s.img) + '" alt=""><b>' + (u.core ? GS.ic('star') + ' ' : '') + esc(s.name) + '</b></span>' +
        '<small>공 ' + s.atk + ' · 방 ' + s.def + ' · Lv.' + u.lvl + '</small></div>' +
        '<div class="equip-row">' + chip('weapon') + chip('armor') + '</div></div>';
    }).join('') || '<div class="empty-note">출진 부대가 없습니다.</div>';
  };

  /* ---------------- 상점 ---------------- */
  UI.renderShop = function () {
    const st = GS.state;
    $('#shopList').innerHTML = GS.SHOP.map(function (it) {
      const owned = st.items[it.id] || 0;
      return '<div class="panel shop-card"><div class="shop-ico">' + GS.ic(it.icon) + '</div>' +
        '<div class="shop-main"><b>' + esc(it.name) + '</b><p>' + esc(it.desc) + '</p>' +
        '<small>보유 ' + owned + '개</small></div>' +
        '<button class="btn btn-gold btn-mini" data-act="buy" data-a="' + it.id + '">' + GS.ic('coin') + '<b>' + GS.fmt(it.price) + '</b></button></div>';
    }).join('');
  };

  /* ---------------- 병영 (말년병장의 군대 짬바) ---------------- */
  UI.renderBarracks = function () {
    const st = GS.state;
    const b = GS.barracksToday();
    const drill = b.drill || 0;
    const line = $('#drillLine');
    if (line) line.textContent = '“' + GS.BARRACKS.drillLines[(b.line || 0) % GS.BARRACKS.drillLines.length] + '”';
    const fill = $('#drillFill');
    if (fill) fill.style.width = drill + '%';
    const pct = $('#drillPct');
    if (pct) pct.textContent = drill + '%';
    const buff = GS.battleBuffs(null);
    const dl = $('#drillBuff');
    if (dl) dl.innerHTML = '다음 전투 전군 <b>공격력 +' + Math.round((buff.atk - 1) * 100) + '%</b> · 사기(공속) +' + Math.round((buff.aspd - 1) * 100) + '%';
    const btn = $('#btnDrill');
    if (btn) {
      const left = GS.drillLeft();
      btn.disabled = left <= 0 || drill >= 100 || st.gold < GS.drillCost();
      btn.innerHTML = drill >= 100 ? '훈련도 MAX' : (GS.ic('helmet') + ' 점호 + 각개전투 (' + GS.ic('coin') + ' ' + GS.fmt(GS.drillCost()) + ') <span class="cnt">오늘 ' + left + '회 남음</span>');
    }
    const digLeft = GS.digLeft();
    const digB = $('#btnDig');
    if (digB) {
      digB.disabled = digLeft <= 0;
      digB.innerHTML = digLeft > 0 ? (GS.ic('shovel') + ' 삽질하고 <b>' + GS.ic('coin') + ' ' + GS.fmt(GS.digReward()) + '</b> 받기 · 오늘 ' + digLeft + '회') : '오늘 삽질 완료 (내일 다시)';
    }
    const cook = $('#cookList');
    if (cook) {
      cook.innerHTML = GS.MEAL_ORDER.map(function (k) {
        const m = GS.MEALS[k];
        const mats = Object.keys(m.mats).map(function (mk) {
          const have = st.mats[mk] || 0;
          return '<span class="' + (have >= m.mats[mk] ? 'enough' : 'lack') + '">' +
            GS.ic({ bone: 'bone', claw: 'claw', stone: 'gem' }[mk]) + ' ' + m.mats[mk] + '(' + have + ')</span>';
        }).join(' ');
        const ok = GS.hasMats(m.mats) && st.gold >= m.gold;
        return '<div class="panel cook-card"><div class="cook-ico">' + GS.ic(m.icon) + '</div>' +
          '<div class="cook-main"><b>' + esc(m.name) + '</b><p>' + esc(m.desc) + '</p>' +
          '<div class="craft-cost">' + mats + '<span class="' + (st.gold >= m.gold ? 'enough' : 'lack') + '">' + GS.ic('coin') + ' ' + m.gold + '</span></div>' +
          '<small class="muted">보유 ' + (st.meals[k] || 0) + '개</small></div>' +
          '<button class="btn btn-mini ' + (ok ? 'btn-primary' : '') + '" data-act="cook" data-a="' + k + '"' + (ok ? '' : ' disabled') + '>조리</button></div>';
      }).join('');
    }
    const bag = $('#mealBag');
    if (bag) {
      const owned = GS.MEAL_ORDER.filter(function (k) { return (st.meals[k] || 0) > 0; });
      bag.innerHTML = owned.length
        ? owned.map(function (k) {
          const m = GS.MEALS[k];
          return '<span class="meal-chip">' + GS.ic(m.icon) + ' ' + esc(m.name) + ' <b>×' + st.meals[k] + '</b></span>';
        }).join('')
        : '<span class="muted small">보유한 보급식이 없습니다. 위에서 조리해 보세요.</span>';
    }
    const nb = $('#barracksNote');
    if (nb) nb.textContent = '야전삽 하나로 버는 비상금. 오늘 ' + (GS.BARRACKS.digStep - b.digs) + '번 남았습니다.';
  };

  /* ---------------- 스테이지 ---------------- */
  let regionTab = 0;
  UI.renderStages = function () {
    const list = GS.STAGES.filter(function (s) { return s.region === regionTab; });
    $('#stageList').innerHTML = list.map(function (s) {
      const cleared = !!GS.state.cleared[s.no];
      const unlocked = GS.stageUnlocked(s.no);
      return '<button class="stage-card ' + (cleared ? 'cleared ' : '') + (s.boss ? 'boss ' : '') + (unlocked ? '' : 'locked') + '" data-act="stage" data-a="' + s.no + '"' + (unlocked ? '' : ' disabled') + '>' +
        '<span class="st-no">STAGE ' + s.no + (s.boss ? ' · BOSS' : '') + '</span>' +
        '<b>' + esc(s.name) + '</b>' +
        '<span class="st-foot"><span>' + s.waves + '웨이브</span>' +
        (cleared ? '<span class="st-clear">✓ 클리어</span>' : unlocked ? '<span>도전 ▶</span>' : '<span class="st-lock">' + GS.ic('lock') + '</span>') +
        '</span></button>';
    }).join('');
    $$('.rtab').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.region) === regionTab); });
  };

  UI.setRegion = function (r) { regionTab = r; UI.renderStages(); };

  /* ---------------- 오버레이 ---------------- */
  UI.overlay = function (html) {
    $('#ovCard').innerHTML = html;
    $('#overlay').hidden = false;
    clearTimeout(toastTimer);
    $('#toast').hidden = true;       // 모달이 토스트를 가리지 않게
  };
  UI.closeOverlay = function () { $('#overlay').hidden = true; $('#ovCard').innerHTML = ''; };
  UI.hasOverlay = function () { return !$('#overlay').hidden; };

  /* ---------------- 전투 준비 ---------------- */
  UI.stagePrep = function (no, isBounty) {
    const st = GS.state;
    const stage = GS.STAGES[no - 1];
    const units = GS.squadUnits();
    const empty = st.squad.filter(function (x) { return !x; }).length;
    const scrolls = ['scrollShield', 'scrollVolley', 'scrollCharge'].filter(function (k) { return (st.items[k] || 0) > 0; });
    const scrollInfo = { scrollShield: ['bookShield', '방패벽 — 12초 방어 +50%'], scrollVolley: ['bookVolley', '화살비 — 출전 즉시 광역 피해'], scrollCharge: ['bookCharge', '돌격 — 12초 공격 +35%'] };
    const nameList = units.map(function (u) {
      const s = GS.statsOf(u);
      return '<span class="chip prep-chip"><img src="' + (s.portrait || s.img) + '" alt="">' + esc(s.name) + '</span>';
    }).join('');
    const form = UI.prep.form || st.formation;
    const formRow = GS.FORMATION_ORDER.map(function (k) {
      const f = GS.FORMATIONS[k];
      return '<button class="form-btn' + (k === form ? ' on' : '') + '" data-act="prep-form" data-a="' + k + '">' +
        '<span class="form-ico">' + GS.ic(f.icon) + '</span><b>' + f.name + '</b><small>' + f.tag + '</small></button>';
    }).join('');
    const mealIds = GS.MEAL_ORDER.filter(function (k) { return (st.meals[k] || 0) > 0; });
    const mealNone = '<button class="meal-opt' + (UI.prep.meal ? '' : ' on') + '" data-act="prep-meal" data-a="none">' + GS.ic('cross') + ' 사용 안 함</button>';
    const mealRows = mealIds.map(function (k) {
      const m = GS.MEALS[k];
      return '<button class="meal-opt' + (UI.prep.meal === k ? ' on' : '') + '" data-act="prep-meal" data-a="' + k + '" title="' + esc(m.desc) + '">' +
        GS.ic(m.icon) + ' ' + esc(m.name) + ' ×' + st.meals[k] + '</button>';
    }).join('');
    const drill = GS.barracksToday().drill || 0;
    const buff = GS.battleBuffs(UI.prep.meal);
    const buffTxt = '공격 ×' + buff.atk.toFixed(2) + ' · 방어 ×' + buff.def.toFixed(2) +
      (buff.aspd > 1 ? ' · 공속 ×' + buff.aspd.toFixed(2) : '') + (buff.spd > 1 ? ' · 이동 ×' + buff.spd.toFixed(2) : '') +
      (buff.shieldPct ? ' · 보호막 ' + Math.round(buff.shieldPct * 100) + '%' : '');
    const html = '<div class="ov-title">' + (isBounty ? GS.ic('magnifier') + ' 일일 현상수배' : GS.ic('map') + ' 스테이지 ' + no + ' · ' + esc(stage.name)) + '</div>' +
      '<p class="ov-sub">' + esc(isBounty ? GS.bountyToday().def.desc : stage.desc) + '</p>' +
      '<div class="prep-2col">' +
      '<div class="prep-col">' +
      '<div class="panel prep-squad" style="background:rgba(0,0,0,.2)"><div class="prep-squad-top"><b>출진 부대 ' + units.length + '/10</b>' +
      (empty > 0 ? '<span class="muted small"> · 빈 자리 ' + empty + '</span>' : '') +
      '<span class="prep-power">전투력 <b>' + GS.fmt(GS.squadPower()) + '</b></span></div>' +
      '<div class="equip-row" style="margin-top:5px">' + (nameList || '<span class="muted small">출진 부대가 없습니다.</span>') + '</div></div>' +
      '<h3 class="sec-title" style="margin-top:9px">10부대 진형</h3>' +
      '<div class="form-row">' + formRow + '</div>' +
      '<p class="small muted" id="prepFormDesc" style="margin-top:4px">' + esc(GS.FORMATIONS[form].desc) + '</p>' +
      '<h3 class="sec-title" style="margin-top:8px">취사반 보급식</h3>' +
      '<div class="meal-pick">' + mealNone + mealRows + '</div>' +
      '<p class="small muted" id="prepMealDesc" style="margin-top:4px">' + esc(UI.prep.meal ? GS.MEALS[UI.prep.meal].desc : '보급식을 먹이면 다음 전투에 버프가 적용됩니다.') + '</p>' +
      '</div>' +
      '<div class="prep-col">' +
      '<h3 class="sec-title">출전 준비물</h3>' +
      '<div class="ov-list">' +
      '<button class="pick-row" data-act="prep-tent" id="prepTent"><span>' + GS.ic('tent') + ' 야영 장비 <small>최대 체력 18% 보호막 · 보유 ' + (st.items.tent || 0) + '개</small></span><span id="prepTentMark">' + (st.items.tent > 0 ? '사용' : '없음') + '</span></button>' +
      '<button class="pick-row ' + (scrolls.length ? '' : 'empty') + '" data-act="prep-scroll" data-a="none"><span>' + GS.ic('cross') + ' 전술서 사용 안 함<small>기본 진형으로 출전</small></span><span>선택</span></button>' +
      scrolls.map(function (k) {
        return '<button class="pick-row" data-act="prep-scroll" data-a="' + k + '"><span>' + GS.ic(scrollInfo[k][0]) + ' ' + scrollInfo[k][1] + '<small>보유 ' + st.items[k] + '개</small></span><span>선택</span></button>';
      }).join('') +
      '</div>' +
      '<div class="buff-summary">' + GS.ic('fist') + ' 훈련도 ' + drill + '% · ' + buffTxt + '</div>' +
      '<p class="small muted" style="margin-top:6px">' + GS.ic('potion') + ' 회복 물약 ' + (st.items.potion || 0) + '개는 전투 중에 쓸 수 있습니다.</p>' +
      '<div class="prep-tip">' + GS.ic('gear') + ' <b>조작</b> — 캔버스를 드래그/탭해 강고마를 직접 조종. ' + GS.ic('horn') + ' 집결 · ' + GS.ic('slash') + ' 일섬 · ' + GS.ic('banner') + ' 전군돌격 · ' + GS.ic('volley') + ' 일제사격</div>' +
      '</div>' +
      '</div>' +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">취소</button>' +
      '<button class="btn btn-gold" data-act="prep-start" data-a="' + no + '"' + (units.length ? '' : ' disabled') + '>' + GS.ic('swords') + ' 출전</button></div>';
    UI.prep.isBounty = !!isBounty;
    UI.overlay(html);
    UI.markPrep();
  };

  UI.markPrep = function () {
    const tent = $('#prepTent');
    if (tent) {
      tent.classList.toggle('on', !!UI.prep.tent);
      $('#prepTentMark').textContent = (GS.state.items.tent > 0 ? (UI.prep.tent ? '사용 ✓' : '사용 안 함') : '없음');
    }
    $$('[data-act="prep-scroll"]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.a === UI.prep.scroll);
    });
    $$('[data-act="prep-form"]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.a === UI.prep.form);
    });
    $$('[data-act="prep-meal"]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.a === (UI.prep.meal || 'none'));
    });
    const fd = $('#prepFormDesc');
    if (fd && GS.FORMATIONS[UI.prep.form]) fd.textContent = GS.FORMATIONS[UI.prep.form].desc;
    const md = $('#prepMealDesc');
    if (md) md.textContent = UI.prep.meal ? GS.MEALS[UI.prep.meal].desc : '보급식을 먹이면 다음 전투에 버프가 적용됩니다.';
    const bs = document.querySelector('.buff-summary');
    if (bs) {
      const buff = GS.battleBuffs(UI.prep.meal);
      const drill = GS.barracksToday().drill || 0;
      bs.innerHTML = GS.ic('fist') + ' 훈련도 ' + drill + '% · 공격 ×' + buff.atk.toFixed(2) + ' · 방어 ×' + buff.def.toFixed(2) +
        (buff.aspd > 1 ? ' · 공속 ×' + buff.aspd.toFixed(2) : '') + (buff.spd > 1 ? ' · 이동 ×' + buff.spd.toFixed(2) : '') +
        (buff.shieldPct ? ' · 보호막 ' + Math.round(buff.shieldPct * 100) + '%' : '');
    }
  };

  /* ---------------- 보상/결과 ---------------- */
  UI.showResult = function (res) {
    const r = res.reward || {};
    const lvl = (res.levelUps || []).map(function (u) { return u.name + ' → Lv.' + u.lvl; }).join('<br>');
    const part = res.part ? '<p class="part-drop">' + res.part.icon + ' 보스 파츠 획득! <b>' + esc(res.part.name) + '</b></p>' : '';
    UI.overlay('<div class="result-hero win"><div class="rh-emoji">' + GS.ic('trophy') + '</div><h3>승리!</h3>' +
      '<p class="muted small">' + esc(res.stageName) + '</p></div>' +
      '<div class="reward-grid">' +
      '<div class="reward-cell"><b>+' + GS.fmt(r.gold) + '</b><small>' + GS.ic('coin') + ' 골드</small></div>' +
      '<div class="reward-cell"><b>+' + GS.fmt(r.exp) + '</b><small>' + GS.ic('star') + ' 경험치</small></div>' +
      '<div class="reward-cell"><b>' + GS.ic('bone') + ' ' + (r.bone || 0) + ' ' + GS.ic('claw') + ' ' + (r.claw || 0) + '</b><small>전리품</small></div>' +
      '<div class="reward-cell"><b>' + GS.ic('gem') + ' ' + (r.stone || 0) + '</b><small>마석</small></div>' +
      '</div>' +
      (r.first ? '<p class="small" style="color:#ffd98a;text-align:center">첫 클리어 보너스 포함!</p>' : '') +
      part +
      (lvl ? '<p class="lvlup-line" style="text-align:center">레벨 업!<br>' + lvl + '</p>' : '') +
      (res.camp ? '<p class="small" style="color:#ffc46b;text-align:center">' + GS.ic('tent') + ' 모닥불 야영 이벤트가 기다립니다!</p>' : '') +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">마을로</button>' +
      (res.next && res.next <= 20 ? '<button class="btn btn-gold" data-act="nextstage" data-a="' + res.next + '">다음 스테이지 ' + GS.ic('chevron') + '</button>' : '') +
      '</div>');
  };

  UI.showFail = function (res) {
    UI.overlay('<div class="result-hero lose"><div class="rh-emoji">' + GS.ic('skull') + '</div><h3>패배…</h3>' +
      '<p class="muted small">' + esc(res.stageName) + '</p></div>' +
      '<p class="small muted" style="text-align:center;line-height:1.6;margin-top:8px">강고마가 쓰러졌습니다.<br>대장간에서 장비를 갖추거나, 용병을 더 고용해 다시 도전하세요.</p>' +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">마을로</button>' +
      '<button class="btn btn-primary" data-act="retry" data-a="' + (res.stageNo || 1) + '">다시 도전</button></div>');
  };

  /* ---------------- 픽커 ---------------- */
  UI.openSlotPicker = function (slot) {
    const st = GS.state;
    if (slot < 3) { UI.toast('코어 3인방은 교체할 수 없습니다.'); return; }
    const cur = st.squad[slot];
    const others = st.roster.slice();
    const rows = others.map(function (uid) {
      const u = st.units[uid]; const s = GS.statsOf(u);
      return '<button class="pick-row" data-act="assign" data-a="' + slot + '" data-b="' + uid + '"><span>' + GS.ic(s.icon) + ' ' + esc(s.name) +
        '<small>' + esc(s.role) + ' · Lv.' + u.lvl + ' · 공 ' + s.atk + ' · 체 ' + s.maxHp + '</small></span><span>배치 ▶</span></button>';
    }).join('');
    UI.overlay('<div class="ov-title">' + (slot + 1) + '부대 배치</div>' +
      '<p class="ov-sub">대기 명단에서 용병을 선택하세요.</p>' +
      '<div class="ov-list">' + (rows || '<div class="empty-note">대기 중인 용병이 없습니다.<br>먼저 신병을 고용하세요.</div>') + '</div>' +
      (cur ? '<div class="ov-actions"><button class="btn btn-ghost" data-act="unassign" data-a="' + slot + '">이 자리 비우기</button><button class="btn btn-primary" data-act="ov-close">닫기</button></div>'
        : '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">닫기</button></div>'));
  };

  UI.openGearPicker = function (unitUid, slot) {
    const st = GS.state;
    const unit = st.units[unitUid];
    const avail = st.gear.filter(function (g) { return GS.ITEMS[g.defId].slot === slot && (!g.equipped || g.equipped === unitUid); });
    const rows = avail.map(function (g) {
      const d = GS.ITEMS[g.defId];
      const stat = d.atk ? '공격 +' + Math.round(d.atk * (1 + 0.12 * g.lvl)) : '방어 +' + Math.round(d.def * (1 + 0.12 * g.lvl));
      return '<button class="pick-row" data-act="equip" data-a="' + g.uid + '" data-b="' + unitUid + '"><span>' + GS.ic(d.icon) + ' ' + esc(d.name) + ' <b class="gear-plus">+' + g.lvl + '</b>' +
        '<small>' + stat + (g.equipped ? ' · 장착 중' : '') + '</small></span><span>장착 ▶</span></button>';
    }).join('');
    UI.overlay('<div class="ov-title">' + esc(GS.unitName(unit)) + ' · ' + (slot === 'weapon' ? '무기' : '방어구') + '</div>' +
      '<p class="ov-sub">보유 장비 중에서 고르세요.</p>' +
      '<div class="ov-list">' + (rows || '<div class="empty-note">장착할 ' + (slot === 'weapon' ? '무기' : '방어구') + '가 없습니다.<br>대장간에서 제작하세요.</div>') + '</div>' +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">닫기</button></div>');
  };

  /* ---------------- 모닥불 야영 이벤트 ---------------- */
  UI.campfire = function (no) {
    const cards = ['armwrestle', 'cook', 'merchant'].map(function (k) {
      const c = GS.CAMP[k];
      return '<button class="camp-card" data-act="camp" data-a="' + k + '" data-b="' + no + '">' +
        '<span class="camp-ico">' + GS.ic(c.icon) + '</span>' +
        '<span class="camp-main"><b>' + esc(c.name) + '</b><small>' + esc(c.desc) + '</small>' +
        '<em>' + esc(c.lines[0]) + '</em></span><span class="camp-go">▶</span></button>';
    }).join('');
    UI.overlay('<div class="camp-hero"><span class="camp-fire">' + GS.ic('fire') + '</span><span class="camp-tent">' + GS.ic('tent') + '</span>' +
      '<span class="camp-spark s1">✦</span><span class="camp-spark s2">✦</span><span class="camp-spark s3">✦</span></div>' +
      '<div class="ov-title" style="text-align:center">모닥불 야영</div>' +
      '<p class="ov-sub" style="text-align:center">스테이지 ' + no + ' 클리어! 불을 피우고 잠시 쉬어 갑니다.<br>무엇을 할까요?</p>' +
      '<div class="camp-list">' + cards + '</div>');
  };

  UI.campResult = function (r, no) {
    UI.overlay('<div class="result-hero win"><div class="rh-emoji">' + GS.ic(r.emoji) + '</div><h3>' + esc(r.title) + '</h3></div>' +
      '<p class="small" style="text-align:center;line-height:1.7;color:#dbe6ff">' + esc(r.body) + '</p>' +
      '<div class="ov-actions"><button class="btn btn-primary" data-act="camp-done">마을로</button></div>');
  };

  UI.merchant = function (no) {
    const rows = GS.MERCHANT_OFFERS.map(function (o) {
      const mats = o.mats ? Object.keys(o.mats).map(function (k) { return GS.ic({ bone: 'bone', claw: 'claw', stone: 'gem' }[k]) + ' ' + o.mats[k]; }).join(' ') : '장비 1개';
      const ok = GS.state.gold >= o.price;
      return '<div class="panel merchant-row"><div class="shop-ico">' + GS.ic(o.icon) + '</div>' +
        '<div class="shop-main"><b>' + esc(o.name) + '</b><p>' + mats + '</p>' +
        '<small class="muted"><s>' + GS.fmt(o.was) + '</s> → <b style="color:#ffd98a">' + GS.ic('coin') + ' ' + GS.fmt(o.price) + '</b></small></div>' +
        '<button class="btn btn-mini ' + (ok ? 'btn-primary' : '') + '" data-act="merchant-buy" data-a="' + o.id + '" data-b="' + (no || 0) + '"' + (ok ? '' : ' disabled') + '>구매</button></div>';
    }).join('');
    UI.overlay('<div class="ov-title">' + GS.ic('pack') + ' 떠돌이 암상인</div>' +
      '<p class="ov-sub">“쉿… 왕국에 알리지 말아 주시죠. 오늘만 이 가격입니다.”</p>' +
      '<div class="merchant-grid">' + rows + '</div>' +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="camp-done">그냥 보낸다</button></div>');
  };

  /* ---------------- 타이틀 도움말 ---------------- */
  UI.help = function () {
    UI.overlay('<div class="ov-title">' + GS.ic('swords') + ' 게임 안내</div>' +
      '<p class="ov-sub">이세계로 환생한 말년병장이 용병단을 키우는 실시간 난타전 RPG입니다. <b style="color:#ffe3a1">가로 전용 · 844×390</b></p>' +
      '<div class="help-grid">' +
      '<div class="pick-row"><span>' + GS.ic('castle') + ' <b>영주성</b><small>토벌 의뢰를 수락하고 왕국 훈장을 받으세요.</small></span></div>' +
      '<div class="pick-row"><span>' + GS.ic('scroll') + ' <b>용병소</b><small>B→A→S 랭크 심사, 매일 현상수배.</small></span></div>' +
      '<div class="pick-row"><span>' + GS.ic('mug') + ' <b>여관 &amp; 주점</b><small>용병 고용·교체·해고, 10부대 편성.</small></span></div>' +
      '<div class="pick-row"><span>' + GS.ic('anvil') + ' <b>대장간</b><small>전리품으로 장비 제작·강화·장착.</small></span></div>' +
      '<div class="pick-row"><span>' + GS.ic('cart') + ' <b>상점</b><small>물약·야영 장비·진형 전술서.</small></span></div>' +
      '<div class="pick-row"><span>' + GS.ic('map') + ' <b>모험</b><small>20개 스테이지에서 실시간 난타전. 하단 버튼으로 스킬 발동!</small></span></div>' +
      '</div>' +
      '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">알겠어요</button></div>');
  };

})(window);
