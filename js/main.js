/* ============================================================
   《꼬마용병생존기》 v1 — 부팅 · 내비게이션 · 입력
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS;
  const UI = GS.UI;
  const Battle = GS.Battle;

  window.__ERRS = [];
  window.addEventListener('error', function (e) { window.__ERRS.push(String(e.message || e.error)); });
  window.addEventListener('unhandledrejection', function (e) { window.__ERRS.push('promise: ' + String(e.reason)); });

  const $ = function (s) { return document.querySelector(s); };
  const $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* ============================================================
     가로 모드 강제 (v8b) — 「시작시 가로로 눕혔는데 시작안됨」 대응
     · 자동 회전이 꺼진 기기(세로 고정)·인앱 웹뷰는 뷰포트가 portrait로 남아
       #rotateGate가 화면을 영원히 덮는다. → [가로 모드로 시작] 버튼으로
       ① 전체화면 + 방향 고정(Android Chrome)을 시도하고
       ② 안 되면 body.force-landscape로 #app을 90도 돌려 그대로 플레이한다.
     · #app 레이아웃 크기는 여전히 844×390 기준이므로 게임 좌표계는 그대로다.
       (전장 캔버스 터치 좌표만 js/battle.js의 localXY가 회전을 풀어 준다)
     ============================================================ */
  const Rotate = {
    forced: false,                                   // 사용자가 가로 모드를 고른 상태
    on: function () { return document.body.classList.contains('force-landscape'); },
    isPortrait: function () { return window.innerHeight > window.innerWidth; },
    apply: function () {
      if (!this.isPortrait() || this.on()) return false;
      document.body.classList.add('force-landscape');
      this.forced = true;
      return true;
    },
    clear: function (forget) {
      const had = this.on();
      document.body.classList.remove('force-landscape');
      if (forget) this.forced = false;
      return had;
    },
    /* 실제 기기가 가로가 되면 강제 회전을 풀고, 세로로 돌아오면(고른 적이 있으면) 다시 건다 */
    sync: function () {
      if (this.isPortrait()) return this.forced ? this.apply() : false;
      return this.clear(false);
    },
    lockOrientation: function () {
      try {
        if (screen.orientation && screen.orientation.lock && this.isPortrait()) {
          const p = screen.orientation.lock('landscape');
          if (p && p.catch) p.catch(function () { });
        }
      } catch (e) { }
    },
    /* 진짜 가로 전환 시도 — 실패해도 폴백은 이미 켜져 있다 */
    lockNative: function () {
      if (GS.FS) { GS.FS.request(); return; }
      try {
        const root = document.documentElement;
        const req = root.requestFullscreen || root.webkitRequestFullscreen || root.msRequestFullscreen;
        if (req) {
          const p = req.call(root);
          if (p && p.then) p.then(function () { Rotate.lockOrientation(); }, function () { });
        }
      } catch (e) { }
      this.lockOrientation();
    },
    /* 회전으로 레이아웃이 바뀌었으니 전장 캔버스를 다시 잡게 한다 */
    refresh: function () { try { window.dispatchEvent(new Event('resize')); } catch (e) { } }
  };
  GS.Rotate = Rotate;

  function syncRotate() {
    if (Rotate.sync()) Rotate.refresh();
  }
  window.addEventListener('resize', syncRotate);
  window.addEventListener('orientationchange', function () { setTimeout(syncRotate, 240); });

  /* ============================================================
     v9 — 전체화면 (주소창·시스템 바 제거)
     · 시작 버튼 제스처 안에서 requestFullscreen({navigationUI:'hide'}) 시도
     · 성공하면 screen.orientation.lock('landscape')까지 시도
     · 인앱 브라우저처럼 거절되는 환경은 레이아웃(낮은 뷰포트)으로 버틴다
     ============================================================ */
  const FS = {
    TIP_KEY: 'lms-fs-tip-v9',
    supported: function () {
      const d = document;
      return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled || d.msFullscreenEnabled);
    },
    isOn: function () {
      const d = document;
      return !!(d.fullscreenElement || d.webkitFullscreenElement || d.msFullscreenElement);
    },
    standalone: function () {
      try {
        /* 설치된 앱(홈 화면 추가)만 해당 — 우리가 켠 전체화면(display-mode:fullscreen)은 제외 */
        return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
      } catch (e) { return false; }
    },
    lockLandscape: function () {
      try {
        if (screen.orientation && screen.orientation.lock) {
          const p = screen.orientation.lock('landscape');
          if (p && p.catch) p.catch(function () { });
        }
      } catch (e) { }
    },
    request: function () {
      return new Promise(function (resolve) {
        if (FS.isOn()) return resolve(true);
        const root = document.documentElement;
        const fn = root.requestFullscreen || root.webkitRequestFullscreen || root.msRequestFullscreen;
        if (!fn) return resolve(false);
        let p;
        try { p = fn.call(root, { navigationUI: 'hide' }); }
        catch (e) {
          try { p = fn.call(root); } catch (e2) { return resolve(false); }
        }
        if (p && p.then) {
          p.then(function () { FS.lockLandscape(); FS.sync(); resolve(true); },
            function () { FS.sync(); resolve(false); });
        } else {
          setTimeout(function () { FS.lockLandscape(); FS.sync(); resolve(FS.isOn()); }, 80);
        }
      });
    },
    exit: function () {
      return new Promise(function (resolve) {
        if (!FS.isOn()) return resolve(true);
        const fn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
        try {
          const p = fn && fn.call(document);
          if (p && p.then) p.then(function () { FS.sync(); resolve(true); }, function () { resolve(false); });
          else setTimeout(function () { FS.sync(); resolve(true); }, 80);
        } catch (e) { resolve(false); }
      });
    },
    /* 시작 제스처 안에서 부르는 "조용한" 시도 — 실패해도 아무 말 없이 넘어간다 */
    boost: function () {
      if (!FS.supported() || FS.isOn() || FS.standalone()) return;
      FS.request();
    },
    toggle: function () { return FS.isOn() ? FS.exit() : FS.request(); },
    /* 토글 버튼 아이콘·상태 동기화 (지원 안 하면 버튼 자체를 숨긴다) */
    sync: function () {
      const on = FS.isOn();
      const usable = FS.supported() && !FS.standalone();
      ['#btnTownFs', '#btnBattleFs'].forEach(function (sel) {
        const b = $(sel);
        if (!b) return;
        b.hidden = !usable;
        b.classList.toggle('on', on);
        b.innerHTML = GS.ic(on ? 'compress' : 'expand');
        b.setAttribute('aria-label', on ? '전체화면 끄기' : '전체화면 켜기');
      });
    }
  };
  GS.FS = FS;

  /* 전체화면 안내 — 주소창이 남아 화면이 낮은 브라우저에서 1회 */
  const FsTip = {
    timer: 0,
    seen: function () {
      try { return localStorage.getItem(FS.TIP_KEY) === 'off'; } catch (e) { return false; }
    },
    hide: function (remember) {
      const el = $('#fsTip');
      if (this.timer) { clearTimeout(this.timer); this.timer = 0; }
      if (el) el.hidden = true;
      if (remember) { try { localStorage.setItem(FS.TIP_KEY, 'off'); } catch (e) { } }
    },
    should: function () {
      if (FS.standalone() || FS.isOn() || this.seen()) return false;
      return window.innerHeight < 380 || !FS.supported();
    },
    show: function () {
      const el = $('#fsTip');
      if (!el || !this.should()) return;
      const go = $('#btnFsTipGo');
      const txt = el.querySelector('.fst-txt');
      if (!FS.supported()) {
        if (txt) txt.innerHTML = '홈 화면에 추가하면 <b>주소창 없이</b> 즐길 수 있어요.';
        if (go) go.hidden = true;
      }
      el.hidden = false;
      this.timer = setTimeout(function () { FsTip.hide(true); }, 12000);
    }
  };
  GS.FsTip = FsTip;


  /* ---------------- 프롤로그 ---------------- */
  const intro = { i: 0 };
  function showCut(i) {
    const c = GS.INTRO[i];
    intro.i = i;
    const img = $('#comicImg');
    img.classList.remove('on');
    setTimeout(function () {
      img.src = c.img;
      img.alt = c.label;
      img.classList.add('on');
    }, 60);
    $('#introLabel').textContent = c.label;
    $('#introCount').textContent = (i + 1) + ' / ' + GS.INTRO.length;
    $('#comicNarr').textContent = c.narr;
    $('#comicBubble').innerHTML = '<span class="who">' + UI.esc(c.who) + '</span><br>' + UI.esc(c.bubble);
    $('#introDots').innerHTML = GS.INTRO.map(function (_, k) {
      return '<i class="' + (k === i ? 'on' : '') + '"></i>';
    }).join('');
    $('#btnNextCut').innerHTML = (i === GS.INTRO.length - 1 ? '모험 시작' : '다음 컷') + GS.ic('chevron');
  }

  function startIntro() {
    intro.i = 0;
    UI.show('scr-intro', { noStack: true });
    // 프리로드
    GS.INTRO.forEach(function (c) { const im = new Image(); im.src = c.img; });
    showCut(0);
  }

  function finishIntro() {
    GS.state.introSeen = true;
    GS.save();
    UI.show('scr-town', { noStack: true });
    UI.toast('아이젠 변경백령에 도착했습니다!');
  }

  /* ---------------- 타이틀 ---------------- */
  function bootTitle() {
    const has = GS.hasSave();
    $('#btnContinue').hidden = !has;
    document.title = '꼬마용병생존기 — 이세계 말년병장 용병단';
  }

  function startNewGame() {
    GS.startNew();
    startIntro();
  }

  function continueGame() {
    const st = GS.load();
    if (!st) { startNewGame(); return; }
    GS.state = st;
    if (!st.introSeen) startIntro();
    else UI.show('scr-town', { noStack: true });
  }

  /* ---------------- 준비 ---------------- */
  function prepStage(no, isBounty) {
    UI.prep = { tent: (GS.state.items.tent || 0) > 0, scroll: 'none', form: GS.state.formation, meal: null, isBounty: !!isBounty };
    UI.stagePrep(no, !!isBounty);
  }

  function startBattle() {
    const p = UI.prep || { tent: false, scroll: 'none' };
    const stageNo = Number(UI.stagePrepNo || 1);
    UI.closeOverlay();
    Battle.start({
      stageNo: stageNo,
      isBounty: !!p.isBounty,
      tent: !!p.tent,
      scroll: p.scroll || 'none',
      formation: p.form || GS.state.formation,
      meal: p.meal || null
    });
  }

  function leaveBattle() {
    Battle.stop();
    UI.closeOverlay();
    UI.show('scr-town', { noStack: true });
  }

  /* ---------------- 뒤로가기 가드 (v4b) ---------------- */
  const TOP_SCREENS = { 'scr-title': 1, 'scr-town': 1 };
  const Guard = (function () {
    const G = {};
    const EXIT_WINDOW = 2000;
    const s = { armed: false, lastBack: 0, leaving: false, backs: 0, unwind: 0 };

    function arm() {
      try { history.pushState({ lmGuard: 1 }, '', location.href); s.armed = true; }
      catch (e) { s.armed = false; }
    }
    function resetTop() { s.lastBack = 0; }

    function goTown() {
      Battle.stop();
      UI.closeOverlay();
      UI.show('scr-town', { noStack: true });
      UI.refresh();
      const pc = GS.campPending();
      if (pc) UI.campfire(pc);
    }

    function battleConfirm() {
      UI.overlay('<div class="ov-title">' + GS.ic('swords') + ' 전투 중</div>' +
        '<p class="ov-sub">전투 중입니다. 거점으로 돌아갈까요?<br><span class="muted small">지금 돌아가면 이번 전투 보상을 받을 수 없습니다.</span></p>' +
        '<div class="ov-actions"><button class="btn btn-primary" data-act="back-stay">계속 싸운다</button>' +
        '<button class="btn btn-ghost" data-act="back-town">거점으로</button></div>');
    }

    function exitConfirm() {
      UI.overlay('<div class="ov-title">' + GS.ic('pack') + ' 용병단을 떠날까요?</div>' +
        '<p class="ov-sub">한 번 더 누르면 종료됩니다.<br><span class="muted small">진행 상황은 자동 저장되어 있습니다.</span></p>' +
        '<div class="ov-actions"><button class="btn btn-primary" data-act="exit-no">계속 하기</button>' +
        '<button class="btn btn-ghost" data-act="exit-yes">나가기</button></div>');
    }

    function onPop() {
      s.backs++;
      if (s.leaving) { setTimeout(unwind, 60); return; }   // 이미 나가는 중 — 히스토리를 끝까지 되감는다
      s.armed = false;
      const cur = UI.current();
      const B = Battle.state();

      // 1) 전투 화면 — 바로 나가지 않고 확인
      if (cur === 'scr-battle') {
        resetTop();
        if (B && B.over) { goTown(); arm(); return; }
        if (UI.hasOverlay()) {
          UI.closeOverlay();
          if (B && B.paused) Battle.pause(false);
          arm(); return;
        }
        if (B) { Battle.pause(true); battleConfirm(); arm(); return; }
        goTown(); arm(); return;
      }

      // 2) 열려 있는 오버레이(준비·결과·야영·일시정지) → 닫기
      if (UI.hasOverlay()) { resetTop(); UI.closeOverlay(); arm(); return; }

      // 3) 프롤로그 → 타이틀
      if (cur === 'scr-intro') { resetTop(); UI.show('scr-title', { noStack: true }); arm(); return; }

      // 4) 서브 화면(영주성·주점·병영·모험 등) → 한 단계 뒤(거점)
      if (!TOP_SCREENS[cur]) { resetTop(); UI.back(); arm(); return; }

      // 5) 최상단 — 두 번 눌러야 종료
      const now = Date.now();
      if (s.lastBack && now - s.lastBack < EXIT_WINDOW) {
        s.lastBack = 0;
        exitConfirm();
        arm();
        return;
      }
      s.lastBack = now;
      UI.toast('한 번 더 누르면 종료됩니다', 2000);
      arm();
    }

    const MAX_UNWIND = 4;
    function unwind() {
      if (s.unwind++ >= MAX_UNWIND) return;
      try { history.back(); } catch (e) {}
    }

    G.exit = function () {
      s.leaving = true;
      s.armed = false;
      s.unwind = 0;
      UI.closeOverlay();
      const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
      if (standalone) { try { window.close(); } catch (e) {} }
      unwind();
      setTimeout(function () {
        if (document.hidden) return;
        UI.toast(standalone ? '앱을 닫으려면 기기 뒤로가기를 한 번 더 누르세요.' : '브라우저 탭을 직접 닫아 주세요.', 2600);
      }, 1200);
    };
    G.init = function () {
      arm();
      window.addEventListener('popstate', onPop);
    };
    G.info = function () {
      return { armed: s.armed, lastBack: s.lastBack, leaving: s.leaving, backs: s.backs,
        screen: UI.current(), overlay: UI.hasOverlay() };
    };
    return G;
  })();
  GS.Guard = Guard;

  /* ---------------- 이벤트 ---------------- */
  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.getAttribute('data-act');
    const a = el.getAttribute('data-a');
    const b = el.getAttribute('data-b');
    const st = GS.state;

    switch (act) {
      case 'fac': {
        const fac = el.getAttribute('data-fac');
        UI.show('scr-' + fac);
        break;
      }
      case 'back':
        if (UI.current() === 'scr-battle') return;
        UI.back();
        break;
      case 'claim': {
        const req = GS.REQUESTS.find(function (r) { return r.id === a; });
        const r = GS.claimRequest(req);
        if (r.ok) { UI.toast('보상을 받았습니다!'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'rank-up': {
        const r = GS.rankUp();
        if (r.ok) {
          UI.overlay('<div class="result-hero win"><div class="rh-emoji">' + GS.ic('medal') + '</div><h3>' + r.rank.key + '급 승급!</h3>' +
            '<p class="muted small">' + UI.esc(r.rank.name) + '</p></div>' +
            '<p class="small muted" style="text-align:center;line-height:1.6">이제 전리품 획득량이 ' + Math.round(r.rank.mult * 100) + '%가 됩니다.<br>더 좋은 신병이 주점에 찾아옵니다.</p>' +
            '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">좋아!</button></div>');
          UI.refresh();
        } else UI.toast(r.msg);
        break;
      }
      case 'bounty': {
        const bd = GS.bountyToday();
        prepStage(bd.def.stageNo, true);
        UI.prep.isBounty = true;
        break;
      }
      case 'hire': {
        const cands = GS.hireCandidates();
        const c = cands[Number(a)];
        const r = GS.hire(c);
        if (r.ok) {
          UI.toast(r.placed >= 0 ? c.nick + ' 고용! ' + (r.placed + 1) + '부대 배치' : c.nick + ' 고용! 대기 명단에 추가');
          UI.refresh();
        } else UI.toast(r.msg);
        break;
      }
      case 'reroll': {
        const r = GS.reroll();
        if (r.ok) { UI.toast('신병 명단을 갱신했습니다.'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'slot':
        UI.openSlotPicker(Number(a));
        break;
      case 'assign': {
        const slot = Number(a);
        GS.assign(slot, b);
        UI.closeOverlay();
        UI.refresh();
        UI.toast((slot + 1) + '부대에 배치했습니다.');
        break;
      }
      case 'unassign':
        GS.unassign(Number(a));
        UI.closeOverlay(); UI.refresh();
        break;
      case 'train': {
        const u = st.units[a];
        const r = GS.train(u);
        if (r.ok) { UI.toast('훈련 완료! Lv.' + u.lvl); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'release': {
        const u = st.units[a];
        UI.overlay('<div class="ov-title">용병 해고</div><p class="ov-sub">' + UI.esc(GS.unitName(u)) + '을(를) 정말 해고할까요?<br>장착한 장비는 해제됩니다.</p>' +
          '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">취소</button>' +
          '<button class="btn danger" data-act="release-yes" data-a="' + a + '">해고</button></div>');
        break;
      }
      case 'release-yes':
        GS.release(a); UI.closeOverlay(); UI.refresh(); UI.toast('해고했습니다.');
        break;
      case 'craft': {
        const r = GS.craft(a);
        if (r.ok) { UI.toast(GS.ITEMS[a].name + ' 제작 완료!'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'enhance': {
        const r = GS.enhance(a);
        if (r.ok) { UI.toast('강화 성공! +' + r.gear.lvl); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'sell': {
        const g = st.gear.find(function (x) { return x.uid === a; });
        if (!g) return;
        UI.overlay('<div class="ov-title">장비 판매</div><p class="ov-sub">' + UI.esc(GS.ITEMS[g.defId].name) + ' +' + g.lvl + '을(를) ' + GS.fmt(GS.sellPrice(g)) + '골드에 팔까요?</p>' +
          '<div class="ov-actions"><button class="btn btn-ghost" data-act="ov-close">취소</button>' +
          '<button class="btn btn-primary" data-act="sell-yes" data-a="' + a + '">판매</button></div>');
        break;
      }
      case 'sell-yes': {
        const r = GS.sellGear(a);
        if (r.ok) { UI.closeOverlay(); UI.refresh(); UI.toast('판매했습니다.'); }
        else UI.toast(r.msg || '판매할 수 없습니다.');
        break;
      }
      case 'gearpick':
        UI.openGearPicker(a, b);
        break;
      case 'equip':
        GS.equip(a, b); UI.closeOverlay(); UI.refresh(); UI.toast('장착했습니다.');
        break;
      case 'buy': {
        const r = GS.buy(a, 1);
        if (r.ok) { UI.toast(GS.SHOP.find(function (x) { return x.id === a; }).name + ' 구매!'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'stage': {
        const no = Number(a);
        if (!GS.stageUnlocked(no)) { UI.toast('이전 스테이지를 먼저 클리어하세요.'); return; }
        prepStage(no, false);
        break;
      }
      case 'prep-tent': {
        if ((GS.state.items.tent || 0) <= 0) { UI.toast('야영 장비가 없습니다. 상점에서 사세요.'); return; }
        UI.prep.tent = !UI.prep.tent;
        UI.markPrep();
        break;
      }
      case 'prep-scroll': {
        if (a !== 'none' && (GS.state.items[a] || 0) <= 0) { UI.toast('전술서가 없습니다.'); return; }
        UI.prep.scroll = a;
        UI.markPrep();
        break;
      }
      case 'prep-form': {
        if (a === 'none') break;
        UI.prep.form = a;
        GS.setFormation(a);
        UI.markPrep();
        break;
      }
      case 'prep-meal': {
        if (a !== 'none' && (GS.state.meals[a] || 0) <= 0) { UI.toast('보급식이 없습니다. 병영에서 조리하세요.'); break; }
        UI.prep.meal = a === 'none' ? null : a;
        UI.markPrep();
        break;
      }
      case 'drill': {
        const r = GS.drill();
        if (r.ok) {
          UI.refresh();
          UI.overlay('<div class="speech-card"><div class="speech-face"><img src="assets/portraits/goma.png" alt=""></div>' +
            '<div class="speech-body"><b>강고마</b><p>' + UI.esc(r.line) + '</p>' +
            '<small class="muted">훈련도 ' + r.drill + '% · 다음 전투 전군 공격력 +' + Math.round(r.drill * 0.3) + '%</small></div></div>' +
            '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">계속 훈련</button></div>');
        } else UI.toast(r.msg);
        break;
      }
      case 'dig': {
        const r = GS.dig();
        if (r.ok) { UI.toast('진지공사 완료! +' + GS.fmt(r.gold) + '골드'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'cook': {
        const r = GS.cook(a);
        if (r.ok) { UI.toast(GS.MEALS[a].name + ' 조리 완료!'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'camp': {
        const r = GS.campChoose(Number(b), a);
        if (!r.ok) { UI.toast(r.msg); break; }
        if (r.shop) { UI.merchant(Number(b)); break; }
        UI.campResult(r, Number(b));
        break;
      }
      case 'camp-done': {
        UI.closeOverlay();
        UI.show('scr-town', { noStack: true });
        UI.refresh();
        break;
      }
      case 'merchant-buy': {
        const r = GS.merchantBuy(a);
        if (r.ok) { UI.toast('암상인에게서 구매했습니다.'); UI.merchant(Number(b)); UI.renderTop(); }
        else UI.toast(r.msg);
        break;
      }
      case 'engrave': {
        const r = GS.engravePart(a);
        if (r.ok) { UI.toast(r.part.icon + ' ' + r.part.name + ' 각인 완료!'); UI.refresh(); }
        else UI.toast(r.msg);
        break;
      }
      case 'unengrave': {
        const r = GS.unengrave(a);
        if (r.ok) { UI.toast('각인을 해제했습니다.'); UI.refresh(); }
        break;
      }
      case 'prep-start': {
        UI.stagePrepNo = Number(a);
        startBattle();
        break;
      }
      case 'ov-close':
        UI.closeOverlay();
        if (UI.current() === 'scr-battle') { Battle.stop(); UI.show('scr-town', { noStack: true }); }
        {
          const pc = GS.campPending();
          if (pc) { UI.show('scr-town', { noStack: true }); UI.refresh(); UI.campfire(pc); }
        }
        break;
      case 'nextstage': {
        const no = Number(a);
        Battle.stop();
        UI.closeOverlay();
        setRegion(no <= 10 ? 0 : 1);
        UI.show('scr-stages', { noStack: true });
        prepStage(no, false);
        break;
      }
      case 'retry': {
        const no = Number(a);
        Battle.stop();
        UI.closeOverlay();
        prepStage(no, false);
        break;
      }
      case 'flee-yes':
        leaveBattle();
        break;
      case 'flee-no':
        UI.closeOverlay();
        Battle.pause(false);
        break;
      case 'back-stay':
        UI.closeOverlay();
        Battle.pause(false);
        break;
      case 'back-town':
        leaveBattle();
        break;
      case 'exit-no':
        UI.closeOverlay();
        break;
      case 'exit-yes':
        Guard.exit();
        break;
      case 'pause-resume':
        UI.closeOverlay();
        Battle.pause(false);
        break;
      case 'pause-flee':
        leaveBattle();
        break;
      case 'title-help':
        UI.help();
        break;
      case 'confirm-new':
        UI.closeOverlay();
        startNewGame();
        break;
      case 'confirm-cancel':
        UI.closeOverlay();
        break;
      default:
        break;
    }
  });

  /* 탭 */
  document.addEventListener('click', function (e) {
    const tab = e.target.closest('.tab');
    if (tab) {
      const host = tab.closest('.screen');
      host.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      host.querySelectorAll('.tabpane').forEach(function (p) {
        p.classList.toggle('active', p.id === 'pane-' + tab.getAttribute('data-tab'));
      });
      return;
    }
    const rt = e.target.closest('.rtab');
    if (rt) {
      UI.setRegion(Number(rt.getAttribute('data-region')));
    }
  });

  /* 타이틀/프롤로그 정적 버튼 */
  $('#btnNew').addEventListener('click', function () {
    FS.boost();               // v9 — 제스처 안에서 전체화면 시도(주소창 제거)
    FsTip.hide(false);        // 타이틀을 떠나면 안내는 접는다
    if (GS.hasSave()) {
      UI.overlay('<div class="ov-title">새로 시작</div><p class="ov-sub">기존 저장 기록이 있습니다. 새로 시작하면 지금까지의 용병단 기록이 사라집니다.</p>' +
        '<div class="ov-actions"><button class="btn btn-ghost" data-act="confirm-cancel">취소</button>' +
        '<button class="btn btn-primary" data-act="confirm-new">새로 시작</button></div>');
    } else startNewGame();
  });
  $('#btnContinue').addEventListener('click', function () { FS.boost(); FsTip.hide(false); continueGame(); });
  $('#btnTitleHelp').addEventListener('click', function () { UI.help(); });
  $('#btnNextCut').addEventListener('click', function () {
    if (intro.i < GS.INTRO.length - 1) showCut(intro.i + 1);
    else finishIntro();
  });
  $('#btnSkipIntro').addEventListener('click', finishIntro);
  $('#btnAdventure').addEventListener('click', function () {
    FS.boost();               // v9 — 전투로 넘어갈 때도 주소창 없는 화면을 시도
    setRegion(GS.maxCleared() >= 10 ? 1 : 0);
    UI.show('scr-stages', { noStack: true });
  });

  /* 전투 조작 */
  $('#sk1').addEventListener('click', function () { Battle.skill(1); });
  $('#sk2').addEventListener('click', function () { Battle.skill(2); });
  $('#sk3').addEventListener('click', function () { Battle.skill(3); });
  $('#btnPotion').addEventListener('click', function () { Battle.potion(); });
  $('#btnAuto').addEventListener('click', function () { Battle.autoToggle(); });
  $('#btnSpeed').addEventListener('click', function () { Battle.speedToggle(); });
  /* v11 — 전장 줌 토글 */
  var _zi = document.getElementById('btnZoomIn');
  if (_zi) _zi.addEventListener('click', function () { Battle.zoomIn(); });
  var _zo = document.getElementById('btnZoomOut');
  if (_zo) _zo.addEventListener('click', function () { Battle.zoomOut(); });
  var _rb = document.getElementById('btnRally');
  if (_rb) _rb.addEventListener('click', function () { Battle.rally(); });
  $('#btnPause').addEventListener('click', function () {
    const B = Battle.state();
    if (!B) return;
    if (B.paused) { Battle.pause(false); UI.closeOverlay(); }
    else {
      Battle.pause(true);
      UI.overlay('<div class="ov-title">⏸ 일시정지</div><p class="ov-sub">전투를 잠시 멈췄습니다.</p>' +
        '<div class="ov-actions"><button class="btn btn-primary" data-act="pause-resume">계속</button>' +
        '<button class="btn btn-ghost" data-act="pause-flee">후퇴</button></div>');
    }
  });
  $('#btnFlee').addEventListener('click', function () {
    const B = Battle.state();
    if (!B || B.over) return;
    Battle.pause(true);
    UI.overlay('<div class="ov-title">전투에서 후퇴</div><p class="ov-sub">지금 후퇴하면 보상을 받을 수 없습니다.<br>마을로 돌아갈까요?</p>' +
      '<div class="ov-actions"><button class="btn btn-primary" data-act="flee-no">계속 싸운다</button>' +
      '<button class="btn btn-ghost" data-act="flee-yes">후퇴</button></div>');
  });

  /* 배경 탭으로 오버레이 닫기 */
  $('#overlay').addEventListener('click', function (e) {
    if (e.target.id === 'overlay') UI.closeOverlay();
  });

  function setRegion(r) { UI.setRegion(r); }

  /* ---------------- 소리 토글 (v6) ---------------- */
  const soundBtn = document.getElementById('btnSound');
  function syncSound() {
    if (!soundBtn || !GS.Sound) return;
    const m = GS.Sound.isMuted();
    soundBtn.innerHTML = GS.ic(m ? 'mute' : 'sound');
    soundBtn.classList.toggle('muted', m);
    soundBtn.setAttribute('aria-label', m ? '소리 켜기' : '소리 끄기');
  }
  if (soundBtn) {
    syncSound();
    soundBtn.addEventListener('click', function () {
      const m = GS.Sound.toggle();
      syncSound();
      UI.toast(m ? '소리를 껐습니다.' : '소리를 켰습니다.');
    });
  }

  /* 버튼 클릭 — 가벼운 UI 틱 (전투 스킬은 자체 사운드) */
  document.addEventListener('click', function (e) {
    if (!GS.Sound) return;
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.id === 'btnSound' || b.closest('.bt-actions')) return;
    GS.Sound.click();
  }, true);

  /* 첫 제스처 — 오디오 unlock + (설치된 앱이면) 가로 방향 고정 시도 */
  document.addEventListener('pointerdown', function () {
    if (GS.Sound) GS.Sound.unlock();
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    if (standalone && screen.orientation && screen.orientation.lock) {
      try {
        const p = screen.orientation.lock('landscape');
        if (p && p.catch) p.catch(function () { });
      } catch (err) { }
    }
  }, { once: true });

  /* [가로 모드로 시작] — 세로 화면에서도 바로 플레이 */
  const forceBtn = document.getElementById('btnForceLandscape');
  if (forceBtn) {
    forceBtn.addEventListener('click', function () {
      if (GS.Sound) { GS.Sound.unlock(); GS.Sound.click(); }
      FsTip.hide(false);
      Rotate.forced = true;
      Rotate.apply();            // ① 즉시 폴백 — 지금 화면을 90도 돌려 게임 표시
      Rotate.refresh();
      Rotate.lockNative();       // ② 가능하면 진짜 가로(전체화면 + 방향 고정)
      // 기기가 실제로 가로가 되면 자동으로 강제 회전을 푼다
      [140, 420, 900, 1700, 2800].forEach(function (ms) { setTimeout(syncRotate, ms); });
    });
  }

  /* ---------------- v9: 전체화면 토글 + 안내 ---------------- */
  function fsToggle() {
    FS.toggle().then(function (ok) {
      if (ok) { FsTip.hide(true); UI.toast(FS.isOn() ? '전체화면으로 전환했습니다.' : '전체화면을 껐습니다.', 1500); }
      else UI.toast('이 브라우저는 전체화면을 막고 있어요. 홈 화면에 추가하거나 크롬에서 열면 주소창 없이 즐길 수 있습니다.', 3000);
    });
  }
  ['#btnTownFs', '#btnBattleFs'].forEach(function (sel) {
    const b = $(sel);
    if (b) b.addEventListener('click', fsToggle);
  });
  const fsGo = $('#btnFsTipGo');
  if (fsGo) fsGo.addEventListener('click', function () {
    FS.request().then(function (ok) {
      if (ok) { FsTip.hide(true); UI.toast('전체화면으로 전환했습니다.', 1600); }
      else UI.toast('지금 브라우저가 막고 있어요. 홈 화면에 추가하거나 크롬에서 열어 주세요.', 3000);
    });
  });
  const fsClose = $('#btnFsTipClose');
  if (fsClose) fsClose.addEventListener('click', function () { FsTip.hide(true); });
  ['fullscreenchange', 'webkitfullscreenchange', 'msfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      FS.sync();
      Rotate.refresh();
      setTimeout(syncRotate, 320);
    });
  });

  /* ---------------- 부팅 ---------------- */
  if (GS.hydrateIcons) GS.hydrateIcons();
  bootTitle();
  FS.sync();
  const st = GS.load();
  if (st) GS.state = st; else GS.state = GS.newState();
  showCut(0);
  UI.show('scr-title', { noStack: true });
  setTimeout(function () { FsTip.show(); }, 1100);   // v9 — 주소창 남는 브라우저 1회 안내
  // v10 — 전투 액션 프레임(달리기·공격·피격)을 타이틀에서 미리 받아 둔다(첫 전투 깜박임 방지)
  if (Battle.preloadArt) setTimeout(function () { try { Battle.preloadArt(); } catch (e) { } }, 350);
  if (GS.Sound && GS.Sound.playBgm) GS.Sound.playBgm('town');   // v8 거점 BGM (첫 제스처에서 재생)
  Guard.init();          // 뒤로가기 가드 — 히스토리 한 칸 확보

  /* PWA: 홈 화면 추가용 서비스 워커 (Network-First) */
  if ('serviceWorker' in navigator) {
    const localHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol === 'https:' || localHost) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js?v=10').catch(function () {});
      });
    }
  }

  global.GS.__booted = true;

})(window);
