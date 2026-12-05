/* ============================================================
   《꼬마용병생존기》 v4 — 탑뷰 전장 · 지휘관 직접 조종 · 화살 · 컷인
   · 위에서 내려다보는 전장: 왼쪽 우리 성문/방벽, 오른쪽 2~3갈래 흙길
   · 강고마 터치 드래그(조이스틱)/탭 이동 + WASD, 집결(나를 따르라)
   · 활 시위 당김 → 화살 궤적/화살비, 스킬 컷인 배너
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

  /* 전장 범위 — 왼쪽은 성벽, 나머지는 들판 */
  function field() { return { x0: 58, y0: 10, x1: W - 8, y1: H - 10 }; }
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

  /* 3갈래 흙길 (정규화 좌표) — 오른쪽 위/가운데/아래에서 성문 앞으로 합류 */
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
    if (ROAD_DOTS && ROAD_DOTS.w === W && ROAD_DOTS.h === H) return ROAD_DOTS.pts;
    const pts = [];
    ROUTES.forEach(function (r) {
      for (let i = 0; i <= 60; i++) pts.push(routeAt(r, i / 60));
    });
    ROAD_DOTS = { w: W, h: H, pts: pts };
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
     탑뷰 전장 배경 — 위에서 내려다본 들판 + 우리 성문/방벽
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
      ground: ['#8ed064', '#63a844', '#4c8f38'], mottle: 'rgba(58,120,44,.18)',
      road: '#cbae76', roadEdge: '#a98d58', roadIn: '#d8bd86', rut: 'rgba(150,120,74,.5)',
      tree: ['#3f8f3a', '#57ab48', '#2c6a2c'], rock: '#9aa094', water: ['#6fc8e0', '#3f9cc0'],
      tuft: 'rgba(46,110,40,.55)', flower: ['#fff6c8', '#ffd6e8', '#ffe36e'], shade: 'rgba(30,70,30,.10)'
    },
    forest: {
      ground: ['#5fae50', '#3d8438', '#2b652e'], mottle: 'rgba(24,64,28,.26)',
      road: '#b29461', roadEdge: '#8a7044', roadIn: '#c3a771', rut: 'rgba(120,92,56,.55)',
      tree: ['#2f7a34', '#469444', '#1d5226'], rock: '#8b9188', water: ['#5fb6c8', '#357f9a'],
      tuft: 'rgba(30,84,34,.6)', flower: ['#ffeaa8', '#e8f7c0', '#ffc8d8'], shade: 'rgba(14,44,20,.16)'
    },
    night: {
      ground: ['#38596a', '#26404f', '#182c3a'], mottle: 'rgba(10,26,38,.32)',
      road: '#7a6a55', roadEdge: '#584c3c', roadIn: '#8a795f', rut: 'rgba(70,58,44,.55)',
      tree: ['#1f3a44', '#2c5054', '#14282f'], rock: '#5c6672', water: ['#2e6b86', '#1d4c66'],
      tuft: 'rgba(90,150,140,.4)', flower: ['#b9f0ff', '#d8e8ff', '#9fe0c0'], shade: 'rgba(4,14,24,.26)'
    },
    rock: {
      ground: ['#9a9488', '#7a7466', '#5c564a'], mottle: 'rgba(60,56,46,.26)',
      road: '#b09a7c', roadEdge: '#8a7860', roadIn: '#c0aa8c', rut: 'rgba(96,82,64,.5)',
      tree: ['#5f7a4a', '#6f8c54', '#465c38'], rock: '#9aa0a2', water: ['#5fa8b8', '#3a7f92'],
      tuft: 'rgba(90,96,70,.45)', flower: ['#cfe8ff', '#e8e0c0', '#b7e0d0'], shade: 'rgba(40,36,28,.18)'
    },
    volcano: {
      ground: ['#6b4a40', '#4a3029', '#2c1c1a'], mottle: 'rgba(24,10,10,.34)',
      road: '#5e463c', roadEdge: '#402e28', roadIn: '#6e544a', rut: 'rgba(30,20,18,.5)',
      tree: ['#3a2a24', '#4a352c', '#241714'], rock: '#5a4a48', water: ['#ff8a3c', '#c0431a'],
      tuft: 'rgba(90,50,36,.5)', flower: ['#ffb070', '#ff7a3c', '#ffd0a0'], shade: 'rgba(20,6,6,.28)'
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

  function treeTop(g, x, y, r, pal, kind) {
    g.save();
    g.fillStyle = 'rgba(12,26,14,.26)';
    g.beginPath(); g.ellipse(x + r * 0.42, y + r * 0.52, r * 1.05, r * 0.52, 0.2, 0, TAU); g.fill();
    g.fillStyle = '#5a3f24';
    g.beginPath(); g.ellipse(x, y + r * 0.1, r * 0.16, r * 0.14, 0, 0, TAU); g.fill();
    const blob = function (ox, oy, rr2, col) {
      g.fillStyle = col;
      g.beginPath(); g.arc(x + ox, y + oy, rr2, 0, TAU); g.fill();
    };
    if (kind === 'pine') {
      g.fillStyle = pal.tree[2];
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU - PI / 2;
        const rad = i % 2 ? r * 0.72 : r * 1.1;
        if (i === 0) g.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.86);
        else g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.86);
      }
      g.closePath(); g.fill();
      g.fillStyle = pal.tree[1];
      g.beginPath(); g.arc(x - r * 0.12, y - r * 0.16, r * 0.62, 0, TAU); g.fill();
      g.fillStyle = pal.tree[0];
      g.beginPath(); g.arc(x - r * 0.26, y - r * 0.3, r * 0.34, 0, TAU); g.fill();
    } else {
      g.fillStyle = 'rgba(18,36,20,.55)';
      g.beginPath(); g.arc(x, y, r * 1.04, 0, TAU); g.fill();
      blob(0, 0, r, pal.tree[2]);
      blob(-r * 0.2, -r * 0.16, r * 0.8, pal.tree[1]);
      blob(-r * 0.34, -r * 0.3, r * 0.5, pal.tree[0]);
      blob(r * 0.36, -r * 0.06, r * 0.34, pal.tree[1]);
      g.strokeStyle = 'rgba(16,32,18,.32)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(x, y, r * 0.99, 0, TAU); g.stroke();
      g.globalAlpha = 0.5;
      blob(-r * 0.42, -r * 0.4, r * 0.18, 'rgba(235,255,200,.9)');
      g.globalAlpha = 1;
    }
    g.restore();
  }

  function bushTop(g, x, y, r, pal) {
    g.save();
    g.fillStyle = 'rgba(12,26,14,.22)';
    g.beginPath(); g.ellipse(x + r * 0.3, y + r * 0.36, r, r * 0.45, 0, 0, TAU); g.fill();
    g.fillStyle = pal.tree[2];
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = pal.tree[1];
    g.beginPath(); g.arc(x - r * 0.22, y - r * 0.2, r * 0.68, 0, TAU); g.fill();
    g.fillStyle = pal.tree[0];
    g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.34, 0, TAU); g.fill();
    g.restore();
  }

  function rockTop(g, x, y, r, col) {
    g.save();
    g.fillStyle = 'rgba(10,14,12,.22)';
    g.beginPath(); g.ellipse(x + r * 0.3, y + r * 0.4, r * 1.05, r * 0.55, 0.2, 0, TAU); g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - r, y + r * 0.3);
    g.lineTo(x - r * 0.5, y - r * 0.75);
    g.lineTo(x + r * 0.35, y - r * 0.85);
    g.lineTo(x + r, y + r * 0.1);
    g.lineTo(x + r * 0.5, y + r * 0.62);
    g.lineTo(x - r * 0.45, y + r * 0.6);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.beginPath();
    g.moveTo(x - r * 0.5, y - r * 0.7); g.lineTo(x + r * 0.3, y - r * 0.8);
    g.lineTo(x + r * 0.1, y - r * 0.2); g.lineTo(x - r * 0.45, y - r * 0.1);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,30,26,.35)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x - r * 0.1, y - r * 0.1); g.lineTo(x + r * 0.15, y + r * 0.5); g.stroke();
    g.restore();
  }

  function pond(g, x, y, rx, ry, pal) {
    g.save();
    const grd = g.createRadialGradient(x - rx * 0.2, y - ry * 0.2, 2, x, y, rx);
    grd.addColorStop(0, pal.water[0]);
    grd.addColorStop(1, pal.water[1]);
    g.fillStyle = 'rgba(70,90,60,.35)';
    g.beginPath(); g.ellipse(x + 3, y + 3, rx + 4, ry + 3, 0, 0, TAU); g.fill();
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(x - rx * 0.15, y - ry * 0.2, rx * 0.55, ry * 0.4, 0.2, PI * 1.05, PI * 1.85); g.stroke();
    g.globalAlpha = 0.5;
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 4; i++) {
      g.beginPath(); g.ellipse(x + rnd(-rx * 0.5, rx * 0.5), y + rnd(-ry * 0.4, ry * 0.4), rnd(3, 9), 1.2, 0, 0, TAU); g.fill();
    }
    g.restore();
  }

  /* 우리 성문 · 성벽 (화면 왼쪽 세로) */
  function paintGate(g, pal, theme) {
    const wallW = 54;
    const stone = theme === 'volcano' ? ['#6a544e', '#513f3a', '#3a2b29'] :
      theme === 'night' ? ['#59616f', '#454c58', '#2f3540'] :
        theme === 'rock' ? ['#84817a', '#6a675f', '#4c4942'] : ['#8a8b8f', '#6e7077', '#51535b'];
    // 그림자
    g.fillStyle = 'rgba(8,14,18,.34)';
    g.fillRect(wallW - 4, 0, 14, H);
    // 성벽 본체
    const grd = g.createLinearGradient(0, 0, wallW, 0);
    grd.addColorStop(0, stone[2]); grd.addColorStop(0.45, stone[0]); grd.addColorStop(1, stone[1]);
    g.fillStyle = grd;
    g.fillRect(0, 0, wallW, H);
    // 돌 블록
    const rng = mulberry32(77);
    for (let y = 0; y < H; y += 15) {
      const off = ((y / 15) % 2) * 10;
      for (let x = -off; x < wallW; x += 22) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,.11)' : 'rgba(0,0,0,.10)';
        g.beginPath(); g.roundRect ? g.roundRect(x + 1.5, y + 1.5, 19, 11.5, 2.6) : g.rect(x + 1.5, y + 1.5, 19, 11.5); g.fill();
        g.strokeStyle = 'rgba(20,20,24,.24)'; g.lineWidth = 0.8;
        g.beginPath(); g.roundRect ? g.roundRect(x + 1.5, y + 1.5, 19, 11.5, 2.6) : g.rect(x + 1.5, y + 1.5, 19, 11.5); g.stroke();
      }
    }
    // 안쪽 크레넬(톱니) 그림자
    g.fillStyle = 'rgba(10,14,20,.35)';
    for (let y = 4; y < H; y += 18) g.fillRect(wallW - 8, y, 8, 9);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let y = 4; y < H; y += 18) g.fillRect(wallW - 8, y, 8, 3);

    // 망루 2기 (위/아래)
    [H * 0.16, H * 0.84].forEach(function (ty, idx) {
      g.save();
      g.fillStyle = 'rgba(10,16,20,.35)';
      g.beginPath(); g.ellipse(38, ty + 22, 30, 14, 0, 0, TAU); g.fill();
      g.fillStyle = stone[1];
      g.beginPath(); g.arc(34, ty, 25, 0, TAU); g.fill();
      g.fillStyle = stone[0];
      g.beginPath(); g.arc(32, ty - 2, 20, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(20,20,24,.4)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(34, ty, 25, 0, TAU); g.stroke();
      // 목재 지붕
      g.fillStyle = theme === 'volcano' ? '#4a2a24' : '#7a3a30';
      g.beginPath(); g.arc(34, ty, 15, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.2)';
      g.beginPath(); g.arc(30, ty - 4, 9, 0, TAU); g.fill();
      g.fillStyle = '#e8c262';
      g.beginPath(); g.arc(34, ty, 3.4, 0, TAU); g.fill();
      // 깃발
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(34, ty - 15); g.lineTo(34, ty - 40); g.stroke();
      g.fillStyle = idx ? '#4a7fd4' : '#d63a34';
      g.beginPath();
      g.moveTo(34, ty - 40);
      g.quadraticCurveTo(48, ty - 37, 58, ty - 30);
      g.quadraticCurveTo(46, ty - 30, 34, ty - 24);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.arc(42, ty - 32, 3, 0, TAU); g.fill();
      g.restore();
    });

    // 성문 (가운데) — 탑뷰 통로 + 안쪽으로 열린 나무문
    const gy = H * 0.5;
    g.save();
    // 통로 바닥 (안쪽 어둠)
    g.fillStyle = 'rgba(5,8,12,.92)';
    g.beginPath();
    if (g.roundRect) g.roundRect(4, gy - 26, 54, 52, 4); else g.rect(4, gy - 26, 54, 52);
    g.fill();
    // 통로 돌바닥 결
    g.strokeStyle = 'rgba(130,130,130,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      g.beginPath(); g.moveTo(8 + i * 10, gy - 24); g.lineTo(8 + i * 10, gy + 24); g.stroke();
    }
    // 따뜻한 등불 (문 안쪽)
    const lgw = g.createRadialGradient(30, gy, 2, 30, gy, 24);
    lgw.addColorStop(0, 'rgba(255,216,140,.95)');
    lgw.addColorStop(0.5, 'rgba(255,184,86,.42)');
    lgw.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = lgw;
    g.beginPath(); g.arc(30, gy, 24, 0, TAU); g.fill();
    // 문틀 (위·아래 기둥)
    [gy - 34, gy + 26].forEach(function (py) {
      g.fillStyle = stone[1];
      g.beginPath();
      if (g.roundRect) g.roundRect(38, py, 20, 10, 3); else g.rect(38, py, 20, 10);
      g.fill();
      g.strokeStyle = 'rgba(20,20,24,.5)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.fillRect(39, py + 1, 18, 2.5);
    });
    // 활짝 열린 나무문 두 장 (안쪽 벽에 붙어 있음)
    g.fillStyle = '#7a4a2a';
    g.beginPath(); g.moveTo(56, gy - 27); g.lineTo(40, gy - 33); g.lineTo(40, gy - 27); g.lineTo(56, gy - 21); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(56, gy + 27); g.lineTo(40, gy + 33); g.lineTo(40, gy + 27); g.lineTo(56, gy + 21); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(40,24,12,.7)'; g.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(54 - i * 5, gy - 26 + i); g.lineTo(41 - i * 0.2, gy - 31 + i * 1.5); g.stroke();
      g.beginPath(); g.moveTo(54 - i * 5, gy + 26 - i); g.lineTo(41 - i * 0.2, gy + 31 - i * 1.5); g.stroke();
    }
    g.fillStyle = '#c9a24a';
    g.beginPath(); g.arc(44, gy - 27, 1.6, 0, TAU); g.fill();
    g.beginPath(); g.arc(44, gy + 27, 1.6, 0, TAU); g.fill();
    // 문 앞 빛 웅덩이 (길 위)
    const spill = g.createRadialGradient(62, gy, 2, 62, gy, 34);
    spill.addColorStop(0, 'rgba(255,216,150,.26)');
    spill.addColorStop(1, 'rgba(255,200,110,0)');
    g.fillStyle = spill;
    g.beginPath(); g.ellipse(62, gy, 34, 30, 0, 0, TAU); g.fill();
    // 횃불 2개 (문 양옆)
    [gy - 44, gy + 44].forEach(function (by) {
      g.fillStyle = '#4a3a2a'; g.fillRect(50, by - 3, 6, 9);
      const fg = g.createRadialGradient(53, by - 6, 1, 53, by - 6, 16);
      fg.addColorStop(0, 'rgba(255,246,190,1)');
      fg.addColorStop(0.4, 'rgba(255,180,70,.8)');
      fg.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = fg;
      g.beginPath(); g.arc(53, by - 6, 16, 0, TAU); g.fill();
    });
    g.restore();
    // 성벽 깃발 (우리편)
    for (let i = 0; i < 4; i++) {
      const fy = H * (0.27 + i * 0.155);
      if (Math.abs(fy - H * 0.5) < 62) continue;
      g.fillStyle = '#d63a34';
      g.beginPath();
      g.moveTo(50, fy - 11); g.lineTo(58, fy - 5); g.lineTo(50, fy + 1); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,220,120,.9)';
      g.beginPath(); g.arc(53, fy - 5, 1.6, 0, TAU); g.fill();
    }

    // 방벽 말뚝(성문 앞)
    [H * 0.30, H * 0.70].forEach(function (by) {
      g.save();
      for (let i = 0; i < 4; i++) {
        const px = 66 + (i % 2) * 7, py = by - 16 + i * 9;
        g.strokeStyle = '#6b4526'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + 11, py + 3); g.stroke();
        g.strokeStyle = '#d9c9a8'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(px + 11, py + 3); g.lineTo(px + 15, py + 4); g.stroke();
      }
      g.restore();
    });
  }

  function paintScene(g, theme) {
    const pal = PAL[theme] || PAL.meadow;
    const f = field();
    const rng = mulberry32(theme.length * 977 + Math.round(W));
    // 바닥
    const gg = g.createLinearGradient(0, 0, 0, H);
    gg.addColorStop(0, pal.ground[0]);
    gg.addColorStop(0.55, pal.ground[1]);
    gg.addColorStop(1, pal.ground[2]);
    g.fillStyle = gg; g.fillRect(0, 0, W, H);

    // 얼룩 (풀밭 결)
    for (let i = 0; i < 70; i++) {
      const x = rng() * W, y = rng() * H, r = 12 + rng() * 40;
      g.fillStyle = pal.mottle;
      g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rng() * 0.5), rng() * PI, 0, TAU); g.fill();
    }
    // 큰 빛/그늘 덩어리
    for (let i = 0; i < 8; i++) {
      const x = rng() * W, y = rng() * H;
      const rad = g.createRadialGradient(x, y, 0, x, y, 70 + rng() * 90);
      rad.addColorStop(0, pal.shade);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rad; g.beginPath(); g.arc(x, y, 90 + rng() * 80, 0, TAU); g.fill();
    }

    // 흙길 3갈래 + 성문 앞 합류로
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    ROUTES.forEach(function (r) {
      const pts = routePts(r);
      g.strokeStyle = 'rgba(40,40,30,.18)'; g.lineWidth = 40;
      smoothPath(g, pts); g.stroke();
      g.strokeStyle = pal.roadEdge; g.lineWidth = 36;
      smoothPath(g, pts); g.stroke();
      g.strokeStyle = pal.road; g.lineWidth = 29;
      smoothPath(g, pts); g.stroke();
      g.strokeStyle = pal.roadIn; g.lineWidth = 17;
      smoothPath(g, pts); g.stroke();
      // 수레바퀴 자국
      g.strokeStyle = pal.rut; g.lineWidth = 1.6;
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
    });
    // 길가 자갈
    for (let i = 0; i < 90; i++) {
      const r = ROUTES[Math.floor(rng() * ROUTES.length)];
      const p = routeAt(r, rng());
      const a = rng() * TAU, rr2 = 12 + rng() * 9;
      const x = p.x + Math.cos(a) * rr2, y = p.y + Math.sin(a) * rr2 * 0.9;
      g.fillStyle = rng() > 0.5 ? 'rgba(240,232,206,.5)' : 'rgba(120,104,74,.42)';
      g.beginPath(); g.ellipse(x, y, 1.4 + rng() * 2.2, 1.1 + rng() * 1.6, rng() * PI, 0, TAU); g.fill();
    }
    g.restore();

    // 물가 (초원/숲)
    if (theme === 'meadow') pond(g, W * 0.44, H * 0.15, 40, 20, pal);
    if (theme === 'forest') pond(g, W * 0.62, H * 0.83, 44, 22, pal);
    if (theme === 'night') pond(g, W * 0.70, H * 0.35, 34, 17, pal);

    // 풀 포기 / 꽃
    const tuftN = theme === 'rock' || theme === 'volcano' ? 60 : 150;
    for (let i = 0; i < tuftN; i++) {
      const x = f.x0 + rng() * (W - f.x0), y = rng() * H;
      if (nearRoad(x, y, 20)) continue;
      const s = 0.7 + rng() * 0.9;
      g.strokeStyle = pal.tuft; g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x - 2.8 * s, y - 4.6 * s);
      g.moveTo(x, y); g.lineTo(x + 0.6 * s, y - 6 * s);
      g.moveTo(x, y); g.lineTo(x + 3 * s, y - 3.6 * s);
      g.stroke();
    }
    if (theme !== 'rock' && theme !== 'volcano') {
      for (let i = 0; i < 34; i++) {
        const x = f.x0 + rng() * (W - f.x0), y = rng() * H;
        if (nearRoad(x, y, 22)) continue;
        g.fillStyle = pal.flower[i % pal.flower.length];
        for (let k = 0; k < 3; k++) {
          g.beginPath(); g.arc(x + (k - 1) * 2.4, y + (k % 2) * 1.6, 1.5, 0, TAU); g.fill();
        }
      }
    }

    // 바위 / 통나무 / 버섯 / 수정
    for (let i = 0; i < (theme === 'rock' ? 26 : 12); i++) {
      const x = f.x0 + 20 + rng() * (W - f.x0 - 30), y = 20 + rng() * (H - 40);
      if (nearRoad(x, y, 28)) continue;
      rockTop(g, x, y, 5 + rng() * 9, pal.rock);
    }
    if (theme === 'forest' || theme === 'night') {
      for (let i = 0; i < 7; i++) {
        const x = f.x0 + 30 + rng() * (W - 70), y = 30 + rng() * (H - 60);
        if (nearRoad(x, y, 30)) continue;
        g.save(); g.translate(x, y); g.rotate(rng() * PI);
        g.fillStyle = 'rgba(20,30,20,.25)'; g.beginPath(); g.ellipse(2, 2, 17, 5, 0, 0, TAU); g.fill();
        g.fillStyle = '#6b4a2e'; g.beginPath(); g.roundRect ? g.roundRect(-16, -4, 32, 8, 4) : g.rect(-16, -4, 32, 8); g.fill();
        g.strokeStyle = 'rgba(60,40,24,.8)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(-10, -1); g.lineTo(8, -1); g.stroke();
        g.restore();
      }
      for (let i = 0; i < 9; i++) {
        const x = f.x0 + 26 + rng() * (W - 60), y = 24 + rng() * (H - 50);
        if (nearRoad(x, y, 24)) continue;
        g.fillStyle = '#e8dcc0'; g.beginPath(); g.ellipse(x, y - 2, 3.2, 2.2, 0, PI, TAU); g.fill();
        g.fillStyle = '#c85a4a'; g.beginPath(); g.ellipse(x, y - 3.4, 3.4, 2.2, 0, 0, PI); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1, y - 4, 0.8, 0, TAU); g.fill();
      }
    }
    if (theme === 'rock') {
      for (let i = 0; i < 7; i++) {
        const x = f.x0 + 30 + rng() * (W - 70), y = 30 + rng() * (H - 60);
        if (nearRoad(x, y, 28)) continue;
        g.save();
        const cg = g.createRadialGradient(x, y, 1, x, y, 16);
        cg.addColorStop(0, 'rgba(180,245,255,.9)');
        cg.addColorStop(1, 'rgba(90,200,255,0)');
        g.fillStyle = cg; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill();
        g.fillStyle = '#bfeaff';
        g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 4, y); g.lineTo(x, y + 8); g.lineTo(x - 4, y); g.closePath(); g.fill();
        g.restore();
      }
    }
    if (theme === 'volcano') {
      for (let i = 0; i < 9; i++) {
        const x = f.x0 + 20 + rng() * (W - 50), y = 20 + rng() * (H - 40);
        if (nearRoad(x, y, 26)) continue;
        g.save();
        g.strokeStyle = 'rgba(255,130,50,.85)'; g.lineWidth = 2 + rng() * 2; g.lineCap = 'round';
        g.shadowColor = '#ff7a2e'; g.shadowBlur = 10;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 10 + rng() * 14, y + rng() * 10 - 5);
        g.lineTo(x + 22 + rng() * 12, y + rng() * 14 - 7);
        g.stroke();
        g.restore();
      }
    }

    // 나무숲 — 테마별 밀도
    const treeN = theme === 'forest' ? 46 : theme === 'night' ? 40 : theme === 'meadow' ? 16 : theme === 'rock' ? 10 : 6;
    const trees = [];
    for (let i = 0; i < treeN * 2; i++) {
      const x = f.x0 + 16 + rng() * (W - f.x0 - 24), y = 12 + rng() * (H - 24);
      if (nearRoad(x, y, 34)) continue;
      if (x < f.x0 + 30) continue;
      trees.push({ x: x, y: y, r: 9 + rng() * 8, kind: (theme === 'forest' || theme === 'rock') && rng() > 0.55 ? 'pine' : 'round' });
      if (trees.length >= treeN) break;
    }
    trees.sort(function (a, b) { return a.y - b.y; });
    trees.forEach(function (t) { treeTop(g, t.x, t.y, t.r, pal, t.kind); });

    // 관목
    for (let i = 0; i < (theme === 'meadow' ? 14 : 10); i++) {
      const x = f.x0 + 24 + rng() * (W - f.x0 - 40), y = 20 + rng() * (H - 40);
      if (nearRoad(x, y, 26)) continue;
      bushTop(g, x, y, 5 + rng() * 5, pal);
    }

    // 성문/성벽
    paintGate(g, pal, theme);

    // 채광 / 비네트
    if (theme === 'night') {
      const mg = g.createRadialGradient(W * 0.72, H * 0.16, 6, W * 0.72, H * 0.16, 190);
      mg.addColorStop(0, 'rgba(180,220,255,.20)');
      mg.addColorStop(1, 'rgba(180,220,255,0)');
      g.fillStyle = mg; g.beginPath(); g.arc(W * 0.72, H * 0.16, 190, 0, TAU); g.fill();
    } else if (theme === 'volcano') {
      const vg = g.createRadialGradient(W * 0.55, H * 1.02, 10, W * 0.55, H * 1.02, 260);
      vg.addColorStop(0, 'rgba(255,110,40,.22)');
      vg.addColorStop(1, 'rgba(255,110,40,0)');
      g.fillStyle = vg; g.beginPath(); g.arc(W * 0.55, H * 1.02, 260, 0, TAU); g.fill();
    } else {
      const lg = g.createLinearGradient(W * 0.05, 0, W * 0.8, H);
      lg.addColorStop(0, 'rgba(255,255,220,.16)');
      lg.addColorStop(0.5, 'rgba(255,255,220,.04)');
      lg.addColorStop(1, 'rgba(255,255,220,0)');
      g.fillStyle = lg; g.fillRect(0, 0, W, H);
    }
    const vg2 = g.createRadialGradient(W * 0.5, H * 0.5, H * 0.28, W * 0.5, H * 0.5, H * 0.78);
    vg2.addColorStop(0, 'rgba(0,0,0,0)');
    vg2.addColorStop(1, 'rgba(6,10,18,.42)');
    g.fillStyle = vg2; g.fillRect(0, 0, W, H);
  }

  function buildBackground() {
    if (!canvas) return;
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.round(W * DPR);
    bgCanvas.height = Math.round(H * DPR);
    const g = bgCanvas.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    paintScene(g, B.theme);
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
      hint: 4.2, gatePulse: 0, autoT: 0
    };
    st.settings.speed = st.settings.speed || 1;
    B.speed = st.settings.speed;

    document.getElementById('bossBar').hidden = true;
    document.getElementById('potionLeft').textContent = B.potions;
    document.getElementById('btnSpeed').textContent = '▶ ×' + B.speed;
    document.getElementById('btnAuto').textContent = '🤖 자동 OFF';
    document.getElementById('bhStage').textContent = B.name;
    setWaveLabel();
    UI.show('scr-battle', { noStack: false });
    resize();
    buildBackground();
    buildAllies();
    if (scroll === 'scrollVolley') { scheduleVolley(0.8, 1.5); }
    if (scroll === 'scrollShield') { B.shieldBuff = 12; }
    if (scroll === 'scrollCharge') { B.chargeBuff = 12; }
    spawnWave(0);
    showMsg(isBounty ? '현상수배 시작!' : '웨이브 1!', 1.4);
    lastT = 0;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    bindInput();
  };

  Battle.buildBountyWaves = function (stageNo) {
    const def = GS.bountyToday().def;
    const no = def.stageNo;
    const groups = [];
    for (let w = 0; w < 2; w++) {
      const g = [];
      const n = 4 + w;
      for (let i = 0; i < n; i++) g.push({ type: def.enemy, y: 0.14 + (i * 0.18) % 0.72, delay: i * 0.22 });
      groups.push(g);
    }
    const bossType = no <= 10 ? 'goblinBrute' : 'wolfWhite';
    groups.push([{ type: bossType, y: 0.5, delay: 0.2 }]);
    return { perWave: groups, totalWaves: 3 };
  };

  /* ---------------- 아군 편성 ---------------- */
  /* 부대당 병사 정확히 10명 — 지휘관 뒤 3열 대열 */
  const FORM10 = [
    [-14, -13], [-14, -4.5], [-14, 4.5], [-14, 13.5],
    [-27, -16], [-27, -8], [-27, 0], [-27, 8],
    [-40, -9], [-40, 3]
  ];
  function makeMinis(n, cls, side) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const f = FORM10[i % FORM10.length];
      out.push({
        ox: f[0], oy: f[1],
        sc: 0.92 + ((i * 7) % 5) * 0.035,
        ph: rnd(0, TAU), walkPh: rnd(0, TAU),
        atk: null, kind: 'sword', flash: 0, cls: cls, next: rnd(0.4, 2.4),
        side: side
      });
    }
    return out;
  }

  /* 진형별 10부대 배치 (탑뷰: 성문 앞 3개 열) */
  function formationSlots(items) {
    const f = field();
    const top = f.y0 + 40, bot = f.y1 - 34;
    const span = bot - top;
    const X = function (k) { return f.x0 + (f.x1 - f.x0) * k; };
    const melee = [], mid = [], ranged = [], cav = [];
    items.forEach(function (it) {
      if (it.cls === 'cavalry') cav.push(it);
      else if (it.range >= 140) ranged.push(it);
      else if (it.range >= 60) mid.push(it);
      else melee.push(it);
    });
    melee.sort(function (a, b) { return (b.def || 0) - (a.def || 0); });
    const place = function (list, x, y0, y1) {
      const n = list.length;
      list.forEach(function (it, i) {
        it.x = x;
        it.y = n === 1 ? (y0 + y1) / 2 : y0 + (i / (n - 1)) * (y1 - y0);
        it.rear = x < X(0.2);
      });
    };
    // 지휘관(강고마)은 진형과 무관하게 성문 앞 중앙
    const goma = items.find(function (it) { return it.unit && it.unit.base === 'goma'; });
    const midY = (top + bot) / 2;
    if (goma) { goma.x = X(0.315); goma.y = midY; goma.rear = false; goma.front = true; }
    const others = melee.filter(function (it) { return it !== goma; });
    const form = B.formation;
    if (form === 'ironwall') {
      place(others.concat(cav), X(0.31), top, bot);
      place(mid, X(0.19), top + 26, bot - 26);
      place(ranged, X(0.09), top + 8, bot - 8);
    } else if (form === 'wing') {
      place(melee, X(0.23), top + span * 0.28, top + span * 0.72);
      const wings = cav.concat(ranged);
      wings.forEach(function (it, i) {
        const up = i % 2 === 0;
        const k = Math.floor(i / 2);
        it.x = X(0.33 - (k % 2) * 0.05);
        it.y = up ? top - 6 + k * 30 : bot + 6 - k * 30;
        it.rear = false;
        it.wing = true;
      });
      place(mid, X(0.11), top + 44, bot - 44);
    } else {
      const rest = others;
      if (goma) { goma.x = X(0.345); }
      rest.forEach(function (it, i) {
        const side = i % 2 === 0 ? -1 : 1;
        const rank = Math.floor(i / 2);
        it.x = X(0.27) - rank * 15;
        it.y = (top + bot) / 2 + side * (span * 0.13 + rank * 30);
        it.rear = false;
      });
      place(cav.concat(ranged).concat(mid), X(0.08), top + 10, bot - 10);
    }
    items.forEach(function (it) {
      it.x = clamp(it.x + rnd(-2, 2), f.x0 + 10, X(0.44));
      it.y = clamp(it.y, top - 12, bot + 12);
    });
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
        face: 1, range: s.range, atk: atk, def: def, aspd: s.aspd * buffs.aspd, spd: s.spd * buffs.spd, size: s.size,
        color: s.color, alive: true, atkTimer: rnd(0.2, 0.9),
        swing: 0, swingT: 0, swingDur: 0.5, swingKind: 'sword',
        walk: rnd(0, TAU), moving: false, hit: 0, flash: 0, death: 0,
        buffAtk: 1, buffSpd: 1, buffDef: 1, chargeBuff: 0,
        bubble: null, lunge: 0, miniCls: miniCls, engrave: eng,
        engraveFx: eng === 'goblinHorn' ? '🔥일섬' : eng === 'wolfFang' ? '🎯관통' : eng === 'golemCore' ? '💠쉴드' : eng === 'dragonTooth' ? '🔥화살비' : null,
        hitCount: 0, stoneT: 8, player: isPlayer, bowPull: 0, atkCd: rnd(0.1, 0.5),
        minis: makeMinis(10, it.cls, 'ally')
      });
    });
    B.goma = B.allies.find(function (a) { return a.player; }) || B.allies[0];
    if (B.goma) {
      B.goma.maxHp = B.goma.maxHp;
      B.goma.cmdSpd = 104 * (B.goma.stats.spdFactor || 1);
    }
  }

  function resize() {
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(300, r.width); H = Math.max(300, r.height);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', function () {
    if (!B || !canvas) return;
    const r = canvas.getBoundingClientRect();
    W = Math.max(300, r.width); H = Math.max(300, r.height);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildBackground();
  });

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

  function gearOfEnemy(type) { return GEAR[type] || GEAR.goblin; }

  function makeEnemy(type, yPct) {
    const base = GS.ENEMIES[type];
    const sc = GS.enemyScale(B.stageNo);
    const hp = Math.round(base.hp * sc.hp);
    const isWolf = type === 'wolf' || type === 'wolfWhite';
    const n = base.boss ? 0 : (isWolf ? 4 : 6);
    const route = clamp(Math.floor(clamp(yPct, 0, 1) * 3), 0, 2);
    const start = routeAt(ROUTES[route], 0);
    const f = field();
    return {
      side: 'enemy', type: type, name: base.name, wolf: isWolf,
      hp: hp, maxHp: hp, atk: Math.round(base.atk * sc.atk), def: Math.round(base.def * sc.def),
      aspd: base.aspd, range: base.range, spd: base.spd,
      x: start.x + rnd(4, 40), y: clamp(start.y + rnd(-16, 16), f.y0 + 10, f.y1 - 6),
      route: ROUTES[route], wp: 1, laneY: start.y,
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
  function localXY(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }
  function bindInput() {
    if (inputBound || !canvas) return;
    inputBound = true;
    const down = function (e) {
      if (!B || B.over || B.paused) return;
      if (B.auto) return;
      e.preventDefault();
      const p = localXY(e);
      B.joy = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y, dx: 0, dy: 0, t0: performance.now(), moved: 0 };
      if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { } }
    };
    const move = function (e) {
      if (!B || !B.joy || B.joy.id !== e.pointerId) return;
      e.preventDefault();
      const p = localXY(e);
      const j = B.joy;
      const dx = p.x - j.ox, dy = p.y - j.oy;
      const d = Math.sqrt(dx * dx + dy * dy);
      j.moved = Math.max(j.moved, d);
      const rad = 44;
      const k = d > rad ? rad / d : 1;
      j.x = j.ox + dx * k; j.y = j.oy + dy * k;
      j.dx = d > 6 ? dx / Math.max(d, rad) : 0;
      j.dy = d > 6 ? dy / Math.max(d, rad) : 0;
    };
    const up = function (e) {
      if (!B || !B.joy || B.joy.id !== e.pointerId) return;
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
    window.addEventListener('keydown', function (e) {
      if (!B || B.over) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') B.keys.left = 1;
      else if (k === 'arrowright' || k === 'd') B.keys.right = 1;
      else if (k === 'arrowup' || k === 'w') B.keys.up = 1;
      else if (k === 'arrowdown' || k === 's') B.keys.down = 1;
      else if (k === ' ') { Battle.rally(); e.preventDefault(); }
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
    showMsg('📣 나를 따르라!', 1.0);
    B.shake = Math.max(B.shake, 3);
  };

  /* ---------------- 스킬 ---------------- */
  Battle.skill = function (n) {
    if (!B || B.over || B.paused) return;
    if (B.cds[n] > 0) { UI.toast('아직 쿨타임입니다.'); return; }
    const sk = GS.SKILLS[n - 1];
    const anyEnemy = B.enemies.some(function (e) { return e.alive; });
    if (!anyEnemy && !(B.spawnQueue && B.spawnQueue.length)) { UI.toast('아직 적이 없습니다.'); return; }
    B.cds[n] = sk.cd;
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
    document.getElementById('btnSpeed').textContent = '▶ ×' + B.speed;
  };
  Battle.autoToggle = function () {
    if (!B) return;
    B.auto = !B.auto;
    GS.state.settings.auto = B.auto; GS.save();
    document.getElementById('btnAuto').textContent = B.auto ? '🤖 자동 ON' : '🤖 자동 OFF';
    if (B.auto) { B.cmd.tx = null; B.cmd.ty = null; B.joy = null; showMsg('자동 조종', 0.9); }
    else showMsg('직접 조종 — 드래그 / 탭', 1.1);
  };
  Battle.pause = function (on) {
    if (!B || B.over) return;
    B.paused = on == null ? !B.paused : on;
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
        B.fx.push({ type: 'heal', x: a.x, y: a.y, t: 0, life: .8, r: 17 });
      }
    });
    document.getElementById('potionLeft').textContent = B.potions;
    showMsg('회복 물약!', 0.9);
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
    const sx = a.x + a.face * 12, sy = a.y - (a.core ? 34 : 24);
    const dur = o.dur || (dist({ x: sx, y: sy }, t) / (o.speed || 560));
    B.shots.push({
      type: 'arrow', x: sx, y: sy, x0: sx, y0: sy, tx: t.x + rnd(-4, 4), ty: t.y - 12,
      t: 0, dur: clamp(dur, 0.16, 0.5), target: t, dmg: o.dmg,
      aoe: 0, side: 'ally', color: o.color || '#ffe8a3', arc: o.arc == null ? 20 : o.arc,
      pierce: !!o.pierce, fire: !!o.fire, trail: [], from: a, glow: !!o.glow
    });
    a.bowRelease = 0.18;
    B.fx.push({ type: 'release', x: sx, y: sy, t: 0, life: .18, ang: Math.atan2(t.y - 12 - sy, t.x - sx), color: o.color || '#ffe8a3' });
  }

  /* 무기별 타격 이펙트 */
  function weaponFx(a, kind, tx, ty) {
    const dir = (tx == null ? 1 : Math.sign(tx - a.x) || 1);
    const px = a.x + dir * 16;
    const py = a.y - (a.core ? 34 : 20);
    if (kind === 'mace' || kind === 'club' || kind === 'clubBig') {
      B.fx.push({ type: 'shock', x: px + dir * 12, y: a.y, t: 0, life: .46, r: 26, color: '#ffe0a0' });
      for (let i = 0; i < 5; i++) spark(px + dir * 14 + rnd(-6, 6), a.y - 6 + rnd(-8, 8), '#ffe9b0');
    } else if (kind === 'spear' || kind === 'lance') {
      B.fx.push({ type: 'line', x0: px, y0: py, x1: px + dir * 54, y1: py + 4, t: 0, life: .22, color: '#fff6d0', w: 5 });
      B.fx.push({ type: 'muzzle', x: px + dir * 52, y: py + 4, t: 0, life: .22, r: 11, color: '#ffe9b0' });
    } else if (kind === 'bow' || kind === 'crossbow' || kind === 'shortbow') {
      B.fx.push({ type: 'muzzle', x: a.x + dir * 12, y: a.y - (a.core ? 34 : 22), t: 0, life: .24, r: 15, color: '#fff3b0' });
      B.fx.push({ type: 'ring', x: a.x + dir * 12, y: a.y - (a.core ? 34 : 22), t: 0, life: .26, r: 18, color: '#ffe8a3' });
    } else if (kind === 'staff' || kind === 'staffBig') {
      B.fx.push({ type: 'muzzle', x: a.x + dir * 10, y: a.y - (a.core ? 38 : 24), t: 0, life: .32, r: 16, color: '#9fe8ff' });
    } else {
      const rr2 = a.core ? 32 : 20;
      B.fx.push({ type: 'slash', x: px + dir * 10, y: py, r: rr2, t: 0, life: .3, color: '#ffffff', rot: dir > 0 ? 0.35 : -0.35, dir: dir });
      B.fx.push({ type: 'slash', x: px + dir * 6, y: py + 3, r: rr2 * 0.72, t: 0, life: .26, color: '#ffe9a8', rot: dir > 0 ? 0.55 : -0.55, dir: dir });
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
      if (dmg <= 0) { t.hit = 0.12; t.flash = 0.4; return; }
    }
    t.hp -= dmg;
    t.hit = 0.16; t.flash = 0.55;
    // 피격 밀림 (탑뷰: 타격 방향으로)
    let dx = 1, dy = 0;
    if (from) { dx = t.x - from.x; dy = t.y - from.y; const d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d; }
    else { const a = rnd(0, TAU); dx = Math.cos(a); dy = Math.sin(a); }
    const kb = crit ? 46 : 22;
    t.kbx = (t.kbx || 0) + dx * kb; t.kby = (t.kby || 0) + dy * kb;
    B.lastHit = B.time;
    if (t.side === 'enemy') B.lastEnemyDamage = B.time;
    if (B.nums.length < 16 || crit) {
      B.nums.push({
        x: t.x + rnd(-8, 8), y: t.y - 46, text: (crit ? '★' : '') + dmg, t: 0,
        life: crit ? 0.95 : 0.75, color: color || (t.side === 'enemy' ? '#fff3b0' : '#ff9d9d'),
        vy: -44, size: crit ? 16.5 : 11.5, crit: !!crit
      });
    }
    for (let i = 0; i < (crit ? 6 : 2); i++) spark(t.x + rnd(-9, 9), t.y - 24 + rnd(-12, 12), crit ? '#fff8c0' : '#ffffff');
    if (crit) B.shake = Math.max(B.shake, 6);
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
      B.nums.push({ x: t.x + rnd(-5, 5), y: t.y - 46, text: '+' + got, t: 0, life: .85, color: '#8ff0bc', vy: -32, size: 13 });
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
    if (!B.paused && !B.over) step(dt * B.speed);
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
    commanderTick(dt);
    B.allies.forEach(function (a) { if (a !== B.goma) { if (a.alive) allyTick(a, dt); else a.death += dt; } });
    B.enemies.forEach(function (e) { if (e.alive) enemyTick(e, dt); else e.death += dt; });
    separate(B.allies, 26);
    separate(B.enemies, 20);
    separate(B.allies, B.enemies, 24, true);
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
    const spd = (g.cmdSpd || 104) * (B.chargeBuff > 0 ? 1.22 : 1) * (mag > 1 ? 1 / mag : 1);
    g.moving = false;
    if (inputting && mag > 0.02) {
      const nx = g.x + dx * spd * dt, ny = g.y + dy * spd * dt;
      const f = field();
      g.x = clamp(nx, f.x0 + 4, f.x1);
      g.y = clamp(ny, f.y0 + 10, f.y1 - 2);
      g.walk += dt * 13;
      g.moving = true;
      if (Math.abs(dx) > 0.15) g.face = dx > 0 ? 1 : -1;
      g.dustT = (g.dustT || 0) - dt;
      if (g.dustT <= 0 && B.fx.length < 110) {
        g.dustT = 0.16;
        B.fx.push({ type: 'dust', x: g.x - dx * 8, y: g.y + 1, t: 0, life: .42, r: rnd(4, 8), color: 'rgba(235,226,190,.8)' });
      }
    }
    // 근접 자동 베기 — 사거리 내 적이 있으면
    g.atkCd = (g.atkCd || 0) - dt;
    if (g.atkCd <= 0) {
      let best = null, bd = 1e9;
      B.enemies.forEach(function (e) {
        if (!e.alive) return;
        const d = dist(g, e);
        if (d < 52 && d < bd) { bd = d; best = e; }
      });
      if (best) {
        g.atkCd = 0.58 / (g.aspd || 1);
        g.face = best.x >= g.x ? 1 : -1;
        g.swing = 0.001; g.swingT = 0.46; g.swingDur = 0.46; g.swingKind = 'greatsword';
        squadStrike(g, best, 'greatsword', 0.42);
        weaponFx(g, 'greatsword', best.x, best.y);
        const atk = g.atk * (g.buffAtk || 1) * (B.chargeBuff > 0 ? 1.1 : 1);
        const hitList = B.enemies.filter(function (e) { return e.alive && dist(g, e) < 58; })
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
      u.flash = Math.max(0, u.flash - dt * 3.4);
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
        m.flash = Math.max(0, m.flash - dt * 3);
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
    const step = Math.min(speed * dt, d);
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
      target = pickTarget(a, B.enemies, 340);
    } else {
      // 방어: 자기 레인(성문 앞 대열) 근처의 적만 상대한다
      const pool = B.enemies.filter(function (e) {
        return e.alive && Math.abs(e.y - a.homeY) < 150 && e.x < a.homeX + 190 && e.x > a.homeX - 90;
      });
      target = pickTarget(a, pool, 230);
    }
    // 집결 중에는 지휘관 뒤 대형으로 따라붙는다
    if (rally) {
      const idx = B.allies.indexOf(a);
      const ang = a.homeY < B.goma.y ? -1 : 1;
      const rank = 1 + (idx % 3);
      const gx = B.goma.x - 22 - rank * 8;
      const gy = B.goma.y + ang * (16 + rank * 10);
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
      if (!rally) a.x = clamp(a.x, a.homeX - 40, a.homeX + 86);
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
          B.shots.push({ type: 'heal', x: a.x, y: a.y - 34, tx: hurt.x, ty: hurt.y - 26, x0: a.x, y0: a.y - 34, t: 0, dur: .36, target: hurt, dmg: Math.round(a.atk * 3 + hurt.maxHp * 0.10), side: 'ally', color: '#8ff0bc', arc: 14, trail: [] });
          B.fx.push({ type: 'pillar', x: a.x, y: a.y, t: 0, life: .7, r: 14, color: '#8ff0bc' });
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
              type: 'magic', x: a.x, y: a.y - 34, x0: a.x, y0: a.y - 34, tx: target.x, ty: target.y - 18,
              t: 0, dur: 0.5, target: target, dmg: atk, aoe: 46, side: 'ally', color: '#7fe0ff', arc: 22, trail: []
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
    let target = pickTarget(e, B.allies, 150);
    e.pts = e.pts || routePts(e.route || ROUTES[1]);
    const wp = e.pts[e.wp];
    if (!target && wp) {
      if (dist(e, wp) < 14) e.wp++;
      else {
        e.moving = stepTo(e, wp.x, wp.y, e.spd * 1.05, dt);
        e.face = wp.x >= e.x ? 1 : -1;
        return;
      }
    }
    if (!target) {
      // 성문으로 진군
      const f = field();
      e.moving = stepTo(e, f.x0 + 10, e.laneY || f.y0 + (f.y1 - f.y0) * 0.5, e.spd, dt);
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
            type: 'earrow', x: e.x - e.face * 8, y: e.y - 26, x0: e.x - e.face * 8, y0: e.y - 26,
            tx: target.x, ty: target.y - 14, t: 0, dur: .38, target: target, dmg: e.atk,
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
    ctx.save();
    if (B.shake > 0.5) ctx.translate(rnd(-B.shake, B.shake) * 0.5, rnd(-B.shake, B.shake) * 0.4);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, W, H);
    else { ctx.fillStyle = '#9fd8c0'; ctx.fillRect(0, 0, W, H); }
    drawAmbient(t);

    // 바닥 표시 (목표 지점 · 집결 범위)
    drawGroundMarks(t);

    const all = B.allies.filter(function (a) { return a.alive; }).concat(B.enemies.filter(function (e) { return e.alive; }));
    all.sort(function (p, q) { return p.y - q.y; });
    all.forEach(function (u) { u.side === 'ally' ? drawSquadAlly(u, t) : drawSquadEnemy(u, t); });
    B.allies.forEach(function (a) { if (!a.alive && a.death < 1.6) drawDowned(a); });
    B.shots.forEach(function (s) { drawShot(s); });
    B.fx.forEach(function (f) { drawFx(f); });
    B.nums.forEach(function (n) {
      const a = 1 - n.t / n.life;
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.font = '700 ' + n.size + 'px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = n.crit ? 4.5 : 3.2; ctx.strokeStyle = 'rgba(30,20,10,.75)';
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
      ctx.globalAlpha = 1;
    });
    all.forEach(function (u) { if (u.bubble) drawBubble(u); });
    drawJoystick();
    drawHint();
    if (B.flash > 0) {
      ctx.fillStyle = 'rgba(255,250,220,' + (B.flash * 0.5) + ')';
      ctx.fillRect(0, 0, W, H);
    }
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

  function drawAmbient(t) {
    const theme = B.theme;
    ctx.save();
    if (theme === 'night') {
      for (let i = 0; i < 16; i++) {
        const x = ((i * 83 + t * (7 + i % 5)) % (W + 30)) - 15;
        const y = (i * 61 % (H - 40)) + 20 + Math.sin(t * 1.4 + i) * 10;
        const a = 0.35 + 0.45 * Math.sin(t * 2.4 + i * 1.7);
        const gr = ctx.createRadialGradient(x, y, 0, x, y, 7);
        gr.addColorStop(0, 'rgba(210,255,190,' + a + ')');
        gr.addColorStop(1, 'rgba(150,255,140,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill();
      }
    } else if (theme === 'volcano') {
      for (let i = 0; i < 22; i++) {
        const x = ((i * 71 + Math.sin(t * 0.6 + i) * 24) % W + W) % W;
        const y = H - ((t * (26 + i % 7) + i * 53) % (H + 40));
        ctx.globalAlpha = 0.35 + 0.4 * Math.sin(t * 3 + i);
        ctx.fillStyle = i % 3 ? '#ff9a3c' : '#ffd28a';
        ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3) * 0.7, 0, TAU); ctx.fill();
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const x = ((i * 61 + t * (6 + i % 5)) % (W + 40)) - 20;
        const y = (i * 47 % (H - 40)) + 24 + Math.sin(t * 1.4 + i) * 9;
        ctx.globalAlpha = 0.28 + 0.22 * Math.sin(t * 2 + i);
        ctx.fillStyle = theme === 'rock' ? '#e8e4d0' : '#eaffc0';
        ctx.beginPath(); ctx.ellipse(x, y, 2, 1.2, t + i, 0, TAU); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* --- 아군 부대 그리기 --- */
  function depthScale(y) {
    const f = field();
    return 0.94 + 0.12 * clamp((y - f.y0) / Math.max(1, f.y1 - f.y0), 0, 1);
  }

  function miniOffsets(a, ds) {
    const face = a.face || 1;
    return (a.minis || []).map(function (m, i) {
      return {
        m: m,
        x: a.x + m.ox * ds * face * 1.1 + (i % 2 ? 1.5 : -1.5),
        y: a.y + m.oy * ds + (i % 3) * 1.2
      };
    });
  }

  function heroRing(a, ds, color, w) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = w || 1.4;
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 1.5, 17 * ds, 5 * ds, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function drawSquadAlly(a, t) {
    const ds = depthScale(a.y);
    const moving = a.moving;
    const walk = a.walk || 0;
    const bob = moving ? Math.abs(Math.sin(walk)) * 3.2 : Math.sin(t * 2.2 + (a.ph || 0)) * 0.9;
    const tilt = moving ? Math.sin(walk * 2) * 0.05 : 0;
    const atk = a.swingT > 0 ? a.swing : 0;
    const lunge = atk ? Math.sin(atk * PI) * 9 * (a.face || 1) : 0;
    const shake = a.hit > 0 ? Math.sin(t * 80) * 2.6 * (a.hit / 0.16) : 0;
    const d = a.death || 0;
    const deathP = a.alive ? 0 : clamp(d / 1.1, 0, 1);
    const hpx = heroHpx(a) * ds;

    const items = miniOffsets(a, ds);
    items.push({ leader: true, x: a.x, y: a.y });
    items.sort(function (p, q) { return p.y - q.y; });
    items.forEach(function (it) {
      if (!it.leader) {
        drawMiniSprite(a.miniCls, false, it.m, a, t, it.x, it.y, 19.5 * it.m.sc * ds, (a.face || 1) < 0);
        return;
      }
      if (a.player) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 4);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 21 * ds, 7 * ds, 0, 0, TAU); ctx.stroke();
        ctx.restore();
      } else {
        heroRing(a, ds, a.core ? 'rgba(255,214,110,.75)' : 'rgba(150,205,255,.42)', a.core ? 1.7 : 1.1);
      }
      artUnit(a.artPath, a.x + lunge + shake * 0.5, a.y, hpx, (a.face || 1) < 0, {
        ds: ds, bob: bob, tilt: tilt, flash: a.flash,
        rot: -deathP * 1.25, alpha: 1 - deathP * 0.55, death: deathP,
        dy: deathP * 3
      });
      // 활 당김 오버레이 (영웅 궁수)
      if (atk && (a.swingKind === 'bow' || a.swingKind === 'crossbow') && (a.range >= 90)) {
        drawBowOverlay(a, Math.min(1, atk * 1.7), t);
      }
    });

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
    hpBar(a, topY, a.core ? 32 : 22);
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
    const hx = a.x + face * 12, hy = a.y - (a.core ? 32 : 24);
    const bend = 5.4;
    const back = 13 * pull;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(face, 1);
    ctx.lineCap = 'round';
    // 활대 (휘어진 곡선)
    ctx.strokeStyle = 'rgba(255,238,190,.95)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(bend + pull * 2, 0, 0, 18);
    ctx.stroke();
    // 시위
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(-back, 0); ctx.lineTo(0, 18);
    ctx.stroke();
    // 겨눈 화살
    if (pull < 0.95) {
      const gl = ctx.createLinearGradient(-back, 0, 26, 0);
      gl.addColorStop(0, 'rgba(255,240,180,0)');
      gl.addColorStop(1, 'rgba(255,250,210,1)');
      ctx.strokeStyle = gl; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-back, 0); ctx.lineTo(24, 0); ctx.stroke();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.moveTo(30, 0); ctx.lineTo(22, -3.6); ctx.lineTo(22, 3.6); ctx.closePath(); ctx.fill();
      const gr = ctx.createRadialGradient(27, 0, 0, 27, 0, 9);
      gr.addColorStop(0, 'rgba(255,255,220,.9)');
      gr.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(27, 0, 9, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawSquadEnemy(e, t) {
    const ds = depthScale(e.y);
    const moving = e.moving;
    const walk = e.walk || 0;
    const bob = moving ? Math.abs(Math.sin(walk)) * (e.boss ? 2.4 : 3) : Math.sin(t * 2 + 1) * 1.2;
    const tilt = moving ? Math.sin(walk * 2) * 0.04 : 0;
    const atk = e.swingT > 0 ? e.swing : 0;
    const face = e.face || -1;
    const lunge = atk ? Math.sin(atk * PI) * 9 * face : 0;
    const shake = e.hit > 0 ? Math.sin(t * 80) * 2.4 * (e.hit / 0.16) : 0;
    const d = e.death || 0;
    const deathP = e.alive ? 0 : clamp(d / 1.1, 0, 1);
    const hpx = (e.boss ? (e.type === 'bossDragon' ? 112 : 104) : 30) * (e.bossScale || 1) * ds;

    const items = (e.minis || []).map(function (m) {
      return { m: m, x: e.x - m.ox * ds * face * 0.9, y: e.y + m.oy * ds };
    });
    items.push({ leader: true, x: e.x, y: e.y });
    items.sort(function (p, q) { return p.y - q.y; });
    items.forEach(function (it) {
      if (!it.leader) {
        drawMiniSprite(e.type, !!e.wolf, it.m, e, t, it.x, it.y, (e.wolf ? 26 : 21) * it.m.sc * ds, face < 0);
        return;
      }
      if (e.boss) {
        artUnit(e.img, e.x + lunge + shake * 0.5, e.y, hpx, face < 0, {
          ds: ds, bob: bob, tilt: tilt, flash: e.flash,
          rot: deathP * 1.2, alpha: 1 - deathP * 0.6, death: deathP, dy: deathP * 3
        });
      } else {
        drawMiniSprite(e.type, !!e.wolf, { swing: e.swingT > 0 ? e.swing : null, walkPh: 0, ph: 0.6, sc: 1 },
          e, t, e.x + lunge + shake * 0.5, e.y, (e.wolf ? 30 : 26) * ds, face < 0);
      }
      ctx.save();
      ctx.strokeStyle = e.boss ? 'rgba(255,120,110,.9)' : 'rgba(255,120,110,.28)';
      ctx.lineWidth = e.boss ? 2.2 : 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 1, (e.boss ? 34 : 15) * ds, (e.boss ? 7 : 4.2) * ds, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    });
    const topY = e.y - hpx - 8 * ds;
    e.badgeX = e.x; e.badgeY = topY;
    hpBar(e, topY, e.boss ? 54 : 24);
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
    const j = B.joy;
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
    const txt = B.auto ? '자동 조종 중 — 🤖 버튼으로 직접 조종' : '드래그 또는 탭 — 강고마 직접 조종';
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
    }
    const isArrow = s.type === 'arrow' || s.type === 'earrow' || s.type === 'rain';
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

  function artUnit(path, x, y, hpx, flip, o) {
    o = o || {};
    const s = img(path);
    const ds = o.ds || 1;
    const h = hpx;
    const aspect = s && s.ok ? s.el.width / s.el.height : 0.8;
    const w = h * aspect;
    const lift = o.bob || 0;
    // 그림자 (바운스에 따라 신축)
    ctx.save();
    ctx.globalAlpha = (o.shadowAlpha == null ? 0.24 : o.shadowAlpha) * (1 - (o.death || 0) * 0.7);
    ctx.fillStyle = '#1c2a1a';
    ctx.beginPath();
    ctx.ellipse(x + (o.dx || 0) * 0.4, y + 1.5, Math.max(5, w * (0.34 - lift * 0.006)), Math.max(2.4, 3.4 * ds), 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (!s || !s.ok) {
      ctx.save();
      ctx.fillStyle = 'rgba(240,230,200,.9)';
      ctx.beginPath(); ctx.ellipse(x, y - h * 0.4, w * 0.3, h * 0.4, 0, 0, TAU); ctx.fill();
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.translate(x + (o.dx || 0), y - lift + (o.dy || 0));
    const rot = (o.tilt || 0) + (o.rot || 0);
    if (rot) ctx.rotate(rot);
    if (o.squash && o.squash !== 1) ctx.scale(1 / o.squash, o.squash);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.drawImage(s.el, -w / 2, -h, w, h);
    if (o.flash > 0.05) {
      const sil = silhouetteCv(path);
      if (sil) {
        ctx.globalAlpha = Math.min(0.88, o.flash);
        ctx.drawImage(sil, -w / 2, -h, w, h);
      }
    }
    ctx.restore();
  }


  /* ============================================================
     병사 2등신 카툰 (병과/몬스터 프레임 캐시)
     ============================================================ */
  const CHIBI_THEME = {
    infantry: { helm: 'cap', weapon: 'sword', shield: 'round' },
    spear: { helm: 'cap', weapon: 'spear', shield: null },
    crossbow: { helm: 'hood', weapon: 'crossbow', shield: null },
    shield: { helm: 'cap', weapon: 'sword', shield: 'tower' },
    priest: { helm: 'hood', weapon: 'staff', shield: null },
    mage: { helm: 'hat', weapon: 'staff', shield: null },
    cavalry: { helm: 'cap', weapon: 'lance', shield: null, mount: true },
    goblin: { helm: 'none', weapon: 'club', shield: null, goblin: true },
    goblinBow: { helm: 'none', weapon: 'bow', shield: null, goblin: true },
    goblinBrute: { helm: 'none', weapon: 'clubBig', shield: null, goblin: true, big: true },
    wolfShaman: { helm: 'wolf', weapon: 'staff', shield: null, wolfHead: true }
  };

  function chibiTheme(cls) { return CHIBI_THEME[cls] || CHIBI_THEME.infantry; }

  function ink(fn, fill, lw) {
    ctx.beginPath();
    fn();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = lw == null ? 4.2 : lw;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function chibiBody(g, theme, p) {
    const wk = p.walk || 0;
    const moving = !!p.moving;
    const atk = p.atk;
    const pull = p.pull || 0;
    const isRanged = theme.weapon === 'bow' || theme.weapon === 'shortbow' || theme.weapon === 'crossbow';
    const bob = moving ? Math.abs(Math.sin(wk)) * 5 : Math.sin((p.t || 0) * 2.2 + (p.ph || 0)) * 1.6;
    ctx.save();
    ctx.translate(0, -bob);
    const lean = atk != null ? Math.sin(atk * PI) * 0.16 : moving ? Math.sin(wk * 2) * 0.05 : 0;
    ctx.translate(0, -34); ctx.rotate(lean); ctx.translate(0, 34);

    const legA = moving ? Math.sin(wk) * 0.55 : 0;
    const legB = moving ? -Math.sin(wk) * 0.55 : 0;
    const limb = function (x0, y0, ang, len, w, col) {
      ctx.save(); ctx.translate(x0, y0); ctx.rotate(ang);
      ink(function () { rr(-w / 2, 0, w, len, w * 0.45); }, col);
      ctx.restore();
    };
    // 다리 (짧고 통통)
    const legCol = g.boot || '#5e3a1e';
    limb(-9, -18, legA, 20, 12, legCol);
    limb(9, -18, legB, 20, 12, legCol);

    // 몸통 (동글동글)
    ink(function () { rr(-20, -56, 40, 40, 15); }, g.cloth);
    ink(function () { ctx.ellipse(0, -34, 19, 9, 0, 0, TAU); }, g.clothShade);
    ink(function () { rr(-21, -34, 42, 8, 3.4); }, g.trim || '#5a3a1e', 3.2);
    ink(function () { rr(-6, -34, 12, 8, 3); }, '#e8c262', 2.6);

    // 어깨 (금속)
    if (g.metal) {
      ink(function () { ctx.arc(-18, -52, 7.4, 0, TAU); }, g.metal, 3.4);
      ink(function () { ctx.arc(18, -52, 7.4, 0, TAU); }, g.metal, 3.4);
    }

    // 머리 (2등신 큰 머리)
    const hy = -84, hr = 25;
    if (theme.wolfHead) {
      ink(function () { ctx.arc(0, hy, hr, 0, TAU); }, g.skin, 4.4);
      ink(function () { ctx.moveTo(-19, hy - 16); ctx.lineTo(-23, hy - 34); ctx.lineTo(-6, hy - 24); ctx.closePath(); }, g.skin, 3.6);
      ink(function () { ctx.moveTo(19, hy - 16); ctx.lineTo(23, hy - 34); ctx.lineTo(6, hy - 24); ctx.closePath(); }, g.skin, 3.6);
      ink(function () { ctx.ellipse(10, hy + 9, 13, 9, 0, 0, TAU); }, g.skinShade, 3.4);
      ink(function () { ctx.moveTo(4, hy + 13); ctx.lineTo(8, hy + 19); ctx.lineTo(13, hy + 13); ctx.closePath(); }, '#fff', 2.4);
    } else {
      ink(function () { ctx.arc(0, hy, hr, 0, TAU); }, g.skin, 4.4);
      if (theme.goblin) {
        ink(function () { ctx.moveTo(-22, hy - 4); ctx.lineTo(-40, hy - 16); ctx.lineTo(-22, hy + 8); ctx.closePath(); }, g.skin, 3.4);
        ink(function () { ctx.moveTo(22, hy - 4); ctx.lineTo(40, hy - 16); ctx.lineTo(22, hy + 8); ctx.closePath(); }, g.skin, 3.4);
      }
      // 헬멧/모자
      if (theme.helm === 'cap') {
        ink(function () { ctx.arc(0, hy - 3, hr + 1.5, PI * 1.03, PI * 1.97); ctx.closePath(); }, g.clothShade || '#9c6624', 3.6);
        ink(function () { rr(-hr - 3, hy - 5, hr * 2 + 6, 5.4, 2.6); }, g.metal || '#c9d4e8', 2.8);
      } else if (theme.helm === 'hood') {
        ink(function () { ctx.arc(0, hy, hr + 2.5, PI * 0.92, PI * 2.08); ctx.closePath(); }, g.cloth, 3.8);
      } else if (theme.helm === 'hat') {
        ink(function () { ctx.moveTo(-27, hy - 12); ctx.lineTo(0, hy - 52); ctx.lineTo(27, hy - 12); ctx.closePath(); }, g.cloth, 3.8);
        ink(function () { rr(-30, hy - 13, 60, 7, 3); }, g.clothShade, 3);
        ink(function () { ctx.arc(0, hy - 30, 4.4, 0, TAU); }, '#ffe36e', 2.4);
      } else if (theme.helm === 'wolf') {
        ink(function () { ctx.arc(0, hy - 2, hr + 3, PI * 0.95, PI * 2.05); ctx.closePath(); }, g.cloth, 3.8);
        ink(function () { ctx.moveTo(-20, hy - 18); ctx.lineTo(-27, hy - 40); ctx.lineTo(-8, hy - 26); ctx.closePath(); }, g.skin, 3.2);
        ink(function () { ctx.moveTo(20, hy - 18); ctx.lineTo(27, hy - 40); ctx.lineTo(8, hy - 26); ctx.closePath(); }, g.skin, 3.2);
      } else if (!theme.goblin && g.hair) {
        ink(function () { ctx.arc(0, hy - 4, hr + 1, PI * 1.04, PI * 1.96); ctx.closePath(); }, g.hair, 3.2);
      }
      // 눈 (큰 점)
      ink(function () { ctx.ellipse(-9, hy + 1, 4.6, 5.4, 0, 0, TAU); }, '#1b1d2a', 1.6);
      ink(function () { ctx.ellipse(9, hy + 1, 4.6, 5.4, 0, 0, TAU); }, '#1b1d2a', 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(-10.4, hy - 0.8, 1.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(7.6, hy - 0.8, 1.5, 0, TAU); ctx.fill();
      // 입
      ctx.strokeStyle = 'rgba(60,30,20,.8)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, hy + 11, 6, 0.25, PI - 0.25); ctx.stroke();
    }

    // 팔 + 무기
    const armAng = isRanged
      ? (atk != null ? (-0.34 - Math.min(1, pull) * 0.5) : -0.26)
      : (atk != null ? (-1.15 + atk * 2.5) : (moving ? Math.sin(wk + PI) * 0.35 : -0.12));
    ctx.save();
    ctx.translate(16, -50);
    ctx.rotate(armAng);
    ink(function () { rr(-7, 0, 14, 26, 6); }, g.cloth);
    ink(function () { ctx.arc(0, 27, 6.4, 0, TAU); }, g.skin, 3.2);
    drawChibiWeapon(g, theme.weapon, 0, 26, pull);
    ctx.restore();

    // 반대팔 + 방패
    ctx.save();
    ctx.translate(-17, -50);
    ctx.rotate(moving ? -Math.sin(wk + PI) * 0.3 : 0.12);
    ink(function () { rr(-6, 0, 12, 24, 5.4); }, g.clothShade);
    ctx.restore();
    if (theme.shield === 'tower') {
      ink(function () { rr(-34, -58, 24, 44, 7); }, '#8fa4bd', 4);
      ink(function () { rr(-30, -54, 16, 36, 4); }, '#d9e4f2', 2.6);
      ink(function () { ctx.arc(-22, -36, 6, 0, TAU); }, '#e8c262', 2.6);
    } else if (theme.shield === 'round') {
      ink(function () { ctx.arc(-26, -40, 15, 0, TAU); }, '#b4803c', 4);
      ink(function () { ctx.arc(-26, -40, 8, 0, TAU); }, '#e0c68a', 2.6);
    }
    ctx.restore();
  }

  function drawChibiWeapon(g, kind, hx, hy, pull) {
    const metal = g.metal || '#cdd8ea';
    if (kind === 'spear' || kind === 'lance') {
      ink(function () { rr(-2.6, -6, 5.2, 76, 2.4); }, '#8a5a30', 3);
      ink(function () { ctx.moveTo(0, -34); ctx.lineTo(-7, -12); ctx.lineTo(7, -12); ctx.closePath(); }, metal, 3);
      if (kind === 'lance') ink(function () { ctx.moveTo(2, -26); ctx.lineTo(20, -20); ctx.lineTo(2, -14); ctx.closePath(); }, g.trim || '#c0392b', 2.4);
    } else if (kind === 'sword') {
      ink(function () { rr(-3.4, -34, 6.8, 34, 2.6); }, metal, 3);
      ink(function () { rr(-9, -4, 18, 5, 2.4); }, '#e8c262', 2.6);
      ink(function () { rr(-2.6, 1, 5.2, 10, 2.4); }, '#6b4526', 2.6);
    } else if (kind === 'crossbow') {
      ink(function () { rr(-8, -6, 30, 9, 3.4); }, '#8a5a30', 3);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(-4, -1, 15, -1.9, 1.9); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-4, 12); ctx.stroke();
    } else if (kind === 'staff') {
      ink(function () { rr(-2.4, -30, 4.8, 62, 2.2); }, '#7a5230', 3);
      ink(function () { ctx.arc(0, -36, 8.4, 0, TAU); }, g.trim === '#4a3f8e' ? '#7fe0ff' : '#ffe36e', 3);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g.trim === '#4a3f8e' ? '#7fe0ff' : '#fff3b0';
      ctx.beginPath(); ctx.arc(0, -36, 13, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (kind === 'bow') {
      const pl = Math.max(0, Math.min(1, pull || 0));
      const bend = 2 + pl * 7;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(7, -22);
      ctx.quadraticCurveTo(7 + bend, -2, 7, 18);
      ctx.stroke();
      ctx.strokeStyle = '#5a3a1e'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(7, -22);
      ctx.quadraticCurveTo(7 + bend * 0.5, -2, 7, 18);
      ctx.stroke();
      const nock = 7 - 8 - pl * 8;
      ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(7, -22); ctx.lineTo(nock, -2); ctx.lineTo(7, 18); ctx.stroke();
      if (pl > 0.1) {
        const tipX = 21 - pl * 2;
        ctx.strokeStyle = '#d9b06a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(nock, -2); ctx.lineTo(tipX, -2); ctx.stroke();
        ctx.fillStyle = '#fff6c8';
        ctx.beginPath(); ctx.moveTo(tipX + 5, -2); ctx.lineTo(tipX, -5); ctx.lineTo(tipX, 1); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.6;
        const gg2 = ctx.createRadialGradient(tipX + 2, -2, 0, tipX + 2, -2, 8);
        gg2.addColorStop(0, 'rgba(255,246,196,.95)'); gg2.addColorStop(1, 'rgba(255,220,120,0)');
        ctx.fillStyle = gg2; ctx.beginPath(); ctx.arc(tipX + 2, -2, 8, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (kind === 'club' || kind === 'clubBig') {
      const k = kind === 'clubBig' ? 1.35 : 1;
      ink(function () { rr(-2.4, -6, 4.8, 30 * k, 2.2); }, '#6b4526', 3);
      ink(function () { ctx.ellipse(0, -16 * k, 11 * k, 14 * k, 0, 0, TAU); }, '#7a5a3a', 3.6);
      for (let i = 0; i < 4; i++) {
        const a = -0.9 + i * 0.6;
        ink(function () { ctx.moveTo(Math.cos(a) * 9 * k, -16 * k + Math.sin(a) * 11 * k); ctx.lineTo(Math.cos(a) * 16 * k, -16 * k + Math.sin(a) * 18 * k); }, null, 2.6);
      }
    } else if (kind === 'mace') {
      ink(function () { rr(-2.4, -6, 4.8, 28, 2.2); }, '#6b4526', 3);
      ink(function () { ctx.arc(0, -18, 10, 0, TAU); }, metal, 3.4);
    }
  }

  /* 사족보행 (늑대) 통통 SD */
  function chibiWolf(g, p) {
    const wk = p.walk || 0;
    const moving = !!p.moving;
    const atk = p.atk;
    const bob = moving ? Math.abs(Math.sin(wk * 1.6)) * 4 : Math.sin((p.t || 0) * 2.4) * 1.4;
    ctx.save();
    ctx.translate(0, -bob);
    const body = g.skin, shade = g.skinShade;
    const leg = function (x, ang, col) {
      ctx.save(); ctx.translate(x, -20); ctx.rotate(ang);
      ink(function () { rr(-5, 0, 10, 20, 4.6); }, col);
      ctx.restore();
    };
    const la = moving ? Math.sin(wk) * 0.6 : 0;
    leg(-16, la, shade); leg(-6, -la, shade); leg(10, -la, shade); leg(20, la, shade);
    ink(function () { ctx.ellipse(0, -34, 32, 22, 0, 0, TAU); }, body, 4.4);
    ink(function () { ctx.moveTo(-30, -38); ctx.quadraticCurveTo(-52, -54, -46, -26); ctx.quadraticCurveTo(-42, -30, -34, -26); ctx.closePath(); }, body, 3.6);
    // 머리
    const hx = 26, hy = -50;
    ink(function () { ctx.arc(hx, hy, 21, 0, TAU); }, body, 4.4);
    ink(function () { ctx.ellipse(hx + 15, hy + 7, 13, 10, 0, 0, TAU); }, shade, 3.4);
    ink(function () { ctx.moveTo(hx - 8, hy - 15); ctx.lineTo(hx - 13, hy - 33); ctx.lineTo(hx + 2, hy - 22); ctx.closePath(); }, body, 3.4);
    ink(function () { ctx.moveTo(hx + 9, hy - 16); ctx.lineTo(hx + 13, hy - 33); ctx.lineTo(hx + 21, hy - 20); ctx.closePath(); }, body, 3.4);
    ink(function () { ctx.ellipse(hx + 8, hy - 2, 3.6, 4.4, 0, 0, TAU); }, '#1b1d2a', 1.4);
    ink(function () { ctx.moveTo(hx + 22, hy + 10); ctx.lineTo(hx + 27, hy + 16); ctx.lineTo(hx + 33, hy + 9); ctx.closePath(); }, '#fff', 2);
    const open = atk != null ? Math.sin(atk * PI) * 9 : 0;
    if (open > 1) ink(function () { ctx.ellipse(hx + 20, hy + 16, 7, open * 0.7, 0.2, 0, TAU); }, '#7a2222', 2.4);
    ctx.restore();
  }

  /* ------------------------------------------------------------
     카툰 스프라이트 캐시 (병과/몬스터별 6보행 + 5공격 + 2대기)
     ------------------------------------------------------------ */
  const MC = { w: 76, h: 82, ox: 38, oy: 66, s: 0.34, walk: 6, atk: 5, dpr: 2, design: 100 };
  const MINI_FRAMES = {};

  function miniFrames(cls, wolf) {
    const key = (wolf ? 'W|' : 'M|') + cls;
    if (MINI_FRAMES[key]) return MINI_FRAMES[key];
    const g = GEAR[cls] || GEAR.infantry;
    const theme = chibiTheme(cls);
    const list = [];
    const render = function (opts) {
      const c = document.createElement('canvas');
      c.width = Math.ceil(MC.w * MC.dpr); c.height = Math.ceil(MC.h * MC.dpr);
      const g2 = c.getContext('2d');
      g2.setTransform(MC.dpr, 0, 0, MC.dpr, 0, 0);
      g2.translate(MC.ox, MC.oy);
      g2.scale(MC.s, MC.s);
      const prev = ctx; ctx = g2;
      setFlash(0);
      if (wolf) chibiWolf(g, opts); else chibiBody(g, theme, opts);
      ctx = prev;
      return c;
    };
    for (let i = 0; i < MC.walk; i++) list.push(render({ t: i * 0.3, walk: i / MC.walk * TAU, moving: true, atk: null, ph: 0 }));
    for (let i = 0; i < MC.atk; i++) list.push(render({ t: 0.7, walk: 0, moving: false, atk: (i + 1) / (MC.atk + 1), pull: Math.min(1, ((i + 1) / (MC.atk + 1)) * 2.0), ph: 0 }));
    list.push(render({ t: 0, walk: 0, moving: false, atk: null, ph: 0 }));
    list.push(render({ t: 1.8, walk: 0, moving: false, atk: null, ph: 0 }));
    list.meta = { design: MC.design };
    MINI_FRAMES[key] = list;
    return list;
  }

  function drawMiniSprite(cls, wolf, m, u, t, x, y, hpx, flip) {
    const fr = miniFrames(cls, wolf);
    // 발밑 그림자 (탑뷰 접지감)
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#101a12';
    ctx.beginPath();
    ctx.ellipse(x, y + 1.5, hpx * 0.34, hpx * 0.13, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    let idx;
    if (m.swing != null) idx = MC.walk + Math.min(MC.atk - 1, Math.floor(m.swing * MC.atk));
    else if (u.moving) idx = Math.floor((((m.walkPh + u.walk) % TAU + TAU) % TAU) / TAU * MC.walk) % MC.walk;
    else idx = MC.walk + MC.atk + (Math.floor(t * 1.4 + m.ph) % 2);
    const k = hpx / (MC.design * MC.s);
    ctx.save();
    if (flip) { ctx.translate(x, 0); ctx.scale(-1, 1); x = 0; }
    ctx.drawImage(fr[idx], x - MC.ox * k, y - MC.oy * k, MC.w * k, MC.h * k);
    ctx.restore();
  }


  function heroHpx(u) {
    return (u.core ? 54 : 46) * (u.bossScale || 1);
  }

  /* ---------------- 체력바/말풍선 ---------------- */
  function hpBar(u, y, w) {
    const pct = clamp(u.hp / u.maxHp, 0, 1);
    const ww = w || Math.max(24, u.size * 2.1);
    ctx.fillStyle = 'rgba(16,22,26,.5)';
    rr(u.x - ww / 2 - 1, y - 1, ww + 2, 5, 2.5); ctx.fill();
    ctx.fillStyle = u.side === 'ally' ? (pct > 0.5 ? '#5ee08a' : pct > 0.25 ? '#f4c95d' : '#ef5b5b') : '#ff6b6b';
    rr(u.x - ww / 2, y, Math.max(0.5, ww * pct), 3, 1.5); ctx.fill();
    if (u.shield > 0) {
      const sp = clamp(u.shield / u.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(150,230,255,.95)';
      rr(u.x - ww / 2, y + 3.6, Math.max(0.5, ww * sp), 2, 1); ctx.fill();
    }
  }

  function drawBubble(u) {
    const txt = u.bubble.text;
    ctx.save();
    ctx.font = '11px "Jua", sans-serif';
    const tw = Math.min(168, ctx.measureText(txt).width + 16);
    const x = clamp(u.x, tw / 2 + 4, W - tw / 2 - 4);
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
    const rb = document.getElementById('btnRally');
    if (rb) {
      const off = B.rally.cd > 0;
      const txt = off ? Math.ceil(B.rally.cd) : (B.rally.t > 0 ? '집결!' : '📣');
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
          next: B.stageNo + 1,
          part: res.part || null,
          camp: !!res.camp
        });
      }
    } else {
      GS.failStage();
      UI.showFail({ stageName: B.name, stageNo: B.stageNo });
    }
  }

  Battle.stop = function () {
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
    ['assets/cutins/sk1_goma.webp', 'assets/cutins/sk2_auden.webp', 'assets/cutins/sk3_sophie.webp'].forEach(function (p) { img(p); });
  }
  Battle.preloadArt = preloadArt;

  /* 검증용 훅 */
  /* 검증용 — 적을 즉시 추가 (Playwright QA) */
  Battle._testSpawn = function (n, yPct) {
    if (!B) return 0;
    const types = ['goblin', 'goblinBow', 'goblinBrute'];
    for (let i = 0; i < (n || 3); i++) {
      B.enemies.push(makeEnemy(types[i % 3], yPct == null ? 0.2 + (i % 3) * 0.3 : yPct));
    }
    return B.enemies.length;
  };

  Battle._rig = {
    chibi: chibiBody, wolf: chibiWolf, art: artUnit, gear: GEAR, state: function () { return B; },
    setCtx: function (c) { ctx = c; },
    setFlash: setFlash,
    field: field, routes: ROUTES
  };

})(window);
