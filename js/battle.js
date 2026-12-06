/* ============================================================
   《꼬마용병생존기》 v6 — 844×390 가로 전용 전장
   · 풀와이드 탑뷰: 입체 나무/바위/폐허 돌길/야영지(천막·모닥불·군기)/물결
   · 테마별 실시간 환경 파티클, 비네트·광원, 카메라 셰이크·히트스톱
   · 지휘관 가속/감속 조종 + 금색 지휘 오라, 집결(나를 따르라)
   · 예비동작→런지→무기 궤적, 피격 플래시·넉백·금색 크리티컬
   · Web Audio 사운드(GS.Sound) — 검/활/타격/나팔/팡파르
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS;
  const UI = GS.UI;
  const Battle = GS.Battle = {};

  const TAU = Math.PI * 2, PI = Math.PI;
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const lerp = function (a, b, t) { return a + (b - a) * t; };
  const dist = function (a, b) { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); };
  const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  const INK = '#191b2c';
  function rr(x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  let FLASH = 0;
  function setFlash(v) { FLASH = v; }

  let B = null;
  let canvas = null, ctx = null, rafId = 0, lastT = 0;
  let W = 390, H = 600, DPR = 1;
  let bgCanvas = null;
  let QUALITY = 1;
  const LOW_Q_LIMIT = 150;

  /* v6 — 가로(844×390) 기준 스케일. 전장이 넓어진 만큼 유닛·이동·사거리를 함께 키운다 */
  function SC() { return clamp(W / 844, 0.6, 1.4); }
  function sz(v) { return v * SC(); }
  const SPD_K = 1.55;

  /* ============================================================
     v11 — 넓은 전장(화면 폭의 2.4배) · 부드러운 추적 카메라 · 줌
     좌표계는 전부 '전장(월드)' 좌표다. 화면 좌표는 toScreen() 으로만 만든다.
     WORLD.pad = 최대 줌아웃 때 필드 위/아래로 보이는 여백(배경을 그려 둔다)
     ============================================================ */
  /* 화면 기준 좌우 패닝(-1..1) — 넓은 전장에서도 화면 안 위치로 소리가 난다 */
  function panOf(x) { return clamp(((x - CAM.x) * CAM.z / W) * 1.25, -1, 1); }

  const WORLD_K = 2.4;
  const Z_MIN = 0.6, Z_DEF = 1.0, Z_MAX = 1.5;
  const ZOOMS = [Z_MIN, Z_DEF, Z_MAX];           // 전선 조망 → 기본 → 근접 전투
  const WORLD = { w: 844 * WORLD_K, h: 390, pad: 130 };
  const CAM = { x: 330, y: 195, z: Z_DEF, tz: Z_DEF, shakeX: 0 };
  let CAM_MODE = 'basic';

  function worldSetup() {
    WORLD.w = Math.round(W * WORLD_K);
    WORLD.h = H;
    WORLD.pad = Math.ceil(H * (1 / Z_MIN - 1) / 2);
    ROAD_DOTS = null;
  }
  function viewW() { return W / CAM.z; }
  function viewH() { return H / CAM.z; }
  function clampCam() {
    const vw = viewW(), vh = viewH();
    CAM.x = vw >= WORLD.w ? WORLD.w / 2 : clamp(CAM.x, vw / 2, WORLD.w - vw / 2);
    if (vh >= WORLD.h) CAM.y = WORLD.h / 2;
    else CAM.y = clamp(CAM.y, vh / 2, WORLD.h - vh / 2);
  }
  /* 화면(캔버스 CSS px) → 전장 좌표 */
  function toWorld(px, py) { return { x: CAM.x + (px - W / 2) / CAM.z, y: CAM.y + (py - H / 2) / CAM.z }; }
  function toScreen(wx, wy) { return { x: (wx - CAM.x) * CAM.z + W / 2, y: (wy - CAM.y) * CAM.z + H / 2 }; }
  /* 화면 밖 컬링 — 여유 m(월드 px) */
  function inView(x, y, m) {
    const mx = viewW() / 2 + (m || 80), my = viewH() / 2 + (m || 80);
    return x > CAM.x - mx && x < CAM.x + mx && y > CAM.y - my && y < CAM.y + my;
  }

  /* 전장 범위 — 성벽 없이 화면 전체가 들판 (왼쪽 끝만 얇은 마지노선) */
  function field() { return { x0: 13, y0: 8, x1: WORLD.w - 6, y1: H - 7 }; }
  function clampField(p) {
    const f = field();
    p.x = clamp(p.x, f.x0 + 4, f.x1);
    p.y = clamp(p.y, f.y0 + 6, f.y1);
    return p;
  }

  /* 고정 난수(배경 캐시용) */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* 3갈래 흙길 (정규화 좌표) — 오른쪽 위/가운데/아래에서 왼쪽 아군 진영으로 합류 */
  const ROUTES = [
    [[1.05, 0.15], [0.88, 0.19], [0.75, 0.30], [0.62, 0.40], [0.50, 0.475], [0.33, 0.482], [0.10, 0.485]],
    [[1.05, 0.50], [0.90, 0.505], [0.76, 0.49], [0.62, 0.505], [0.48, 0.49], [0.33, 0.495], [0.10, 0.492]],
    [[1.05, 0.845], [0.89, 0.80], [0.76, 0.70], [0.63, 0.60], [0.50, 0.525], [0.33, 0.505], [0.10, 0.505]]
  ];
  function routePts(route) {
    const f = field();
    const dx = f.x1 - f.x0, dy = f.y1 - f.y0;
    return route.map(function (p) { return { x: f.x0 + dx * p[0], y: f.y0 + dy * p[1] }; });
  }
  function routeAt(route, t) {
    const pts = routePts(route);
    const seg = clamp(t, 0, 1) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(seg));
    const k = seg - i;
    return { x: lerp(pts[i].x, pts[i + 1].x, k), y: lerp(pts[i].y, pts[i + 1].y, k) };
  }

  /* 경로 위 점들 (프롭 배치 회피용) */
  let ROAD_DOTS = null;
  function roadDots() {
    if (ROAD_DOTS && ROAD_DOTS.w === WORLD.w && ROAD_DOTS.h === H) return ROAD_DOTS.pts;
    const pts = [];
    ROUTES.forEach(function (r) {
      for (let i = 0; i <= 110; i++) pts.push(routeAt(r, i / 110));
    });
    ROAD_DOTS = { w: WORLD.w, h: H, pts: pts };
    return pts;
  }
  function nearRoad(x, y, pad) {
    const pts = roadDots();
    for (let i = 0; i < pts.length; i++) {
      const dx = pts[i].x - x, dy = pts[i].y - y;
      if (dx * dx + dy * dy < pad * pad) return true;
    }
    return false;
  }

  /* ============================================================
     캐릭터 기어 정의
     ============================================================ */
  const GEAR = {
    goma: {
      h: 66, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#242233', hairStyle: 'spiky',
      cloth: '#3a3654', clothShade: '#242236', trim: '#c0392b', boot: '#6b4526', sleeve: '#2b2942',
      cape: '#d63a34', capeKind: 'scarf', weapon: 'greatsword', shield: null,
      metal: '#c9d4e8', eye: '#2a2a3a', pauldron: true
    },
    auden: {
      h: 70, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#8a5a2f', hairStyle: 'short',
      cloth: '#7a4a2e', clothShade: '#5a3520', trim: '#e8ddc4', boot: '#5e3a1e',
      cape: '#4f8a3f', capeKind: 'scarf', weapon: 'mace', shield: 'tower',
      metal: '#a8b4c6', eye: '#3a2a20', fur: '#efe4cf'
    },
    sophie: {
      h: 62, skin: '#ffe0c6', skinShade: '#e8bb98', hair: '#a3764e', hairStyle: 'pony',
      cloth: '#4f8f54', clothShade: '#376b3c', trim: '#f2ead6', boot: '#8b5a34', pants: '#6b7a52', pantsBack: 'rgba(40,50,30,.55)',
      cape: '#478349', capeKind: 'cloak', weapon: 'bow', shield: null,
      metal: '#c8b48a', eye: '#5a4630', quiver: true
    },
    /* --- 고용 병과 --- */
    infantry: {
      h: 54, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#4a3a2a', hairStyle: 'short',
      cloth: '#c98a3c', clothShade: '#9c6624', trim: '#7a4a2a', boot: '#5e3a1e',
      weapon: 'sword', shield: 'round', metal: '#cdd8ea', eye: '#2a2a3a', helmet: 'cap'
    },
    spear: {
      h: 54, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#3a2a1a', hairStyle: 'short',
      cloth: '#8fa1c7', clothShade: '#6b7da4', trim: '#5a6a8e', boot: '#4a3a2a',
      weapon: 'spear', shield: null, metal: '#dfe8f6', eye: '#2a2a3a', helmet: 'cap'
    },
    crossbow: {
      h: 52, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#4a3a2a', hairStyle: 'short',
      cloth: '#7b6bd6', clothShade: '#5d4fae', trim: '#4a3f8e', boot: '#4a3a2a',
      weapon: 'crossbow', shield: null, metal: '#dfe8f6', eye: '#2a2a3a', helmet: 'hood'
    },
    shield: {
      h: 56, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#3a2a1a', hairStyle: 'short',
      cloth: '#5e7d99', clothShade: '#44607a', trim: '#8fa8bd', boot: '#3f3a34',
      weapon: 'sword', shield: 'kite', metal: '#b9c6d6', eye: '#2a2a3a', helmet: 'great'
    },
    priest: {
      h: 52, skin: '#ffe0c6', skinShade: '#e8bb98', hair: '#e8dcc0', hairStyle: 'short',
      cloth: '#f4f0ff', clothShade: '#d6cce8', trim: '#ffd873', boot: '#8a7a9a',
      weapon: 'staff', shield: null, metal: '#d9c27a', eye: '#4a3a5a', halo: true, robe: true
    },
    mage: {
      h: 52, skin: '#ffe0c6', skinShade: '#e8bb98', hair: '#8a7ab8', hairStyle: 'short',
      cloth: '#4f7fbf', clothShade: '#3a5f96', trim: '#7fe0ff', boot: '#3a3a5a',
      weapon: 'staffBig', shield: null, metal: '#8a6a42', eye: '#3a3a5a', hat: 'wizard', robe: true
    },
    cavalry: {
      h: 58, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#3a2a1a', hairStyle: 'short',
      cloth: '#d0703f', clothShade: '#a9532a', trim: '#f0c060', boot: '#4a3a2a',
      weapon: 'lance', shield: null, metal: '#dfe8f6', eye: '#2a2a3a', horse: true, helmet: 'cap'
    },
    leader: {
      h: 56, skin: '#ffd9b4', skinShade: '#e3b183', hair: '#3a2a1a', hairStyle: 'spiky',
      cloth: '#a83a3a', clothShade: '#7d2727', trim: '#f0c060', boot: '#5e3a1e',
      cape: '#c0392b', capeKind: 'cloak', weapon: 'sword', shield: 'round',
      metal: '#dfe8f6', eye: '#2a2a3a', helmet: 'cap'
    },
    /* --- 몬스터 --- */
    goblin: {
      h: 40, skin: '#7fae3f', skinShade: '#5c8729', hairStyle: 'none', ears: true, fangs: true,
      cloth: '#b3382e', clothShade: '#8d2a22', loin: true, bareLegs: true,
      weapon: 'club', shield: null, metal: '#9aa3b0', eye: '#ffd54a', bigHead: true
    },
    goblinBow: {
      h: 38, skin: '#8bbf5a', skinShade: '#6a9a3a', hairStyle: 'none', ears: true, fangs: true,
      cloth: '#6a5a2e', clothShade: '#4f4220', loin: true, bareLegs: true,
      weapon: 'shortbow', shield: null, metal: '#9aa3b0', eye: '#ffd54a', bigHead: true
    },
    goblinBrute: {
      h: 52, skin: '#4f8a3a', skinShade: '#37662a', hairStyle: 'none', ears: true, fangs: true,
      cloth: '#7a2e26', clothShade: '#5a1f1a', loin: true, bareLegs: true,
      weapon: 'bigclub', shield: null, metal: '#8a8f9a', eye: '#ff4a4a', bigHead: true, pauldron: true
    },
    wolfShaman: {
      h: 44, skin: '#9a8ab8', skinShade: '#7a6a96', hairStyle: 'none', ears: true, fangs: true,
      cloth: '#5a4a7a', clothShade: '#443a5c', robe: true,
      weapon: 'staffBig', shield: null, metal: '#8a6a42', eye: '#c9a6ff', bigHead: true
    },
    wolf: {
      h: 42, skin: '#8b8f9c', skinShade: '#6a6f7d', mane: '#efe6d6', eye: '#e83a3a', wolf: true
    },
    wolfWhite: {
      h: 44, skin: '#d5dbe6', skinShade: '#aab4c4', mane: '#ffffff', eye: '#e83a3a', wolf: true
    },
    bossWolf: {
      h: 74, skin: '#9aa7b8', skinShade: '#76839a', mane: '#f4f7ff', eye: '#ff2a2a', wolf: true, boss: true
    },
    bossGoblin: {
      h: 86, skin: '#3f7a2c', skinShade: '#2a5a1c', hairStyle: 'none', ears: true, fangs: true,
      cloth: '#8a2a22', clothShade: '#661d17', loin: true, bareLegs: true,
      weapon: 'bigclub', shield: null, metal: '#c0c6d2', eye: '#ff6a3a', bigHead: true, crown: true, boss: true
    }
  };


  /* ============================================================
     탑뷰 전장 배경 — 위에서 내려다본 탁 트인 들판 + 왼쪽 얇은 아군 마지노선
     ============================================================ */
  function themeOf(stageNo, isBounty) {
    if (isBounty) return stageNo <= 10 ? 'meadow' : 'forest';
    if (stageNo <= 5) return 'meadow';
    if (stageNo <= 10) return 'forest';
    if (stageNo <= 14) return 'night';
    if (stageNo <= 18) return 'rock';
    return 'volcano';
  }

  const PAL = {
    meadow: {
      ground: ['#9bdb72', '#6fb54e', '#478736'], mottle: 'rgba(52,116,40,.17)',
      road: '#d2b67d', roadEdge: '#ab8f57', roadIn: '#e0c78f', rut: 'rgba(146,116,72,.48)',
      tree: ['#57a947', '#3f8f3a', '#27622a'], rock: '#9ba194', water: ['#7fd0e6', '#3f9cc0', '#2a7594'],
      tuft: 'rgba(42,104,38,.55)', flower: ['#fff6c8', '#ffd6e8', '#ffe36e'], shade: 'rgba(28,66,28,.10)',
      ruin: ['#cdc7b4', '#bdb7a3', '#d9d3c0']
    },
    forest: {
      ground: ['#63b155', '#3d8438', '#245b2b'], mottle: 'rgba(20,58,24,.27)',
      road: '#b3935f', roadEdge: '#876d42', roadIn: '#c6aa73', rut: 'rgba(116,88,52,.55)',
      tree: ['#439c43', '#2f7a34', '#174d22'], rock: '#8b9188', water: ['#6cc2cf', '#357f9a', '#1f5a70'],
      tuft: 'rgba(26,80,30,.6)', flower: ['#ffeaa8', '#e8f7c0', '#ffc8d8'], shade: 'rgba(12,40,18,.17)',
      ruin: ['#c3bda9', '#b1ab95', '#d0cab6']
    },
    night: {
      ground: ['#3a5d70', '#254050', '#142834'], mottle: 'rgba(8,22,34,.33)',
      road: '#7c6c56', roadEdge: '#554a3a', roadIn: '#8d7c62', rut: 'rgba(66,54,40,.55)',
      tree: ['#2a4c58', '#1c3842', '#0f2027'], rock: '#5c6672', water: ['#3e7d96', '#1d4c66', '#123846'],
      tuft: 'rgba(84,146,136,.42)', flower: ['#b9f0ff', '#d8e8ff', '#9fe0c0'], shade: 'rgba(3,12,22,.28)',
      ruin: ['#8b8a84', '#7a7973', '#999891']
    },
    rock: {
      ground: ['#a29c8f', '#7d7768', '#585247'], mottle: 'rgba(58,54,44,.27)',
      road: '#b49d7e', roadEdge: '#88765e', roadIn: '#c4ad8e', rut: 'rgba(92,78,60,.5)',
      tree: ['#66804e', '#4f6a3c', '#33492a'], rock: '#9ba1a3', water: ['#6fb4c2', '#3a7f92', '#255f70'],
      tuft: 'rgba(86,92,66,.45)', flower: ['#cfe8ff', '#e8e0c0', '#b7e0d0'], shade: 'rgba(38,34,26,.19)',
      ruin: ['#bdb4a0', '#a9a08c', '#c9c0ac']
    },
    volcano: {
      ground: ['#8a5f4e', '#5a3a30', '#2b1a18'], mottle: 'rgba(20,8,8,.32)',
      road: '#61483d', roadEdge: '#3d2b25', roadIn: '#73584c', rut: 'rgba(28,18,16,.5)',
      tree: ['#4d382d', '#382720', '#1d1210'], rock: '#5d4c49', water: ['#ff9a4c', '#c0431a', '#7a2510'],
      tuft: 'rgba(88,48,34,.5)', flower: ['#ffb070', '#ff7a3c', '#ffd0a0'], shade: 'rgba(18,5,5,.3)',
      ruin: ['#8a6f62', '#785d51', '#96796b']
    }
  };

  function smoothPath(g, pts) {
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
      g.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    g.lineTo(last.x, last.y);
  }

  /* ============================================================
     v6 전장 오브젝트 — 입체 나무 · 바위 · 물가 · 폐허 · 야영지
     ============================================================ */
  function treeTop(g, x, y, r, pal, kind, rng) {
    g.save();
    // 바닥 그림자 (태양 반대쪽으로 길게)
    g.fillStyle = 'rgba(14,32,16,.30)';
    g.beginPath(); g.ellipse(x + r * 0.5, y + r * 0.55, r * 1.02, r * 0.46, 0.22, 0, TAU); g.fill();
    g.fillStyle = 'rgba(14,32,16,.16)';
    g.beginPath(); g.ellipse(x + r * 0.72, y + r * 0.5, r * 0.86, r * 0.34, 0.22, 0, TAU); g.fill();

    if (kind === 'pine') {
      // 줄기
      g.fillStyle = '#5a3f24';
      g.beginPath(); g.ellipse(x, y + r * 0.06, r * 0.15, r * 0.11, 0, 0, TAU); g.fill();
      // 3단 침엽
      for (let tier = 0; tier < 3; tier++) {
        const rad = r * (1.06 - tier * 0.22);
        const cy = y - tier * r * 0.16;
        g.fillStyle = pal.tree[2];
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * TAU - PI / 2;
          const rr2 = (i % 2 ? rad * 0.66 : rad) * (1 + (rng ? (rng() - 0.5) * 0.08 : 0));
          const px = x + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2 * 0.84;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath(); g.fill();
        g.fillStyle = pal.tree[1];
        g.beginPath(); g.arc(x - rad * 0.13, cy - rad * 0.14, rad * 0.58, 0, TAU); g.fill();
        if (tier === 2) {
          g.fillStyle = pal.tree[0];
          g.beginPath(); g.arc(x - rad * 0.26, cy - rad * 0.28, rad * 0.3, 0, TAU); g.fill();
        }
      }
    } else {
      // 줄기 (원근) + 뿌리
      g.fillStyle = '#4a3320';
      g.beginPath();
      g.moveTo(x - r * 0.13, y + r * 0.52);
      g.quadraticCurveTo(x - r * 0.07, y + r * 0.16, x - r * 0.16, y - r * 0.12);
      g.lineTo(x + r * 0.16, y - r * 0.12);
      g.quadraticCurveTo(x + r * 0.07, y + r * 0.16, x + r * 0.13, y + r * 0.52);
      g.closePath(); g.fill();
      g.fillStyle = '#33230f';
      g.beginPath();
      g.moveTo(x - r * 0.30, y + r * 0.54); g.lineTo(x - r * 0.05, y + r * 0.30);
      g.lineTo(x, y + r * 0.54); g.lineTo(x + r * 0.34, y + r * 0.54); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,238,190,.22)';
      g.beginPath(); g.ellipse(x - r * 0.09, y + r * 0.16, r * 0.05, r * 0.15, -0.12, 0, TAU); g.fill();

      // 3단 겹침 수관 — 8덩이 실루엣
      const blobs = [];
      blobs.push([0, -r * 0.14, r * 0.66]);
      const N = 7;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU + 0.32;
        const rad = r * (0.43 + (i % 3) * 0.035);
        blobs.push([Math.cos(a) * r * 0.56, -r * 0.08 + Math.sin(a) * r * 0.42, rad]);
      }
      const canopy = function (scale, dy) {
        g.beginPath();
        for (let i = 0; i < blobs.length; i++) {
          const b = blobs[i];
          const bx = x + b[0] * scale, by = y + (b[1] + dy) * scale, br = b[2] * scale;
          g.moveTo(bx + br, by);
          g.arc(bx, by, br, 0, TAU);
        }
      };
      // 어두운 밑판 + 외곽선
      canopy(1.04, 0);
      g.fillStyle = 'rgba(10,26,12,.5)';
      g.fill();
      canopy(1.0, 0);
      g.fillStyle = pal.tree[2];
      g.fill();
      g.strokeStyle = 'rgba(12,28,14,.5)'; g.lineWidth = 1.4; g.stroke();

      // 중간톤 · 하이라이트 덩이
      g.save();
      canopy(1.0, 0);
      g.clip();
      g.fillStyle = pal.tree[1];
      g.beginPath();
      g.ellipse(x - r * 0.30, y - r * 0.30, r * 0.58, r * 0.42, -0.35, 0, TAU); g.fill();
      g.beginPath();
      g.ellipse(x + r * 0.34, y - r * 0.16, r * 0.40, r * 0.34, 0.3, 0, TAU); g.fill();
      g.fillStyle = pal.tree[0];
      g.beginPath();
      g.ellipse(x - r * 0.34, y - r * 0.46, r * 0.34, r * 0.24, -0.4, 0, TAU); g.fill();
      g.beginPath();
      g.ellipse(x + r * 0.08, y - r * 0.56, r * 0.24, r * 0.18, -0.2, 0, TAU); g.fill();
      // 잎 텍스처 — 작은 잎사귀 결
      const lr = rng || function () { return 0.5; };
      for (let i = 0; i < 46; i++) {
        const a = lr() * TAU, rr2 = Math.sqrt(lr()) * r * 0.98;
        const px = x + Math.cos(a) * rr2, py = y - r * 0.10 + Math.sin(a) * rr2 * 0.88;
        const tone = lr();
        g.fillStyle = tone > 0.72 ? 'rgba(255,255,210,.30)' : (tone > 0.42 ? pal.tree[0] : 'rgba(8,26,12,.34)');
        g.save(); g.translate(px, py); g.rotate(a + 0.7);
        g.beginPath(); g.ellipse(0, 0, r * 0.10, r * 0.045, 0, 0, TAU); g.fill(); g.restore();
      }
      // 왼쪽 위 광원 림
      g.strokeStyle = 'rgba(255,248,205,.30)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(x - r * 0.12, y - r * 0.20, r * 0.86, Math.PI * 0.98, Math.PI * 1.62); g.stroke();
      g.restore();
      // 잎 사이 그늘 틈
      g.fillStyle = 'rgba(10,24,12,.28)';
      g.beginPath(); g.ellipse(x + r * 0.42, y + r * 0.28, r * 0.22, r * 0.10, 0.5, 0, TAU); g.fill();
    }
    g.restore();
  }

  function bushTop(g, x, y, r, pal, rng) {
    g.save();
    g.fillStyle = 'rgba(12,26,14,.24)';
    g.beginPath(); g.ellipse(x + r * 0.34, y + r * 0.38, r * 1.02, r * 0.42, 0.18, 0, TAU); g.fill();
    g.fillStyle = pal.tree[2];
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = pal.tree[1];
    g.beginPath(); g.arc(x - r * 0.2, y - r * 0.18, r * 0.66, 0, TAU); g.fill();
    g.fillStyle = pal.tree[0];
    g.beginPath(); g.arc(x - r * 0.28, y - r * 0.28, r * 0.34, 0, TAU); g.fill();
    if (rng && rng() > 0.55) {
      g.fillStyle = pal.flower[1];
      for (let i = 0; i < 3; i++) g.fillRect(x + (rng() - 0.5) * r * 1.1, y + (rng() - 0.4) * r * 0.7, 1.8, 1.8);
    }
    g.restore();
  }

  function rockTop(g, x, y, r, pal, rng) {
    const col = pal.rock;
    g.save();
    g.fillStyle = 'rgba(10,14,12,.26)';
    g.beginPath(); g.ellipse(x + r * 0.34, y + r * 0.42, r * 1.04, r * 0.5, 0.2, 0, TAU); g.fill();
    // 본체
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - r, y + r * 0.26);
    g.lineTo(x - r * 0.52, y - r * 0.72);
    g.lineTo(x + r * 0.22, y - r * 0.9);
    g.lineTo(x + r * 0.95, y - r * 0.05);
    g.lineTo(x + r * 0.62, y + r * 0.6);
    g.lineTo(x - r * 0.4, y + r * 0.62);
    g.closePath(); g.fill();
    // 명암
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.beginPath();
    g.moveTo(x - r * 0.52, y - r * 0.66); g.lineTo(x + r * 0.18, y - r * 0.82);
    g.lineTo(x + r * 0.05, y - r * 0.26); g.lineTo(x - r * 0.5, y - r * 0.12);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(20,22,20,.18)';
    g.beginPath();
    g.moveTo(x + r * 0.34, y - r * 0.28); g.lineTo(x + r * 0.92, y - r * 0.02);
    g.lineTo(x + r * 0.58, y + r * 0.56); g.lineTo(x + r * 0.2, y + r * 0.3);
    g.closePath(); g.fill();
    // 이끼
    if (rng && rng() > 0.45) {
      g.fillStyle = 'rgba(96,150,70,.55)';
      g.beginPath(); g.ellipse(x - r * 0.24, y - r * 0.34, r * 0.34, r * 0.16, -0.3, 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(30,30,26,.32)'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(x - r * 0.14, y - r * 0.1); g.lineTo(x + r * 0.2, y + r * 0.5); g.stroke();
    g.restore();
  }

  /* 돌무더기 · 부서진 목책 · 쓰러진 통나무 — 전장 서사 소품 */
  function stonePile(g, x, y, pal, rng) {
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      rockTop(g, x + (rng() - 0.5) * 16, y + (rng() - 0.5) * 8, 3 + rng() * 4, pal, rng);
    }
    g.strokeStyle = 'rgba(90,120,60,.5)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - 8, y + 4); g.lineTo(x - 2, y + 2); g.stroke();
  }

  function brokenFence(g, x, y, ang, len, pal, rng) {
    g.save();
    g.translate(x, y); g.rotate(ang);
    g.fillStyle = 'rgba(20,18,14,.22)';
    g.beginPath(); g.ellipse(0, 4, len * 0.6, 5, 0, 0, TAU); g.fill();
    // 기둥 3개 (하나는 부러짐)
    [-len * 0.46, 0, len * 0.46].forEach(function (px, i) {
      const h = i === 1 ? 17 : 20;
      g.fillStyle = '#6d4a28';
      g.beginPath(); g.moveTo(px - 2.2, 3); g.lineTo(px - 1.6, -h); g.lineTo(px + 1.7, -h + (i === 2 ? 5 : 0)); g.lineTo(px + 2.2, 3); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,232,190,.28)';
      g.fillRect(px - 1.4, -h + 2, 1, h - 5);
      if (i === 1) {
        g.strokeStyle = '#6d4a28'; g.lineWidth = 2.4;
        g.beginPath(); g.moveTo(px + 1, -h + 2); g.lineTo(px + 6, -h - 4); g.stroke();
      }
    });
    // 가로대
    g.strokeStyle = '#7d5730'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-len * 0.5, -10); g.lineTo(len * 0.18, -11); g.stroke();
    g.strokeStyle = '#5f4226'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-len * 0.5, -5); g.lineTo(len * 0.45, -4); g.stroke();
    // 풀 덮인 밑동
    g.strokeStyle = pal.tuft; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const px = -len * 0.5 + rng() * len;
      g.beginPath(); g.moveTo(px, 3); g.lineTo(px - 2, -1); g.moveTo(px, 3); g.lineTo(px + 2, -1); g.stroke();
    }
    g.restore();
  }

  function fallenLog(g, x, y, ang, len, pal) {
    g.save();
    g.translate(x, y); g.rotate(ang);
    g.fillStyle = 'rgba(20,18,14,.24)';
    g.beginPath(); g.ellipse(2, 5, len * 0.54, 6, 0, 0, TAU); g.fill();
    g.fillStyle = '#6b4a2e';
    g.beginPath(); g.roundRect ? g.roundRect(-len / 2, -5, len, 10, 5) : g.rect(-len / 2, -5, len, 10); g.fill();
    g.fillStyle = '#8a6038';
    g.beginPath(); g.roundRect ? g.roundRect(-len / 2 + 2, -4, len - 4, 4, 2) : g.rect(-len / 2 + 2, -4, len - 4, 4); g.fill();
    g.strokeStyle = 'rgba(60,40,24,.8)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-len * 0.3, -1); g.lineTo(len * 0.3, 1); g.stroke();
    // 나이테
    g.fillStyle = '#a87a48';
    g.beginPath(); g.ellipse(len / 2 - 1, 0, 2.4, 4.6, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(90,60,30,.7)';
    g.beginPath(); g.ellipse(len / 2 - 1, 0, 1.1, 2.4, 0, 0, TAU); g.stroke();
    // 이끼
    g.fillStyle = 'rgba(96,150,70,.5)';
    g.beginPath(); g.ellipse(-len * 0.2, -3, len * 0.16, 2.2, 0, 0, TAU); g.fill();
    g.restore();
  }

  function pond(g, x, y, rx, ry, pal, rng) {
    g.save();
    // 젖은 흙 테두리
    g.fillStyle = 'rgba(64,86,58,.4)';
    g.beginPath(); g.ellipse(x, y, rx + 5, ry + 4, 0, 0, TAU); g.fill();
    const grd = g.createRadialGradient(x - rx * 0.25, y - ry * 0.25, 2, x, y, rx);
    grd.addColorStop(0, pal.water[0]);
    grd.addColorStop(0.72, pal.water[1]);
    grd.addColorStop(1, pal.water[2] || pal.water[1]);
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    // 잔물결 정적 표현
    g.strokeStyle = 'rgba(255,255,255,.30)'; g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(x - rx * 0.16, y - ry * 0.22, rx * 0.5, ry * 0.36, 0.18, PI * 1.05, PI * 1.8); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(x + rx * 0.2, y + ry * 0.2, rx * 0.3, ry * 0.22, 0.2, 0, PI * 0.75); g.stroke();
    // 물가 돌
    for (let i = 0; i < 5; i++) {
      const a = rng() * TAU;
      g.fillStyle = 'rgba(150,155,150,.55)';
      g.beginPath(); g.ellipse(x + Math.cos(a) * rx * 0.98, y + Math.sin(a) * ry * 0.98, 2 + rng() * 2, 1.4 + rng() * 1.2, 0, 0, TAU); g.fill();
    }
    // 물가 풀
    g.strokeStyle = pal.tuft; g.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = rng() * TAU;
      const px = x + Math.cos(a) * rx * 1.02, py = y + Math.sin(a) * ry * 1.02;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px - 1.6, py - 4); g.moveTo(px, py); g.lineTo(px + 1.8, py - 3.4); g.stroke();
    }
    g.restore();
  }

  /* hex 색 혼합·명도 보정 (테마 팔레트는 모두 #rrggbb) */
  function mixHex(c1, c2, t) {
    function p(c) {
      c = String(c || '#888888').trim();
      if (c.indexOf('rgb') === 0) {
        const m = c.replace(/[^0-9.,]/g, '').split(',');
        return [parseInt(m[0], 10) || 0, parseInt(m[1], 10) || 0, parseInt(m[2], 10) || 0];
      }
      c = c.replace('#', '');
      if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
      return [parseInt(c.slice(0, 2), 16) || 0, parseInt(c.slice(2, 4), 16) || 0, parseInt(c.slice(4, 6), 16) || 0];
    }
    const A = p(c1), B = p(c2);
    function ch(i) { return Math.max(0, Math.min(255, Math.round(A[i] + (B[i] - A[i]) * t))); }
    return 'rgb(' + ch(0) + ',' + ch(1) + ',' + ch(2) + ')';
  }

  /* 고대 유적 돌길 — 흙길에 자연스럽게 녹아든 풍화된 판석 구간.
     v7의 정사각 타일 그리드를 걷어내고, 길을 따라 흐르는 판석 띠로 다시 깔았다.
     줄마다 판 폭을 나눠 엇갈린 줄눈을 넣고, 빠진 판·금·이끼·가장자리 자갈로 다듬어
     '네모난 판' 느낌 없이 테마 지면과 같은 톤으로 앉힌다. */
  function stonePath(g, route, t0, t1, pal, rng) {
    const R = pal.ruin || ['#b4ab95', '#a59c86', '#bcb39d'];
    const road = pal.road || '#d2b67d';
    const steps = 72;
    const pts = [];
    for (let i = 0; i <= steps; i++) pts.push(routeAt(route, t0 + (t1 - t0) * (i / steps)));
    let span = 0;
    for (let i = 1; i <= steps; i++) span += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    // 흙길과 같은 계열의 풍화석 — 길보다 살짝 회색빛이고 명도는 비슷하게
    const base = mixHex(road, '#a5987d', 0.32);
    const joint = mixHex(road, '#4a3e2a', 0.46);
    const norm = [], half = [];
    for (let i = 0; i <= steps; i++) {
      const p = pts[i], pn = pts[Math.max(0, i - 1)], p2 = pts[Math.min(steps, i + 1)];
      const ang = Math.atan2(p2.y - pn.y, p2.x - pn.x);
      norm.push({ x: Math.cos(ang + PI / 2), y: Math.sin(ang + PI / 2), a: ang });
      const ed = Math.min(1, Math.min(i + 0.5, steps - i + 0.5) / 11);
      const taper = 0.55 + 0.45 * Math.sin(ed * PI / 2);
      half.push((17.8 + Math.sin(i * 0.36 + 0.8) * 1.1 + rng() * 1.2) * taper);
    }
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';

    // 1) 줄눈 바탕 — 돌 사이로 비치는 다져진 흙 (불규칙한 띠 모양)
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const p = pts[i], n = norm[i], h = half[i] + 0.5;
      const x = p.x + n.x * h, y = p.y + n.y * h;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = pts[i], n = norm[i], h = half[i] + 0.5;
      g.lineTo(p.x - n.x * h, p.y - n.y * h);
    }
    g.closePath();
    g.fillStyle = joint; g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;

    // 2) 판석 — 줄마다 폭을 나눠 깔고, 모서리를 흔들어 다듬는다
    const rows = Math.max(4, Math.round(span / 11.2));
    function slab(cx, cy, ang, w, h, col, mossy) {
      // 네 모서리를 살짝 흔든 판석 (둥근 정도는 2px 안팎)
      const rad = 1.8;
      const j = function (v, amp) { return v + (rng() - 0.5) * amp; };
      const x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
      const c0 = [j(x0, 1.6), j(y0, 1.2)], c1 = [j(x1, 1.6), j(y0, 1.2)];
      const c2 = [j(x1, 1.6), j(y1, 1.2)], c3 = [j(x0, 1.6), j(y1, 1.2)];
      g.save();
      g.translate(cx, cy); g.rotate(ang);
      g.beginPath();
      g.moveTo((c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2);
      g.arcTo(c1[0], c1[1], c2[0], c2[1], rad);
      g.arcTo(c2[0], c2[1], c3[0], c3[1], rad);
      g.arcTo(c3[0], c3[1], c0[0], c0[1], rad);
      g.arcTo(c0[0], c0[1], c1[0], c1[1], rad);
      g.closePath();
      const gr = g.createLinearGradient(0, y0, 0, y1);
      gr.addColorStop(0, mixHex(col, '#f4ecd8', 0.07));
      gr.addColorStop(0.5, col);
      gr.addColorStop(1, mixHex(col, '#2b2116', 0.18));
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(58,46,30,.20)'; g.lineWidth = 0.6; g.stroke();
      // 윗면 빛
      g.strokeStyle = 'rgba(255,248,224,.18)'; g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(c0[0] + 2, c0[1] + 0.6); g.lineTo(c1[0] - 2, c1[1] + 0.6);
      g.stroke();
      if (mossy) {
        g.fillStyle = 'rgba(104,146,72,.24)';
        g.beginPath(); g.ellipse(-w * 0.2, h * 0.18, w * 0.18, h * 0.16, 0.3, 0, TAU); g.fill();
      }
      if (rng() > 0.8) {
        g.strokeStyle = 'rgba(56,44,28,.26)'; g.lineWidth = 0.6;
        g.beginPath(); g.moveTo(-w * 0.26, -h * 0.2); g.lineTo(-w * 0.03, h * 0.02); g.lineTo(w * 0.2, h * 0.22); g.stroke();
      }
      g.restore();
    }
    for (let r = 0; r < rows; r++) {
      const idx = clamp(Math.round(((r + 0.5) / rows) * steps), 0, steps);
      const p = pts[idx], n = norm[idx], ang = norm[idx].a;
      const h = half[idx];
      const fade = Math.min(1, Math.min(r + 0.9, rows - 0.9 - r) / 1.4);
      // 줄마다 2~3칸
      const cells = (h > 17.4 && rng() > 0.55) ? 3 : 2;
      let pos = -h;
      const cellW = (h * 2) / cells;
      for (let c = 0; c < cells; c++) {
        const w = cellW - 2.0 + (rng() - 0.5) * 1.1;
        const off = pos + w / 2 + 0.6;
        pos += cellW;
        if (rng() < 0.02) continue;                        // 드물게 빠진 판
        const cx = p.x + n.x * off, cy = p.y + n.y * off;
        const col = mixHex(base, rng() > 0.5 ? '#ece0c4' : '#5b4b31', 0.03 + rng() * 0.12);
        g.globalAlpha = 0.55 + 0.45 * fade;
        slab(cx, cy, ang + (rng() - 0.5) * 0.09, w, 10.6 + rng() * 2.6, col, rng() > 0.78);
        g.globalAlpha = 1;
      }
    }

    // 2b) 끝단 페더 — 구간 밖으로 흩어진 잔판 (판석 띠가 뚝 끊기지 않게)
    [[t0, -1], [t1, 1]].forEach(function (end) {
      for (let i = 0; i < 7; i++) {
        const t = clamp(end[0] + end[1] * (0.004 + rng() * 0.032), 0, 1);
        const p = routeAt(route, t);
        g.globalAlpha = 0.22 + rng() * 0.38;
        slab(p.x + (rng() - 0.5) * 30, p.y + (rng() - 0.5) * 13, (rng() - 0.5) * 0.9,
             6.5 + rng() * 6, 5 + rng() * 3.6, mixHex(base, '#f2e7cc', 0.04 + rng() * 0.10), false);
      }
    });
    g.globalAlpha = 1;

    // 3) 가장자리 자갈 · 모래 · 풀 — 판석 띠를 흙길에 풀어 놓는다
    for (let i = 0; i < 95; i++) {
      const idx = Math.floor(rng() * (steps + 1));
      const p = pts[idx], n = norm[idx];
      const side = rng() > 0.5 ? 1 : -1;
      const d = half[idx] + rng() * 9 - 1;
      const x = p.x + n.x * side * d + (rng() - 0.5) * 5;
      const y = p.y + n.y * side * d + (rng() - 0.5) * 4;
      g.fillStyle = rng() > 0.45 ? 'rgba(226,214,186,.20)' : 'rgba(84,70,48,.20)';
      g.beginPath(); g.ellipse(x, y, 0.6 + rng() * 1.3, 0.5 + rng() * 1.0, rng() * PI, 0, TAU); g.fill();
    }
    for (let i = 0; i < 13; i++) {
      const idx = Math.floor(rng() * (steps + 1));
      const p = pts[idx], n = norm[idx];
      const side = rng() > 0.5 ? 1 : -1;
      const d = half[idx] + 2 + rng() * 4;
      const x = p.x + n.x * side * d, y = p.y + n.y * side * d + 3;
      g.strokeStyle = pal.tuft; g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x - 2, y - 3.2);
      g.moveTo(x, y); g.lineTo(x + 1.6, y - 2.6);
      g.stroke();
    }
    g.restore();
  }

  /* 아군 마지노선 — 성벽 없이 얇은 삭선만 (깃발·천막은 실시간으로 그린다) */
  function paintAllyLine(g, pal, theme) {
    const f = field();
    const lx = Math.max(8, f.x0 - 4);
    g.save();
    const gr = g.createLinearGradient(lx - 10, 0, lx + 96, 0);
    gr.addColorStop(0, 'rgba(140,190,255,.22)');
    gr.addColorStop(0.4, 'rgba(120,170,250,.07)');
    gr.addColorStop(1, 'rgba(120,170,250,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, lx + 100, H);
    g.strokeStyle = 'rgba(58,46,30,.18)'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(lx, f.y0 + 12); g.lineTo(lx, f.y1 - 8); g.stroke();
    g.strokeStyle = 'rgba(252,246,224,.55)'; g.lineWidth = 1.8;
    g.setLineDash([9, 7]);
    g.beginPath(); g.moveTo(lx, f.y0 + 10); g.lineTo(lx, f.y1 - 6); g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  function hillTop(g, x, y, rx, ry, pal) {
    g.save();
    // 부드러운 언덕: 아주 옅은 명암만 (윤곽선 없음)
    const hg = g.createRadialGradient(x - rx * 0.22, y - ry * 0.34, 4, x, y, rx);
    hg.addColorStop(0, 'rgba(255,255,225,.10)');
    hg.addColorStop(0.55, 'rgba(255,255,225,.035)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hg;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = pal.shade;
    g.globalAlpha = 0.55;
    g.beginPath(); g.ellipse(x, y + ry * 0.3, rx * 0.86, ry * 0.6, 0, 0, TAU); g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(40,80,40,.06)'; g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.ellipse(x + (i - 1) * rx * 0.24, y + ry * 0.16, rx * 0.1, ry * 0.24, 0.2, PI * 0.12, PI * 0.88);
      g.stroke();
    }
    g.restore();
  }

  /* ---------------- 장면 데이터 (물가·야영지) ---------------- */
  function makeSceneData(theme) {
    const f = field();
    const rng = mulberry32(Math.round(W) * 31 + theme.length * 977 + Math.round(H));
    const spots = [[0.30, 0.11, 50, 20], [0.58, 0.90, 56, 22], [0.12, 0.72, 38, 15], [0.82, 0.06, 30, 12]];
    const puddles = spots.map(function (s) {
      return { x: f.x0 + (f.x1 - f.x0) * s[0], y: f.y0 + (f.y1 - f.y0) * s[1], rx: s[2], ry: s[3] };
    }).filter(function (p) { return !nearRoad(p.x, p.y, 46); });
    const midY = f.y0 + (f.y1 - f.y0) * 0.5;
    const camp = {
      fire: { x: f.x0 + 34, y: midY },
      tents: [
        { x: f.x0 + 20, y: f.y0 + 30, s: 1 },
        { x: f.x0 + 24, y: f.y1 - 26, s: -1 }
      ],
      banners: [
        { x: f.x0 + 6, y: f.y0 + 66, p: 0.1, c: '#d6413a' },
        { x: f.x0 + 6, y: f.y1 - 58, p: 2.1, c: '#3f7fd0' },
        { x: f.x0 + 56, y: f.y0 + 12, p: 4.2, c: '#ffd166' }
      ],
      seed: Math.floor(rng() * 99999)
    };
    return { puddles: puddles, camp: camp, theme: theme };
  }

  /* 천막 (배경 캐시에 1회) */
  function paintTent(g, x, y, s, pal) {
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(20,26,16,.28)';
    g.beginPath(); g.ellipse(4, 8, 20, 6, 0, 0, TAU); g.fill();
    // 천막 본체 (삼각 지붕 + 입구)
    g.fillStyle = '#e8dcc0';
    g.beginPath(); g.moveTo(-17, 7); g.lineTo(0, -17); g.lineTo(17, 7); g.closePath(); g.fill();
    g.fillStyle = '#cbb894';
    g.beginPath(); g.moveTo(0, -17); g.lineTo(17, 7); g.lineTo(2, 7); g.closePath(); g.fill();
    g.fillStyle = '#8a3a30';
    g.beginPath(); g.moveTo(-6, 7); g.lineTo(0, -10); g.lineTo(6, 7); g.closePath(); g.fill();
    g.fillStyle = 'rgba(20,16,14,.55)';
    g.beginPath(); g.moveTo(-4, 7); g.lineTo(0, -3); g.lineTo(4, 7); g.closePath(); g.fill();
    // 지붕 무늬
    g.strokeStyle = 'rgba(120,96,64,.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, -17); g.lineTo(0, 7); g.stroke();
    g.strokeStyle = 'rgba(90,70,44,.35)';
    g.beginPath(); g.moveTo(-12, 1); g.lineTo(-4, 1); g.moveTo(5, 1); g.lineTo(12, 1); g.stroke();
    // 깃대
    g.strokeStyle = '#5a4326'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-16, 6); g.lineTo(-16, -21); g.stroke();
    g.fillStyle = s > 0 ? '#d6413a' : '#3f7fd0';
    g.beginPath(); g.moveTo(-16, -21); g.quadraticCurveTo(-8, -19, -3, -15); g.quadraticCurveTo(-9, -14, -16, -10); g.closePath(); g.fill();
    g.restore();
  }

  function paintCampBase(g, scene, pal) {
    const c = scene.camp;
    // 눌린 흙 바닥
    g.save();
    g.fillStyle = 'rgba(96,80,52,.28)';
    g.beginPath(); g.ellipse(c.fire.x + 2, c.fire.y + 4, 52, 26, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(120,100,64,.20)';
    g.beginPath(); g.ellipse(c.fire.x - 4, c.fire.y, 42, 20, 0, 0, TAU); g.fill();
    // 화덕 돌
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const x = c.fire.x + Math.cos(a) * 13, y = c.fire.y + Math.sin(a) * 8;
      g.fillStyle = i % 2 ? '#8f918c' : '#767872';
      g.beginPath(); g.ellipse(x, y, 3.2, 2.4, a, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,240,.25)';
      g.beginPath(); g.ellipse(x - 0.6, y - 0.8, 1.4, 0.9, a, 0, TAU); g.fill();
    }
    // 장작
    g.strokeStyle = '#5a3c22'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(c.fire.x - 8, c.fire.y + 2); g.lineTo(c.fire.x + 7, c.fire.y - 3); g.stroke();
    g.strokeStyle = '#7a5530'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(c.fire.x - 6, c.fire.y - 4); g.lineTo(c.fire.x + 8, c.fire.y + 3); g.stroke();
    // 천막 2동 + 깃대
    c.tents.forEach(function (t) { paintTent(g, t.x, t.y, t.s, pal); });
    // 깃발대
    c.banners.forEach(function (b) {
      g.strokeStyle = '#5a4326'; g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(b.x, b.y + 10); g.lineTo(b.x, b.y - 20); g.stroke();
      g.fillStyle = 'rgba(12,20,14,.22)';
      g.beginPath(); g.ellipse(b.x + 2, b.y + 11, 4, 1.8, 0, 0, TAU); g.fill();
    });
    // 보급 상자
    g.fillStyle = '#8a6034';
    g.beginPath(); g.roundRect ? g.roundRect(c.fire.x + 18, c.fire.y + 12, 13, 9, 2) : g.rect(c.fire.x + 18, c.fire.y + 12, 13, 9); g.fill();
    g.strokeStyle = 'rgba(50,32,16,.7)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(c.fire.x + 18, c.fire.y + 17); g.lineTo(c.fire.x + 31, c.fire.y + 17); g.stroke();
    g.restore();
  }

  function paintScene(g, theme, scene) {
    const pal = PAL[theme] || PAL.meadow;
    const f = field();
    /* v11 — 화면 폭이 아니라 '전장 폭'까지 배경을 그린다. 카메라가 좌우로 움직여도 배경이 이어진다.
       장식 밀도는 넓어진 만큼(DN) 늘려 줌아웃했을 때 성기지 않게 한다. */
    const BW = WORLD.w;
    const DN = Math.max(1, BW / W);
    const rng = mulberry32(theme.length * 977 + Math.round(BW) + Math.round(H) * 7);
    scene = scene || makeSceneData(theme);

    // 1) 바닥 — 다층 그라데이션
    const gg = g.createLinearGradient(0, 0, 0, H);
    gg.addColorStop(0, pal.ground[0]);
    gg.addColorStop(0.48, pal.ground[1]);
    gg.addColorStop(1, pal.ground[2]);
    g.fillStyle = gg; g.fillRect(0, 0, BW, H);
    // 가로 광원
    const hg = g.createLinearGradient(0, 0, BW * 0.9, H);
    hg.addColorStop(0, 'rgba(255,255,220,.16)');
    hg.addColorStop(0.45, 'rgba(255,255,220,.04)');
    hg.addColorStop(1, 'rgba(255,255,220,0)');
    g.fillStyle = hg; g.fillRect(0, 0, BW, H);

    // 2) 얼룩 · 빛/그늘 덩어리
    for (let i = 0; i < 120 * DN; i++) {
      const x = rng() * BW, y = rng() * H, r = 10 + rng() * 46;
      g.fillStyle = pal.mottle;
      g.beginPath(); g.ellipse(x, y, r, r * (0.4 + rng() * 0.6), rng() * PI, 0, TAU); g.fill();
    }
    for (let i = 0; i < 12 * DN; i++) {
      const x = rng() * BW, y = rng() * H;
      const rad = g.createRadialGradient(x, y, 0, x, y, 90 + rng() * 120);
      rad.addColorStop(0, pal.shade);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rad; g.beginPath(); g.arc(x, y, 110 + rng() * 100, 0, TAU); g.fill();
    }
    // 잔풀 텍스처 (지면 결)
    g.globalAlpha = 0.5;
    for (let i = 0; i < 420 * DN; i++) {
      const x = rng() * BW, y = rng() * H;
      g.strokeStyle = pal.tuft; g.lineWidth = 0.9;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1, y - 2.4 - rng() * 2); g.stroke();
    }
    g.globalAlpha = 1;

    // 3) 흙길 3갈래 (그림자 → 외곽 → 본길 → 중심 → 바퀴자국)
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    ROUTES.forEach(function (r) {
      const pts = routePts(r);
      g.strokeStyle = 'rgba(30,34,24,.20)'; g.lineWidth = 46;
      smoothPath(g, pts); g.stroke();
      g.strokeStyle = pal.roadEdge; g.lineWidth = 40;
      smoothPath(g, pts); g.stroke();
      g.strokeStyle = pal.road; g.lineWidth = 33;
      smoothPath(g, pts); g.stroke();
      g.strokeStyle = pal.roadIn; g.lineWidth = 19;
      smoothPath(g, pts); g.stroke();
      // 풀 자국 (가장자리)
      for (let i = 0; i < 46; i++) {
        const t = rng();
        const p = routeAt(r, t);
        const side = rng() > 0.5 ? 1 : -1;
        const off = side * (17 + rng() * 4);
        g.strokeStyle = pal.tuft; g.lineWidth = 1;
        g.beginPath(); g.moveTo(p.x, p.y + off); g.lineTo(p.x - 1.6, p.y + off - 4); g.stroke();
      }
      // 수레바퀴 자국 + 중앙 흙결
      g.strokeStyle = pal.rut; g.lineWidth = 1.5;
      [-4.5, 4.5].forEach(function (off) {
        g.beginPath();
        const p0 = pts[0];
        g.moveTo(p0.x, p0.y + off);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
          g.quadraticCurveTo(pts[i].x, pts[i].y + off, mx, my + off);
        }
        g.stroke();
      });
      g.strokeStyle = 'rgba(255,246,214,.18)'; g.lineWidth = 1.2;
      g.beginPath();
      const p0 = pts[0]; g.moveTo(p0.x, p0.y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
        g.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      g.stroke();
    });
    // 고대 유적 돌길 (가운데 길 중앙부)
    stonePath(g, ROUTES[1], 0.50, 0.68, pal, rng);
    stonePath(g, ROUTES[0], 0.63, 0.70, pal, rng);
    // 길가 자갈
    for (let i = 0; i < 150 * DN; i++) {
      const r = ROUTES[Math.floor(rng() * ROUTES.length)];
      const p = routeAt(r, rng());
      const a = rng() * TAU, rr2 = 14 + rng() * 11;
      const x = p.x + Math.cos(a) * rr2, y = p.y + Math.sin(a) * rr2 * 0.9;
      g.fillStyle = rng() > 0.5 ? 'rgba(240,232,206,.26)' : 'rgba(112,96,68,.26)';
      g.beginPath(); g.ellipse(x, y, 1.1 + rng() * 2.0, 0.9 + rng() * 1.5, rng() * PI, 0, TAU); g.fill();
    }
    g.restore();

    // 4) 물가
    scene.puddles.forEach(function (p) { pond(g, p.x, p.y, p.rx, p.ry, pal, rng); });

    // 5) 풀 포기 / 꽃 군락
    const tuftN = (theme === 'rock' || theme === 'volcano' ? 150 : 340) * DN;
    for (let i = 0; i < tuftN; i++) {
      const x = f.x0 + rng() * (BW - f.x0), y = rng() * H;
      if (nearRoad(x, y, 22)) continue;
      if (x < f.x0 + 74 && Math.abs(y - H / 2) < 44) continue;   // 야영지 화덕 자리
      const s = 0.7 + rng() * 1.0;
      g.strokeStyle = pal.tuft; g.lineWidth = 1.15;
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x - 2.8 * s, y - 4.6 * s);
      g.moveTo(x, y); g.lineTo(x + 0.6 * s, y - 6 * s);
      g.moveTo(x, y); g.lineTo(x + 3 * s, y - 3.6 * s);
      g.stroke();
    }
    if (theme !== 'rock' && theme !== 'volcano') {
      for (let i = 0; i < 26 * DN; i++) {
        // 꽃 군락 (한 자리에 5~10송이)
        const cx = f.x0 + rng() * (BW - f.x0), cy = rng() * H;
        if (nearRoad(cx, cy, 26)) continue;
        const n = 4 + Math.floor(rng() * 6);
        for (let k = 0; k < n; k++) {
          const x = cx + (rng() - 0.5) * 22, y = cy + (rng() - 0.5) * 12;
          const col = pal.flower[Math.floor(rng() * pal.flower.length)];
          g.fillStyle = col;
          for (let j = 0; j < 4; j++) {
            const a = (j / 4) * TAU;
            g.beginPath(); g.arc(x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.4, 1.15, 0, TAU); g.fill();
          }
          g.fillStyle = '#ffd166';
          g.beginPath(); g.arc(x, y, 0.9, 0, TAU); g.fill();
        }
      }
    }

    // 6) 바위 · 돌무더기 · 목책 · 통나무 · 버섯
    for (let i = 0; i < (theme === 'rock' ? 34 : 18) * DN; i++) {
      const x = f.x0 + 18 + rng() * (BW - f.x0 - 40), y = 14 + rng() * (H - 28);
      if (nearRoad(x, y, 30)) continue;
      if (x < f.x0 + 80 && Math.abs(y - H / 2) < 50) continue;
      rockTop(g, x, y, 4.5 + rng() * 7.5, pal, rng);
    }
    for (let i = 0; i < (theme === 'rock' ? 10 : 6) * DN; i++) {
      const x = f.x0 + 24 + rng() * (BW - f.x0 - 60), y = 16 + rng() * (H - 32);
      if (nearRoad(x, y, 38) || x < f.x0 + 80) continue;
      stonePile(g, x, y, pal, rng);
    }
    for (let i = 0; i < 3; i++) {
      const t = i === 0 ? 0.20 : i === 1 ? 0.58 : 0.86;
      const p = routeAt(ROUTES[i % 3], t);
      const x = p.x + (rng() - 0.5) * 40, y = p.y + (i === 1 ? -38 : 34);
      if (nearRoad(x, y, 26)) continue;
      brokenFence(g, x, y, (rng() - 0.5) * 0.5, 46 + rng() * 18, pal, rng);
    }
    if (theme === 'forest' || theme === 'night' || theme === 'meadow') {
      for (let i = 0; i < 2 * DN; i++) {
        const x = f.x0 + 70 + rng() * (BW - f.x0 - 100), y = 24 + rng() * (H - 48);
        if (nearRoad(x, y, 32) || x < f.x0 + 90) continue;
        fallenLog(g, x, y, rng() * 0.6 - 0.3, 34 + rng() * 22, pal);
      }
    }
    if (theme === 'forest' || theme === 'night') {
      for (let i = 0; i < 10 * DN; i++) {
        const x = f.x0 + 30 + rng() * (BW - f.x0 - 60), y = 18 + rng() * (H - 36);
        if (nearRoad(x, y, 26) || x < f.x0 + 84) continue;
        g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(x, y - 2, 3.2, 2.2, 0, PI, TAU); g.fill();
        g.fillStyle = '#c85a4a'; g.beginPath(); g.ellipse(x, y - 3.4, 3.4, 2.2, 0, 0, PI); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1, y - 4, 0.8, 0, TAU); g.fill();
      }
    }
    if (theme === 'rock') {
      for (let i = 0; i < 8 * DN; i++) {
        const x = f.x0 + 40 + rng() * (BW - f.x0 - 90), y = 20 + rng() * (H - 40);
        if (nearRoad(x, y, 32)) continue;
        const cg = g.createRadialGradient(x, y, 1, x, y, 16);
        cg.addColorStop(0, 'rgba(180,245,255,.9)');
        cg.addColorStop(1, 'rgba(90,200,255,0)');
        g.fillStyle = cg; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill();
        g.fillStyle = '#bfeaff';
        g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 4, y); g.lineTo(x, y + 8); g.lineTo(x - 4, y); g.closePath(); g.fill();
      }
    }
    if (theme === 'volcano') {
      for (let i = 0; i < 10 * DN; i++) {
        const x = f.x0 + 30 + rng() * (BW - f.x0 - 70), y = 16 + rng() * (H - 34);
        if (nearRoad(x, y, 28)) continue;
        g.save();
        g.strokeStyle = 'rgba(255,130,50,.85)'; g.lineWidth = 2 + rng() * 2; g.lineCap = 'round';
        g.shadowColor = '#ff7a2e'; g.shadowBlur = 10;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 10 + rng() * 16, y + rng() * 10 - 5);
        g.lineTo(x + 24 + rng() * 14, y + rng() * 14 - 7);
        g.stroke();
        g.restore();
      }
    }

    // 7) 언덕
    const hills = theme === 'forest' ? [[0.30, 0.07, 110, 30], [0.79, 0.93, 124, 34]] :
      theme === 'rock' ? [[0.25, 0.09, 96, 30], [0.70, 0.88, 110, 30]] :
        theme === 'volcano' ? [[0.36, 0.93, 120, 28], [0.80, 0.08, 84, 24]] :
          theme === 'night' ? [[0.27, 0.08, 104, 29], [0.74, 0.92, 112, 32]] :
            [[0.19, 0.08, 112, 32], [0.63, 0.94, 128, 36], [0.88, 0.62, 92, 27]];
    hills.forEach(function (h) {
      const hx = f.x0 + (f.x1 - f.x0) * h[0], hy = f.y0 + (f.y1 - f.y0) * h[1];
      if (nearRoad(hx, hy, 40)) return;
      hillTop(g, hx, hy, h[2], h[3], pal);
    });

    // 8) 나무숲 (y 정렬)
    const treeN = Math.round((theme === 'forest' ? 44 : theme === 'night' ? 38 : theme === 'meadow' ? 20 : theme === 'rock' ? 15 : 8) * DN);
    const trees = [];
    for (let i = 0; i < treeN * 3; i++) {
      const x = f.x0 + 14 + rng() * (BW - f.x0 - 34), y = 10 + rng() * (H - 20);
      if (nearRoad(x, y, 38)) continue;
      if (x < f.x0 + 96) continue;
      if (Math.abs(y - H / 2) < 34 && x < f.x0 + 200) continue;
      trees.push({ x: x, y: y, r: 9 + rng() * 9, kind: (theme === 'forest' || theme === 'rock') && rng() > 0.5 ? 'pine' : 'round' });
      if (trees.length >= treeN) break;
    }
    trees.sort(function (a, b) { return a.y - b.y; });
    trees.forEach(function (t) { treeTop(g, t.x, t.y, t.r, pal, t.kind, rng); });

    // 9) 관목
    for (let i = 0; i < (theme === 'meadow' ? 20 : 15) * DN; i++) {
      const x = f.x0 + 24 + rng() * (BW - f.x0 - 40), y = 16 + rng() * (H - 32);
      if (nearRoad(x, y, 30) || x < f.x0 + 88) continue;
      bushTop(g, x, y, 4.5 + rng() * 5, pal, rng);
    }

    // 10) 아군 마지노선 + 야영지
    paintAllyLine(g, pal, theme);
    paintCampBase(g, scene, pal);

    // 11) 채광 · 비네트
    if (theme === 'night') {
      for (let m = 0; m < DN; m++) {
        const mx = BW * (m + 0.72) / DN;
        const mg = g.createRadialGradient(mx, H * 0.18, 6, mx, H * 0.18, 210);
        mg.addColorStop(0, 'rgba(180,220,255,.20)');
        mg.addColorStop(1, 'rgba(180,220,255,0)');
        g.fillStyle = mg; g.beginPath(); g.arc(mx, H * 0.18, 210, 0, TAU); g.fill();
      }
    } else if (theme === 'volcano') {
      for (let m = 0; m < DN; m++) {
        const vx = BW * (m + 0.55) / DN;
        const vg = g.createRadialGradient(vx, H * 1.03, 10, vx, H * 1.03, 300);
        vg.addColorStop(0, 'rgba(255,110,40,.24)');
        vg.addColorStop(1, 'rgba(255,110,40,0)');
        g.fillStyle = vg; g.beginPath(); g.arc(vx, H * 1.03, 300, 0, TAU); g.fill();
      }
    } else {
      // 사선 빛줄기
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4 * DN; i++) {
        const lx = BW * ((i % (4 * DN)) / (4 * DN)) + (i * 13) % 60;
        const lg2 = g.createLinearGradient(lx, 0, lx + 150, H);
        lg2.addColorStop(0, 'rgba(255,255,210,.09)');
        lg2.addColorStop(1, 'rgba(255,255,210,0)');
        g.fillStyle = lg2;
        g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx + 46, 0); g.lineTo(lx + 196, H); g.lineTo(lx + 150, H); g.closePath(); g.fill();
      }
      g.restore();
    }
    // 비네트는 화면이 아니라 전장 전체 기준(섹션별)으로 — 카메라가 움직여도 가장자리만 어둡다
    for (let m = 0; m < DN; m++) {
      const cx = BW * (m + 0.5) / DN;
      const vg2 = g.createRadialGradient(cx, H * 0.5, H * 0.42, cx, H * 0.5, H * 1.12);
      vg2.addColorStop(0, 'rgba(0,0,0,0)');
      vg2.addColorStop(1, 'rgba(6,10,18,.40)');
      g.fillStyle = vg2; g.fillRect(cx - BW / DN / 2, 0, BW / DN, H);
    }
  }

  /* v11 — 배경 캔버스는 '전장 폭 × (필드 높이 + 위아래 여백)'.
     줌아웃(0.6배)했을 때 화면에 검은 띠가 보이지 않도록 위아래로 WORLD.pad 만큼 더 그린다. */
  const BGDPR_MAX = 1.5;
  function buildBackground() {
    if (!canvas) return;
    worldSetup();
    const bd = Math.min(DPR, BGDPR_MAX);
    const P = WORLD.pad, TH = H + P * 2;
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.round(WORLD.w * bd);
    bgCanvas.height = Math.round(TH * bd);
    const g = bgCanvas.getContext('2d');
    g.setTransform(bd, 0, 0, bd, 0, 0);
    B.scene = makeSceneData(B.theme);
    const pal = PAL[B.theme] || PAL.meadow;

    // 여백까지 이어지는 바닥
    const base = g.createLinearGradient(0, 0, 0, TH);
    base.addColorStop(0, pal.ground[0]);
    base.addColorStop(P / TH, pal.ground[0]);
    base.addColorStop((P + H * 0.48) / TH, pal.ground[1]);
    base.addColorStop((P + H) / TH, pal.ground[2]);
    base.addColorStop(1, pal.ground[2]);
    g.fillStyle = base; g.fillRect(0, 0, WORLD.w, TH);

    g.save();
    g.translate(0, P);
    paintScene(g, B.theme, B.scene);
    g.restore();

    // 여백 구간 마감 — 흙·풀 텍스처로 이음매를 감추고 위/아래를 살짝 어둡게
    const rng = mulberry32(9109 + B.theme.length * 313);
    g.save();
    g.beginPath(); g.rect(0, 0, WORLD.w, P); g.rect(0, P + H, WORLD.w, P); g.clip();
    g.globalAlpha = 0.55;
    for (let i = 0; i < 320; i++) {
      const x = rng() * WORLD.w, y = rng() * TH, r = 10 + rng() * 44;
      g.fillStyle = pal.mottle;
      g.beginPath(); g.ellipse(x, y, r, r * (0.4 + rng() * 0.6), rng() * PI, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = pal.tuft; g.lineWidth = 1.1;
    for (let i = 0; i < 900; i++) {
      const x = rng() * WORLD.w, y = rng() * TH;
      if (y > P && y < P + H) continue;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1.4, y - 4); g.stroke();
    }
    // 여백에도 나무·관목을 이어 심어 필드 경계가 드러나지 않게
    for (let i = 0; i < 30; i++) {
      const top = i % 2 === 0;
      const x = rng() * WORLD.w;
      const y = top ? rng() * P * 0.82 : P + H + rng() * P * 0.82;
      if (x < 26) continue;
      if (rng() > 0.42) treeTop(g, x, y, 7 + rng() * 9, pal, rng() > 0.6 ? 'pine' : 'round', rng);
      else bushTop(g, x, y, 4 + rng() * 5, pal, rng);
    }
    // 전장 경계 밖은 어둡게 물러나며 마감 — 땅이 허옇게 남지 않는다
    const fadeT = g.createLinearGradient(0, 0, 0, P);
    fadeT.addColorStop(0, 'rgba(6,10,18,.68)'); fadeT.addColorStop(0.55, 'rgba(6,10,18,.42)'); fadeT.addColorStop(1, 'rgba(6,10,18,.14)');
    g.fillStyle = fadeT; g.fillRect(0, 0, WORLD.w, P);
    const fadeB = g.createLinearGradient(0, TH, 0, TH - P);
    fadeB.addColorStop(0, 'rgba(6,10,18,.68)'); fadeB.addColorStop(0.55, 'rgba(6,10,18,.42)'); fadeB.addColorStop(1, 'rgba(6,10,18,.14)');
    g.fillStyle = fadeB; g.fillRect(0, TH - P, WORLD.w, P);
    g.restore();
  }

  /* ============================================================
     전투 시작 · 편성 · 웨이브 · 입력
     ============================================================ */
  Battle.start = function (cfg) {
    const stage = GS.STAGES[cfg.stageNo - 1];
    const isBounty = !!cfg.isBounty;
    const st = GS.state;
    canvas = document.getElementById('battleCanvas');
    ctx = canvas.getContext('2d');

    let shieldPct = 0, scroll = cfg.scroll || 'none';
    if (cfg.tent && (st.items.tent || 0) > 0) { st.items.tent -= 1; shieldPct = 0.18; }
    if (scroll !== 'none' && (st.items[scroll] || 0) > 0) { st.items[scroll] -= 1; } else { scroll = 'none'; }
    GS.save();

    const waveData = isBounty ? Battle.buildBountyWaves(cfg.stageNo) : GS.buildWaves(stage);

    preloadArt();
    const formation = GS.FORMATIONS[cfg.formation || st.formation] ? (cfg.formation || st.formation) : 'ironwall';
    if (GS.FORMATIONS[formation]) GS.setFormation(formation);
    const mealId = cfg.meal && (st.meals[cfg.meal] || 0) > 0 ? cfg.meal : null;
    if (mealId) { st.meals[mealId] -= 1; GS.save(); }
    const buffs = GS.battleBuffs(mealId);
    const engrave = { goma: null, auden: null, sophie: null };
    Object.keys(st.engrave || {}).forEach(function (k) { engrave[k] = st.engrave[k]; });
    st.campDebuff = 0;
    B = {
      stageNo: cfg.stageNo, isBounty: isBounty, stage: stage,
      name: isBounty ? '일일 현상수배' : '스테이지 ' + stage.no + ' · ' + stage.name,
      theme: themeOf(cfg.stageNo, isBounty),
      formation: formation, buffs: buffs, engrave: engrave, meal: mealId,
      waveGroups: waveData.perWave, totalWaves: waveData.totalWaves, waveIndex: 0,
      allies: [], enemies: [], shots: [], rains: [], nums: [], fx: [],
      loot: { bone: 0, claw: 0, stone: 0 },
      time: 0, speed: 1, paused: false, auto: false,
      over: false, win: false, endT: 0, waveTimer: 0, betweenWaves: false,
      shake: 0, scroll: scroll, shieldPct: shieldPct, gomaDown: false, campDebuff: 0,
      cds: { 1: 2.5, 2: 6, 3: 4 }, pending: [], bubbleT: 3.4, lastHit: 0, lastEnemyDamage: 0,
      potions: st.items.potion || 0, kills: 0, spark: 0, flash: 0,
      cmd: { tx: null, ty: null }, joy: null, keys: {}, rally: { t: 0, cd: 0 },
      hint: 4.2, gatePulse: 0, autoT: 0, contactT: 0
    };
    st.settings.speed = st.settings.speed || 1;
    B.speed = st.settings.speed;

    document.getElementById('bossBar').hidden = true;
    hudEls();
    HUD.bossShown = null; HUD.bossW = -1; lastRallyTxt = '';
    for (let k = 1; k <= 3; k++) if (HUD.cd[k]) HUD.cd[k]._n = '';
    document.getElementById('potionLeft').textContent = B.potions;
    document.getElementById('btnSpeed').innerHTML = GS.ic('speed') + '<b>×' + B.speed + '</b>';
    document.getElementById('btnAuto').innerHTML = GS.ic('gear') + '<b>자동</b>';
    document.getElementById('btnAuto').classList.remove('on');
    document.getElementById('bhStage').textContent = B.name;
    setWaveLabel();
    UI.show('scr-battle', { noStack: false });
    resize();
    buildBackground();
    buildAllies();
    /* v11 — 카메라를 아군 전열(지휘관)에 맞추고 기본 줌으로 시작 */
    CAM.z = CAM.tz = Z_DEF; CAM.hold = 0; CAM_MODE = 'basic';
    CAM.x = B.goma ? B.goma.x + sz(70) : WORLD.w * 0.16;
    CAM.y = H / 2;
    clampCam();
    syncZoomHud();
    B.contactT = 0;
    if (scroll === 'scrollVolley') { scheduleVolley(0.8, 1.5); }
    if (scroll === 'scrollShield') { B.shieldBuff = 12; }
    if (scroll === 'scrollCharge') { B.chargeBuff = 12; }
    spawnWave(0);
    showMsg(isBounty ? '현상수배 시작!' : '웨이브 1!', 1.4);
    const jh = document.getElementById('joyHint');
    if (jh) {
      jh.classList.remove('off');
      setTimeout(function () { if (B) jh.classList.add('off'); }, 7000);
    }
    lastT = 0;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    bindInput();
    if (GS.Sound && GS.Sound.playBgm) GS.Sound.playBgm('battle');
  };

  Battle.buildBountyWaves = function (stageNo) {
    const def = GS.bountyToday().def;
    const no = def.stageNo;
    const groups = [];
    for (let w = 0; w < 2; w++) {
      const g = [];
      const n = 7 + w * 2;
      for (let i = 0; i < n; i++) g.push({ type: def.enemy, y: 0.12 + (i * 0.16) % 0.78, delay: i * 0.2 });
      groups.push(g);
    }
    const bossType = no <= 10 ? 'goblinBrute' : 'wolfWhite';
    groups.push([{ type: bossType, y: 0.5, delay: 0.2 }]);
    return { perWave: groups, totalWaves: 3 };
  };

  /* ---------------- 아군 편성 ---------------- */
  /* v11 — 부대 방진: 지휘관 뒤 3열 × 4행 사각 대열(12명).
     유닛이 작아진 만큼 간격을 좁혀 '빽빽한 대군'으로 보이게 한다. */
  const FORM12 = [
    [-12, -18.5], [-12, -6.2], [-12, 6.2], [-12, 18.5],
    [-26.5, -18.5], [-26.5, -6.2], [-26.5, 6.2], [-26.5, 18.5],
    [-41, -18.5], [-41, -6.2], [-41, 6.2], [-41, 18.5]
  ];
  const MINI_ALLY = 12, MINI_ENEMY = 6, MINI_WOLF = 4;
  function makeMinis(n, cls, side) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const f = FORM12[i % FORM12.length];
      out.push({
        ox: f[0] * SC(), oy: f[1] * SC(),
        sc: 0.9 + ((i * 7) % 5) * 0.04,
        ph: rnd(0, TAU), walkPh: rnd(0, TAU),
        runK: rnd(0.82, 1.2),              // 병사마다 다른 달리기 속도 — 기계 같이 안 움직이게
        sway: rnd(0.5, 1.4), swayPh: rnd(0, TAU),
        press: 0, col: i < 4 ? 0 : (i < 8 ? 1 : 2),
        atk: null, kind: 'sword', flash: 0, cls: cls, next: rnd(0.4, 2.4),
        side: side
      });
    }
    return out;
  }

  /* 진형별 10부대 배치 (탑뷰: 아군 마지노선 앞 3개 열) */
  function formationSlots(items) {
    const f = field();
    const top = f.y0 + 40, bot = f.y1 - 34;
    const span = bot - top;
    const X = function (k) { return X0 + XW * k; };
    const melee = [], mid = [], ranged = [], cav = [];
    items.forEach(function (it) {
      if (it.cls === 'cavalry') cav.push(it);
      else if (it.range >= 140) ranged.push(it);
      else if (it.range >= 60) mid.push(it);
      else melee.push(it);
    });
    melee.sort(function (a, b) { return (b.def || 0) - (a.def || 0); });
    // v11 — 아군 배치 구역은 전장 왼쪽 1/4 (넓은 들판 오른쪽에서 적군이 행군해 온다)
    const X0 = f.x0 + sz(80), XW = Math.min(WORLD.w * 0.46, sz(620));
    // 병사 12명이 지휘관 뒤로 40px까지 서므로, 가장 뒤 열도 화면 안에 들어오게 X를 잡는다
    const BACK = 48 * SC();
    const place = function (list, x, y0, y1) {
      const n = list.length;
      list.forEach(function (it, i) {
        it.x = x;
        it.y = n === 1 ? (y0 + y1) / 2 : y0 + (i / (n - 1)) * (y1 - y0);
        it.rear = x < X(0.2);
      });
    };
    // 지휘관(강고마)은 진형과 무관하게 아군 전열 중앙
    const goma = items.find(function (it) { return it.unit && it.unit.base === 'goma'; });
    const midY = (top + bot) / 2;
    if (goma) { goma.x = X(0.375); goma.y = midY; goma.rear = false; goma.front = true; }
    const others = melee.filter(function (it) { return it !== goma; });
    const form = B.formation;
    if (form === 'ironwall') {
      place(others.concat(cav), X(0.36), top, bot);
      place(mid, X(0.235), top + 30, bot - 30);
      place(ranged, X(0.155), top + 22, bot - 22);
    } else if (form === 'wing') {
      place(melee, X(0.28), top + span * 0.28, top + span * 0.72);
      const wings = cav.concat(ranged);
      wings.forEach(function (it, i) {
        const up = i % 2 === 0;
        const k = Math.floor(i / 2);
        it.x = X(0.38 - (k % 2) * 0.05);
        it.y = up ? top - 6 + k * 30 : bot + 6 - k * 30;
        it.rear = false;
        it.wing = true;
      });
      place(mid, X(0.17), top + 44, bot - 44);
    } else {
      const rest = others;
      if (goma) { goma.x = X(0.40); }
      rest.forEach(function (it, i) {
        const side = i % 2 === 0 ? -1 : 1;
        const rank = Math.floor(i / 2);
        it.x = X(0.32) - rank * 15;
        it.y = (top + bot) / 2 + side * (span * 0.13 + rank * 30);
        it.rear = false;
      });
      place(cav.concat(ranged).concat(mid), X(0.15), top + 16, bot - 16);
    }
    items.forEach(function (it) {
      it.x = clamp(it.x + rnd(-2, 2), f.x0 + BACK, X(0.46));
      it.y = clamp(it.y, top - 12, bot + 12);
    });
    // 코어 3인방 이름표가 겹치지 않게 — 어든은 지휘관 위, 소피는 아래 대열
    const auden = items.find(function (it) { return it.unit && it.unit.base === 'auden'; });
    if (auden && goma) {
      auden.x = X(0.325);
      auden.y = clamp(midY - sz(64), top, bot);
    }
    const sophie = items.find(function (it) { return it.unit && it.unit.base === 'sophie'; });
    if (sophie && goma) {
      sophie.y = clamp(midY + sz(68), top, bot);
    }
  }

  function buildAllies() {
    const items = [];
    GS.state.squad.forEach(function (uid, slot) {
      const u = uid ? GS.state.units[uid] : null;
      if (!u) return;
      const s = GS.statsOf(u);
      if (!s) return;
      items.push({ slot: slot, unit: u, s: s, cls: s.cls, range: s.range, def: s.def });
    });
    formationSlots(items);
    const buffs = B.buffs;
    items.forEach(function (it) {
      const s = it.s;
      const isFront = !it.rear;
      const eng = s.core ? (B.engrave[it.unit.base] || null) : null;
      const atk = Math.round(s.atk * buffs.atk * (isFront ? buffs.frontAtk : 1));
      const def = Math.round(s.def * buffs.def);
      const gkey = s.core ? (it.unit.base || 'goma') : it.cls;
      const gear = GEAR[gkey] || GEAR.infantry;
      const miniCls = s.core ? ({ goma: 'infantry', auden: 'shield', sophie: 'crossbow' })[it.unit.base] || 'infantry' : it.cls;
      const artPath = s.core ? (GS.CORE.find(function (c) { return c.id === it.unit.base; }) || {}).portrait : (GS.CLASSES[it.cls] || {}).img;
      const isPlayer = s.core && it.unit.base === 'goma';
      B.allies.push({
        side: 'ally', uid: it.unit.uid, unit: it.unit, stats: s, core: !!s.core,
        name: s.name, cls: it.cls, icon: s.icon, gear: gear, gearKey: gkey,
        portrait: s.portrait || s.img || null, artPath: artPath,
        hp: s.maxHp, maxHp: s.maxHp, shield: Math.round(s.maxHp * (B.shieldPct + buffs.shieldPct)),
        x: it.x, y: it.y, homeX: it.x, homeY: it.y, rear: !!it.rear, wing: !!it.wing, front: !!it.front,
        face: 1, range: s.range, atk: atk, def: def, aspd: s.aspd * buffs.aspd, spd: s.spd * buffs.spd * SPD_K * SC(), size: s.size,
        color: s.color, alive: true, atkTimer: rnd(0.2, 0.9),
        swing: 0, swingT: 0, swingDur: 0.5, swingKind: 'sword',
        walk: rnd(0, TAU), moving: false, hit: 0, flash: 0, death: 0,
        buffAtk: 1, buffSpd: 1, buffDef: 1, chargeBuff: 0,
        bubble: null, lunge: 0, miniCls: miniCls, engrave: eng,
        engraveFx: eng === 'goblinHorn' ? '화염일섬' : eng === 'wolfFang' ? '관통' : eng === 'golemCore' ? '쉴드' : eng === 'dragonTooth' ? '화염화살비' : null,
        hitCount: 0, stoneT: 8, player: isPlayer, bowPull: 0, atkCd: rnd(0.1, 0.5),
        minis: makeMinis(MINI_ALLY, it.cls, 'ally')
      });
    });
    B.goma = B.allies.find(function (a) { return a.player; }) || B.allies[0];
    if (B.goma) {
      B.goma.maxHp = B.goma.maxHp;
      B.goma.cmdSpd = 104 * SPD_K * SC() * (B.goma.stats.spdFactor || 1);
    }
  }

  /* v8b — body.force-landscape(90도 강제 회전) 중에는 getBoundingClientRect()가
     회전된 AABB를 줄어든다. 레이아웃 크기는 offsetWidth/Height로 읽는다. */
  function rotatedView() {
    return !!(document.body && document.body.classList.contains('force-landscape'));
  }
  function layoutBox() {
    if (rotatedView() && canvas && canvas.offsetWidth && canvas.offsetHeight) {
      return { w: canvas.offsetWidth, h: canvas.offsetHeight };
    }
    const r = canvas.getBoundingClientRect();
    return { w: r.width, h: r.height };
  }

  function resize() {
    if (!canvas) return;
    const r = layoutBox();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(300, r.w); H = Math.max(300, r.h);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    worldSetup();
    clampCam();
  }
  window.addEventListener('resize', function () {
    if (!B || !canvas) return;
    const r = layoutBox();
    W = Math.max(300, r.w); H = Math.max(300, r.h);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildBackground();
    clampCam();
    if (B.goma) { B.goma.x = clamp(B.goma.x, field().x0 + 4, field().x1); }
  });

  /* ---------------- 웨이브 ---------------- */
  function spawnWave(i) {
    B.waveIndex = i;
    B.betweenWaves = false;
    const group = B.waveGroups[i] || [];
    /* 첫 웨이브는 전장 오른쪽 1/3 지점에서 시작 — 넓어진 전장에서 대기 시간이 길어지지 않게.
       다음 웨이브부터는 먼 곳(전장 끝)에서 행군해 온다. */
    const st = i === 0 ? 0.42 : 0;
    B.spawnQueue = group.map(function (g) { return { g: g, t: (g.delay || 0) + 0.35, st: st }; });
    setWaveLabel();
    if (i > 0) showMsg('웨이브 ' + (i + 1) + '!', 1.2);
  }

  function setWaveLabel() {
    document.getElementById('bhWave').textContent = '웨이브 ' + Math.min(B.waveIndex + 1, B.totalWaves) + ' / ' + B.totalWaves;
  }

  function gearOfEnemy(type) { return GEAR[type] || GEAR.goblin; }

  function makeEnemy(type, yPct, startT) {
    const base = GS.ENEMIES[type];
    const sc = GS.enemyScale(B.stageNo);
    const hp = Math.round(base.hp * sc.hp);
    const isWolf = type === 'wolf' || type === 'wolfWhite';
    const n = base.boss ? 0 : (isWolf ? MINI_WOLF : MINI_ENEMY);
    const route = clamp(Math.floor(clamp(yPct, 0, 1) * 3), 0, 2);
    const st = clamp(startT || 0, 0, 0.75);
    const start = routeAt(ROUTES[route], st);
    const f = field();
    return {
      side: 'enemy', type: type, name: base.name, wolf: isWolf,
      hp: hp, maxHp: hp, atk: Math.round(base.atk * sc.atk), def: Math.round(base.def * sc.def),
      aspd: base.aspd, range: base.range, spd: base.spd * SPD_K * SC(),
      x: start.x + rnd(4, 40), y: clamp(start.y + rnd(-16, 16), f.y0 + 10, f.y1 - 6),
      route: ROUTES[route], wp: Math.max(1, Math.min(6, Math.floor(st * 6) + 1)), laneY: start.y,
      size: base.size, color: base.color, boss: !!base.boss, img: base.img,
      gear: gearOfEnemy(type),
      alive: true, atkTimer: rnd(0.5, 1.3), swing: 0, swingT: 0, swingDur: 0.55, swingKind: 'club',
      walk: rnd(0, TAU), moving: true, hit: 0, flash: 0, death: 0, face: -1,
      exp: base.exp, gold: base.gold, loot: base.loot || {},
      minis: base.boss ? [] : makeMinis(n, type, 'enemy'),
      entry: 0, bowPull: 0
    };
  }

  /* ---------------- 입력 (지휘관 조종) ---------------- */
  let inputBound = false;
  /* #app 기준 캔버스의 '회전 전' 레이아웃 원점 — offsetLeft/Top은 transform의 영향을 받지 않는다 */
  function layoutOrigin(el) {
    const app = document.getElementById('app');
    let x = 0, y = 0, n = el;
    while (n && n !== app) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y };
  }
  /* 캔버스 CSS 좌표(회전 역변환 포함) */
  function canvasXY(e) {
    if (rotatedView()) {
      /* #app = position:fixed 0,0 · transform-origin 0 0
         · rotate(90deg) translateY(-100%)
         ⇒ 화면(clientX, clientY) = (ah - y, x)
         ⇒ 캔버스(x, y) = (clientY - ox, ah - clientX - oy)   [ah = #app 레이아웃 높이] */
      const app = document.getElementById('app');
      const ah = app.offsetHeight;
      const o = layoutOrigin(canvas);
      const bw = Math.max(1, canvas.offsetWidth), bh = Math.max(1, canvas.offsetHeight);
      return { x: (e.clientY - o.y) * (W / bw), y: (ah - e.clientX - o.x) * (H / bh) };
    }
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }
  /* 전장 좌표 — 카메라·줌 반영 */
  function localXY(e) {
    const p = canvasXY(e);
    return toWorld(p.x, p.y);
  }

  /* ---------------- v11 줌 · 미니맵 ---------------- */
  function minimapRect() {
    const y = 42, h = 17;
    // 우측 줌 버튼 자리를 비워 둔다
    return { x: 10, y: y, w: Math.max(120, W - 20 - 38), h: h };
  }
  function syncZoomHud() {
    const bi = document.getElementById('btnZoomIn'), bo = document.getElementById('btnZoomOut');
    if (bi) { bi.classList.toggle('on', CAM.tz >= Z_MAX - 0.01); bi.disabled = CAM.tz >= Z_MAX - 0.01; }
    if (bo) { bo.classList.toggle('on', CAM.tz <= Z_MIN + 0.01); bo.disabled = CAM.tz <= Z_MIN + 0.01; }
    if (window.__ZOOMDBG) window.__ZOOMDBG.z = CAM.tz;
  }
  function setZoom(z, mode) {
    CAM.tz = clamp(z, Z_MIN, Z_MAX);
    CAM_MODE = mode || (CAM.tz <= Z_MIN + 0.01 ? 'far' : CAM.tz >= Z_MAX - 0.01 ? 'close' : 'basic');
    clampCam();
    syncZoomHud();
  }
  Battle.zoomIn = function () {
    const i = ZOOMS.findIndex(function (z) { return z > CAM.tz + 0.02; });
    setZoom(i < 0 ? Z_MAX : ZOOMS[i]);
    if (GS.Sound) GS.Sound.click();
    if (CAM.tz >= Z_MAX - 0.01) showMsg('근접 전투 시점', 0.8);
    else if (CAM.tz <= Z_MIN + 0.01) showMsg('전선 조망', 0.8);
  };
  Battle.zoomOut = function () {
    const list = ZOOMS.slice().reverse();
    const i = list.findIndex(function (z) { return z < CAM.tz - 0.02; });
    setZoom(i < 0 ? Z_MIN : list[i]);
    if (GS.Sound) GS.Sound.click();
    if (CAM.tz >= Z_MAX - 0.01) showMsg('근접 전투 시점', 0.8);
    else if (CAM.tz <= Z_MIN + 0.01) showMsg('전선 조망', 0.8);
  };
  Battle.setZoom = setZoom;
  Battle.camera = function () { return CAM; };
  function jumpCameraFromMinimap(sx) {
    const r = minimapRect();
    const wx = clamp((sx - r.x) / r.w, 0, 1) * WORLD.w;
    CAM.x = wx;
    const vw = viewW();
    CAM.x = vw >= WORLD.w ? WORLD.w / 2 : clamp(CAM.x, vw / 2, WORLD.w - vw / 2);
    CAM.hold = 2.4;
  }

  function bindInput() {
    if (inputBound || !canvas) return;
    inputBound = true;
    const ptrs = {};
    let ptrN = 0, pinch = null;
    const down = function (e) {
      if (!B || B.over || B.paused) return;
      const c = canvasXY(e);
      // 미니맵 탭 → 카메라 점프
      const mr = minimapRect();
      if (c.x >= mr.x - 6 && c.x <= mr.x + mr.w + 6 && c.y >= mr.y - 8 && c.y <= mr.y + mr.h + 8) {
        e.preventDefault();
        jumpCameraFromMinimap(c.x);
        return;
      }
      if (B.auto) return;
      e.preventDefault();
      const jh = document.getElementById('joyHint');
      if (jh) jh.classList.add('off');
      B.hint = 0;
      if (e.pointerId != null) { ptrs[e.pointerId] = { x: c.x, y: c.y }; ptrN++; }
      if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { } }
      if (ptrN >= 2) {
        // 두 손가락 — 핀치 줌. 조이스틱은 취소한다.
        B.joy = null;
        const ids = Object.keys(ptrs);
        const a = ptrs[ids[0]], b = ptrs[ids[1]];
        pinch = { d0: Math.max(12, Math.hypot(a.x - b.x, a.y - b.y)), z0: CAM.z };
        return;
      }
      const p = toWorld(c.x, c.y);
      B.joy = { id: e.pointerId, ox: p.x, oy: p.y, sx: c.x, sy: c.y, x: p.x, y: p.y, dx: 0, dy: 0, t0: performance.now(), moved: 0 };
    };
    const move = function (e) {
      if (!B) return;
      const c = canvasXY(e);
      if (e.pointerId != null && ptrs[e.pointerId]) { ptrs[e.pointerId].x = c.x; ptrs[e.pointerId].y = c.y; }
      if (pinch && ptrN >= 2) {
        e.preventDefault();
        const ids = Object.keys(ptrs);
        const a = ptrs[ids[0]], b = ptrs[ids[1]];
        const d = Math.max(12, Math.hypot(a.x - b.x, a.y - b.y));
        CAM.z = clamp(pinch.z0 * (d / pinch.d0), Z_MIN, Z_MAX);
        CAM.tz = CAM.z;
        clampCam(); syncZoomHud();
        return;
      }
      if (!B.joy || B.joy.id !== e.pointerId) return;
      e.preventDefault();
      const p = localXY(e);
      const j = B.joy;
      const dx = (p.x - j.ox) * CAM.z, dy = (p.y - j.oy) * CAM.z;
      const d = Math.sqrt(dx * dx + dy * dy);
      j.moved = Math.max(j.moved, d);
      const rad = 44;
      const k = d > rad ? rad / d : 1;
      j.x = j.ox + dx * k / CAM.z; j.y = j.oy + dy * k / CAM.z;
      j.dx = d > 6 ? dx / Math.max(d, rad) : 0;
      j.dy = d > 6 ? dy / Math.max(d, rad) : 0;
      j.sx = (j.x - CAM.x) * CAM.z + W / 2; j.sy = (j.y - CAM.y) * CAM.z + H / 2;
    };
    const up = function (e) {
      if (e && e.pointerId != null && ptrs[e.pointerId]) { delete ptrs[e.pointerId]; ptrN = Math.max(0, ptrN - 1); }
      if (pinch && ptrN < 2) pinch = null;
      if (!B || !B.joy || (e && B.joy.id !== e.pointerId)) return;
      const j = B.joy;
      const quick = performance.now() - j.t0 < 420;
      if (j.moved < 10 && quick) {
        // 탭 이동 — 목표 지점 링 표시
        const f = field();
        B.cmd.tx = clamp(j.ox, f.x0 + 8, f.x1 - 6);
        B.cmd.ty = clamp(j.oy, f.y0 + 12, f.y1 - 4);
        B.fx.push({ type: 'target', x: B.cmd.tx, y: B.cmd.ty, t: 0, life: .7, r: 18 });
        B.gatePulse = 0;
      }
      B.joy = null;
    };
    canvas.addEventListener('pointerdown', down, { passive: false });
    canvas.addEventListener('pointermove', move, { passive: false });
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', function (e) {
      if (!B) return;
      e.preventDefault();
      setZoom(CAM.z * (e.deltaY > 0 ? 0.9 : 1.1));
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (!B || B.over) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') B.keys.left = 1;
      else if (k === 'arrowright' || k === 'd') B.keys.right = 1;
      else if (k === 'arrowup' || k === 'w') B.keys.up = 1;
      else if (k === 'arrowdown' || k === 's') B.keys.down = 1;
      else if (k === ' ') { Battle.rally(); e.preventDefault(); }
      else if (k === '+' || k === '=') { Battle.zoomIn(); e.preventDefault(); }
      else if (k === '-') { Battle.zoomOut(); e.preventDefault(); }
      else if (k === 'q') { Battle.zoomOut(); }
      else if (k === 'e') { Battle.zoomIn(); }
      if (k.indexOf('arrow') === 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) {
      if (!B) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') B.keys.left = 0;
      else if (k === 'arrowright' || k === 'd') B.keys.right = 0;
      else if (k === 'arrowup' || k === 'w') B.keys.up = 0;
      else if (k === 'arrowdown' || k === 's') B.keys.down = 0;
    });
  }

  /* 집결 — 부대가 지휘관을 따라 길목으로 돌격 */
  Battle.rally = function () {
    if (!B || B.over || B.paused) return;
    if (!B.goma || !B.goma.alive) { UI.toast('지휘관이 쓰러졌습니다.'); return; }
    if (B.rally.cd > 0) { UI.toast('집결 재사용까지 ' + Math.ceil(B.rally.cd) + '초'); return; }
    B.rally.t = 7; B.rally.cd = 15;
    B.goma.bubble = { text: '나를 따르라!', t: 2 };
    B.allies.forEach(function (a) {
      if (a !== B.goma && a.alive && Math.random() < 0.55) a.bubble = { text: Math.random() < 0.5 ? '따라가라!' : '단장님 뒤로!', t: 1.4 };
    });
    B.fx.push({ type: 'ring', x: B.goma.x, y: B.goma.y, t: 0, life: .7, r: 60, color: '#ffd166', wide: 1 });
    for (let i = 0; i < 12; i++) B.fx.push({ type: 'dust', x: B.goma.x + rnd(-40, 40), y: B.goma.y + rnd(-30, 30), t: 0, life: .6, r: rnd(6, 14) });
    showMsg('나를 따르라!', 1.0);
    B.shake = Math.max(B.shake, 3);
    if (GS.Sound) GS.Sound.rally();
  };

  /* ---------------- 스킬 ---------------- */
  Battle.skill = function (n) {
    if (!B || B.over || B.paused) return;
    if (B.cds[n] > 0) { UI.toast('아직 쿨타임입니다.'); return; }
    const sk = GS.SKILLS[n - 1];
    const anyEnemy = B.enemies.some(function (e) { return e.alive; });
    if (!anyEnemy && !(B.spawnQueue && B.spawnQueue.length)) { UI.toast('아직 적이 없습니다.'); return; }
    B.cds[n] = sk.cd;
    if (GS.Sound) GS.Sound.skill(n);
    if (n === 1) {
      const targets = B.enemies.filter(function (e) { return e.alive; });
      if (!targets.length) return;
      targets.sort(function (a, b) { return b.hp - a.hp; });
      const t = targets[0];
      const g = B.goma;
      if (g && g.alive) {
        const ang = Math.atan2(t.y - g.y, t.x - g.x);
        g.face = t.x >= g.x ? 1 : -1;
        g.atkDash = { x0: g.x, y0: g.y, x1: t.x - Math.cos(ang) * 34, y1: t.y - Math.sin(ang) * 34, t: 0, dur: 0.26 };
        g.swing = 0.001; g.swingT = 0.6; g.swingDur = 0.6; g.swingKind = 'greatsword';
        for (let i = 0; i < 6; i++) {
          B.fx.push({ type: 'ghost', x: g.x - Math.cos(ang) * i * 10, y: g.y - Math.sin(ang) * i * 10, t: 0, life: 0.3 + i * 0.03, art: g.artPath, hpx: heroHpx(g), i: i });
        }
        B.fx.push({ type: 'line', x0: g.x, y0: g.y - 20, x1: t.x, y1: t.y - 20, t: 0, life: 0.35, color: '#fff6c0', w: 9 });
        B.pending.push({
          t: 0.22, fn: function () {
            if (!t.alive) return;
            damage(t, g.atk * 5, true, '#ffe36e', g);
            B.enemies.forEach(function (e) {
              if (e !== t && e.alive && dist(e, t) < 82) damage(e, g.atk * 2.1, false, '#ffd166', g);
            });
            slashArc(t.x, t.y - 16, 52, 1.0, '#fff3b0');
            slashArc(t.x, t.y - 16, 38, -0.8, '#ffd166');
            if (B.engrave && B.engrave.goma === 'goblinHorn') {
              B.fx.push({ type: 'boom', x: t.x, y: t.y - 16, t: 0, life: .5, r: 66, color: '#ff8a3c' });
              B.enemies.forEach(function (e) { if (e.alive && e !== t && dist(e, t) < 78) damage(e, g.atk * 0.8, false, '#ffb26b', g); });
              for (let i = 0; i < 12; i++) spark(t.x + rnd(-30, 30), t.y - 16 + rnd(-22, 22), '#ffc76b');
            }
            for (let i = 0; i < 16; i++) spark(t.x + rnd(-26, 26), t.y - 16 + rnd(-22, 22));
            B.shake = Math.max(B.shake, 15);
            B.flash = 0.22;
          }
        });
        g.bubble = { text: '머리! 손목! 허리!', t: 1.8 };
        showCutin('assets/cutins/sk1_goma.webp', '검도 머리치기 일섬', '머리! 손목! 허리!', { tag: '강고마', kind: 'blue' });
      }
    } else if (n === 2) {
      B.allies.forEach(function (a) {
        if (a.alive) { a.buffAtk = Math.max(a.buffAtk, 1.3); a.buffSpd = Math.max(a.buffSpd, 1.45); a.chargeBuff = 10; }
      });
      B.chargeBuff = 10;
      B.allies.forEach(function (a) { if (a.alive) a.bubble = { text: '돌격!!', t: 1.1 }; });
      if (B.goma) B.goma.bubble = { text: '전군 돌격! 따라와!', t: 1.8 };
      for (let i = 0; i < 18; i++) B.fx.push({ type: 'dust', x: rnd(W * .1, W * .85), y: rnd(field().y0 + 30, H - 20), t: 0, life: .7, r: rnd(8, 20) });
      B.shake = Math.max(B.shake, 5);
      showCutin('assets/cutins/sk2_auden.webp', '전군 돌격', '어든: "방패벽! 따라와!"', { tag: '어든', kind: 'gold' });
    } else if (n === 3) {
      scheduleVolley(0, 1.2);
      scheduleVolley(0.34, 1.2);
      scheduleVolley(0.68, 1.2);
      B.pending.push({ t: 0.1, fn: function () { if (B) arrowRain(30); } });
      if (B.goma) B.goma.bubble = { text: '일제 사격! 쏴라!', t: 1.8 };
      showCutin('assets/cutins/sk3_sophie.webp', '일제 사격', '소피: "바람 왼쪽 2도. 쏴!"', { tag: '소피', kind: 'green' });
    }
  };

  function scheduleVolley(delay, mult) {
    B.pending.push({
      t: delay, fn: function () {
        if (!B) return;
        const ranged = B.allies.filter(function (a) { return a.alive && (a.range >= 100); });
        const targets = B.enemies.filter(function (e) { return e.alive; });
        if (!targets.length) return;
        const shooters = ranged.length ? ranged : B.allies.filter(function (a) { return a.alive; });
        shooters.forEach(function (sh, i) {
          const t = targets[Math.floor(Math.random() * targets.length)];
          const fireShot = sh.engrave === 'dragonTooth';
          const dmg = Math.max(12, (sh.atk || 20) * 1.15 * (mult || 1) * (fireShot ? 1.5 : 1));
          sh.face = t.x >= sh.x ? 1 : -1;
          squadStrike(sh, t, 'bow', 0.55);
          sh.bowPull = 1;
          B.pending.push({
            t: 0.14 + i * 0.03, fn: function () {
              if (!B || !sh.alive) return;
              launchArrow(sh, t, {
                dmg: dmg, color: fireShot ? '#ffc46b' : '#ffe8a3', arc: 26,
                pierce: sh.engrave === 'wolfFang', fire: fireShot, speed: 520
              });
            }
          });
        });
      }
    });
  }

  /* 화살비 — 하늘에서 수십 발이 꽂힌다 */
  function arrowRain(n) {
    const enemies = B.enemies.filter(function (e) { return e.alive; });
    if (!enemies.length) return;
    for (let i = 0; i < n; i++) {
      const e = enemies[i % enemies.length];
      const tx = clamp(e.x + rnd(-34, 34), field().x0 + 6, field().x1);
      const ty = clamp(e.y + rnd(-22, 22), field().y0 + 6, field().y1);
      B.shots.push({
        type: 'rain', x: tx + rnd(-30, 30), y: ty - 320, x0: tx + rnd(-30, 30), y0: ty - 320,
        tx: tx, ty: ty, t: -0.05 - i * 0.045, dur: 0.52, dmg: Math.max(10, (B.goma ? B.goma.atk : 30) * 0.8),
        side: 'ally', color: '#fff0b0', arc: 0, trail: [], sky: true
      });
    }
  }

  Battle.speedToggle = function () {
    if (!B) return;
    B.speed = B.speed === 1 ? 2 : 1;
    GS.state.settings.speed = B.speed; GS.save();
    document.getElementById('btnSpeed').innerHTML = GS.ic('speed') + '<b>×' + B.speed + '</b>';
    if (GS.Sound) GS.Sound.click();
  };
  Battle.autoToggle = function () {
    if (!B) return;
    B.auto = !B.auto;
    GS.state.settings.auto = B.auto; GS.save();
    document.getElementById('btnAuto').innerHTML = GS.ic('gear') + '<b>' + (B.auto ? '자동 ON' : '자동') + '</b>';
    document.getElementById('btnAuto').classList.toggle('on', B.auto);
    if (GS.Sound) GS.Sound.click();
    if (B.auto) { B.cmd.tx = null; B.cmd.ty = null; B.joy = null; showMsg('자동 조종', 0.9); }
    else showMsg('직접 조종 — 드래그 / 탭', 1.1);
  };
  Battle.pause = function (on) {
    if (!B || B.over) return;
    B.paused = on == null ? !B.paused : on;
    document.getElementById('btnPause').innerHTML = GS.ic(B.paused ? 'play' : 'pause');
    if (GS.Sound) GS.Sound.click();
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
        B.fx.push({ type: 'heal', x: a.x, y: a.y, t: 0, life: .8, r: 17 });
      }
    });
    document.getElementById('potionLeft').textContent = B.potions;
    showMsg('회복 물약!', 0.9);
    if (GS.Sound) GS.Sound.heal();
    UI.renderTop();
  };

  /* ---------------- 이펙트 ---------------- */
  function spark(x, y, color) {
    if (!B || B.fx.length > 130) return;
    B.fx.push({
      type: 'spark', x: x, y: y, t: 0, life: rnd(0.2, 0.36),
      vx: rnd(-90, 90), vy: rnd(-110, 30), color: color || '#fff2b0', w: rnd(1.6, 3)
    });
  }
  function slashArc(x, y, r, dir, color) {
    B.fx.push({ type: 'slash', x: x, y: y, r: r, t: 0, life: 0.34, color: color || '#fff', rot: dir * 0.5, dir: dir });
  }

  /* 화살 발사 — 시위를 놓는 순간 */
  function launchArrow(a, t, o) {
    o = o || {};
    const sx = a.x + a.face * 9, sy = a.y - (a.core ? 26 : 18);
    const dur = o.dur || (dist({ x: sx, y: sy }, t) / (o.speed || 560));
    B.shots.push({
      type: 'arrow', x: sx, y: sy, x0: sx, y0: sy, tx: t.x + rnd(-4, 4), ty: t.y - 12,
      t: 0, dur: clamp(dur, 0.16, 0.5), target: t, dmg: o.dmg,
      aoe: 0, side: 'ally', color: o.color || '#ffe8a3', arc: o.arc == null ? 20 : o.arc,
      pierce: !!o.pierce, fire: !!o.fire, trail: [], from: a, glow: !!o.glow
    });
    a.bowRelease = 0.18;
    B.fx.push({ type: 'release', x: sx, y: sy, t: 0, life: .18, ang: Math.atan2(t.y - 12 - sy, t.x - sx), color: o.color || '#ffe8a3' });
    if (GS.Sound) GS.Sound.bow(panOf(a.x));
  }

  /* 무기별 타격 이펙트 — 궤적·충격파·마법진 (v10 확장) */
  function weaponFx(a, kind, tx, ty) {
    if (GS.Sound) GS.Sound.slash(panOf(a.x || 0));
    const dir = (tx == null ? 1 : Math.sign(tx - a.x) || 1);
    const px = a.x + dir * 12;
    const py = a.y - (a.core ? 26 : 18);
    const rot = dir > 0 ? 0 : PI;
    const FXFULL = QUALITY >= 1;   // 대군전(저부하)에서는 장식용 웨이브를 줄인다
    if (kind === 'mace' || kind === 'club' || kind === 'clubBig' || kind === 'hammer') {
      B.fx.push({ type: 'shock', x: px + dir * 10, y: a.y, t: 0, life: .46, r: 22, color: '#ffe0a0' });
      if (FXFULL) B.fx.push({ type: 'wave', x: px + dir * 16, y: py + 7, t: 0, life: .3, r: kind === 'clubBig' ? 27 : 20, w: 5.2, color: '#ffe6a8', rot: rot });
      for (let i = 0; i < 5; i++) spark(px + dir * 14 + rnd(-6, 6), a.y - 6 + rnd(-8, 8), '#ffe9b0');
    } else if (kind === 'spear' || kind === 'lance') {
      B.fx.push({ type: 'line', x0: px, y0: py, x1: px + dir * 44, y1: py + 3, t: 0, life: .22, color: '#fff6d0', w: 4.4 });
      B.fx.push({ type: 'muzzle', x: px + dir * 42, y: py + 3, t: 0, life: .22, r: 9.5, color: '#ffe9b0' });
      if (FXFULL) B.fx.push({ type: 'wave', x: px + dir * 40, y: py + 3, t: 0, life: .2, r: 12, w: 3, color: '#fffdf0', rot: rot });
    } else if (kind === 'bow' || kind === 'crossbow' || kind === 'shortbow') {
      B.fx.push({ type: 'muzzle', x: a.x + dir * 10, y: a.y - (a.core ? 26 : 18), t: 0, life: .24, r: 12, color: '#fff3b0' });
      B.fx.push({ type: 'ring', x: a.x + dir * 10, y: a.y - (a.core ? 26 : 18), t: 0, life: .26, r: 15, color: '#ffe8a3' });
      if (FXFULL) B.fx.push({ type: 'wave', x: a.x + dir * 10, y: a.y - (a.core ? 26 : 18), t: 0, life: .18, r: 13, w: 3, color: '#fff3c0', rot: rot });
    } else if (kind === 'staff' || kind === 'staffBig') {
      B.fx.push({ type: 'muzzle', x: a.x + dir * 9, y: a.y - (a.core ? 28 : 20), t: 0, life: .32, r: 13, color: '#9fe8ff' });
      if (FXFULL) B.fx.push({ type: 'castRing', x: a.x, y: a.y, dy: (a.core ? 24 : 17), r: (a.core ? 20 : 15), t: 0, life: .42, color: '#b6f0ff', dir: dir });
    } else if (kind === 'shield') {
      if (FXFULL) B.fx.push({ type: 'wave', x: px + dir * 12, y: py, t: 0, life: .3, r: 22, w: 6, color: '#ffe8b0', rot: rot });
      B.fx.push({ type: 'ring', x: px + dir * 12, y: py, t: 0, life: .34, r: 20, color: '#fff3c0', wide: 1 });
      for (let i = 0; i < 4; i++) spark(px + dir * 16, py + rnd(-10, 10), '#fff6c8');
    } else {
      const rr2 = a.core ? 24 : 16;
      B.fx.push({ type: 'slash', x: px + dir * 10, y: py, r: rr2, t: 0, life: .3, color: '#ffffff', rot: dir > 0 ? 0.35 : -0.35, dir: dir });
      B.fx.push({ type: 'slash', x: px + dir * 6, y: py + 3, r: rr2 * 0.72, t: 0, life: .26, color: '#ffe9a8', rot: dir > 0 ? 0.55 : -0.55, dir: dir });
      if (FXFULL) B.fx.push({ type: 'wave', x: px + dir * 12, y: py, t: 0, life: .2, r: rr2 * 0.9, w: 3.6, color: '#fffdf0', rot: rot });
    }
  }

  function damage(t, raw, crit, color, from) {
    if (!t || !t.alive) return;
    const def = t.side === 'enemy' ? t.def : t.def * (t.buffDef || 1) * (B.shieldBuff > 0 ? 1.5 : 1);
    let dmg = Math.max(3, raw - def * 0.55);
    if (t.side === 'ally' && t.rear && B.buffs && B.buffs.rearDamage) dmg *= (1 + B.buffs.rearDamage);
    if (crit) dmg = Math.round(dmg * 1.25);
    dmg = Math.round(dmg * rnd(0.9, 1.12));
    if (t.side === 'ally' && t.shield > 0) {
      const ab = Math.min(t.shield, dmg);
      t.shield -= ab; dmg -= ab;
      if (dmg <= 0) { t.hit = 0.12; t.flash = 1; return; }
    }
    t.hp -= dmg;
    // v6 타격감 — 0.08초 하얀 피격 플래시 + 미세 넉백
    t.hit = 0.15; t.flash = 1;
    let dx = 1, dy = 0;
    if (from) { dx = t.x - from.x; dy = t.y - from.y; const d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d; }
    else { const a = rnd(0, TAU); dx = Math.cos(a); dy = Math.sin(a); }
    const kb = crit ? sz(30) : sz(13);
    t.kbx = (t.kbx || 0) + dx * kb; t.kby = (t.kby || 0) + dy * kb;
    B.lastHit = B.time;
    if (t.side === 'enemy') B.lastEnemyDamage = B.time;
    if (B.nums.length < 16 || crit) {
      B.nums.push({
        x: t.x + rnd(-8, 8), y: t.y - (t.boss ? sz(66) : sz(40)), text: (crit ? '★ ' : '') + dmg, t: 0,
        life: crit ? 1.05 : 0.75, color: crit ? '#ffd75e' : (color || (t.side === 'enemy' ? '#fff3b0' : '#ff9d9d')),
        vy: crit ? -56 : -44, size: crit ? sz(21) : sz(11.5), crit: !!crit
      });
    }
    for (let i = 0; i < (crit ? 9 : 3); i++) spark(t.x + rnd(-10, 10), t.y - sz(20) + rnd(-11, 11), crit ? '#fff8c0' : '#ffffff');
    if (crit) {
      B.shake = Math.max(B.shake, 7);
      B.hitStop = Math.max(B.hitStop || 0, 0.045);
      B.fx.push({ type: 'hitSpark', x: t.x, y: t.y - sz(22), t: 0, life: .34, color: '#ffe28a', ang: rnd(-0.6, 0.6) });
      if (QUALITY >= 1) {
        B.fx.push({ type: 'wave', x: t.x, y: t.y - sz(18), t: 0, life: .26, r: sz(20), w: 5, color: '#ffe9a8', rot: dx > 0 ? 0 : PI });
        for (let i = 0; i < 3; i++) B.fx.push({ type: 'dust', x: t.x + rnd(-8, 8), y: t.y + rnd(-2, 2), t: 0, life: .4, r: rnd(2.5, 5) });
      }
    } else if (t.boss) {
      B.fx.push({ type: 'wave', x: t.x, y: t.y - sz(20), t: 0, life: .2, r: sz(14), w: 3.4, color: '#ffe9a8', rot: dx > 0 ? 0 : PI });
    }
    if (GS.Sound) GS.Sound.hit(crit, panOf(t.x));
    (t.minis || []).forEach(function (mm) { if (Math.random() < 0.35) mm.flash = 0.9; });
    if (t.hp <= 0) {
      t.hp = 0; t.alive = false; t.death = 0;
      if (t.side === 'enemy') {
        B.kills++;
        Object.keys(t.loot || {}).forEach(function (k) { B.loot[k] = (B.loot[k] || 0) + t.loot[k]; });
        B.loot.bone = B.loot.bone || 0;
        for (let i = 0; i < 10; i++) B.fx.push({ type: 'puff', x: t.x + rnd(-16, 16), y: t.y - rnd(0, 30), t: 0, life: .6, r: rnd(4, 11), color: t.color });
        if (t.boss) { B.shake = 18; showMsg('보스 처치!', 1.6); }
      } else if (t.core) {
        if (t.player) B.gomaDown = true;
      }
    }
  }

  function heal(t, amount) {
    if (!t || !t.alive) return;
    const before = t.hp;
    t.hp = Math.min(t.maxHp, t.hp + amount);
    const got = Math.round(t.hp - before);
    if (got > 0) {
      B.nums.push({ x: t.x + rnd(-5, 5), y: t.y - 36, text: '+' + got, t: 0, life: .85, color: '#8ff0bc', vy: -32, size: 13 });
      B.fx.push({ type: 'heal', x: t.x, y: t.y, t: 0, life: .7, r: 17 });
    }
  }

  function later(delay, fn) { B.pending.push({ t: delay, fn: fn }); }

  /* ---------------- 루프 ---------------- */
  function loop(ts) {
    rafId = requestAnimationFrame(loop);
    if (!B) return;
    if (!lastT) lastT = ts;
    let dt = (ts - lastT) / 1000;
    lastT = ts;
    dt = Math.min(dt, 0.05);
    if (!B.paused && !B.over) {
      let sdt = dt * B.speed;
      if (B.hitStop > 0) { B.hitStop -= dt; sdt *= 0.12; }
      step(sdt);
    }
    if (B.over) {
      B.endT += dt;
      if (B.endT > 1.1 && !B.resultShown) { B.resultShown = true; finish(); }
    }
    draw();
    updateHud();
  }

  function step(dt) {
    B.time += dt;
    for (let k = 1; k <= 3; k++) if (B.cds[k] > 0) B.cds[k] = Math.max(0, B.cds[k] - dt);
    if (B.chargeBuff > 0) B.chargeBuff -= dt;
    if (B.shieldBuff > 0) B.shieldBuff -= dt;
    if (B.flash > 0) B.flash = Math.max(0, B.flash - dt * 2.2);
    if (B.rally.t > 0) B.rally.t -= dt;
    if (B.rally.cd > 0) B.rally.cd = Math.max(0, B.rally.cd - dt);
    if (B.hint > 0) B.hint -= dt;
    B.gatePulse = (B.gatePulse || 0) + dt;
    for (let i = B.pending.length - 1; i >= 0; i--) {
      B.pending[i].t -= dt;
      if (B.pending[i].t <= 0) { const fn = B.pending[i].fn; B.pending.splice(i, 1); if (fn) fn(); }
    }
    const aliveCnt = B.enemies.filter(function (e) { return e.alive; }).length;
    if (B.auto) {
      if (B.cds[1] <= 0 && aliveCnt >= 1) Battle.skill(1);
      else if (B.cds[3] <= 0 && aliveCnt >= 3) Battle.skill(3);
      else if (B.cds[2] <= 0 && aliveCnt >= 4) Battle.skill(2);
      if (B.rally.cd <= 0 && aliveCnt >= 4) Battle.rally();
    }
    // 스폰
    if (B.spawnQueue && B.spawnQueue.length) {
      for (let i = B.spawnQueue.length - 1; i >= 0; i--) {
        B.spawnQueue[i].t -= dt;
        if (B.spawnQueue[i].t <= 0) {
          const e = makeEnemy(B.spawnQueue[i].g.type, B.spawnQueue[i].g.y, B.spawnQueue[i].st);
          B.enemies.push(e);
          B.spawnQueue.splice(i, 1);
          if (e.boss) {
            /* v11 — 보스 등장 연출: 카메라가 보스 쪽으로 잠시 시선을 돌린다 */
            CAM.x = e.x - 60; CAM.hold = 2.2; clampCam();
            showMsg(e.name + ' 등장!', 1.5);
            if (GS.Sound) { GS.Sound.boss(); if (GS.Sound.playBgm) GS.Sound.playBgm('boss'); }
            document.getElementById('bossBar').hidden = false;
            document.getElementById('bossName').textContent = e.name;
          }
        }
      }
    }
    commanderTick(dt);
    B.allies.forEach(function (a) { if (a !== B.goma) { if (a.alive) allyTick(a, dt); else a.death += dt; } });
    B.enemies.forEach(function (e) { if (e.alive) enemyTick(e, dt); else e.death += dt; });
    separate(B.allies, sz(34));
    separate(B.enemies, sz(28));
    separate(B.allies, B.enemies, sz(30), true);
    contactTick(dt);
    camTick(dt);
    tickAnims(dt);
    updateShots(dt);
    B.nums.forEach(function (n) { n.t += dt; n.y += n.vy * dt; n.vy += 62 * dt; });
    B.nums = B.nums.filter(function (n) { return n.t < n.life; });
    B.fx.forEach(function (f) {
      f.t += dt;
      if (f.type === 'spark') { f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; f.vy += 200 * dt; }
    });
    B.fx = B.fx.filter(function (f) { return f.t < f.life; });
    // 대화
    B.bubbleT -= dt;
    if (B.bubbleT <= 0) {
      B.bubbleT = rnd(6, 10);
      const cores = B.allies.filter(function (a) { return a.alive && a.stats.core; });
      if (cores.length) {
        const c = cores[Math.floor(Math.random() * cores.length)];
        const lines = c.stats.lines || [];
        if (lines.length) c.bubble = { text: lines[Math.floor(Math.random() * lines.length)], t: 2.4 };
      }
    }
    if (B.shake > 0) B.shake = Math.max(0, B.shake - dt * 34);
    if (B.time > 300 && !B.over) { B.over = true; B.win = false; showMsg('시간 초과…', 2); return; }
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
        B.waveTimer = 1.6;
        showMsg('웨이브 클리어!', 1.2);
        B.allies.forEach(function (a) {
          if (a.alive) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.15);
          else if (!a.core) { a.alive = true; a.hp = Math.round(a.maxHp * 0.5); a.death = 0; B.fx.push({ type: 'heal', x: a.x, y: a.y, t: 0, life: .8, r: 18 }); }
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

  /* ============================================================
     v11 — 추적 카메라 · 국지 전력(밀고 당김) · 접촉 판정
     ============================================================ */
  function camTick(dt) {
    if (Math.abs(CAM.tz - CAM.z) > 0.002) {
      CAM.z += (CAM.tz - CAM.z) * (1 - Math.exp(-dt * 9));
      if (Math.abs(CAM.tz - CAM.z) <= 0.002) CAM.z = CAM.tz;
      clampCam();
    }
    if (CAM.hold > 0) { CAM.hold -= dt; clampCam(); return; }
    const g = B.goma;
    let tx = CAM.x, ty = CAM.y;
    const out = CAM.z < 0.92;
    if (out) {
      // 전선 조망 — 아군 무리와 적군 선두의 중간을 본다
      let ax = 0, an = 0, ex = 0, en = 0, exMin = 1e9;
      for (let i = 0; i < B.allies.length; i++) { const a = B.allies[i]; if (a.alive) { ax += a.x; an++; } }
      for (let i = 0; i < B.enemies.length; i++) {
        const e = B.enemies[i]; if (!e.alive) continue;
        ex += e.x; en++; if (e.x < exMin) exMin = e.x;
      }
      ax = an ? ax / an : (g && g.alive ? g.x : WORLD.w * 0.2);
      ex = en ? (ex / en * 0.45 + exMin * 0.55) : ax + 320;
      tx = ax * 0.55 + ex * 0.45;
      if (g && g.alive) tx = tx * 0.72 + g.x * 0.28;
    } else if (g && g.alive) {
      tx = g.x + clamp((g.vx || 0) * 0.5, -80, 80);
      ty = g.y;
    }
    const kk = 1 - Math.exp(-dt * (out ? 3.0 : 6.0));
    CAM.x += (tx - CAM.x) * kk;
    CAM.y += (ty - CAM.y) * kk;
    clampCam();
  }

  /* 0.18초마다 주변 아군/적군 수를 세어 각 부대의 '밀어붙이는 힘'을 정한다 */
  function contactTick(dt) {
    B.contactT = (B.contactT == null ? 0 : B.contactT) - dt;
    if (B.contactT > 0) {
      // 교전 여유값만 계속 감쇠
      const dec = dt * 3.4;
      B.allies.forEach(function (a) { a.engT = Math.max(0, (a.engT || 0) - dec); });
      B.enemies.forEach(function (e) { if (e.alive) e.engT = Math.max(0, (e.engT || 0) - dec); });
      return;
    }
    B.contactT = 0.18;
    const R = sz(96), R2 = R * R;
    const rate = 1 / 0.18;
    const gather = function (u, mine, theirs, dir) {
      let fr = 0, fo = 0, foe = null, fd = 1e9;
      for (let i = 0; i < mine.length; i++) {
        const m = mine[i]; if (!m.alive || m === u) continue;
        const dx = m.x - u.x, dy = m.y - u.y;
        if (dx * dx + dy * dy < R2) fr++;
      }
      for (let i = 0; i < theirs.length; i++) {
        const t2 = theirs[i]; if (!t2.alive) continue;
        const dx = t2.x - u.x, dy = t2.y - u.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) { fo++; if (d2 < fd) { fd = d2; foe = t2; } }
      }
      const tot = fr + fo;
      const push = tot ? (fr - fo) / (tot + 1) * 1.7 : 0;
      u.pressT = clamp(push, -1, 1) * dir;
      u.engT = fo > 0 ? Math.min(1, (u.engT || 0) + rate) : Math.max(0, (u.engT || 0) - rate);
      u.foe = fo > 0 ? foe : null;
    };
    B.allies.forEach(function (a) { if (a.alive) gather(a, B.allies, B.enemies, 1); });
    B.enemies.forEach(function (e) { if (e.alive) gather(e, B.enemies, B.allies, -1); });
  }

  /* ---------------- 지휘관 (강고마) 직접 조종 ---------------- */
  function commanderTick(dt) {
    const g = B.goma;
    if (!g || !g.alive) return;
    let dx = 0, dy = 0;
    const k = B.keys || {};
    if (k.left) dx -= 1; if (k.right) dx += 1;
    if (k.up) dy -= 1; if (k.down) dy += 1;
    let inputting = dx || dy;
    if (B.joy && (Math.abs(B.joy.dx) > 0.14 || Math.abs(B.joy.dy) > 0.14)) {
      dx = B.joy.dx; dy = B.joy.dy; inputting = true;
    }
    if (B.auto) {
      inputting = true;
      const near = pickTarget(g, B.enemies);
      if (near) {
        const d = dist(g, near);
        if (d > 34) { dx = (near.x - g.x) / d; dy = (near.y - g.y) / d; }
        else { dx = 0; dy = 0; }
      } else {
        const j = routeAt(ROUTES[1], 0.55);
        const d = dist(g, j) || 1;
        dx = (j.x - g.x) / d * (d > 40 ? 1 : 0);
        dy = (j.y - g.y) / d * (d > 40 ? 1 : 0);
      }
    } else if (!inputting && B.cmd.tx != null) {
      const ax = B.cmd.tx - g.x, ay = B.cmd.ty - g.y;
      const d = Math.sqrt(ax * ax + ay * ay);
      if (d < 7) { B.cmd.tx = null; B.cmd.ty = null; }
      else { dx = ax / d; dy = ay / d; inputting = true; }
    }
    const mag = Math.sqrt(dx * dx + dy * dy);
    const norm = mag > 1 ? 1 / mag : 1;
    const spd = (g.cmdSpd || 160) * (B.chargeBuff > 0 ? 1.22 : 1);
    // v6 부드러운 가속/감속 + 달리기 바운스
    g.vx = g.vx || 0; g.vy = g.vy || 0;
    const on = inputting && mag > 0.02;
    const tvx = on ? dx * norm * spd : 0;
    const tvy = on ? dy * norm * spd : 0;
    const kk = 1 - Math.exp(-dt * (on ? 12 : 8.5));
    g.vx += (tvx - g.vx) * kk;
    g.vy += (tvy - g.vy) * kk;
    const vel = Math.sqrt(g.vx * g.vx + g.vy * g.vy);
    g.moving = vel > 14;
    if (g.moving) {
      const f = field();
      g.x = clamp(g.x + g.vx * dt, f.x0 + 4, f.x1);
      g.y = clamp(g.y + g.vy * dt, f.y0 + 10, f.y1 - 2);
      g.walk += dt * 13 * Math.min(1.35, vel / Math.max(1, spd));
      if (Math.abs(g.vx) > spd * 0.18) g.face = g.vx > 0 ? 1 : -1;
      g.dustT = (g.dustT || 0) - dt;
      if (g.dustT <= 0 && B.fx.length < 110) {
        g.dustT = 0.14;
        B.fx.push({ type: 'dust', x: g.x - g.vx * 0.05, y: g.y + 1, t: 0, life: .45, r: rnd(4, 9), color: 'rgba(235,226,190,.8)' });
      }
    }
    // 근접 자동 베기 — 사거리 내 적이 있으면
    g.atkCd = (g.atkCd || 0) - dt;
    if (g.atkCd <= 0) {
      let best = null, bd = 1e9;
      B.enemies.forEach(function (e) {
        if (!e.alive) return;
        const d = dist(g, e);
        if (d < sz(56) && d < bd) { bd = d; best = e; }
      });
      if (best) {
        g.atkCd = 0.58 / (g.aspd || 1);
        g.face = best.x >= g.x ? 1 : -1;
        g.swing = 0.001; g.swingT = 0.46; g.swingDur = 0.46; g.swingKind = 'greatsword';
        squadStrike(g, best, 'greatsword', 0.42);
        weaponFx(g, 'greatsword', best.x, best.y);
        const atk = g.atk * (g.buffAtk || 1) * (B.chargeBuff > 0 ? 1.1 : 1);
        const hitList = B.enemies.filter(function (e) { return e.alive && dist(g, e) < sz(62); })
          .sort(function (a, b) { return dist(g, a) - dist(g, b); }).slice(0, 2);
        later(0.14, function () {
          if (!B) return;
          hitList.forEach(function (e) {
            const crit = Math.random() < ((B.buffs ? B.buffs.crit : 0.14) + 0.06);
            damage(e, atk, crit, null, g);
            if (g.engrave === 'goblinHorn') {
              g.hitCount = (g.hitCount || 0) + 1;
              if (g.hitCount % 3 === 0) {
                B.enemies.forEach(function (x) { if (x.alive && x !== e && dist(x, e) < 52) damage(x, g.atk * 0.45, false, '#ffb26b', g); });
                B.fx.push({ type: 'boom', x: e.x, y: e.y - 16, t: 0, life: .42, r: 44, color: '#ff9a3c' });
              }
            }
          });
          B.shake = Math.max(B.shake, 2.4);
        });
      }
    }
  }

  function tickAnims(dt) {
    const list = B.allies.concat(B.enemies);
    list.forEach(function (u) {
      u.hit = Math.max(0, u.hit - dt);
      u.flash = Math.max(0, u.flash - dt * 12);
      u.press = (u.press || 0) + ((u.pressT || 0) - (u.press || 0)) * Math.min(1, dt * 6);
      if (!u.moving) u.vcur = (u.vcur || 0) * Math.max(0, 1 - dt * 9);
      if (u.bowRelease > 0) u.bowRelease = Math.max(0, u.bowRelease - dt);
      if (u.swingT > 0) {
        u.swingT -= dt;
        u.swing = clamp(1 - u.swingT / u.swingDur, 0, 1);
        if (u.swingT <= 0) { u.swing = 0; u.swingT = 0; }
      }
      if (u.kbx || u.kby) {
        u.x += u.kbx * dt; u.y += u.kby * dt;
        u.kbx *= 0.86; u.kby *= 0.86;
        if (Math.abs(u.kbx) < 1) u.kbx = 0;
        if (Math.abs(u.kby) < 1) u.kby = 0;
        const f = field();
        u.x = clamp(u.x, f.x0 + 2, f.x1);
        u.y = clamp(u.y, f.y0 + 8, f.y1);
      }
      if (u.atkDash) {
        u.atkDash.t += dt;
        const p = Math.min(1, u.atkDash.t / u.atkDash.dur);
        u.x = lerp(u.atkDash.x0, u.atkDash.x1, p);
        u.y = lerp(u.atkDash.y0, u.atkDash.y1, p);
        if (p >= 1) u.atkDash = null;
      }
      (u.minis || []).forEach(function (m) {
        m.flash = Math.max(0, m.flash - dt * 11);
        if (m.swing != null) {
          m.swing += dt / (m.swingDur || 0.5);
          if (m.swing >= 1) m.swing = null;
        } else {
          m.next = (m.next == null ? rnd(0.4, 2.2) : m.next) - dt;
          if (m.next <= 0) {
            m.next = rnd(1.1, 2.8);
            m.swing = 0.001; m.swingDur = rnd(0.42, 0.6);
          }
        }
      });
      if (u.moving && u.alive) {
        u.dustT = (u.dustT == null ? rnd(0.1, 0.4) : u.dustT) - dt;
        if (u.dustT <= 0) {
          u.dustT = rnd(0.5, 0.95);
          if (B.fx.length < 110) B.fx.push({
            type: 'dust', x: u.x - (u.face || 1) * rnd(4, 12), y: u.y + rnd(-5, 5),
            t: 0, life: .5, r: u.boss ? rnd(5, 9) : rnd(2.5, 5),
            color: u.side === 'ally' ? 'rgba(232,224,190,.62)' : 'rgba(206,190,158,.55)'
          });
        }
      }
      if (u.bubble) { u.bubble.t -= dt; if (u.bubble.t <= 0) u.bubble = null; }
    });
  }

  /* 원형 분리 — 탑뷰에서 서로 겹치지 않게 */
  function separate(listA, listB, minD, cross) {
    const A = listA, Bb = cross ? listB : listA;
    for (let i = 0; i < A.length; i++) {
      const a = A[i]; if (!a.alive) continue;
      for (let j = cross ? 0 : i + 1; j < Bb.length; j++) {
        const b = Bb[j]; if (!b.alive) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        const md = minD || 22;
        if (d >= md || d < 0.0001) continue;
        const push = (md - d) * 0.5;
        const ux = dx / d, uy = dy / d;
        const w = cross ? 0.45 : 0.9;
        a.x -= ux * push * w; a.y -= uy * push * w;
        b.x += ux * push * w; b.y += uy * push * w;
      }
    }
    const f = field();
    A.forEach(function (a) {
      if (!a.alive) return;
      a.x = clamp(a.x, f.x0 + 2, f.x1);
      a.y = clamp(a.y, f.y0 + 8, f.y1 - 2);
    });
  }

  function pickTarget(from, list, maxD) {
    let best = null, bestS = 1e9;
    const lane = from.side === 'ally' ? (from.homeY || from.y) : (from.laneY || from.y);
    for (let i = 0; i < list.length; i++) {
      const t = list[i]; if (!t.alive) continue;
      const d = dist(from, t);
      if (maxD && d > maxD) continue;
      let s = d + Math.abs(t.y - lane) * 0.75;
      // 지휘관만 집중 노려 패배로 이어지지 않게 — 다른 아군이 있으면 후순위
      if (t === B.goma) s *= (list.length > 1 ? 1.6 : 0.9);
      if (s < bestS) { bestS = s; best = t; }
    }
    return best;
  }

  function stepTo(u, tx, ty, speed, dt) {
    const dx = tx - u.x, dy = ty - u.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 2) return false;
    /* v11 — 부대도 살짝 가속/감속한다(즉각 출발·정지 대신) */
    u.vcur = u.vcur == null ? speed : u.vcur + (speed - u.vcur) * Math.min(1, dt * 7);
    const step = Math.min(Math.max(8, u.vcur) * dt, d);
    u.x += dx / d * step;
    u.y += dy / d * step;
    u.walk += dt * 12;
    if (Math.abs(dx) > 1.5) u.face = dx > 0 ? 1 : -1;
    return true;
  }

  function squadStrike(a, target, kind, dur) {
    a.swing = 0.001; a.swingT = dur || 0.5; a.swingDur = dur || 0.5; a.swingKind = kind;
    a.face = target && target.x >= a.x ? 1 : (target ? -1 : a.face);
    let cnt = 0;
    (a.minis || []).forEach(function (m) {
      if (cnt >= 5) return;
      if (Math.random() < 0.6) { m.swing = 0.001; m.swingDur = dur || 0.5; m.swingKind = kind; cnt++; }
    });
  }

  function allyTick(a, dt) {
    if (a.engrave === 'golemCore') {
      a.stoneT -= dt;
      if (a.stoneT <= 0) {
        a.stoneT = 10;
        a.shield = Math.max(a.shield || 0, Math.round(a.maxHp * 0.15));
        B.fx.push({ type: 'ring', x: a.x, y: a.y - 18, t: 0, life: .55, r: 30, color: '#9fe6ff' });
        B.fx.push({ type: 'pillar', x: a.x, y: a.y, t: 0, life: .6, r: 16, color: '#a8ecff' });
      }
    }
    a.moving = false;
    const rally = B.rally.t > 0 && B.goma && B.goma.alive;
    let target;
    if (rally) {
      target = pickTarget(a, B.enemies, sz(420));
    } else {
      // 방어: 자기 레인(아군 대열) 근처의 적만 상대한다
      const pool = B.enemies.filter(function (e) {
        return e.alive && Math.abs(e.y - a.homeY) < sz(185) && e.x < a.homeX + sz(220) && e.x > a.homeX - sz(110);
      });
      target = pickTarget(a, pool, 230);
    }
    // 집결 중에는 지휘관 뒤 대형으로 따라붙는다
    if (rally) {
      /* v11 — 집결 대형을 5열 × 2행으로 펼쳐 10부대가 한 점에 겹치지 않게 */
      const idx = Math.max(0, B.allies.indexOf(a));
      const side = a.homeY < B.goma.y ? -1 : 1;
      const col = Math.floor(idx / 2), row = idx % 2;
      const gx = B.goma.x - 34 - col * 17;
      const gy = B.goma.y + side * (24 + row * 30);
      const d = Math.sqrt((gx - a.x) * (gx - a.x) + (gy - a.y) * (gy - a.y));
      if (!target || d > 26) {
        a.moving = stepTo(a, clamp(gx, field().x0 + 4, field().x1), clamp(gy, field().y0 + 10, field().y1), a.spd * (a.buffSpd || 1) * 1.35, dt);
        return;
      }
    }
    if (!target) {
      // 대기 — 제자리로 복귀
      if (Math.abs(a.homeX - a.x) > 3 || Math.abs(a.homeY - a.y) > 3) {
        a.moving = stepTo(a, a.homeX, a.homeY, a.spd * (a.buffSpd || 1) * 0.8, dt);
      }
      return;
    }
    const d = dist(a, target);
    const isRanged = a.range >= 90;
    const reach = isRanged ? a.range : a.range + 16;
    if (isRanged && d < a.range * 0.45) {
      const dx = a.x - target.x, dy = a.y - target.y, dd = Math.sqrt(dx * dx + dy * dy) || 1;
      a.moving = stepTo(a, a.x + dx / dd * 60, a.y + dy / dd * 60, a.spd * 0.8 * (a.buffSpd || 1), dt);
      return;
    }
    if (d > reach) {
      a.moving = stepTo(a, target.x, target.y, a.spd * (a.buffSpd || 1) * (B.chargeBuff > 0 ? 1.2 : 1), dt);
      if (!rally) a.x = clamp(a.x, a.homeX - sz(18), a.homeX + sz(105));
      return;
    }
    if (a.cls === 'cavalry') {
      a.chargeCd = (a.chargeCd || rnd(4, 8)) - dt;
      if (a.chargeCd <= 0 && d > 70) {
        a.chargeCd = rnd(7, 10);
        B.fx.push({ type: 'line', x0: a.x, y0: a.y - 12, x1: target.x, y1: target.y - 12, t: 0, life: .32, color: '#ffe0b0', w: 8 });
        a.x = lerp(a.x, target.x, 0.55); a.y = lerp(a.y, target.y, 0.55);
        squadStrike(a, target, 'lance', 0.45);
        later(0.16, function () { if (B && target.alive) damage(target, a.atk * 2.2, true, '#ffb86b', a); B.shake = Math.max(B.shake, 4); });
        return;
      }
    }
    if (a.cls === 'priest') {
      a.atkTimer -= dt;
      const hurt = B.allies.filter(function (x) { return x.alive && x.hp < x.maxHp * 0.92; })
        .sort(function (p, q) { return (p.hp / p.maxHp) - (q.hp / q.maxHp); })[0];
      if (hurt && a.atkTimer <= 0) {
        a.atkTimer = 2.2 / a.aspd;
        squadStrike(a, hurt, 'staff', 0.6);
        later(0.32, function () {
          if (!hurt.alive) return;
          B.shots.push({ type: 'heal', x: a.x, y: a.y - 26, tx: hurt.x, ty: hurt.y - 20, x0: a.x, y0: a.y - 26, t: 0, dur: .36, target: hurt, dmg: Math.round(a.atk * 3 + hurt.maxHp * 0.10), side: 'ally', color: '#8ff0bc', arc: 12, trail: [] });
          B.fx.push({ type: 'pillar', x: a.x, y: a.y, t: 0, life: .7, r: 14, color: '#8ff0bc' });
          B.fx.push({ type: 'castRing', x: a.x, y: a.y, dy: 16, r: 15, t: 0, life: .5, color: '#a8f0c8', dir: 1 });
        });
      }
      return;
    }
    a.atkTimer -= dt;
    if (a.atkTimer <= 0) {
      a.atkTimer = 1 / (a.aspd || 1) * 1.32;
      const atk = a.atk * (a.buffAtk || 1) * (B.chargeBuff > 0 ? 1.1 : 1);
      a.face = target.x >= a.x ? 1 : -1;
      if (isRanged) {
        const isMage = a.cls === 'mage';
        squadStrike(a, target, isMage ? 'staffBig' : 'bow', isMage ? 0.62 : 0.5);
        weaponFx(a, isMage ? 'staffBig' : 'bow', target.x, target.y);
        a.bowPull = 1;
        later(isMage ? 0.34 : 0.2, function () {
          if (!B || !target.alive || !a.alive) return;
          if (isMage) {
            B.shots.push({
              type: 'magic', x: a.x, y: a.y - 26, x0: a.x, y0: a.y - 26, tx: target.x, ty: target.y - 14,
              t: 0, dur: 0.5, target: target, dmg: atk, aoe: 42, side: 'ally', color: '#7fe0ff', arc: 18, trail: []
            });
          } else {
            launchArrow(a, target, { dmg: atk, color: a.cls === 'crossbow' ? '#c9b6ff' : '#ffe8a3', arc: 22, pierce: a.engrave === 'wolfFang', fire: a.engrave === 'dragonTooth' });
          }
        });
      } else {
        const kind = a.cls === 'shield' ? 'sword' : a.cls === 'cavalry' ? 'lance' : a.cls === 'spear' ? 'spear' : (a.stats && a.stats.core && a.unit && a.unit.base === 'auden') ? 'mace' : 'sword';
        squadStrike(a, target, kind, 0.48);
        weaponFx(a, kind, target.x, target.y);
        later(0.2, function () {
          if (!B || !target.alive) return;
          const crit = Math.random() < (B.buffs ? B.buffs.crit : 0.14);
          damage(target, atk, crit, null, a);
          if (a.engrave === 'goblinHorn') {
            a.hitCount = (a.hitCount || 0) + 1;
            if (a.hitCount % 3 === 0) {
              B.enemies.forEach(function (e) { if (e.alive && e !== target && dist(e, target) < 52) damage(e, a.atk * 0.45, false, '#ffb26b', a); });
              B.fx.push({ type: 'boom', x: target.x, y: target.y - 16, t: 0, life: .42, r: 44, color: '#ff9a3c' });
              for (let i = 0; i < 8; i++) spark(target.x + rnd(-18, 18), target.y - 16 + rnd(-14, 14), '#ffc76b');
              B.shake = Math.max(B.shake, 4);
            }
          }
          if (kind === 'mace') B.shake = Math.max(B.shake, 3.4);
          else slashArc(target.x, target.y - 20, 20, Math.random() < 0.5 ? 1 : -1, '#ffffff');
        });
      }
    }
  }

  function enemyTick(e, dt) {
    // 길 따라 진군 → 교전
    let target = pickTarget(e, B.allies, sz(185));
    e.pts = e.pts || routePts(e.route || ROUTES[1]);
    const wp = e.pts[e.wp];
    /* v11 — 넓은 전장: 교전 전에는 방진 행군 속도(×1.9)로 빠르게 다가온다 */
    const marchK = target ? 1 : 1.9;
    if (!target && wp) {
      if (dist(e, wp) < 16) e.wp++;
      else {
        e.moving = stepTo(e, wp.x, wp.y, e.spd * 1.05 * marchK, dt);
        e.face = wp.x >= e.x ? 1 : -1;
        return;
      }
    }
    if (!target) {
      // 아군 마지노선으로 진군
      const f = field();
      e.moving = stepTo(e, f.x0 + 10, e.laneY || f.y0 + (f.y1 - f.y0) * 0.5, e.spd * marchK, dt);
      e.face = -1;
      return;
    }
    const impatient = (B.time - (B.lastEnemyDamage || 0)) > 7;
    const isRanged = e.range >= 90;
    const reach = isRanged ? e.range : e.range + 14;
    const d = dist(e, target);
    e.face = target.x >= e.x ? 1 : -1;
    if (d > reach) {
      e.moving = stepTo(e, target.x, target.y, e.spd * (impatient ? 1.35 : 1), dt);
      return;
    }
    e.moving = false;
    e.walk += dt * 3.5;
    e.atkTimer -= dt;
    if (e.atkTimer <= 0) {
      e.atkTimer = 1.6 / (e.aspd || 1);
      const kind = e.wolf ? 'bite' : (e.gear && e.gear.weapon) || 'club';
      e.swing = 0.001; e.swingT = 0.55; e.swingDur = 0.55; e.swingKind = kind;
      (e.minis || []).forEach(function (m) { if (Math.random() < 0.5) { m.swing = 0.001; m.swingDur = 0.55; m.swingKind = kind; } });
      if (isRanged) e.bowPull = 1;
      later(0.24, function () {
        if (!B || !target.alive || !e.alive) return;
        if (isRanged) {
          B.shots.push({
            type: 'earrow', x: e.x - e.face * 7, y: e.y - 20, x0: e.x - e.face * 7, y0: e.y - 20,
            tx: target.x, ty: target.y - 12, t: 0, dur: .38, target: target, dmg: e.atk,
            side: 'enemy', color: '#d6ff8a', arc: 18, trail: []
          });
        } else {
          damage(target, e.atk, false, '#ff9d9d', e);
          if (e.boss) B.shake = Math.max(B.shake, 6);
        }
      });
    }
  }

  /* ---------------- 탄환/화살 업데이트 ---------------- */
  function updateShots(dt) {
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i];
      s.t += dt;
      if (s.t < 0) continue;
      const p = Math.min(1, s.t / s.dur);
      const x = lerp(s.x0, s.tx, p);
      const y = lerp(s.y0, s.ty, p) - Math.sin(p * PI) * (s.arc || 0);
      if (!s.trail) s.trail = [];
      s.trail.push({ x: x, y: y });
      if (s.trail.length > 8) s.trail.shift();
      s.px = x; s.py = y; s.pp = p;
      if (p >= 1) {
        impact(s);
        B.shots.splice(i, 1);
      }
    }
  }

  function impact(s) {
    const tx = s.tx, ty = s.ty;
    if (s.type === 'heal') {
      heal(s.target, s.dmg);
      B.fx.push({ type: 'ring', x: tx, y: ty, t: 0, life: .5, r: 22, color: '#8ff0bc' });
      return;
    }
    if (s.side === 'ally') {
      if (s.aoe > 0) {
        B.enemies.forEach(function (e) { if (e.alive && dist(e, { x: tx, y: ty }) < s.aoe) damage(e, s.dmg, false, '#ffbe6e', s.from); });
        B.fx.push({ type: 'boom', x: tx, y: ty - 10, t: 0, life: .5, r: s.aoe, color: s.color || '#ffb86b' });
        for (let k = 0; k < 8; k++) spark(tx + rnd(-16, 16), ty - 10 + rnd(-12, 12), '#ffd28a');
        B.shake = Math.max(B.shake, 3);
        return;
      }
      let hit = null;
      if (s.target && s.target.alive) hit = s.target;
      else {
        const cand = B.enemies.filter(function (e) { return e.alive; })
          .sort(function (a, b) { return dist(a, { x: tx, y: ty }) - dist(b, { x: tx, y: ty }); })[0];
        if (cand && dist(cand, { x: tx, y: ty }) < 30) hit = cand;
      }
      if (hit) {
        damage(hit, s.dmg, false, s.color, s.from);
        if (GS.Sound) GS.Sound.arrowHit(panOf(hit.x));
        B.fx.push({ type: 'hitSpark', x: hit.x, y: hit.y - 18, t: 0, life: .3, color: s.color || '#fff3b0', ang: Math.atan2(ty - s.y0, tx - s.x0) });
        // 박힌 화살
        B.fx.push({
          type: 'stuck', x: hit.x + rnd(-6, 6), y: hit.y + rnd(-2, 4), ang: Math.atan2(ty - s.y0, tx - s.x0) + PI,
          t: 0, life: 2.1, color: s.side === 'enemy' ? '#9ad46a' : '#e8c07a'
        });
        if (s.pierce) {
          const nxt = B.enemies.filter(function (e) { return e.alive && e !== hit && dist(e, hit) < 60; })[0];
          if (nxt) {
            damage(nxt, s.dmg * 0.6, false, '#c9f0ff', hit);
            B.fx.push({ type: 'line', x0: hit.x, y0: hit.y - 20, x1: nxt.x, y1: nxt.y - 20, t: 0, life: .18, color: '#d8f4ff', w: 3 });
          }
        }
        if (s.fire) {
          B.enemies.forEach(function (e) { if (e.alive && e !== hit && dist(e, hit) < 34) damage(e, s.dmg * 0.4, false, '#ffb26b', hit); });
          B.fx.push({ type: 'boom', x: hit.x, y: hit.y - 16, t: 0, life: .34, r: 32, color: '#ff9a3c' });
          for (let k = 0; k < 5; k++) spark(hit.x + rnd(-12, 12), hit.y - 16 + rnd(-10, 10), '#ffc76b');
        }
      } else {
        B.fx.push({ type: 'dust', x: tx, y: ty, t: 0, life: .4, r: rnd(3, 6), color: 'rgba(220,205,170,.8)' });
        B.fx.push({ type: 'stuck', x: tx, y: ty, ang: Math.atan2(ty - s.y0, tx - s.x0) + PI, t: 0, life: 1.4, color: '#e8c07a' });
      }
    } else {
      if (s.target && s.target.alive) {
        damage(s.target, s.dmg, false, '#ff9d9d', s.from);
        B.fx.push({ type: 'hitSpark', x: s.target.x, y: s.target.y - 18, t: 0, life: .3, color: '#c9ff8a', ang: 0 });
      }
    }
  }

  /* ============================================================
     그리기
     ============================================================ */
  function draw() {
    if (!ctx) return;
    const t = B.time;
    // 저부하 판정은 '화면에 보이는' 병사만 센다(카메라 컬링 — v11)
    let load = 0;
    for (let i = 0; i < B.allies.length; i++) {
      const a = B.allies[i];
      if (a.alive && inView(a.x, a.y, 40)) load += (a.minis || []).length;
    }
    for (let i = 0; i < B.enemies.length; i++) {
      const e = B.enemies[i];
      if (e.alive && inView(e.x, e.y, 40)) load += (e.minis || []).length;
    }
    QUALITY = load > LOW_Q_LIMIT ? 0.45 : 1;
    ctx.save();
    ctx.fillStyle = '#0b0e15'; ctx.fillRect(0, 0, W, H);
    if (B.shake > 0.5) ctx.translate(rnd(-B.shake, B.shake) * 0.5, rnd(-B.shake, B.shake) * 0.4);

    /* ---------- 전장(월드) 좌표계 ---------- */
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(CAM.z, CAM.z);
    ctx.translate(-CAM.x, -CAM.y);

    if (bgCanvas) ctx.drawImage(bgCanvas, 0, -WORLD.pad, WORLD.w, H + WORLD.pad * 2);
    else { ctx.fillStyle = '#9fd8c0'; ctx.fillRect(0, 0, WORLD.w, H); }
    drawAmbient(t);

    // 바닥 표시 (목표 지점 · 집결 범위)
    drawGroundMarks(t);

    const all = [];
    for (let i = 0; i < B.allies.length; i++) { const a = B.allies[i]; if (a.alive && inView(a.x, a.y, 100)) all.push(a); }
    for (let i = 0; i < B.enemies.length; i++) { const e = B.enemies[i]; if (e.alive && inView(e.x, e.y, 100)) all.push(e); }
    all.sort(function (p, q) { return p.y - q.y; });
    // 지휘관은 대군에 묻히지 않게 맨 마지막에 그린다
    all.forEach(function (u) { if (u === B.goma) return; u.side === 'ally' ? drawSquadAlly(u, t) : drawSquadEnemy(u, t); });
    B.allies.forEach(function (a) { if (!a.alive && a.death < 1.6 && inView(a.x, a.y, 80)) drawDowned(a); });
    if (B.goma && B.goma.alive && inView(B.goma.x, B.goma.y, 140)) drawSquadAlly(B.goma, t);
    drawCommanderMarker(t);
    drawFrontDust(t);
    B.shots.forEach(function (s) {
      const x = s.px == null ? s.tx : s.px, y = s.py == null ? s.ty : s.py;
      if (inView(x, y, 90)) drawShot(s);
    });
    B.fx.forEach(function (f) { if (inView(f.x == null ? (f.x0 || 0) : f.x, f.y == null ? (f.y0 || 0) : f.y, 120)) drawFx(f); });
    B.nums.forEach(function (n) {
      const a = 1 - n.t / n.life;
      // 데미지 숫자는 줌에 상관없이 화면에서 같은 크기로 보이게 역스케일
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(1 / CAM.z, 1 / CAM.z);
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.font = '700 ' + n.size + 'px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = n.crit ? 6 : 3.2; ctx.strokeStyle = 'rgba(40,22,4,.82)';
      ctx.strokeText(n.text, 0, 0);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, 0, 0);
      if (n.crit) {
        ctx.globalAlpha = Math.min(1, a * 1.2) * 0.85;
        ctx.font = '700 8px "Jua", sans-serif';
        ctx.fillStyle = '#fff6c8';
        ctx.fillText('CRITICAL', 0, 11);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    });
    all.forEach(function (u) { if (u.bubble) drawBubble(u); });

    ctx.restore();   // 월드 좌표계 끝

    /* ---------- 화면 좌표계 ---------- */
    drawEnvParticles(t);       // 대기 연출은 화면 전체에 (카메라와 무관)
    drawMinimap(t);            // v11 — 전선 미니맵 · 세력 점유 바
    drawJoystick();
    if (B.flash > 0) {
      ctx.fillStyle = 'rgba(255,250,220,' + (B.flash * 0.5) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  /* ============================================================
     v11 — 전선 미니맵 (상단 가로 바): 부대 밀집도 · 점유 · 보이는 구간
     ============================================================ */
  const MM_BUCKETS = 72;
  function drawMinimap(t) {
    const r = minimapRect();
    const N = MM_BUCKETS, bw = r.w / N;
    const aB = MM_A, eB = MM_E;
    for (let i = 0; i < N; i++) { aB[i] = 0; eB[i] = 0; }
    const idx = function (x) { return clamp(Math.floor((x / WORLD.w) * N), 0, N - 1); };
    let aN = 0, eN = 0;
    for (let i = 0; i < B.allies.length; i++) { const a = B.allies[i]; if (!a.alive) continue; aB[idx(a.x)]++; aN++; }
    for (let i = 0; i < B.enemies.length; i++) { const e = B.enemies[i]; if (!e.alive) continue; eB[idx(e.x)]++; eN++; }

    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = 'rgba(7,10,16,.86)';
    rr(r.x, r.y, r.w, r.h, 5); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(217,180,94,.42)'; ctx.lineWidth = 1;
    rr(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 5); ctx.stroke();

    // 1) 점유 바 — 어느 쪽이 그 구간을 쥐고 있는가
    const sy = r.y + 3, sh = 3.4;
    for (let i = 0; i < N; i++) {
      const a = aB[i], e = eB[i];
      const d = a - e;
      if (!a && !e) continue;
      ctx.globalAlpha = 0.35 + Math.min(0.55, Math.abs(d) * 0.16);
      ctx.fillStyle = d > 0 ? '#5b9def' : d < 0 ? '#e4574d' : '#e8c46a';
      ctx.fillRect(r.x + i * bw, sy, bw + 0.4, sh);
    }
    ctx.globalAlpha = 1;

    // 2) 부대 점 — 위(적) / 아래(아군)
    const eY = r.y + 8.4, aY = r.y + 13.4, ds = 2.6;
    for (let i = 0; i < N; i++) {
      if (eB[i]) {
        ctx.globalAlpha = 0.42 + Math.min(0.55, eB[i] * 0.2);
        ctx.fillStyle = '#ff6b62';
        ctx.fillRect(r.x + i * bw + (bw - ds) / 2, eY, ds, 3);
      }
      if (aB[i]) {
        ctx.globalAlpha = 0.42 + Math.min(0.55, aB[i] * 0.2);
        ctx.fillStyle = '#79b8ff';
        ctx.fillRect(r.x + i * bw + (bw - ds) / 2, aY, ds, 3);
      }
    }
    ctx.globalAlpha = 1;

    // 3) 교전 지점 — 아군·적군이 맞붙은 구간
    for (let i = 0; i < N; i++) {
      if (!aB[i] || !eB[i]) continue;
      const px = r.x + i * bw + bw / 2;
      const pulse = 0.55 + 0.45 * Math.sin(t * 6 + i);
      ctx.globalAlpha = 0.5 + 0.35 * pulse;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(px, r.y + 4.6); ctx.lineTo(px, r.y + r.h - 2.4); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 4) 보이는 구간 표시
    const vw = viewW();
    const vx = r.x + clamp((CAM.x - vw / 2) / WORLD.w, 0, 1) * r.w;
    const vwPx = Math.max(6, Math.min(1, vw / WORLD.w) * r.w);
    ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 1;
    ctx.strokeRect(vx + 0.5, r.y + 2.5, vwPx - 1, r.h - 5);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(vx + 0.5, r.y + 2.5, vwPx - 1, r.h - 5);

    // 5) 숫자 — 남은 부대
    ctx.font = '700 8px "Jua", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,180,175,.95)'; ctx.fillText('적 ' + eN, r.x + 4, r.y + r.h + 6);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(160,205,255,.95)'; ctx.fillText('아군 ' + aN, r.x + r.w - 4, r.y + r.h + 6);
    ctx.restore();
  }
  const MM_A = new Uint8Array(MM_BUCKETS), MM_E = new Uint8Array(MM_BUCKETS);

  /* v11 — 교전선의 흙먼지 · 스파크 (프로시저럴, 할당 없음) */
  function drawFrontDust(t) {
    for (let i = 0; i < B.allies.length; i++) {
      const a = B.allies[i];
      const e = a.foe;
      if (!a.alive || !(a.engT > 0.12) || !e || !e.alive) continue;
      if (!inView(a.x, a.y, 160)) continue;
      const mx = a.x * 0.55 + e.x * 0.45, my = (a.y + e.y) / 2;
      const fade = Math.min(1, a.engT);
      // 전선을 따라 낮게 깔리는 흙먼지 띠
      for (let k = 0; k < 5; k++) {
        const ph = (t * 1.25 + k * 0.22 + (a.ph || 0)) % 1;
        ctx.globalAlpha = 0.44 * fade * (1 - ph * 0.9);
        ctx.fillStyle = k % 2 ? 'rgba(232,218,186,1)' : 'rgba(200,184,152,1)';
        ctx.beginPath();
        ctx.ellipse(mx + Math.sin(t * 5 + k * 2.1 + (a.ph || 0)) * 18, my + 3 - ph * 16, 11 + ph * 19, 4.5 + ph * 7, 0, 0, TAU);
        ctx.fill();
      }
      // 부딪히는 순간의 흰 불꽃
      if (QUALITY >= 1 && Math.sin(t * 12.5 + (a.ph || 0) * 9) > 0.86) {
        const sx = mx + Math.sin(t * 17 + i) * 10, sy = my - 8 + Math.cos(t * 13 + i) * 6;
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 9);
        sg.addColorStop(0, 'rgba(255,255,240,.95)');
        sg.addColorStop(1, 'rgba(255,226,150,0)');
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 9, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#fffbe0'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx - 6, sy - 3); ctx.lineTo(sx + 6, sy + 3);
        ctx.moveTo(sx + 5, sy - 5); ctx.lineTo(sx - 5, sy + 5); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /* 지휘관 표식 — 대군 속에서도 즉시 보이는 금색 화살표·오라 */
  function drawCommanderMarker(t) {
    const g = B.goma;
    if (!g || !g.alive) return;
    const hpx = heroHpx(g) * depthScale(g.y);
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    const y = g.y - hpx - 20;
    ctx.save();
    ctx.globalAlpha = 0.85;
    // 금색 아래 화살표
    const grd = ctx.createLinearGradient(g.x, y - 16, g.x, y + 4);
    grd.addColorStop(0, 'rgba(255,246,200,.98)');
    grd.addColorStop(1, 'rgba(255,190,60,.55)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(g.x, y + 5);
    ctx.lineTo(g.x - 7 - pulse * 1.6, y - 9);
    ctx.lineTo(g.x - 2.4, y - 9);
    ctx.lineTo(g.x - 2.4, y - 18);
    ctx.lineTo(g.x + 2.4, y - 18);
    ctx.lineTo(g.x + 2.4, y - 9);
    ctx.lineTo(g.x + 7 + pulse * 1.6, y - 9);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,10,.55)'; ctx.lineWidth = 1;
    ctx.stroke();
    // 발밑 금색 오라 링 (유닛 위에 얇게)
    ctx.globalAlpha = 0.5 + 0.3 * pulse;
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(g.x, g.y + 2, 26 * SC() * (1 + pulse * 0.05), 10 * SC(), 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawGroundMarks(t) {
    // 탭 이동 목표 링
    if (B.cmd.tx != null) {
      const pulse = 0.6 + 0.4 * Math.sin(t * 7);
      ctx.save();
      ctx.translate(B.cmd.tx, B.cmd.ty);
      ctx.scale(1, 0.5);
      ctx.strokeStyle = 'rgba(255,226,130,' + (0.55 + 0.35 * pulse) + ')';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.arc(0, 0, 20 + pulse * 3, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.moveTo(0, -3); ctx.lineTo(0, 3); ctx.stroke();
      ctx.restore();
    }
    // 집결 범위 (지휘관 주변)
    const g = B.goma;
    if (g && g.alive && B.rally.t > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, B.rally.t * 0.4);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(g.x, g.y + 2, 60 + Math.sin(t * 5) * 4, 26, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  /* ---------- v6 실시간 환경: 물결 · 야영지 모닥불/군기 · 테마 파티클 ---------- */
  function drawWaterFx(t) {
    const sc = B.scene;
    if (!sc || !sc.puddles || B.theme === 'volcano') return;
    sc.puddles.forEach(function (p, i) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); ctx.clip();
      // 흐르는 잔물결
      for (let k = 0; k < 3; k++) {
        const ph = (t * 0.30 + k * 0.34 + i * 0.21) % 1;
        const yy = p.y - p.ry * 0.7 + ph * p.ry * 1.5;
        ctx.globalAlpha = 0.10 + 0.16 * Math.sin(ph * PI);
        ctx.strokeStyle = '#eefcff'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(p.x - p.rx * 0.12, yy, p.rx * (0.34 + 0.28 * Math.sin(k + i)), 1.5, 0, 0, TAU);
        ctx.stroke();
      }
      // 반짝임
      for (let k = 0; k < 5; k++) {
        const a = k * 1.7 + i * 0.9;
        const sx = p.x + Math.sin(t * 0.9 + a) * p.rx * 0.52;
        const sy = p.y + Math.cos(t * 1.15 + a * 1.3) * p.ry * 0.5;
        const al = 0.34 + 0.46 * Math.sin(t * 3.1 + a * 2);
        if (al <= 0) continue;
        ctx.globalAlpha = Math.min(1, al);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(sx, sy, 2.4, 0.8, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawCampFx(t) {
    const c = B.scene && B.scene.camp;
    if (!c) return;
    const f = c.fire;
    // 화덕 온기 (밤/숲에서 특히 또렷)
    const g0 = ctx.createRadialGradient(f.x, f.y - 5, 2, f.x, f.y, 58);
    g0.addColorStop(0, 'rgba(255,200,104,.34)');
    g0.addColorStop(0.45, 'rgba(255,150,60,.12)');
    g0.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g0;
    ctx.beginPath(); ctx.arc(f.x, f.y - 5, 58, 0, TAU); ctx.fill();

    // 불꽃 3겹
    const layers = [
      { h: 17, w: 9.5, c: '#ff7a24', a: 0.92 },
      { h: 12, w: 6.2, c: '#ffc14d', a: 0.95 },
      { h: 7.5, w: 3.4, c: '#fff6c0', a: 0.98 }
    ];
    layers.forEach(function (L, i) {
      const sway = Math.sin(t * 7.2 + i * 1.7) * 2.1;
      const hh = L.h + Math.sin(t * 9.4 + i * 2.3) * 2.2;
      ctx.globalAlpha = L.a;
      ctx.fillStyle = L.c;
      ctx.beginPath();
      ctx.moveTo(f.x - L.w, f.y - 1);
      ctx.quadraticCurveTo(f.x - L.w * 0.9 + sway, f.y - hh * 0.55, f.x + sway * 1.5, f.y - hh);
      ctx.quadraticCurveTo(f.x + L.w * 0.9 + sway, f.y - hh * 0.52, f.x + L.w, f.y - 1);
      ctx.closePath(); ctx.fill();
    });
    ctx.globalAlpha = 1;
    // 불티
    for (let i = 0; i < 8; i++) {
      const ph = (t * 0.55 + i * 0.13) % 1;
      const ex = f.x + Math.sin(t * 2.1 + i * 2.4) * 5 + (i % 3 - 1) * 3;
      const ey = f.y - 6 - ph * 32;
      ctx.globalAlpha = (1 - ph) * 0.9;
      ctx.fillStyle = i % 2 ? '#ffd166' : '#ff8a3c';
      ctx.beginPath(); ctx.arc(ex, ey, 1.4 * (1 - ph) + 0.5, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 연기
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = '#cfd8e8';
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.16 + i * 0.5) % 1;
      ctx.beginPath(); ctx.ellipse(f.x + Math.sin(t + i) * 4, f.y - 18 - ph * 30, 7 + ph * 9, 5 + ph * 6, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 바람에 펄럭이는 군기
    c.banners.forEach(function (b, bi) {
      const sw = Math.sin(t * 2.7 + b.p) * 5.2;
      const sw2 = Math.sin(t * 4.3 + b.p + 1) * 2.4;
      ctx.strokeStyle = '#5a4326'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x, b.y + 10); ctx.lineTo(b.x, b.y - 21); ctx.stroke();
      // 천
      ctx.fillStyle = b.c;
      ctx.beginPath();
      ctx.moveTo(b.x + 1, b.y - 21);
      ctx.quadraticCurveTo(b.x + 9 + sw * 0.4, b.y - 23 + sw2, b.x + 20 + sw, b.y - 15 + sw2);
      ctx.quadraticCurveTo(b.x + 11 + sw * 0.5, b.y - 10 + sw2 * 0.5, b.x + 1, b.y - 7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(20,16,12,.18)';
      ctx.beginPath();
      ctx.moveTo(b.x + 1, b.y - 21);
      ctx.quadraticCurveTo(b.x + 8 + sw * 0.4, b.y - 15, b.x + 1, b.y - 7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,236,170,.95)';
      ctx.beginPath(); ctx.arc(b.x + 8 + sw * 0.3, b.y - 15 + sw2 * 0.5, 1.7, 0, TAU); ctx.fill();
      // 깃대 끝 장식
      ctx.fillStyle = '#e8c46a';
      ctx.beginPath(); ctx.arc(b.x, b.y - 22, 1.8, 0, TAU); ctx.fill();
    });
  }

  function drawEnvParticles(t) {
    const theme = B.theme;
    const f = field();
    ctx.save();
    if (theme === 'meadow') {
      // 날리는 꽃잎
      for (let i = 0; i < 16; i++) {
        const sp = 9 + (i % 5) * 3.4;
        const x = ((i * 97 + t * sp) % (W + 60)) - 30;
        const y = (i * 53 % (H - 26)) + 13 + Math.sin(t * 1.25 + i) * 12;
        ctx.globalAlpha = 0.42 + 0.32 * Math.sin(t * 1.8 + i);
        ctx.fillStyle = i % 3 ? '#ffe9f4' : '#fff8cc';
        ctx.beginPath(); ctx.ellipse(x, y, 2.7, 1.4, Math.sin(t + i) * 0.9, 0, TAU); ctx.fill();
      }
      // 민들레 홀씨
      for (let i = 0; i < 7; i++) {
        const x = ((i * 131 + t * 6.2) % (W + 80)) - 40;
        const y = (i * 67 % (H - 36)) + 18 + Math.sin(t * 0.8 + i * 2) * 17;
        ctx.globalAlpha = 0.38 + 0.18 * Math.sin(t + i);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath(); ctx.arc(x, y, 0.9, 0, TAU); ctx.fill();
      }
    } else if (theme === 'forest') {
      // 떨어지는 나뭇잎
      for (let i = 0; i < 14; i++) {
        const x = ((i * 83 + Math.sin(t * 0.6 + i) * 46 + t * 8) % (W + 40)) - 20;
        const y = (i * 41 + t * (13 + i % 4) % (H + 40)) % (H + 30) - 14;
        ctx.globalAlpha = 0.5 + 0.25 * Math.sin(t * 2 + i);
        ctx.fillStyle = i % 3 ? '#b9d96a' : '#e0b95e';
        ctx.beginPath(); ctx.ellipse(x, y, 3.1, 1.5, t * 1.4 + i, 0, TAU); ctx.fill();
      }
      // 반딧불
      for (let i = 0; i < 9; i++) {
        const x = ((i * 109 + Math.sin(t * 0.5 + i * 2) * 34) % W + W) % W;
        const y = (i * 47 % (H - 32)) + 16 + Math.cos(t * 0.8 + i) * 9;
        const a = 0.3 + 0.45 * Math.sin(t * 2.6 + i * 1.9);
        if (a <= 0) continue;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 7);
        gr.addColorStop(0, 'rgba(240,255,180,' + a + ')');
        gr.addColorStop(1, 'rgba(180,255,120,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
      }
    } else if (theme === 'night') {
      // 푸른 도깨비불
      for (let i = 0; i < 14; i++) {
        const x = ((i * 83 + Math.sin(t * 0.45 + i) * 30 + t * 5) % (W + 30)) - 15;
        const y = (i * 59 % (H - 36)) + 18 + Math.sin(t * 1.1 + i) * 11;
        const a = 0.28 + 0.42 * Math.sin(t * 2.2 + i * 1.7);
        if (a <= 0) continue;
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 9);
        gr.addColorStop(0, 'rgba(170,240,255,' + a + ')');
        gr.addColorStop(0.5, 'rgba(110,190,255,' + (a * 0.35) + ')');
        gr.addColorStop(1, 'rgba(80,160,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
      }
      // 옅은 안개
      ctx.globalAlpha = 0.08;
      for (let i = 0; i < 3; i++) {
        const y = H * (0.3 + i * 0.24) + Math.sin(t * 0.3 + i) * 8;
        const gr = ctx.createLinearGradient(0, y - 18, 0, y + 18);
        gr.addColorStop(0, 'rgba(190,220,255,0)');
        gr.addColorStop(0.5, 'rgba(190,220,255,.8)');
        gr.addColorStop(1, 'rgba(190,220,255,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, y - 18, W, 36);
      }
    } else if (theme === 'rock') {
      for (let i = 0; i < 20; i++) {
        const x = ((i * 71 + t * (5 + i % 5)) % (W + 40)) - 20;
        const y = (i * 43 % (H - 30)) + 16 + Math.sin(t * 0.9 + i) * 8;
        ctx.globalAlpha = 0.18 + 0.16 * Math.sin(t * 1.6 + i);
        ctx.fillStyle = '#efeada';
        ctx.beginPath(); ctx.ellipse(x, y, 1.9, 1.1, t + i, 0, TAU); ctx.fill();
      }
    } else if (theme === 'volcano') {
      for (let i = 0; i < 26; i++) {
        const x = ((i * 71 + Math.sin(t * 0.6 + i) * 26) % W + W) % W;
        const y = H - ((t * (30 + i % 9) + i * 53) % (H + 50));
        ctx.globalAlpha = 0.3 + 0.45 * Math.sin(t * 3 + i);
        ctx.fillStyle = i % 3 ? '#ff9a3c' : '#ffd28a';
        ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3) * 0.8, 0, TAU); ctx.fill();
      }
      // 용암 맥동
      ctx.globalAlpha = 0.16 + 0.10 * Math.sin(t * 1.8);
      const lgx = W * 0.62, lgy = H * 0.78;
      const lgr = ctx.createRadialGradient(lgx, lgy, 2, lgx, lgy, 110);
      lgr.addColorStop(0, 'rgba(255,120,40,.9)');
      lgr.addColorStop(1, 'rgba(255,60,10,0)');
      ctx.fillStyle = lgr; ctx.beginPath(); ctx.arc(lgx, lgy, 110, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawAmbient(t) {
    drawWaterFx(t);
    drawCampFx(t);
  }

  /* --- 아군 부대 그리기 --- */
  function depthScale(y) {
    const f = field();
    return 0.94 + 0.12 * clamp((y - f.y0) / Math.max(1, f.y1 - f.y0), 0, 1);
  }

  /* 부대 안 병사 배치 — 오프셋이 고정이라 정렬 결과도 고정이다.
     매 프레임 객체 배열을 새로 만들고 정렬하지 않고, 한 번 만든 배열의 좌표만 갱신한다. */
  function miniOffsets(a, ds, kx, ky, jit) {
    const face = a.face || 1;
    const f = field();
    const src = a.minis || [];
    kx = kx == null ? 1.0 : kx;
    ky = ky == null ? 1 : ky;
    jit = jit == null ? 1 : jit;
    const key = kx + '|' + ky + '|' + jit;
    let arr = a._mio;
    if (!arr || a._mioN !== src.length || a._mioK !== key) {
      arr = src.map(function (m, i) { return { m: m, i: i, x: 0, y: 0 }; });
      arr.sort(function (p, q) { return (p.m.oy - q.m.oy) || (p.i - q.i); });
      a._mio = arr; a._mioN = src.length; a._mioK = key;
    }
    const tt = B ? B.time : 0;
    const press = a.press || 0;          // 전선에서 밀고 당기는 정도 (-1..1)
    const eng = (a.engT || 0) > 0.04;     // 교전 중이면 방진이 일렁인다
    for (let k = 0; k < arr.length; k++) {
      const it = arr[k], m = it.m, i = it.i;
      // v11 — 병사마다 다른 위상. 군단 전체가 같은 프레임으로 움직이지 않는다.
      const sway = eng ? Math.sin(tt * 6.2 + m.swayPh) * m.sway * (0.55 + Math.abs(press) * 0.7) : 0;
      const rowPush = eng ? (m.col === 0 ? press * 5.6 + Math.sin(tt * 5.1 + m.swayPh) * 1.4 : m.col === 1 ? press * 2.2 : 0) : 0;
      const jx = jit ? (i % 2 ? 1.4 : -1.4) * jit : 0;
      const jy = jit ? ((i % 3) - 1) * 0.9 * jit : 0;
      const x = a.x + (m.ox * kx + rowPush + jx) * ds * face + (eng ? sway * 0.4 * face : 0);
      it.x = clamp(x, f.x0 + 2, f.x1 - 2);
      it.y = a.y + m.oy * ky * ds + jy + (eng ? sway * 0.5 : 0);
    }
    return arr;
  }

  /* v11 — 부대 군기(깃발). 방진 뒤쪽에 세워 대군 속에서도 부대 단위가 읽힌다. */
  function drawSquadFlag(u, ds, t, side) {
    if (!u || u.boss) return;
    const face = u.face || 1;
    const px = u.x - face * 40 * ds;
    const py = u.y + 3 * ds;
    const ph = (u.ph || 0) + (u.minis && u.minis.length ? u.minis[0].swayPh * 0.2 : 0);
    const wave = Math.sin(t * 3.2 + ph * 3);
    const wave2 = Math.sin(t * 5.1 + ph * 4);
    const h = (side === 'ally' ? 32 : 29) * ds;
    ctx.save();
    ctx.strokeStyle = 'rgba(40,28,14,.9)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - h); ctx.stroke();
    const col = side === 'ally' ? (u.core ? '#f2cc68' : '#6d9ae0') : '#c8433a';
    ctx.fillStyle = col;
    ctx.strokeStyle = 'rgba(24,18,10,.55)'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(px, py - h);
    ctx.quadraticCurveTo(px + face * (10 + wave * 2), py - h + 1.5, px + face * (20 + wave * 3.4), py - h + 6 + wave2);
    ctx.quadraticCurveTo(px + face * (10 + wave * 2), py - h + 11.5, px, py - h + 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(20,16,12,.25)';
    ctx.beginPath();
    ctx.moveTo(px, py - h + 12);
    ctx.quadraticCurveTo(px + face * 5, py - h + 9, px, py - h);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = side === 'ally' ? 'rgba(40,30,8,.6)' : 'rgba(255,230,170,.8)';
    ctx.beginPath(); ctx.arc(px + face * 9, py - h + 7, 1.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8c46a';
    ctx.beginPath(); ctx.arc(px, py - h - 1.5, 1.7, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function heroRing(a, ds, color, w) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = w || 1.4;
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 1.5, 13 * ds, 4.2 * ds, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawSquadAlly(a, t) {
    const ds = depthScale(a.y);
    const moving = a.moving;
    const walk = a.walk || 0;
    const anim = hasAnim(a.artPath);
    const bobBase = moving ? Math.abs(Math.sin(walk)) * sz(3.4) : Math.sin(t * 2.2 + (a.ph || 0)) * 0.7;
    const bob = anim ? bobBase * 0.5 : bobBase;
    const tiltBase = (moving ? Math.sin(walk * 2) * 0.06 : 0) + (moving ? clamp((a.vx || 0) / Math.max(40, a.cmdSpd || 160), -1, 1) * 0.10 : 0);
    const tilt = anim ? tiltBase * 0.45 : tiltBase;
    const atk = a.swingT > 0 ? a.swing : 0;
    let windP = 0, punchP = 0;
    if (atk > 0) {
      if (atk < 0.28) windP = atk / 0.28; else punchP = Math.sin(((atk - 0.28) / 0.72) * PI);
    }
    const lunge = (punchP * 12 - windP * 5) * SC() * (a.face || 1) * (anim ? 0.75 : 1);
    const atkTilt = (punchP * 0.10 - windP * 0.05) * (a.face || 1);
    const shake = a.hit > 0 ? Math.sin(t * 80) * 2.6 * (a.hit / 0.16) : 0;
    const d = a.death || 0;
    const deathP = a.alive ? 0 : clamp(d / 1.1, 0, 1);
    const hpx = heroHpx(a) * ds;

    // 병사들(뒤→앞)을 먼저, 지휘관(영웅)은 맨 위에 — 무리에 묻히지 않게
    let items = miniOffsets(a, ds);
    // v11 — 부대 군기: 방진 뒤쪽에 깃대를 세워 대군 속에서 부대 단위가 읽히게
    drawSquadFlag(a, ds, t, 'ally');
    items.forEach(function (it) {
      drawMiniSprite(a.miniCls, false, it.m, a, t, it.x, it.y, sz(19) * it.m.sc * ds, (a.face || 1) < 0);
    });
    (function () {
      if (a.player) {
        // v6 지휘관 표식 — 금색 지휘 오라 + 방향 화살표 (대군 속에서도 즉시 보임)
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
        const ar = 24 * ds;
        const grd = ctx.createRadialGradient(a.x, a.y + 2, 1, a.x, a.y + 2, ar * 1.8);
        grd.addColorStop(0, 'rgba(255,224,130,' + (0.30 + 0.14 * pulse) + ')');
        grd.addColorStop(0.55, 'rgba(255,196,80,' + (0.12 + 0.06 * pulse) + ')');
        grd.addColorStop(1, 'rgba(255,170,40,0)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, ar * 1.8, ar * 0.78, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,224,140,' + (0.75 + 0.25 * pulse) + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, ar * (1 + pulse * 0.08), ar * 0.4 * (1 + pulse * 0.08), 0, 0, TAU); ctx.stroke();
        // 바라보는 방향 화살표
        ctx.fillStyle = 'rgba(255,236,160,.92)';
        ctx.beginPath();
        ctx.moveTo(a.x + a.face * ar * 1.35, a.y + 2);
        ctx.lineTo(a.x + a.face * ar * 0.92, a.y - ar * 0.18);
        ctx.lineTo(a.x + a.face * ar * 0.92, a.y + ar * 0.22);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        heroRing(a, ds, a.core ? 'rgba(255,214,110,.75)' : 'rgba(150,205,255,.42)', a.core ? 1.7 : 1.1);
      }
      const pose = poseOf(a, atk, walk, !a.alive);
      const kick = (a.bowRelease || 0) > 0 ? -(a.bowRelease / 0.18) * 2.6 * (a.face || 1) : 0;
      artUnit(a.artPath, a.x + lunge + kick + shake * 0.5, a.y, hpx, (a.face || 1) < 0, {
        ds: ds, bob: bob, tilt: tilt + atkTilt, flash: a.flash,
        rot: -deathP * 1.25, alpha: 1 - deathP * 0.55, death: deathP,
        dy: deathP * 3, pose: pose
      });
      // 무기 궤적 잔상 (예비동작 후 힘찬 런지) — 액션 프레임이 있으면 그림에 궤적이 들어 있어 생략
      if (!anim && punchP > 0.35 && a.swingKind === 'greatsword') {
        ctx.save();
        const hx = a.x + a.face * 16, hy = a.y - hpx * 0.55;
        ctx.translate(hx, hy); ctx.scale(a.face, 1);
        ctx.rotate(-1.2 + punchP * 1.3);
        ctx.globalAlpha = (1 - punchP) * 0.9;
        ctx.strokeStyle = '#fffdf0'; ctx.lineWidth = 3.2 * (1 - punchP) + 1;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(hpx * 0.34, 0, hpx * 0.5, -0.9, 0.9); ctx.stroke();
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(hpx * 0.3, 0, hpx * 0.34, -0.7, 0.7); ctx.stroke();
        ctx.restore();
      }
      // 활 당김 오버레이 (영웅 궁수)
      if (atk && (a.swingKind === 'bow' || a.swingKind === 'crossbow') && (a.range >= 90)) {
        drawBowOverlay(a, Math.min(1, atk * 1.7), t);
      }
    })();

    const topY = a.y - hpx - 9 * ds;
    a.badgeX = a.x; a.badgeY = topY;
    if (a.core) {
      ctx.save();
      ctx.font = '700 9px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(20,16,10,.85)';
      ctx.strokeText(a.name, a.x, topY - 5);
      ctx.fillStyle = a.player ? '#ffe9a8' : '#fff6d0';
      ctx.fillText(a.name, a.x, topY - 5);
      ctx.restore();
    }
    if (a.player) {
      // 지휘관 표식 (머리 위 깃발)
      const by = topY - 16;
      ctx.save();
      ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(a.x, by + 8); ctx.lineTo(a.x, by - 4); ctx.stroke();
      ctx.fillStyle = '#e8524a';
      ctx.beginPath();
      ctx.moveTo(a.x, by - 4); ctx.quadraticCurveTo(a.x + 8, by - 2, a.x + 12, by + 2);
      ctx.quadraticCurveTo(a.x + 7, by + 3, a.x, by + 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    hpBar(a, topY, a.core ? 30 : 20);
    if (a.engraveFx) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.font = '700 7.5px "Jua", sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(30,20,10,.7)';
      ctx.strokeText(a.engraveFx, a.x, topY + 12);
      ctx.fillStyle = '#ffe08a';
      ctx.fillText(a.engraveFx, a.x, topY + 12);
      ctx.restore();
    }
    if (a.chargeBuff > 0 && a.alive) {
      ctx.save();
      ctx.fillStyle = 'rgba(232,82,74,.92)';
      rr(a.x - 11, topY + 8, 22, 7, 3); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 6px "Jua", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('돌격', a.x, topY + 13.6);
      ctx.restore();
    }
  }

  /* 영웅 궁수 활 당김 — 시위가 뒤로 당겨졌다가 놓인다 */
  function drawBowOverlay(a, pull, t) {
    const face = a.face || 1;
    const hx = a.x + face * 9, hy = a.y - (a.core ? 24 : 18);
    const bend = 4.2;
    const back = 10 * pull;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(face, 1);
    ctx.lineCap = 'round';
    // 활대 (휘어진 곡선)
    ctx.strokeStyle = 'rgba(255,238,190,.95)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(bend + pull * 2, 0, 0, 14);
    ctx.stroke();
    // 시위
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(-back, 0); ctx.lineTo(0, 14);
    ctx.stroke();
    // 겨눈 화살
    if (pull < 0.95) {
      const gl = ctx.createLinearGradient(-back, 0, 26, 0);
      gl.addColorStop(0, 'rgba(255,240,180,0)');
      gl.addColorStop(1, 'rgba(255,250,210,1)');
      ctx.strokeStyle = gl; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-back, 0); ctx.lineTo(19, 0); ctx.stroke();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.moveTo(24, 0); ctx.lineTo(18, -3); ctx.lineTo(18, 3); ctx.closePath(); ctx.fill();
      const gr = ctx.createRadialGradient(21, 0, 0, 21, 0, 7.5);
      gr.addColorStop(0, 'rgba(255,255,220,.9)');
      gr.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(21, 0, 7.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawSquadEnemy(e, t) {
    const ds = depthScale(e.y);
    const moving = e.moving;
    const walk = e.walk || 0;
    const anim = hasAnim(e.img);
    const bobBase = moving ? Math.abs(Math.sin(walk)) * (e.boss ? 2.4 : 3) : Math.sin(t * 2 + 1) * 1.2;
    const bob = anim ? bobBase * 0.5 : bobBase;
    const tilt = moving ? Math.sin(walk * 2) * 0.04 : 0;
    const atk = e.swingT > 0 ? e.swing : 0;
    const face = e.face || -1;
    const lunge = atk ? Math.sin(atk * PI) * 9 * face : 0;
    const shake = e.hit > 0 ? Math.sin(t * 80) * 2.4 * (e.hit / 0.16) : 0;
    const d = e.death || 0;
    const deathP = e.alive ? 0 : clamp(d / 1.1, 0, 1);
    const hpx = (e.boss ? (e.type === 'bossDragon' ? 58 : 54) : (e.wolf ? 25 : 23)) * SC() * (e.bossScale || 1) * ds;

    const items = miniOffsets(e, ds, 0.85, 0.9, 0);
    drawSquadFlag(e, ds, t, 'enemy');
    items.forEach(function (it) {
      drawMiniSprite(e.type, !!e.wolf, it.m, e, t, it.x, it.y, sz(e.wolf ? 20 : 18) * it.m.sc * ds, face < 0);
    });
    (function () {
      if (e.boss) {
        artUnit(e.img, e.x + lunge + shake * 0.5, e.y, hpx, face < 0, {
          ds: ds, bob: bob, tilt: anim ? tilt * 0.4 : tilt, flash: e.flash,
          rot: deathP * 1.2, alpha: 1 - deathP * 0.6, death: deathP, dy: deathP * 3,
          pose: poseOf(e, atk, walk, !e.alive)
        });
      } else {
      drawMiniSprite(e.type, !!e.wolf, { swing: e.swingT > 0 ? e.swing : null, walkPh: 0, ph: 0.6, sc: 1 },
          e, t, e.x + lunge + shake * 0.5, e.y, hpx, face < 0);
      }
      ctx.save();
      ctx.strokeStyle = e.boss ? 'rgba(255,120,110,.9)' : 'rgba(255,120,110,.28)';
      ctx.lineWidth = e.boss ? 2.2 : 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 1, (e.boss ? 24 : 12) * ds, (e.boss ? 5.6 : 3.6) * ds, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    })();
    const topY = e.y - hpx - 8 * ds;
    e.badgeX = e.x; e.badgeY = topY;
    hpBar(e, topY, e.boss ? 46 : 20);
  }

  function drawDowned(a) {
    if (a.death > 1.4) return;
    const p = clamp(a.death / 1.1, 0, 1);
    artUnit(a.artPath, a.x, a.y, heroHpx(a) * depthScale(a.y), (a.face || 1) < 0, {
      ds: depthScale(a.y), rot: -p * 1.25, alpha: 0.9 - p * 0.75, death: p, dy: p * 3
    });
  }

  /* --- 조이스틱 · 안내 --- */
  function drawJoystick() {
    if (!B.joy) return;
    const j0 = B.joy;
    const s0 = toScreen(j0.ox, j0.oy), s1 = toScreen(j0.x, j0.y);
    const j = { ox: s0.x, oy: s0.y, x: s1.x, y: s1.y, dx: j0.dx, dy: j0.dy };
    ctx.save();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = 'rgba(18,28,50,.62)';
    ctx.beginPath(); ctx.arc(j.ox, j.oy, 46, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,224,140,.9)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(j.ox, j.oy, 46, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(j.ox, j.oy, 30, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.85;
    const kg = ctx.createRadialGradient(j.x - 5, j.y - 6, 2, j.x, j.y, 21);
    kg.addColorStop(0, 'rgba(255,252,235,.98)');
    kg.addColorStop(0.6, 'rgba(255,226,150,.92)');
    kg.addColorStop(1, 'rgba(220,170,80,.85)');
    ctx.fillStyle = kg;
    ctx.beginPath(); ctx.arc(j.x, j.y, 20, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,20,.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(j.x, j.y, 20, 0, TAU); ctx.stroke();
    if (Math.abs(j.dx) > 0.12 || Math.abs(j.dy) > 0.12) {
      const a = Math.atan2(j.dy, j.dx);
      ctx.translate(j.x, j.y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,250,220,.95)';
      ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(18, -6); ctx.lineTo(18, 6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawHint() {
    if (B.hint <= 0) return;
    const a = Math.min(1, B.hint / 1.2);
    const txt = B.auto ? '자동 조종 중 — 자동 버튼으로 직접 조종' : '드래그 또는 탭 — 강고마 직접 조종';
    ctx.save();
    ctx.globalAlpha = a * 0.95;
    ctx.font = '700 11px "Jua", sans-serif';
    const w = ctx.measureText(txt).width + 22;
    const x = W / 2, y = H - 26;
    ctx.fillStyle = 'rgba(8,12,24,.78)';
    rr(x - w / 2, y - 12, w, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,140,.55)'; ctx.lineWidth = 1;
    rr(x - w / 2, y - 12, w, 22, 11); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
    ctx.fillText(txt, x, y + 3);
    ctx.restore();
  }

  /* --- 탄환 (화살 · 마법) --- */
  function drawShot(s) {
    const p = s.pp == null ? Math.max(0, Math.min(1, s.t / s.dur)) : s.pp;
    const x = s.px == null ? lerp(s.x0, s.tx, p) : s.px;
    const y = s.py == null ? lerp(s.y0, s.ty, p) - Math.sin(p * PI) * (s.arc || 0) : s.py;
    const gy = lerp(s.y0, s.ty, p);
    if (s.type === 'heal') {
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 11);
      grd.addColorStop(0, '#eafff4'); grd.addColorStop(1, 'rgba(79,209,139,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(143,240,188,.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.stroke();
      return;
    }
    if (s.type === 'magic') {
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 13);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.45, s.color || '#7fe0ff'); grd.addColorStop(1, 'rgba(80,180,255,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.fill();
      return;
    }    const isArrow = s.type === 'arrow' || s.type === 'earrow' || s.type === 'rain';
    if (!isArrow) return;
    const col = s.type === 'earrow' ? '#9ad46a' : (s.color || '#ffe8a3');

    // 땅 그림자
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#101a12';
    ctx.beginPath(); ctx.ellipse(x, gy + 2, 5, 2, 0, 0, TAU); ctx.fill();
    ctx.restore();

    // 궤적 (빛나는 꼬리)
    const tr = s.trail || [];
    if (tr.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < tr.length; i++) {
        const k = i / tr.length;
        ctx.globalAlpha = k * 0.55;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1 + k * 3.4;
        ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
      }
      ctx.restore();
    }

    const prev = tr.length > 1 ? tr[tr.length - 2] : { x: s.x0, y: s.y0 };
    let ang = Math.atan2(y - prev.y, x - prev.x);
    if (!isFinite(ang)) ang = 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    // 발광
    const gg = ctx.createRadialGradient(5, 0, 0, 5, 0, 15);
    gg.addColorStop(0, 'rgba(255,255,235,.7)');
    gg.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(5, 0, 15, 0, TAU); ctx.fill();
    // 화살대
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(6, 0); ctx.stroke();
    ctx.strokeStyle = s.type === 'earrow' ? '#a8d46a' : '#d9b07a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-17, -0.4); ctx.lineTo(5, -0.4); ctx.stroke();
    // 화살촉
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(5, -4.4); ctx.lineTo(5, 4.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(9, -1.8); ctx.lineTo(9, 1.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,40,.8)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(5, -4.4); ctx.moveTo(15, 0); ctx.lineTo(5, 4.4); ctx.stroke();
    // 깃털 (두 쌍)
    ctx.fillStyle = s.type === 'earrow' ? '#c8e88a' : '#ffe8a3';
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-10, -5.4); ctx.lineTo(-8, -0.6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-10, 5.4); ctx.lineTo(-8, 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-11, -2.8); ctx.lineTo(-10, -0.4); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* --- 이펙트 --- */
  function drawFx(f) {
    const p = f.t / f.life;
    ctx.save();
    if (f.type === 'slash') {
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot || 0);
      const sweep = -1.1 + p * 2.1;
      ctx.globalAlpha = (1 - p) * 0.95;
      ctx.strokeStyle = f.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = 9 * (1 - p) + 1.5;
      ctx.beginPath(); ctx.arc(0, 0, f.r * (0.72 + p * 0.5), sweep - 0.5, sweep + 0.5); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4 * (1 - p) + 1;
      ctx.beginPath(); ctx.arc(0, 0, f.r * (0.72 + p * 0.5), sweep - 0.42, sweep + 0.42); ctx.stroke();
    } else if (f.type === 'boom') {
      const r = f.r * (0.35 + p * 0.85);
      const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      grd.addColorStop(0, 'rgba(255,255,235,.98)');
      grd.addColorStop(0.45, 'rgba(255,180,90,.85)');
      grd.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.globalAlpha = 1 - p * 0.7;
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = (1 - p) * 0.8;
      ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 2.5 * (1 - p);
      ctx.beginPath(); ctx.arc(f.x, f.y, r * 1.05, 0, TAU); ctx.stroke();
    } else if (f.type === 'shock' || f.type === 'ring') {
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = f.color || '#ffe0a0';
      ctx.lineWidth = 3.4 * (1 - p) + 0.8;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.4 + p * 1.5), f.r * (0.18 + p * 0.6) * (f.wide ? 1 : 0.5), 0, 0, TAU); ctx.stroke();
    } else if (f.type === 'wave') {
      // v10 — 무기 궤적이 지나간 자리의 충격 웨이브(달걀형 호)
      ctx.translate(f.x, f.y);
      ctx.rotate((f.rot || 0) + (f.spin || 0) * p);
      ctx.scale(1, 0.78);
      ctx.lineCap = 'round';
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = f.color || '#fff2c0';
      ctx.lineWidth = (f.w || 5) * (1 - p) + 0.8;
      ctx.beginPath(); ctx.arc(0, 0, (f.r || 18) * (0.55 + p * 1.35), -1.0, 1.0); ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (f.w || 5) * 0.5 * (1 - p) + 0.6;
      ctx.beginPath(); ctx.arc(0, 0, (f.r || 18) * (0.55 + p * 1.15), -0.85, 0.85); ctx.stroke();
    } else if (f.type === 'castRing') {
      // v10 — 마법 시전진 (발밑에서 돌아가는 룬 링)
      ctx.translate(f.x, f.y - (f.dy || 14));
      ctx.scale(1, 0.42);
      ctx.rotate(p * 2.6 * (f.dir || 1));
      const rr = (f.r || 16) * (0.6 + p * 0.55);
      ctx.globalAlpha = (1 - p) * 0.92;
      ctx.strokeStyle = f.color || '#9fe8ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, rr * 0.66, 0, TAU); ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.75;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rr * 0.72, Math.sin(a) * rr * 0.72);
        ctx.lineTo(Math.cos(a) * rr * 1.06, Math.sin(a) * rr * 1.06);
        ctx.stroke();
      }
    } else if (f.type === 'pillar') {
      ctx.globalAlpha = (1 - p) * 0.7;
      const grd = ctx.createLinearGradient(f.x, f.y - 70, f.x, f.y);
      grd.addColorStop(0, 'rgba(160,255,200,0)');
      grd.addColorStop(0.6, f.color || 'rgba(143,240,188,.8)');
      grd.addColorStop(1, 'rgba(143,240,188,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(f.x - f.r * (1 - p), f.y - 70, f.r * 2 * (1 - p) + 3, 70);
    } else if (f.type === 'line') {
      ctx.globalAlpha = (1 - p);
      ctx.strokeStyle = f.color; ctx.lineWidth = f.w * (1 - p) + 1;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x0, f.y0); ctx.lineTo(f.x1, f.y1); ctx.stroke();
    } else if (f.type === 'spark') {
      ctx.globalAlpha = (1 - p);
      ctx.strokeStyle = f.color; ctx.lineWidth = f.w * (1 - p) + 0.6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - (f.vx || 0) * 0.03, f.y - (f.vy || 0) * 0.03); ctx.stroke();
    } else if (f.type === 'puff' || f.type === 'dust') {
      ctx.fillStyle = f.color || '#f0e6cf';
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.beginPath(); ctx.arc(f.x, f.y - p * 12, f.r * (0.6 + p), 0, TAU); ctx.fill();
    } else if (f.type === 'heal') {
      ctx.strokeStyle = '#8ff0bc'; ctx.lineWidth = 2;
      ctx.globalAlpha = 1 - p;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(f.x + (i - 1) * 7, f.y - 12 - p * 22 - i * 4, 3 + i, 0, TAU); ctx.stroke();
      }
    } else if (f.type === 'muzzle') {
      const grd = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (0.6 + p));
      grd.addColorStop(0, 'rgba(255,255,255,.95)'); grd.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = grd; ctx.globalAlpha = 1 - p;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.6 + p), 0, TAU); ctx.fill();
    } else if (f.type === 'ghost') {
      ctx.globalAlpha = 1;
      artUnit(f.art, f.x, f.y, f.hpx || 46, false, { ds: 1, bob: 0, tilt: 0, alpha: (1 - p) * 0.35, flash: 0.35 * (1 - p) });
    } else if (f.type === 'release') {
      // 시위 놓는 섬광 + 방향선
      ctx.globalAlpha = (1 - p) * 0.95;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.ang || 0);
      ctx.strokeStyle = f.color || '#ffe8a3'; ctx.lineWidth = 2.2 * (1 - p) + 0.6;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(4 + p * 10, i * 3);
        ctx.lineTo(16 + p * 26, i * 7);
        ctx.stroke();
      }
      const gr = ctx.createRadialGradient(2, 0, 0, 2, 0, 14);
      gr.addColorStop(0, 'rgba(255,255,255,.9)');
      gr.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(2, 0, 14, 0, TAU); ctx.fill();
    } else if (f.type === 'hitSpark') {
      ctx.translate(f.x, f.y);
      ctx.rotate(f.ang || 0);
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = '#fffdf0';
      ctx.beginPath(); ctx.arc(0, 0, 5 * (1 - p) + 2, 0, TAU); ctx.fill();
      ctx.strokeStyle = f.color || '#fff3b0'; ctx.lineWidth = 1.8 * (1 - p) + 0.6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.4;
        const r0 = 4 + p * 6, r1 = 8 + p * 14;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
      }
    } else if (f.type === 'stuck') {
      ctx.globalAlpha = Math.min(1, (1 - p) * 2.2);
      ctx.translate(f.x, f.y - 3);
      ctx.rotate(f.ang || 0);
      ctx.strokeStyle = f.color || '#e8c07a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(3, 0); ctx.stroke();
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(2, -2); ctx.lineTo(2, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = f.color || '#e8c07a';
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-3, -3); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill();
    } else if (f.type === 'target') {
      ctx.globalAlpha = (1 - p);
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 12 + p * 20, (12 + p * 20) * 0.5, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }

  /* ============================================================
     PNG 유닛 그리기 (영웅 · 보스)
     ============================================================ */
  const SIL = {};
  function silhouetteCv(path) {
    if (SIL[path]) return SIL[path];
    const s = img(path);
    if (!s || !s.ok) return null;
    const H0 = 150, W0 = Math.max(1, Math.round(s.el.width * H0 / s.el.height));
    const c = document.createElement('canvas');
    c.width = W0; c.height = H0;
    const g2 = c.getContext('2d');
    g2.drawImage(s.el, 0, 0, W0, H0);
    g2.globalCompositeOperation = 'source-in';
    g2.fillStyle = '#ffffff';
    g2.fillRect(0, 0, W0, H0);
    SIL[path] = c;
    return c;
  }

  /* v8 — 표시 크기별 1:1 프리스케일 캐시.
     예전에는 매 프레임 160px 스프라이트를 25~44px 로 축소해 그렸고(대군전에서 소프트웨어
     래스터라이저가 픽셀당 보간), 250+ 스프라이트에서 프레임 시간의 60% 이상을 먹었다.
     기기 픽셀 높이로 한 번만 축소해 두고 drawImage 를 1:1 로 쓰면 보간이 사라진다. */
  /* ============================================================
     v10 — 액션 프레임(달리기·공격·피격) 메타
     assets/anim/{이름}_{idle|run1|run2|atk|hit}.webp
     hk: 프레임 캔버스 높이 / 초상 높이 (몸 높이는 그대로, 무기 들어올린 만큼 캔버스가 큼)
     sh: 몸통 폭 / 초상 높이 (그림자 가로 크기 — 캔버스 여백에 영향받지 않게)
     ============================================================ */
  const ANIM = {
    goma: { sh: 0.8219, f: { idle:{h:1.0,ax:0.4033}, run1:{h:0.9094,ax:0.2222}, run2:{h:0.9031,ax:0.2691}, atk:{h:0.8406,ax:0.6028}, hit:{h:0.9062,ax:0.3364} } },
    auden: { sh: 0.8213, f: { idle:{h:1.0,ax:0.5342}, run1:{h:0.9373,ax:0.64}, run2:{h:0.9436,ax:0.6154}, atk:{h:0.8809,ax:0.5859}, hit:{h:0.9122,ax:0.5502} } },
    sophie: { sh: 0.8, f: { idle:{h:1.0,ax:0.4801}, run1:{h:0.9594,ax:0.7718}, run2:{h:0.9219,ax:0.6538}, atk:{h:0.9344,ax:0.4712}, hit:{h:0.8625,ax:0.5804} } },
    infantry: { sh: 0.9469, f: { idle:{h:1.0,ax:0.5199}, run1:{h:0.9187,ax:0.4764}, run2:{h:0.9313,ax:0.4525}, atk:{h:0.8938,ax:0.5016}, hit:{h:0.8625,ax:0.4351} } },
    spear: { sh: 0.8375, f: { idle:{h:1.0,ax:0.5285}, run1:{h:0.7812,ax:0.5116}, run2:{h:0.7625,ax:0.4344}, atk:{h:0.7562,ax:0.4048}, hit:{h:0.9375,ax:0.7551} } },
    crossbow: { sh: 0.8531, f: { idle:{h:1.0,ax:0.3232}, run1:{h:0.975,ax:0.6285}, run2:{h:0.9844,ax:0.4979}, atk:{h:0.9969,ax:0.4597}, hit:{h:0.9156,ax:0.5322} } },
    shield: { sh: 0.7875, f: { idle:{h:1.0,ax:0.5408}, run1:{h:0.9219,ax:0.6037}, run2:{h:0.9313,ax:0.6094}, atk:{h:0.8938,ax:0.5305}, hit:{h:0.8781,ax:0.56} } },
    priest: { sh: 0.8711, f: { idle:{h:1.0,ax:0.4672}, run1:{h:0.9906,ax:0.5975}, run2:{h:0.9906,ax:0.6266}, atk:{h:1.4371,ax:0.5127}, hit:{h:0.9119,ax:0.48} } },
    mage: { sh: 0.9156, f: { idle:{h:1.0,ax:0.4}, run1:{h:0.9375,ax:0.4487}, run2:{h:0.9313,ax:0.3586}, atk:{h:0.8844,ax:0.3287}, hit:{h:0.9,ax:0.257} } },
    cavalry: { sh: 1.0594, f: { idle:{h:1.0,ax:0.5205}, run1:{h:0.75,ax:0.3916}, run2:{h:0.7375,ax:0.5825}, atk:{h:0.8,ax:0.3347}, hit:{h:0.7625,ax:0.6314} } },
    goblin: { sh: 0.9313, f: { idle:{h:1.0,ax:0.4528}, run1:{h:1.0625,ax:0.4868}, run2:{h:1.0781,ax:0.5773}, atk:{h:1.4312,ax:0.4164}, hit:{h:0.9031,ax:0.6465} } },
    goblinBow: { sh: 1.0125, f: { idle:{h:1.0,ax:0.4777}, run1:{h:0.95,ax:0.6122}, run2:{h:0.9219,ax:0.6364}, atk:{h:0.9531,ax:0.5402}, hit:{h:0.9563,ax:0.6211} } },
    goblinBrute: { sh: 0.9375, f: { idle:{h:1.0,ax:0.5159}, run1:{h:0.9125,ax:0.5962}, run2:{h:0.9563,ax:0.5361}, atk:{h:1.3438,ax:0.4068}, hit:{h:0.9,ax:0.434} } },
    wolf: { sh: 0.9844, f: { idle:{h:1.0,ax:0.5175}, run1:{h:0.9437,ax:0.2796}, run2:{h:0.9594,ax:0.4267}, atk:{h:0.8781,ax:0.4028}, hit:{h:0.8531,ax:0.4321} } },
    wolfWhite: { sh: 0.8969, f: { idle:{h:1.0,ax:0.5}, run1:{h:0.9281,ax:0.5479}, run2:{h:0.9812,ax:0.5184}, atk:{h:0.9594,ax:0.5146}, hit:{h:0.9031,ax:0.4233} } },
    wolfShaman: { sh: 0.8307, f: { idle:{h:1.0,ax:0.582}, run1:{h:0.9185,ax:0.578}, run2:{h:0.884,ax:0.5947}, atk:{h:1.0345,ax:0.5079}, hit:{h:0.9592,ax:0.461} } },
    bossGoblin: { sh: 0.9062, f: { idle:{h:1.0,ax:0.5485}, run1:{h:0.95,ax:0.5429}, run2:{h:0.9437,ax:0.5591}, atk:{h:1.0188,ax:0.6838}, hit:{h:0.9125,ax:0.5102} } },
    bossWolf: { sh: 0.9125, f: { idle:{h:1.0,ax:0.5734}, run1:{h:1.0344,ax:0.5321}, run2:{h:1.0063,ax:0.5811}, atk:{h:1.0063,ax:0.521}, hit:{h:0.9437,ax:0.5333} } },
    bossGolem: { sh: 1.2375, f: { idle:{h:1.0,ax:0.4785}, run1:{h:1.0,ax:0.4909}, run2:{h:1.0,ax:0.6168}, atk:{h:1.2531,ax:0.5378}, hit:{h:0.9031,ax:0.5088} } },
    bossDragon: { sh: 1.15, f: { idle:{h:1.0,ax:0.506}, run1:{h:1.0094,ax:0.5606}, run2:{h:1.0063,ax:0.4622}, atk:{h:0.9844,ax:0.4685}, hit:{h:1.0063,ax:0.4507} } }
  };
  const ANIM_POSES = ['idle', 'run1', 'run2', 'atk', 'hit'];
  function animKey(p) {
    const m = /([^/\\]+)\.(?:png|webp|jpg)$/i.exec(p || '');
    return m ? m[1] : '';
  }
  function hasAnim(path) { return !!ANIM[animKey(path)]; }
  /* 상태 → 프레임. 공격 > 피격 > 이동 > 대기 순 */
  function poseOf(u, atk, walk, dead) {
    if (dead) return 'hit';
    if (atk > 0) return atk > 0.30 ? 'atk' : 'idle';
    if (u && u.hit > 0.085) return 'hit';
    if (u && u.moving) return Math.sin((walk || 0) * 1.6) > 0 ? 'run1' : 'run2';
    return 'idle';
  }

  const PRE = {};
  let PRE_N = 0;
  function preSprite(path, hDev, flip, white) {
    const key = path + '|' + hDev + '|' + (flip ? 'f' : 'n') + (white ? 'w' : '');
    let c = PRE[key];
    if (c) return c;
    const s = img(path);
    const src = s && s.ok ? (s.cv || buildSprite(path)) : null;
    if (!src) return null;
    const wDev = Math.max(1, Math.round(hDev * (src.width / Math.max(1, src.height))));
    c = document.createElement('canvas');
    c.width = wDev; c.height = hDev;
    const g2 = c.getContext('2d');
    g2.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in g2) g2.imageSmoothingQuality = 'high';
    if (flip) { g2.translate(wDev, 0); g2.scale(-1, 1); }
    g2.drawImage(src, 0, 0, wDev, hDev);
    if (white) {
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.globalCompositeOperation = 'source-in';
      g2.fillStyle = '#ffffff';
      g2.fillRect(0, 0, wDev, hDev);
    }
    c._cw = wDev / DPR; c._ch = hDev / DPR;
    PRE[key] = c; PRE_N++;
    if (PRE_N > 2600) { /* 안전 상한 — 오래된 것부터 비운다 (v10 액션 프레임으로 5배 사용) */ Object.keys(PRE).slice(0, 700).forEach(function (k) { delete PRE[k]; }); PRE_N -= 700; }
    return c;
  }
  function preDev(hpx) { return Math.max(4, Math.round(hpx * DPR / 2) * 2); }

  function artUnit(path, x, y, hpx, flip, o) {
    o = o || {};
    // v10 — 상태(idle/move/attack/hit)별 액션 프레임 전환.
    // 프레임은 초상과 같은 픽셀 스케일로 타이트 크롭되어 있고,
    //   f[pose].h  = 프레임 높이 / 초상 높이  (그리기 높이 = hpx * h)
    //   f[pose].ax = 몸의 정렬 기준 x 비율(발 접점) — 프레임마다 중심이 달라도 흔들리지 않게
    //   sh        = 몸통 폭 / 초상 높이 (그림자 크기)
    let ax = 0.5, hm = 1;
    if (o.pose) {
      const key = animKey(path);
      const A = ANIM[key];
      const F = A && A.f[o.pose];
      if (F) {
        const ap = 'assets/anim/' + key + '_' + o.pose + '.webp';
        const a0 = img(ap);
        // 프레임이 아직 로드되지 않았으면 초상화로 폴백(배틀 첫 프레임 깜박임 방지)
        if (a0 && a0.ok) {
          path = ap; hm = F.h; ax = F.ax;
          if (o.shw == null) o.shw = hpx * A.sh;
          if (window.__ANIMDBG) { window.__ANIMDBG[o.pose] = (window.__ANIMDBG[o.pose] || 0) + 1; window.__ANIMDBG.last = key + ':' + o.pose; }
        }
      }
    }
    if (flip) ax = 1 - ax;
    const s = img(path);
    const ds = o.ds || 1;
    const h = hpx * hm;
    const aspect = s && s.ok ? (s.aspect || (s.el.width / Math.max(1, s.el.height))) : 0.8;
    const w = h * aspect;
    const bw = o.shw == null ? w : o.shw;
    const lift = o.bob || 0;
    // 그림자 (바운스에 따라 신축) — 저부하 모드에서는 생략
    if (o.shadowAlpha === 0) { /* skip */ } else {
    ctx.save();
    ctx.globalAlpha = (o.shadowAlpha == null ? 0.24 : o.shadowAlpha) * (1 - (o.death || 0) * 0.7);
    ctx.fillStyle = '#1c2a1a';
    ctx.beginPath();
    ctx.ellipse(x + (o.dx || 0) * 0.4, y + 1.5, Math.max(5, bw * (0.34 - lift * 0.006)), Math.max(2.4, 3.4 * ds), 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    }
    const src = s && s.ok ? (s.cv || buildSprite(path)) : null;
    if (!src) {
      ctx.save();
      ctx.fillStyle = 'rgba(240,230,200,.9)';
      ctx.beginPath(); ctx.ellipse(x, y - h * 0.4, w * 0.3, h * 0.4, 0, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }
    const hDev = preDev(h);
    const pre = preSprite(path, hDev, flip, false);
    const rot = (o.tilt || 0) + (o.rot || 0);
    const squash = !!(o.squash && o.squash !== 1);
    const alpha = o.alpha == null ? 1 : o.alpha;
    // 빠른 경로 — 회전·찍힘이 없으면 변환 없이 기기 픽셀 1:1 로 바로 찍는다
    if (pre && !rot && !squash) {
      const px = Math.round((x + (o.dx || 0)) * DPR) / DPR;
      const py = Math.round((y - lift + (o.dy || 0)) * DPR) / DPR;
      ctx.globalAlpha = alpha;
      ctx.drawImage(pre, px - pre._cw * ax, py - pre._ch, pre._cw, pre._ch);
      if (o.flash > 0.05) {
        const sil = preSprite(path, hDev, flip, true);
        if (sil) { ctx.globalAlpha = Math.min(0.88, o.flash) * alpha; ctx.drawImage(sil, px - sil._cw * ax, py - sil._ch, sil._cw, sil._ch); }
      }
      ctx.globalAlpha = 1;
      return;
    }
    const draw = pre || src;
    const dw = pre ? pre._cw : w, dh = pre ? pre._ch : h;
    ctx.save();
    ctx.translate(x + (o.dx || 0), y - lift + (o.dy || 0));
    if (rot) ctx.rotate(rot);
    if (squash) ctx.scale(1 / o.squash, o.squash);
    if (!pre) ctx.scale(flip ? -1 : 1, 1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(draw, -dw * ax, -dh, dw, dh);
    if (o.flash > 0.05) {
      const sil = pre ? preSprite(path, hDev, flip, true) : silhouetteCv(path);
      if (sil) {
        ctx.globalAlpha = Math.min(0.88, o.flash) * alpha;
        if (pre) ctx.drawImage(sil, -sil._cw * ax, -sil._ch, sil._cw, sil._ch);
        else ctx.drawImage(sil, -w * ax, -h, w, h);
      }
    }
    ctx.restore();
  }


  /* ============================================================
     병사 · 몬스터 — 영웅과 같은 오리지널 SD 일러스트(portraits)를
     오프스크린 캐시에서 drawImage 로 그린다. (도형/도트 chibiBody 폐기)
     ============================================================ */
  function portraitOf(cls) {
    const c = GS.CLASSES && GS.CLASSES[cls];
    if (c && c.img) return c.img;
    const e = GS.ENEMIES && GS.ENEMIES[cls];
    if (e && e.img) return e.img;
    return 'assets/portraits/infantry.png';
  }

  /* 발밑 팀 링 — 아군 병사만 (영웅·몬스터와 한눈에 구분, 체력바·이름 없음) */
  function miniRing(u, x, y, hpx) {
    if (!u || u.side !== 'ally' || QUALITY < 1) return;
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = u.core ? 'rgba(255,214,110,.9)' : 'rgba(150,200,255,.8)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.ellipse(x, y + 0.9, hpx * 0.3, hpx * 0.11, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  /* 병사·몬스터 공격 궤적 — 프레임 없이 swing 값으로 그린다 */
  function miniTrail(kind, x, y, hpx, face, p) {
    const hx = x + face * hpx * 0.26, hy = y - hpx * 0.48;
    ctx.save();
    ctx.lineCap = 'round';
    if (kind === 'spear' || kind === 'lance') {
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = '#fff6d0'; ctx.lineWidth = Math.max(1, hpx * 0.085);
      ctx.beginPath(); ctx.moveTo(hx - face * hpx * 0.12, hy); ctx.lineTo(hx + face * hpx * 0.9, hy + 1); ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.5;
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(1, hpx * 0.05);
      ctx.beginPath(); ctx.moveTo(hx, hy - hpx * 0.09); ctx.lineTo(hx + face * hpx * 0.72, hy - hpx * 0.07); ctx.stroke();
    } else if (kind === 'bow' || kind === 'crossbow' || kind === 'shortbow') {
      const bx = hx + face * hpx * 0.38;
      const gr = ctx.createRadialGradient(bx, hy, 0, bx, hy, hpx * 0.5);
      gr.addColorStop(0, 'rgba(255,250,220,.85)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(bx, hy, hpx * 0.5, 0, TAU); ctx.fill();
    } else if (kind === 'staff' || kind === 'staffBig') {
      const bx = hx + face * hpx * 0.33, by = hy - hpx * 0.14;
      const gr = ctx.createRadialGradient(bx, by, 0, bx, by, hpx * 0.6);
      gr.addColorStop(0, 'rgba(224,250,255,.92)'); gr.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(bx, by, hpx * 0.6, 0, TAU); ctx.fill();
    } else if (kind === 'bite') {
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, hpx * 0.06);
      for (let i = 0; i < 3; i++) {
        const a = -0.55 + i * 0.5;
        ctx.beginPath();
        ctx.moveTo(hx + Math.cos(a) * hpx * 0.26, hy + Math.sin(a) * hpx * 0.26);
        ctx.lineTo(hx + Math.cos(a) * hpx * 0.8, hy + Math.sin(a) * hpx * 0.8);
        ctx.stroke();
      }
    } else {
      // 검 · 몽둥이 — 베기 호
      ctx.translate(hx, hy);
      ctx.scale(face, 1);
      ctx.rotate(-1.7 + p * 1.15);
      ctx.globalAlpha = (1 - p) * 0.9;
      ctx.strokeStyle = '#fffdf0'; ctx.lineWidth = Math.max(1, hpx * 0.1 * (1 - p) + 0.5);
      ctx.beginPath(); ctx.arc(hpx * 0.32, 0, hpx * 0.44, -0.8, 0.8); ctx.stroke();
      ctx.globalAlpha = (1 - p) * 0.5;
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(1, hpx * 0.06);
      ctx.beginPath(); ctx.arc(hpx * 0.28, 0, hpx * 0.3, -0.65, 0.65); ctx.stroke();
    }
    ctx.restore();
  }

  /* 병사 · 몬스터 1마리 그리기 — 달리기 바운스/틸트, 공격 런지/반동 */
  function drawMiniSprite(cls, wolf, m, u, t, x, y, hpx, flip) {
    const path = portraitOf(cls);
    const face = flip ? -1 : 1;
    const moving = !!(u && u.moving);
    const wk = (m.walkPh || 0) + ((u && u.walk) || 0);
    const anim = hasAnim(path);
    let bob = 0, tilt = 0, lunge = 0, trail = null;
    if (m.swing != null) {
      const s = clamp(m.swing, 0, 1);
      // v6: 예비동작(뒤로 당김) → 힘찬 런지
      let wind = 0, punch = 0;
      if (s < 0.3) wind = s / 0.3;
      else punch = Math.sin(((s - 0.3) / 0.7) * PI);
      lunge = (punch * 0.62 - wind * 0.2) * hpx * face * (anim ? 0.7 : 1);
      tilt = -(punch * 0.20 + wind * 0.06) * face;
      bob = (-punch * 0.12 + wind * 0.02) * hpx * (anim ? 0.5 : 1);
      if (punch > 0.42 && !anim) trail = { kind: m.swingKind || (wolf ? 'bite' : 'sword'), p: punch };
    } else if (moving) {
      bob = Math.abs(Math.sin(wk)) * hpx * 0.17 * (anim ? 0.5 : 1);
      tilt = Math.sin(wk * 2) * 0.07 * face * (anim ? 0.4 : 1);
    } else {
      bob = Math.sin(t * 2.1 + (m.ph || 0)) * hpx * 0.028;
    }
    miniRing(u, x, y, hpx);
    const pose = poseOf(u, m.swing != null ? m.swing : 0, wk, u && !u.alive);
    // 대군전(저부하 모드)에서는 25px 병사의 4도 틸트를 생략하고 변환 없는 블릿으로 그린다
    artUnit(path, x + lunge, y, hpx, flip, { bob: bob, tilt: QUALITY < 1 ? 0 : tilt, flash: QUALITY < 1 ? 0 : (m.flash || 0), shadowAlpha: QUALITY < 1 ? 0 : 0.2, pose: pose });
    if (trail) miniTrail(trail.kind, x + lunge, y, hpx, face, trail.p);
  }

  /* v11 — 유닛을 아담하게: 영웅 34/29, 병사·몬스터 19 내외로 줄여 대군 밀도를 높였다 */
  function heroHpx(u) {
    return (u.core ? 34 : 32) * SC() * (u.bossScale || 1);
  }

  /* ---------------- 체력바/말풍선 ---------------- */
  function hpBar(u, y, w) {
    const pct = clamp(u.hp / u.maxHp, 0, 1);
    const ww = w || Math.max(24, u.size * 2.1);
    ctx.fillStyle = 'rgba(16,22,26,.5)';
    ctx.fillRect(u.x - ww / 2 - 1, y - 1, ww + 2, 5);
    ctx.fillStyle = u.side === 'ally' ? (pct > 0.5 ? '#5ee08a' : pct > 0.25 ? '#f4c95d' : '#ef5b5b') : '#ff6b6b';
    ctx.fillRect(u.x - ww / 2, y, Math.max(0.5, ww * pct), 3);
    if (u.shield > 0) {
      const sp = clamp(u.shield / u.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(150,230,255,.95)';
      ctx.fillRect(u.x - ww / 2, y + 3.6, Math.max(0.5, ww * sp), 2);
    }
  }

  function drawBubble(u) {
    const txt = u.bubble.text;
    ctx.save();
    ctx.font = '11px "Jua", sans-serif';
    const tw = Math.min(168, ctx.measureText(txt).width + 16);
    const x = clamp(u.x, tw / 2 + 4, WORLD.w - tw / 2 - 4);
    const y = Math.max(4, (u.badgeY != null ? u.badgeY : u.y - 46) - 28);
    ctx.fillStyle = 'rgba(255,253,243,.97)';
    ctx.strokeStyle = 'rgba(20,25,40,.75)';
    ctx.lineWidth = 1.3;
    rr(x - tw / 2, y, tw, 20, 8); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 4, y + 19); ctx.lineTo(x + 3, y + 25); ctx.lineTo(x + 5, y + 19); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#20263a';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, y + 10.5);
    ctx.restore();
  }


  /* ============================================================
     HUD · 컷인 · 종료
     ============================================================ */
  let lastRallyTxt = '';
  const HUD = { sk: [], cd: [], bossW: -1, bossShown: null, rallyTxt: '' };
  function hudEls() {
    if (HUD.el) return;
    HUD.el = true;
    for (let k = 1; k <= 3; k++) {
      HUD.sk[k] = document.getElementById('sk' + k);
      HUD.cd[k] = document.getElementById('sk' + k + 'cd');
      HUD.cd[k]._n = '';
    }
    HUD.bossBar = document.getElementById('bossBar');
    HUD.bossFill = document.getElementById('bossFill');
    HUD.rally = document.getElementById('btnRally');
  }
  function updateHud() {
    if (!B) return;
    hudEls();
    for (let k = 1; k <= 3; k++) {
      const btn = HUD.sk[k], cdEl = HUD.cd[k];
      if (!btn || !cdEl) continue;
      const cd = B.cds[k];
      const txt = cd > 0 ? String(Math.ceil(cd)) : '';
      if (txt !== cdEl._n) {
        cdEl.textContent = txt;
        btn.classList.toggle('cooling', cd > 0);
        btn.classList.toggle('ready', cd <= 0);
        cdEl._n = txt;
      }
    }
    const boss = B.enemies.find(function (e) { return e.alive && e.boss; });
    if (boss) {
      if (HUD.bossShown !== true) { HUD.bossBar.hidden = false; HUD.bossShown = true; }
      const w = Math.max(0, (boss.hp / boss.maxHp) * 100);
      if (Math.abs(w - HUD.bossW) > 0.4) { HUD.bossFill.style.width = w + '%'; HUD.bossW = w; }
    } else if (HUD.bossShown !== false) {
      if (!B.spawnQueue || !B.spawnQueue.some(function (q) { return q.g.type.indexOf('boss') === 0; })) {
        HUD.bossBar.hidden = true; HUD.bossShown = false;
      }
    }
    const rb = HUD.rally;
    if (rb) {
      const off = B.rally.cd > 0;
      const txt = off ? String(Math.ceil(B.rally.cd)) : (B.rally.t > 0 ? '집결!' : 'ready');
      if (txt !== lastRallyTxt) {
        rb.querySelector('.rally-cd').textContent = off ? Math.ceil(B.rally.cd) : '';
        rb.classList.toggle('off', off);
        rb.classList.toggle('on', B.rally.t > 0);
        lastRallyTxt = txt;
      }
    }
  }

  let cutinTimer = null;
  function showCutin(path, title, sub, opt) {
    const el = document.getElementById('cutin');
    if (!el) return;
    opt = opt || {};
    const im = document.getElementById('cutinImg');
    im.src = path;
    document.getElementById('cutinTag').textContent = opt.tag || 'SKILL';
    document.getElementById('cutinTitle').textContent = title;
    document.getElementById('cutinSub').textContent = sub || '';
    el.className = 'cin-' + (opt.kind || 'blue');
    el.hidden = false;
    const banner = el.querySelector('.cutin-banner');
    if (banner) {
      banner.style.animation = 'none';
      void banner.offsetWidth;
      banner.style.animation = '';
    }
    clearTimeout(cutinTimer);
    cutinTimer = setTimeout(function () { el.hidden = true; }, 1150);
  }
  Battle.showCutin = showCutin;

  let msgTimer = null;
  function showMsg(text, dur) {
    const el = document.getElementById('battleMsg');
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { el.classList.remove('on'); }, (dur || 1) * 1000);
  }
  Battle.showMsg = showMsg;

  /* ---------------- 종료 ---------------- */
  function finish() {
    if (B.win) {
      if (GS.Sound) GS.Sound.victory();
      const stageName = B.isBounty ? '일일 현상수배' : '스테이지 ' + B.stageNo + ' · ' + B.stage.name;
      if (B.isBounty) {
        const r = GS.completeBounty();
        GS.state.loseCount = GS.state.loseCount || 0;
        GS.save();
        UI.overlay('<div class="result-hero win"><div class="rh-emoji">' + GS.ic('scroll') + '</div><h3>현상수배 완료!</h3>' +
          '<p class="muted small">' + esc(stageName) + '</p></div>' +
          '<div class="reward-grid"><div class="reward-cell"><b>+' + GS.fmt(r.gold || 0) + '</b><small>' + GS.ic('coin') + ' 골드</small></div>' +
          '<div class="reward-cell"><b>' + GS.ic('gem') + ' ' + (r.stone || 0) + ' + ' + GS.ic('claw') + ' 2</b><small>전리품</small></div></div>' +
          '<p class="small muted" style="text-align:center">내일 다시 현상수배가 올라옵니다.</p>' +
          '<div class="ov-actions"><button class="btn btn-primary" data-act="ov-close">마을로</button></div>');
      } else {
        const res = GS.clearStage(B.stageNo, B.loot);
        UI.showResult({
          stageName: stageName,
          reward: Object.assign({}, res.reward, { stone: res.reward.stone }),
          levelUps: res.levelUps,
          next: B.stageNo + 1,
          part: res.part || null,
          camp: !!res.camp
        });
        if (res.levelUps && res.levelUps.length) setTimeout(function () { if (GS.Sound) GS.Sound.levelup(); }, 950);
      }
    } else {
      if (GS.Sound) GS.Sound.defeat();
      GS.failStage();
      UI.showFail({ stageName: B.name, stageNo: B.stageNo });
    }
  }

  Battle.stop = function () {
    if (GS.Sound && GS.Sound.playBgm) GS.Sound.playBgm('town');
    if (B) B.paused = true;
    cancelAnimationFrame(rafId);
    rafId = 0;
    lastT = 0;
    const bb = document.getElementById('bossBar'); if (bb) bb.hidden = true;
    const bm = document.getElementById('battleMsg'); if (bm) bm.classList.remove('on');
    const ci = document.getElementById('cutin'); if (ci) ci.hidden = true;
    B = null;
  };

  Battle.state = function () { return B; };

  /* ---------------- 이미지 ---------------- */
  const IMG = {};
  /* 전장용 고화질 오프스크린 캐시 — 320px 원본을 160px 높이로 한 번만 축소해 두고
     매 프레임 drawImage 로 그린다 (병사 100명 + 적 30마리에서도 FPS 유지) */
  const SPR_H = 160;
  function buildSprite(path) {
    const s = IMG[path];
    if (!s || !s.ok || s.cv) return s ? s.cv : null;
    const w = Math.max(1, Math.round(s.el.width * SPR_H / Math.max(1, s.el.height)));
    const c = document.createElement('canvas');
    c.width = w; c.height = SPR_H;
    const g2 = c.getContext('2d');
    g2.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in g2) g2.imageSmoothingQuality = 'high';
    g2.drawImage(s.el, 0, 0, w, SPR_H);
    s.cv = c; s.cvW = w;
    return c;
  }
  function sprite(path) {
    const s = IMG[path];
    if (!s || !s.ok) return null;
    return s.cv || buildSprite(path);
  }
  function img(path) {
    if (!path) return null;
    if (!IMG[path]) {
      const el = new Image();
      IMG[path] = { el: el, ok: false, cv: null, cvW: 0, aspect: 0.8 };
      el.onload = function () {
        const s2 = IMG[path];
        s2.ok = true;
        s2.aspect = el.width / Math.max(1, el.height);
        buildSprite(path);
      };
      el.src = path;
    }
    return IMG[path];
  }
  function preloadArt() {
    // v10 — 액션 프레임(달리기·공격·피격) 먼저
    Object.keys(ANIM).forEach(function (n) {
      ANIM_POSES.forEach(function (p) { img('assets/anim/' + n + '_' + p + '.webp'); });
    });
    GS.CORE.forEach(function (c) { img(c.portrait); });
    Object.keys(GS.CLASSES).forEach(function (k) { img(GS.CLASSES[k].img); });
    Object.keys(GS.ENEMIES).forEach(function (k) { img(GS.ENEMIES[k].img); });
    // 병사·몬스터도 같은 portraits 일러스트를 쓴다 (v5)
    Object.keys(GS.CLASSES).forEach(function (k) { img(portraitOf(k)); });
    Object.keys(GS.ENEMIES).forEach(function (k) { img(portraitOf(k)); });
    ['assets/cutins/sk1_goma.webp', 'assets/cutins/sk2_auden.webp', 'assets/cutins/sk3_sophie.webp'].forEach(function (p) { img(p); });
  }
  Battle.preloadArt = preloadArt;

  /* 검증용 훅 */
  /* 검증용 — 적을 즉시 추가 (Playwright QA) */
  Battle._testSpawn = function (n, yPct) {
    if (!B) return 0;
    const types = ['goblin', 'goblinBow', 'goblinBrute'];
    for (let i = 0; i < (n || 3); i++) {
      B.enemies.push(makeEnemy(types[i % 3], yPct == null ? 0.2 + (i % 3) * 0.3 : yPct, 0.5));
    }
    return B.enemies.length;
  };

  /* 검증용 — 보스 즉시 등장 (Playwright QA) */
  Battle._testBoss = function (type) {
    if (!B) return 0;
    const e = makeEnemy(type || 'bossGoblin', 0.5);
    const f = field();
    e.x = f.x1 - 70; e.y = f.y0 + (f.y1 - f.y0) * 0.5;
    e.wp = 99;
    B.enemies.push(e);
    document.getElementById('bossBar').hidden = false;
    document.getElementById('bossName').textContent = e.name;
    CAM.x = e.x - 60; CAM.hold = 2.4; clampCam();
    return B.enemies.length;
  };

  Battle._rig = {
    mini: drawMiniSprite, miniPath: portraitOf, art: artUnit, gear: GEAR, state: function () { return B; },
    sprite: sprite,
    sprites: function () {
      return Object.keys(IMG).map(function (k) {
        const s = IMG[k];
        return { path: k, ok: s.ok, cached: !!s.cv, w: s.cv ? s.cv.width : 0, h: s.cv ? s.cv.height : 0 };
      });
    },
    setCtx: function (c) { ctx = c; },
    setFlash: setFlash,
    field: field, routes: ROUTES
  };

})(window);
