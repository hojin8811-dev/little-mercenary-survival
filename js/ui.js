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
  UI.toast = function (msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 1900);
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
    tb.hidden = !(id === 'scr-town' || id === 'scr-castle' || id === 'scr-guild' || id === 'scr-tavern' || id === 'scr-forge' || id === 'scr-shop' || id === 'scr-stages');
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
    $('#tbGold').textContent = '💰 ' + GS.fmt(st.gold);
    $('#tbBone').textContent = '🦴 ' + GS.fmt(st.mats.bone);
    $('#tbClaw').textContent = '🐾 ' + GS.fmt(st.mats.claw);
    $('#tbStone').textContent = '💎 ' + GS.fmt(st.mats.stone);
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
    else if (id === 'scr-battle' || id === 'scr-title' || id === 'scr-intro') { /* 별도 처리 */ }
    UI.renderTop();
  };

  UI.refresh = function () { UI.renderTop(); UI.render(current); };

  /* ---------------- 거점 ---------------- */
  UI.renderTown = function () {
    const st = GS.state;
    const next = Math.min(20, GS.maxCleared() + 1);
    $('#advSub').textContent = GS.STAGES[next - 1].regionName + ' · 스테이지 ' + next;
    const readyReq = GS.REQUESTS.some(function (r) { return GS.requestState(r) === 'ready'; });
    $('#dotCastle').hidden = !readyReq;
    const rn = GS.rankNext();
    const bounty = GS.bountyToday();
    $('#dotGuild').hidden = !((rn && rn.can) || !bounty.done);
    const tips = [
      '용병단 랭크를 올리면 전리품이 늘고 좋은 신병이 찾아옵니다.',
      '대장간 장비는 +5까지 강화할 수 있습니다. 마석을 모아 두세요.',
      '일일 현상수배는 하루 한 번, 골드와 마석을 줍니다.',
      '사제를 넣으면 난타전에서 버티는 힘이 달라집니다.'
    ];
    $('#townNote').textContent = '💡 ' + tips[GS.maxCleared() % tips.length];
    const rank = GS.RANKS[st.rank];
    $('#townNote').dataset.rank = rank.key;
  };

  /* ---------------- 영주성 ---------------- */
  UI.renderCastle = function () {
    $('#medalCount').textContent = GS.state.medals;
    const box = $('#castleList');
    box.innerHTML = GS.REQUESTS.map(function (r) {
      const state = GS.requestState(r);
      const rw = [];
      rw.push('💰 ' + GS.fmt(r.gold));
      rw.push('🎖️ 훈장 ' + r.medal);
      Object.keys(r.mats).forEach(function (k) {
        rw.push(({ bone: '🦴', claw: '🐾', stone: '💎' })[k] + ' ' + r.mats[k]);
      });
      return '<div class="panel req ' + (state === 'locked' ? 'locked' : '') + '">' +
        '<div class="req-ico">' + (state === 'done' ? '✅' : state === 'ready' ? '📜' : '🔒') + '</div>' +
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
    $('#bountyBox').innerHTML = '<div class="bounty-row"><b>🔎 ' + esc(b.def.name) + '</b>' +
      '<p>' + esc(b.def.desc) + '</p>' +
      '<p class="small" style="color:#ffdf9b">보상 ' + GS.fmt(Math.round((280 + st.rank * 220) * GS.rankMult())) + '💰 · 마석 ' + (1 + st.rank) + '💎 · 발톱 2🐾</p>' +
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
          : '<button class="btn btn-primary btn-mini" data-act="hire" data-a="' + i + '">' + GS.fmt(c.cost) + '💰</button>') +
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
        '<span class="slot-body"><b>' + (isCore ? '⭐ ' : '') + esc(s.name) + '</b>' +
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
          '<button class="chip" data-act="train" data-a="' + uid + '">훈련 ' + GS.fmt(GS.trainCost(u)) + '💰</button>' +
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
          ({ bone: '🦴', claw: '🐾', stone: '💎' })[k] + ' ' + d.mats[k] + ' (보유 ' + have + ')</span>';
      }).join('');
      const okMat = GS.hasMats(d.mats), okGold = st.gold >= d.gold;
      return '<div class="panel craft-card"><div class="craft-ico">' + d.icon + '</div>' +
        '<div class="craft-main"><b>' + esc(d.name) + ' <span class="muted" style="font-size:11px">' + (d.slot === 'weapon' ? '무기' : '방어구') + ' · T' + d.tier + '</span></b>' +
        '<p>' + esc(d.desc) + '</p>' +
        '<div class="stat-line">' + (d.atk ? '공격 +' + d.atk : '방어 +' + d.def) + '</div>' +
        '<div class="craft-cost">' + mats + '<span class="' + (okGold ? 'enough' : 'lack') + '">💰 ' + d.gold + '</span></div></div>' +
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
        return '<div class="panel gear-card"><div class="craft-ico">' + d.icon + '</div>' +
          '<div class="gear-main"><b>' + esc(d.name) + ' <span class="gear-plus">+' + g.lvl + '</span></b>' +
          '<small>' + stat + ' · ' + (owner ? esc(GS.unitName(owner)) + ' 장착 중' : '미장착') + '</small>' +
          '<div class="equip-row">' +
          (g.lvl < GS.ENHANCE_MAX
            ? '<button class="chip" data-act="enhance" data-a="' + g.uid + '">강화 💰' + GS.fmt(cost.gold) + ' 💎' + cost.mats.stone + '</button>'
            : '<span class="chip on">최고 강화 +5</span>') +
          '<button class="chip" data-act="sell" data-a="' + g.uid + '">판매 ' + GS.fmt(GS.sellPrice(g)) + '💰</button>' +
          '</div></div></div>';
      }).join('');
    }

    // 장착
    const units = GS.squadUnits();
    $('#equipBox').innerHTML = units.map(function (u) {
      const s = GS.statsOf(u);
      function chip(slot) {
        const g = GS.gearOf(u, slot)[0];
        if (!g) return '<button class="chip empty" data-act="gearpick" data-a="' + u.uid + '" data-b="' + slot + '">' + (slot === 'weapon' ? '무기' : '방어구') + ' 없음</button>';
        const d = GS.ITEMS[g.defId];
        return '<button class="chip on" data-act="gearpick" data-a="' + u.uid + '" data-b="' + slot + '">' + d.icon + ' ' + esc(d.name) + ' +' + g.lvl + '</button>';
      }
      return '<div class="equip-unit"><div class="equip-unit-top"><span style="display:flex;align-items:center;gap:7px"><img class="slot-face" src="' + (s.portrait || s.img) + '" alt=""><b>' + (u.core ? '⭐ ' : '') + esc(s.name) + '</b></span>' +
        '<small>공 ' + s.atk + ' · 방 ' + s.def + ' · Lv.' + u.lvl + '</small></div>' +
        '<div class="equip-row">' + chip('weapon') + chip('armor') + '</div></div>';
    }).join('') || '<div class="empty-note">출진 부대가 없습니다.</div>';
  };

  /* ---------------- 상점 ---------------- */
  UI.renderShop = function () {
    const st = GS.state;
    $('#shopList').innerHTML = GS.SHOP.map(function (it) {
      const owned = st.items[it.id] || 0;
      return '<div class="panel shop-card"><div class="shop-ico">' + it.icon + '</div>' +
        '<div class="shop-main"><b>' + esc(it.name) + '</b><p>' + esc(it.desc) + '</p>' +
        '<small>보유 ' + owned + '개</small></div>' +
        '<button class="btn btn-primary btn-mini" data-act="buy" data-a="' + it.id + '">' + GS.fmt(it.price) + '💰</button></div>';
    }).join('');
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
        (cleared ? '<span class="st-clear">✓ 클리어</span>' : unlocked ? '<span>도전 ▶</span>' : '<span class="st-lock">🔒</span>') +
        '</span></button>';
    }).join('');
    $$('.rtab').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.region) === regionTab); });
  };

  UI.setRegion = function (r) { regionTab = r; UI.renderStages(); };

  /* ---------------- 오버레이 ---------------- */
  UI.overlay = function (html) {
    $('#ovCard').innerHTML = html;
    $('#overlay').hidden = false;
  };
  UI.closeOverlay = function () { $('#overlay').hidden = true; $('#ovCard').innerHTML = ''; };

  /* ---------------- 전투 준비 ---------------- */
  UI.stagePrep = function (no, isBounty) {
    const st = GS.state;
    const stage = GS.STAGES[no - 1];
    const units = GS.squadUnits();
    const empty = st.squad.filter(function (x) { return !x; }).length;
    const scrolls = ['scrollShield', 'scrollVolley', 'scrollCharge'].filter(function (k) { return (st.items[k] || 0) > 0; });
    const scrollInfo = { scrollShield: ['📕', '방패벽 — 12초 방어 +50%'], scrollVolley: ['📗', '화살비 — 출전 즉시 광역 피해'], scrollCharge: ['📘', '돌격 — 12초 공격 +35%'] };
    const nameList = units.map(function (u) {
      const s = GS.statsOf(u);
      return '<span class="chip prep-chip"><img src="' + (s.portrait || s.img) + '" alt="">' + esc(s.name) + '</span>';
    }).join('');
    const html = '<div class="ov-title">' + (isBounty ? '🔎 일일 현상수배' : '🗺️ 스테이지 ' + no + ' · ' + esc(stage.name)) + '</div>' +
      '<p class="ov-sub">' + esc(isBounty ? GS.bountyToday().def.desc : stage.desc) + '</p>' +
      '<div class="panel" style="background:rgba(0,0,0,.2)"><b style="font-size:13px">출진 부대 ' + units.length + '/10</b>' +
      (empty > 0 ? '<span class="muted small"> · 빈 자리 ' + empty + '</span>' : '') +
      '<div class="equip-row" style="margin-top:8px">' + (nameList || '<span class="muted small">출진 부대가 없습니다.</span>') + '</div>' +
      '<div class="squad-power" style="margin-top:8px"><span class="small muted">전투력</span><b>' + GS.fmt(GS.squadPower()) + '</b></div></div>' +
      '<h3 class="sec-title" style="margin-top:14px">출전 준비물</h3>' +
      '<div class="ov-list">' +
      '<button class="pick-row" data-act="prep-tent" id="prepTent"><span>⛺ 야영 장비 <small>최대 체력 18% 보호막 · 보유 ' + (st.items.tent || 0) + '개</small></span><span id="prepTentMark">' + (st.items.tent > 0 ? '사용' : '없음') + '</span></button>' +
      '<button class="pick-row ' + (scrolls.length ? '' : 'empty') + '" data-act="prep-scroll" data-a="none"><span>🚫 전술서 사용 안 함<small>기본 진형으로 출전</small></span><span>선택</span></button>' +
      scrolls.map(function (k) {
        return '<button class="pick-row" data-act="prep-scroll" data-a="' + k + '"><span>' + scrollInfo[k][0] + ' ' + scrollInfo[k][1] + '<small>보유 ' + st.items[k] + '개</small></span><span>선택</span></button>';
      }).join('') +
      '</div>' +
      '<p class="small muted" style="margin-top:10px">🧪 회복 물약 ' + (st.items.potion || 0) + '개는 전투 중에 쓸 수 있습니다.</p>' +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">취소</button>' +
      '<button class="btn btn-primary" data-act="prep-start" data-a="' + no + '"' + (units.length ? '' : ' disabled') + '>⚔️ 출전</button></div>';
    UI.prep = { tent: false, scroll: 'none', isBounty: !!isBounty };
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
  };

  /* ---------------- 보상/결과 ---------------- */
  UI.showResult = function (res) {
    const r = res.reward || {};
    const lvl = (res.levelUps || []).map(function (u) { return u.name + ' → Lv.' + u.lvl; }).join('<br>');
    UI.overlay('<div class="result-hero win"><div class="rh-emoji">🏆</div><h3>승리!</h3>' +
      '<p class="muted small">' + esc(res.stageName) + '</p></div>' +
      '<div class="reward-grid">' +
      '<div class="reward-cell"><b>+' + GS.fmt(r.gold) + '</b><small>💰 골드</small></div>' +
      '<div class="reward-cell"><b>+' + GS.fmt(r.exp) + '</b><small>⭐ 경험치</small></div>' +
      '<div class="reward-cell"><b>🦴 ' + (r.bone || 0) + ' 🐾 ' + (r.claw || 0) + '</b><small>전리품</small></div>' +
      '<div class="reward-cell"><b>💎 ' + (r.stone || 0) + '</b><small>마석</small></div>' +
      '</div>' +
      (r.first ? '<p class="small" style="color:#ffd98a;text-align:center">첫 클리어 보너스 포함!</p>' : '') +
      (lvl ? '<p class="lvlup-line" style="text-align:center">🎉 레벨 업!<br>' + lvl + '</p>' : '') +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">마을로</button>' +
      (res.next && res.next <= 20 ? '<button class="btn btn-primary" data-act="nextstage" data-a="' + res.next + '">다음 스테이지 ▶</button>' : '') +
      '</div>');
  };

  UI.showFail = function (res) {
    UI.overlay('<div class="result-hero lose"><div class="rh-emoji">💀</div><h3>패배…</h3>' +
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
      return '<button class="pick-row" data-act="assign" data-a="' + slot + '" data-b="' + uid + '"><span>' + s.icon + ' ' + esc(s.name) +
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
      return '<button class="pick-row" data-act="equip" data-a="' + g.uid + '" data-b="' + unitUid + '"><span>' + d.icon + ' ' + esc(d.name) + ' <b class="gear-plus">+' + g.lvl + '</b>' +
        '<small>' + stat + (g.equipped ? ' · 장착 중' : '') + '</small></span><span>장착 ▶</span></button>';
    }).join('');
    UI.overlay('<div class="ov-title">' + esc(GS.unitName(unit)) + ' · ' + (slot === 'weapon' ? '무기' : '방어구') + '</div>' +
      '<p class="ov-sub">보유 장비 중에서 고르세요.</p>' +
      '<div class="ov-list">' + (rows || '<div class="empty-note">장착할 ' + (slot === 'weapon' ? '무기' : '방어구') + '가 없습니다.<br>대장간에서 제작하세요.</div>') + '</div>' +
      '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">닫기</button></div>');
  };

  /* ---------------- 타이틀 도움말 ---------------- */
  UI.help = function () {
    UI.overlay('<div class="ov-title">⚔️ 게임 안내</div>' +
      '<p class="ov-sub">이세계로 환생한 말년병장이 용병단을 키우는 실시간 난타전 RPG입니다.</p>' +
      '<div class="ov-list">' +
      '<div class="pick-row"><span>🏰 <b>영주성</b><small>토벌 의뢰를 수락하고 왕국 훈장을 받으세요.</small></span></div>' +
      '<div class="pick-row"><span>📜 <b>용병소</b><small>B→A→S 랭크 심사, 매일 현상수배.</small></span></div>' +
      '<div class="pick-row"><span>🍻 <b>여관 &amp; 주점</b><small>용병 고용·교체·해고, 10부대 편성.</small></span></div>' +
      '<div class="pick-row"><span>⚒️ <b>대장간</b><small>전리품으로 장비 제작·강화·장착.</small></span></div>' +
      '<div class="pick-row"><span>🏪 <b>상점</b><small>물약·야영 장비·진형 전술서.</small></span></div>' +
      '<div class="pick-row"><span>🗺️ <b>모험</b><small>20개 스테이지에서 실시간 난타전. 하단 버튼으로 스킬 발동!</small></span></div>' +
      '</div>' +
      '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">알겠어요</button></div>');
  };

})(window);
