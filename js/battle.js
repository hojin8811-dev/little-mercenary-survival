/* ============================================================
   《꼬마용병생존기》 v2 — 전장 풀 모션 & 대군 난타전 엔진
   · 정지 PNG 미끄러짐 폐기 → 파츠 분리형 SD 관절 애니메이션
     (다리 스텝 · 상체 바운스 · 망토 펄럭임 · 팔/무기 스윙)
   · 영웅 3인방 / 고용 부대장 / 미니 병사(부대당 9명) / 몬스터
   · 밝고 선명한 초원 · 황혼 요새 · 숲길 전장 + 카메라 쉐이크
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
  /* v3 — 캐릭터는 PNG 일러스트(영웅)와 2등신 SD 카툰(병사)으로 그린다.
     v2의 파츠 리그 스프라이트 캐시는 폐기. */
  let FLASH = 0;
  function setFlash(v) { FLASH = v; }

  let B = null;
  let canvas = null, ctx = null, rafId = 0, lastT = 0;
  let W = 390, H = 430, DPR = 1;
  let bgCanvas = null;

  /* ============================================================
     캐릭터 기어 정의 (오리지널 디자인 그대로 파츠로 재구성)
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
     무기·방패·머리 파츠 그리기
     ============================================================ */
  /* --- v2 레거시 파츠 리그(참고용, 전장 미사용) --- */
  function shape(fn, fill, shade, lw) {
    ctx.beginPath(); fn();
    ctx.fillStyle = fill; ctx.fill();
    if (shade) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = shade; ctx.globalAlpha = 0.42;
      ctx.fillRect(1.4, -240, 260, 480);
      ctx.restore();
    }
    if (lw !== 0) { ctx.lineWidth = lw || 1.9; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
    if (FLASH > 0.02) {
      ctx.fillStyle = 'rgba(255,255,255,' + (FLASH * 0.85) + ')';
      ctx.fill();
    }
  }
  function limb(x1, y1, x2, y2, w, fill, shade) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = INK; ctx.lineWidth = w + 2.1; ctx.stroke();
    ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
    if (shade) {
      ctx.globalAlpha = 0.4; ctx.strokeStyle = shade; ctx.lineWidth = w * 0.42;
      ctx.beginPath(); ctx.moveTo(x1 + 0.6, y1); ctx.lineTo(x2 + 0.6, y2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (FLASH > 0.02) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (FLASH * 0.9) + ')';
      ctx.lineWidth = w; ctx.stroke();
    }
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* 무기: 손(hx,hy)에서 ang 방향(+x 기준)으로 뻗는다 */
  function drawWeapon(g, hx, hy, ang) {
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
    const met = g.metal || '#dfe8f6';
    switch (g.weapon) {
      case 'greatsword': {
        limb(-5, 0, 1.5, 0, 2.4, '#7a4a2a');
        ctx.fillStyle = '#f0c060'; ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.rect(1.5, -4.2, 3.2, 8.4); ctx.fill(); ctx.stroke();
        shape(function () {
          ctx.moveTo(4.4, -2.5); ctx.lineTo(26, -2.2); ctx.lineTo(33, 0);
          ctx.lineTo(26, 2.2); ctx.lineTo(4.4, 2.5); ctx.closePath();
        }, '#eef4ff', '#a9bad4', 1.5);
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(6, -1.2); ctx.lineTo(29, -0.9); ctx.stroke();
        break;
      }
      case 'sword': {
        limb(-4.5, 0, 1, 0, 2.2, '#7a4a2a');
        ctx.fillStyle = '#f0c060';
        ctx.beginPath(); ctx.rect(1, -3.4, 2.4, 6.8); ctx.fill();
        shape(function () {
          ctx.moveTo(3.4, -2); ctx.lineTo(16, -1.8); ctx.lineTo(21, 0);
          ctx.lineTo(16, 1.8); ctx.lineTo(3.4, 2); ctx.closePath();
        }, '#eef4ff', '#a9bad4', 1.4);
        break;
      }
      case 'mace': {
        limb(-6, 0, 10, 0, 2.6, '#7a4a2a');
        ctx.fillStyle = '#5c6470'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU;
          ctx.beginPath();
          ctx.moveTo(12 + Math.cos(a) * 4.4, Math.sin(a) * 4.4);
          ctx.lineTo(12 + Math.cos(a) * 8.2, Math.sin(a) * 8.2);
          ctx.lineWidth = 2.6; ctx.strokeStyle = '#9aa3b0'; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(12, 0, 6, 0, TAU);
        ctx.fillStyle = '#7d8695'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke();
        break;
      }
      case 'bow': {
        const pull = g._pull || 0;
        ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 15, -1.32, 1.32); ctx.stroke();
        ctx.strokeStyle = '#c9a25c'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(0, 0, 15, -1.32, 1.32); ctx.stroke();
        ctx.fillStyle = '#6a4420';
        ctx.beginPath(); ctx.arc(4.4, -14.6, 1.7, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(4.4, 14.6, 1.7, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(4.4, -14.6); ctx.lineTo(-5 - pull * 8, 0); ctx.lineTo(4.4, 14.6); ctx.stroke();
        if (pull > 0.15) {
          ctx.strokeStyle = '#e8ddc4'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(-4 - pull * 7, 0); ctx.lineTo(14, 0); ctx.stroke();
        }
        break;
      }
      case 'shortbow': {
        const pl = g._pull || 0;
        ctx.strokeStyle = '#6a4a24'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 11, -1.3, 1.3); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(3.2, -10.6); ctx.lineTo(-3.4 - pl * 6, 0); ctx.lineTo(3.2, 10.6); ctx.stroke();
        break;
      }
      case 'crossbow': {
        ctx.strokeStyle = '#6d4c2a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-8, 1); ctx.lineTo(14, 1); ctx.stroke();
        ctx.fillStyle = '#8a6640';
        ctx.beginPath(); ctx.rect(-9, -2.6, 6, 6); ctx.fill();
        ctx.strokeStyle = '#e8eefc'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(12, -10); ctx.quadraticCurveTo(21, 1, 12, 12); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(4, 1); ctx.lineTo(12, 12); ctx.stroke();
        ctx.strokeStyle = '#dbe6fa'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(4, 1); ctx.lineTo(18, 1); ctx.stroke();
        break;
      }
      case 'staff': {
        limb(-8, 0, 9, 0, 2.4, '#b08a4a');
        const gl = ctx.createRadialGradient(11, 0, 0, 11, 0, 7);
        gl.addColorStop(0, '#ffffff'); gl.addColorStop(0.45, '#ffe9a8'); gl.addColorStop(1, 'rgba(255,220,120,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(11, 0, 7, 0, TAU); ctx.fill();
        break;
      }
      case 'staffBig': {
        limb(-9, 0, 13, 0, 2.6, '#8a6a42');
        const gl = ctx.createRadialGradient(16, 0, 0, 16, 0, 9);
        const c1 = g.cls === 'priest' ? '#eafff2' : '#e8fbff';
        const c2 = g.cls === 'priest' ? '#8ff0bc' : '#7fe0ff';
        gl.addColorStop(0, '#ffffff'); gl.addColorStop(0.4, c1); gl.addColorStop(1, 'rgba(120,220,255,0)');
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(16, 0, 9, 0, TAU); ctx.fill();
        ctx.fillStyle = c2; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.arc(16, 0, 3.4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        break;
      }
      case 'lance': {
        limb(-8, 0, 16, 0, 2.8, '#8a5a2a');
        shape(function () {
          ctx.moveTo(16, -2.6); ctx.lineTo(38, -0.6); ctx.lineTo(44, 0);
          ctx.lineTo(38, 0.6); ctx.lineTo(16, 2.6); ctx.closePath();
        }, '#eef4ff', '#a9bad4', 1.4);
        ctx.fillStyle = '#f0c060'; ctx.fillRect(13, -3.4, 2.6, 6.8);
        break;
      }
      case 'spear': {
        limb(-9, 0, 20, 0, 2.2, '#c9a25c');
        shape(function () {
          ctx.moveTo(20, -2.4); ctx.lineTo(30, 0); ctx.lineTo(20, 2.4); ctx.closePath();
        }, '#eef4ff', '#a9bad4', 1.3);
        break;
      }
      case 'club': {
        shape(function () {
          ctx.moveTo(-4, -2.2); ctx.quadraticCurveTo(6, -4.4, 14, -5.2);
          ctx.quadraticCurveTo(19, 0, 14, 5.2); ctx.quadraticCurveTo(6, 4.4, -4, 2.2);
          ctx.closePath();
        }, '#8a6640', '#61462a', 1.6);
        ctx.strokeStyle = 'rgba(60,40,20,.6)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(2, -3.6); ctx.lineTo(2, 3.6); ctx.stroke();
        break;
      }
      case 'bigclub': {
        shape(function () {
          ctx.moveTo(-6, -3); ctx.quadraticCurveTo(10, -7.5, 22, -8);
          ctx.quadraticCurveTo(30, 0, 22, 8); ctx.quadraticCurveTo(10, 7.5, -6, 3);
          ctx.closePath();
        }, '#7d5c38', '#57401f', 1.8);
        ctx.fillStyle = '#b9a884';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(4 + i * 5, -4 + (i % 2) * 7, 1.5, 0, TAU); ctx.fill(); }
        break;
      }
    }
    ctx.restore();
  }

  function drawShield(g, hx, hy, ang, sc) {
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
    const k = sc || 1;
    if (g.shield === 'tower') {
      shape(function () { rr(-13 * k, -18 * k, 26 * k, 36 * k, 6 * k); },
        '#8f9db4', '#66748c', 2.1);
      ctx.strokeStyle = '#e6ecf6'; ctx.lineWidth = 1.4 * k;
      ctx.beginPath(); ctx.moveTo(0, -15 * k); ctx.lineTo(0, 15 * k); ctx.stroke();
      // 황금 별
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -PI / 2 + i * PI / 5, r = i % 2 ? 3.2 * k : 7.6 * k;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath(); ctx.fillStyle = '#f0c060'; ctx.fill();
      ctx.strokeStyle = '#a8781f'; ctx.lineWidth = 1 * k; ctx.stroke();
    } else if (g.shield === 'kite') {
      shape(function () {
        ctx.moveTo(0, -14 * k); ctx.quadraticCurveTo(11 * k, -10 * k, 10 * k, 4 * k);
        ctx.quadraticCurveTo(8 * k, 14 * k, 0, 18 * k);
        ctx.quadraticCurveTo(-8 * k, 14 * k, -10 * k, 4 * k);
        ctx.quadraticCurveTo(-11 * k, -10 * k, 0, -14 * k);
        ctx.closePath();
      }, '#6b8cae', '#4a6683', 1.8);
      ctx.fillStyle = '#f0c060'; ctx.beginPath(); ctx.arc(0, 0, 3.4 * k, 0, TAU); ctx.fill();
    } else if (g.shield === 'round') {
      shape(function () { ctx.arc(0, 0, 8.4 * k, 0, TAU); }, '#5b80cc', '#3d5c9c', 1.9);
      ctx.fillStyle = '#f0c060'; ctx.beginPath(); ctx.arc(0, 0, 3.2 * k, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ============================================================
     파츠 애니메이션 포즈 (무기별 스윙 키프레임)
     ============================================================ */
  function seq(p, fr) {
    if (p <= fr[0][0]) return fr[0][1];
    for (let i = 1; i < fr.length; i++) {
      if (p <= fr[i][0]) {
        const t = (p - fr[i - 1][0]) / Math.max(0.0001, fr[i][0] - fr[i - 1][0]);
        const e = t * t * (3 - 2 * t);
        return lerp(fr[i - 1][1], fr[i][1], e);
      }
    }
    return fr[fr.length - 1][1];
  }

  const SWING = {
    /* 강고마: 크게 젖혔다 내려치는 검도 머리치기 */
    greatsword: {
      main: [[0, 0.5], [0.3, 4.1], [0.48, 2.1], [0.62, 1.15], [1, 0.45]],
      off: [[0, 0.2], [0.3, 3.9], [0.5, 2.0], [1, 0.2]],
      wep: [[0, 0.9], [0.3, -2.35], [0.48, 1.15], [0.68, 1.35], [1, 0.9]],
      lean: [[0, 0], [0.3, -0.13], [0.52, 0.16], [1, 0]]
    },
    /* 보병 검: 대각 베기 */
    sword: {
      main: [[0, 0.4], [0.26, 3.2], [0.45, 1.15], [1, 0.4]],
      off: [[0, 0.2], [0.26, 2.1], [0.5, 1.0], [1, 0.2]],
      wep: [[0, 0.8], [0.26, -2.1], [0.46, 1.05], [1, 0.8]],
      lean: [[0, 0], [0.26, -0.08], [0.5, 0.12], [1, 0]]
    },
    /* 어든: 방패 밀치기 + 철퇴 내려찍기 */
    mace: {
      main: [[0, 0.4], [0.32, 3.9], [0.52, 1.6], [0.66, 1.35], [1, 0.4]],
      off: [[0, 0.3], [0.28, -0.3], [0.5, 1.55], [0.75, 1.3], [1, 0.3]],
      wep: [[0, 0.9], [0.32, -2.2], [0.55, 1.3], [0.7, 1.5], [1, 0.9]],
      lean: [[0, 0], [0.32, -0.1], [0.55, 0.18], [1, 0]]
    },
    /* 소피: 활시위 당겼다 발사 반동 */
    bow: {
      main: [[0, 1.45], [0.3, 1.55], [0.5, 1.5], [0.6, 1.3], [1, 1.45]],
      off: [[0, 0.9], [0.34, 2.35], [0.5, 2.35], [0.58, 1.2], [1, 0.9]],
      wep: [[0, 0.06], [0.34, 0.12], [0.52, 0.12], [0.6, -0.02], [1, 0.06]],
      lean: [[0, 0], [0.34, -0.05], [0.58, 0.09], [1, 0]],
      pull: [[0, 0], [0.34, 1], [0.5, 1], [0.56, 0], [1, 0]]
    },
    shortbow: {
      main: [[0, 1.4], [0.3, 1.5], [0.52, 1.45], [1, 1.4]],
      off: [[0, 0.9], [0.32, 2.2], [0.5, 2.2], [0.6, 1.1], [1, 0.9]],
      wep: [[0, 0.05], [0.32, 0.1], [0.5, 0.1], [1, 0.05]],
      lean: [[0, 0], [0.5, 0.08], [1, 0]],
      pull: [[0, 0], [0.32, 1], [0.5, 1], [0.58, 0], [1, 0]]
    },
    crossbow: {
      main: [[0, 0.7], [0.3, 1.48], [0.55, 1.5], [1, 0.7]],
      off: [[0, 0.4], [0.3, 1.3], [0.6, 1.2], [1, 0.4]],
      wep: [[0, 0.04], [0.3, 0.08], [0.55, 0.02], [1, 0.04]],
      lean: [[0, 0], [0.35, 0.06], [1, 0]]
    },
    staff: {
      main: [[0, 0.4], [0.34, 2.85], [0.62, 2.95], [0.8, 1.2], [1, 0.4]],
      off: [[0, 0.2], [0.34, 2.4], [1, 0.2]],
      wep: [[0, -0.6], [0.34, -1.45], [0.62, -1.4], [1, -0.6]],
      lean: [[0, 0], [0.4, -0.06], [1, 0]]
    },
    staffBig: {
      main: [[0, 0.4], [0.36, 3.0], [0.64, 3.05], [0.82, 1.1], [1, 0.4]],
      off: [[0, 0.2], [0.36, 2.5], [1, 0.2]],
      wep: [[0, -0.5], [0.36, -1.5], [0.64, -1.45], [0.84, 0.4], [1, -0.5]],
      lean: [[0, 0], [0.42, -0.08], [0.8, 0.12], [1, 0]]
    },
    spear: {
      main: [[0, 0.3], [0.28, -0.7], [0.5, 1.6], [1, 0.35]],
      off: [[0, 0.2], [0.28, 0.1], [0.5, 1.2], [1, 0.2]],
      wep: [[0, 0.6], [0.28, 0.25], [0.5, 0.02], [1, 0.6]],
      lean: [[0, 0], [0.3, -0.06], [0.52, 0.14], [1, 0]]
    },
    lance: {
      main: [[0, 0.3], [0.3, -0.8], [0.55, 1.7], [1, 0.35]],
      off: [[0, 0.25], [0.3, 0.1], [0.55, 1.3], [1, 0.25]],
      wep: [[0, 0.5], [0.3, 0.15], [0.55, 0.0], [1, 0.5]],
      lean: [[0, 0], [0.3, -0.12], [0.55, 0.2], [1, 0]]
    },
    club: {
      main: [[0, 0.45], [0.3, 3.3], [0.5, 1.3], [1, 0.45]],
      off: [[0, 0.25], [0.3, 2.2], [1, 0.25]],
      wep: [[0, 0.9], [0.3, -2.0], [0.52, 1.15], [1, 0.9]],
      lean: [[0, 0], [0.32, -0.1], [0.55, 0.14], [1, 0]]
    },
    bigclub: {
      main: [[0, 0.4], [0.34, 3.5], [0.56, 1.2], [1, 0.4]],
      off: [[0, 0.2], [0.34, 2.4], [1, 0.2]],
      wep: [[0, 0.9], [0.34, -2.15], [0.58, 1.25], [1, 0.9]],
      lean: [[0, 0], [0.36, -0.12], [0.6, 0.16], [1, 0]]
    }
  };
  function swingOf(kind, p) {
    const s = SWING[kind] || SWING.sword;
    return {
      main: seq(p, s.main), off: seq(p, s.off), wep: seq(p, s.wep),
      lean: seq(p, s.lean), pull: s.pull ? seq(p, s.pull) : 0
    };
  }

  /* ============================================================
     SD 휴먼 리그 (다리·몸통·머리·팔·무기 파츠)
     ============================================================ */
  const HIP_Y = -22, HIP_X = 4.4, SH_Y = -42, SH_X = 6.6, HEAD_Y = -51;

  /* 관절형 팔다리: 뼈대 두 마디 + 굵은 외곽선 */
  function bone(x1, y1, x2, y2, bendX, bendY, w1, w2, c1, c2) {
    const ex = (x1 + x2) / 2 + (bendX || 0), ey = (y1 + y2) / 2 + (bendY || 0);
    limb(x1, y1, ex, ey, w1, c1);
    limb(ex, ey, x2, y2, w2, c2 || c1);
    return { x: ex, y: ey };
  }

  function drawHead(g, p, atk) {
    const r = g.bigHead ? 10.4 : 9.4;
    const cy = HEAD_Y;
    // 목
    limb(0, cy + r - 1.5, 0, -42, 3.6, g.skinShade);
    // 귀(고블린)
    if (g.ears) {
      shape(function () {
        ctx.moveTo(-r * 0.78, cy - 1); ctx.lineTo(-r * 2.1, cy - 8.4); ctx.lineTo(-r * 0.66, cy + 4.6); ctx.closePath();
      }, g.skin, g.skinShade, 1.7);
      shape(function () {
        ctx.moveTo(r * 0.78, cy - 1); ctx.lineTo(r * 2.0, cy - 7.2); ctx.lineTo(r * 0.64, cy + 4.4); ctx.closePath();
      }, g.skin, g.skinShade, 1.7);
      ctx.fillStyle = 'rgba(120,60,60,.35)';
      ctx.beginPath(); ctx.moveTo(-r * 0.9, cy - 2); ctx.lineTo(-r * 1.7, cy - 6.6); ctx.lineTo(-r * 0.85, cy + 2.4); ctx.closePath(); ctx.fill();
    }
    // 얼굴
    shape(function () { ctx.arc(0, cy, r, 0, TAU); }, g.skin, g.skinShade, 1.9);
    // 볼터치
    ctx.fillStyle = 'rgba(232,120,120,.22)';
    ctx.beginPath(); ctx.ellipse(-5.4, cy + 4.6, 2.5, 1.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5.4, cy + 4.6, 2.5, 1.6, 0, 0, TAU); ctx.fill();
    // 눈
    const ey = cy + 1.4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-3.9, ey, 3.2, 3.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3.9, ey, 3.2, 3.6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,30,.5)'; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.ellipse(-3.9, ey, 3.2, 3.6, 0, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(3.9, ey, 3.2, 3.6, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = g.eye || '#2a2a3a';
    const look = atk != null ? 0.9 : 0.3;
    ctx.beginPath(); ctx.ellipse(-3.6 + look, ey + 0.3, 2.1, 2.7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4.2 + look, ey + 0.3, 2.1, 2.7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.arc(-2.8 + look, ey - 1.1, 1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(5 + look, ey - 1.1, 1, 0, TAU); ctx.fill();
    // 눈썹
    ctx.strokeStyle = g.hairStyle === 'none' ? '#2a3a1a' : (g.hair || '#2a2a3a');
    ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (atk != null) { ctx.moveTo(-7, ey - 5); ctx.lineTo(-2.2, ey - 3.4); ctx.moveTo(7, ey - 5); ctx.lineTo(2.2, ey - 3.4); }
    else { ctx.moveTo(-7, ey - 4.2); ctx.lineTo(-2.2, ey - 4.6); ctx.moveTo(7, ey - 4.2); ctx.lineTo(2.2, ey - 4.6); }
    ctx.stroke();
    // 코
    ctx.strokeStyle = 'rgba(180,120,100,.7)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0.6, ey + 3); ctx.lineTo(1.6, ey + 4.2); ctx.stroke();
    // 입
    if (atk != null) {
      ctx.fillStyle = '#7a2a2a';
      ctx.beginPath(); ctx.ellipse(1.6, ey + 6.4, 2.9, 2.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.rect(0.1, ey + 4.7, 2.8, 1.6); ctx.fill();
    } else {
      ctx.strokeStyle = '#8a5a4a'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-0.6, ey + 6.2); ctx.quadraticCurveTo(1.4, ey + 7.4, 3.4, ey + 5.8); ctx.stroke();
    }
    if (g.fangs) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-3.6, ey + 5); ctx.lineTo(-2, ey + 7.6); ctx.lineTo(-0.4, ey + 5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(2.4, ey + 5); ctx.lineTo(4.2, ey + 7.4); ctx.lineTo(5.4, ey + 4.8); ctx.closePath(); ctx.fill();
    }
    // ---- 머리카락 ----
    const hs = g.hairStyle;
    if (hs === 'spiky') {
      shape(function () {
        ctx.moveTo(-r * 1.06, cy + 1.6);
        ctx.lineTo(-r * 1.3, cy - 6.2); ctx.lineTo(-r * 0.86, cy - 5.0); ctx.lineTo(-r * 1.02, cy - 13.2);
        ctx.lineTo(-r * 0.4, cy - 8.0); ctx.lineTo(-r * 0.2, cy - 15.4); ctx.lineTo(r * 0.28, cy - 8.6);
        ctx.lineTo(r * 0.66, cy - 14.6); ctx.lineTo(r * 0.78, cy - 6.6); ctx.lineTo(r * 1.2, cy - 8.8);
        ctx.lineTo(r * 1.08, cy + 1.6);
        ctx.quadraticCurveTo(r * 0.4, cy - 4.6, -r * 0.1, cy - 4.2);
        ctx.quadraticCurveTo(-r * 0.6, cy - 4.4, -r * 1.06, cy + 1.6);
        ctx.closePath();
      }, g.hair, '#000', 1.8);
      // 앞머리 가닥
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-2, cy - 7); ctx.lineTo(-4, cy - 1.6); ctx.stroke();
    } else if (hs === 'pony') {
      // 묶은 꼬리 (뒤로 흔들림)
      const sway = Math.sin(p.t * 6) * 2.6 + (p.moving ? 2.4 : 0);
      shape(function () {
        ctx.moveTo(-r * 0.2, cy - 9.4);
        ctx.quadraticCurveTo(-r * 1.5, cy - 10 + sway * 0.5, -r * 1.95, cy + 1.4 + sway);
        ctx.quadraticCurveTo(-r * 2.0, cy + 8.4 + sway, -r * 1.45, cy + 8 + sway * 0.8);
        ctx.quadraticCurveTo(-r * 1.42, cy + 1.4, -r * 0.9, cy - 3.4);
        ctx.quadraticCurveTo(-r * 0.7, cy - 5.4, -r * 0.55, cy - 6.4);
        ctx.closePath();
      }, g.hair, '#87603c', 1.6);
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.62, cy - 5.6); ctx.lineTo(-r * 0.95, cy - 2.2); ctx.stroke();
      // 머리 덮개 (앞머리 포함)
      shape(function () {
        ctx.moveTo(-r * 1.02, cy + 2.6);
        ctx.quadraticCurveTo(-r * 1.22, cy - 8.6, 0, cy - r * 1.16);
        ctx.quadraticCurveTo(r * 1.24, cy - 8.4, r * 1.02, cy + 2.6);
        ctx.quadraticCurveTo(r * 0.86, cy - 2.6, r * 0.28, cy - 3.6);
        ctx.quadraticCurveTo(-r * 0.16, cy - 1.6, -r * 0.34, cy + 0.6);
        ctx.quadraticCurveTo(-r * 0.52, cy - 2.4, -r * 0.72, cy - 2.6);
        ctx.quadraticCurveTo(-r * 0.9, cy - 1, -r * 1.02, cy + 2.6);
        ctx.closePath();
      }, g.hair, '#87603c', 1.8);
    } else if (hs === 'short') {
      shape(function () {
        ctx.moveTo(-r * 1.06, cy + 2.2);
        ctx.quadraticCurveTo(-r * 1.3, cy - 7.4, -r * 0.4, cy - r * 1.22);
        ctx.quadraticCurveTo(r * 0.5, cy - r * 1.26, r * 1.1, cy - 6.4);
        ctx.quadraticCurveTo(r * 1.22, cy - 1, r * 1.02, cy + 2.2);
        ctx.quadraticCurveTo(r * 0.78, cy - 3.6, r * 0.16, cy - 4);
        ctx.quadraticCurveTo(-r * 0.42, cy - 3.4, -r * 0.62, cy + 1.4);
        ctx.quadraticCurveTo(-r * 0.82, cy - 3.2, -r * 1.06, cy + 2.2);
        ctx.closePath();
      }, g.hair, '#00000033', 1.75);
      // 옆 가닥
      shape(function () {
        ctx.moveTo(r * 0.95, cy - 4.2); ctx.quadraticCurveTo(r * 1.35, cy + 1, r * 1.02, cy + 5.4);
        ctx.quadraticCurveTo(r * 0.86, cy + 1, r * 0.8, cy - 3.4); ctx.closePath();
      }, g.hair, '#00000033', 1.3);
    }
    if (g.helmet) {
      const hc = g.metal || '#cfd8e6';
      if (g.helmet === 'great') {
        shape(function () {
          ctx.arc(0, cy - 0.8, r + 1.6, PI * 1.0, PI * 2.0);
          ctx.lineTo(r + 1.6, cy + 4.2); ctx.lineTo(r - 2.6, cy + 4.2);
          ctx.lineTo(r - 2.6, cy - 0.6); ctx.lineTo(-r + 2.6, cy - 0.6);
          ctx.lineTo(-r + 2.6, cy + 4.2); ctx.lineTo(-r - 1.6, cy + 4.2);
          ctx.closePath();
        }, hc, '#7d8ba1', 1.9);
        ctx.strokeStyle = '#f0c060'; ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.moveTo(0, cy - r - 1); ctx.lineTo(0, cy - r + 7); ctx.stroke();
      } else if (g.helmet === 'hood') {
        shape(function () {
          ctx.moveTo(-r - 2.4, cy + 5);
          ctx.quadraticCurveTo(-r - 3.4, cy - r - 4, 0, cy - r - 3);
          ctx.quadraticCurveTo(r + 3.4, cy - r - 4, r + 2.4, cy + 5);
          ctx.quadraticCurveTo(r * 0.8, cy - 2, 0, cy - 2.4);
          ctx.quadraticCurveTo(-r * 0.8, cy - 2, -r - 2.4, cy + 5);
          ctx.closePath();
        }, g.cloth, g.clothShade, 1.8);
      } else {
        shape(function () {
          ctx.arc(0, cy - 1, r + 1.4, PI * 1.0, PI * 2.0);
          ctx.closePath();
        }, hc, '#7d8ba1', 1.9);
        ctx.fillStyle = '#8d99ab'; ctx.fillRect(-r - 1.4, cy - 2, (r + 1.4) * 2, 2.4);
        ctx.fillStyle = g.trim || '#f0c060';
        ctx.beginPath(); ctx.arc(0, cy - r - 0.4, 1.6, 0, TAU); ctx.fill();
      }
    }
    if (g.hat === 'wizard') {
      shape(function () {
        ctx.moveTo(-r - 2.6, cy - 4.4); ctx.lineTo(0.6, cy - r - 13); ctx.lineTo(r + 2.4, cy - 4.4);
        ctx.closePath();
      }, g.cloth, g.clothShade, 1.9);
      ctx.fillStyle = '#f0c060'; ctx.beginPath(); ctx.arc(0.8, cy - r - 10, 1.9, 0, TAU); ctx.fill();
      ctx.fillStyle = g.trim || '#7fe0ff';
      ctx.beginPath(); ctx.moveTo(-r - 2.6, cy - 4.4); ctx.lineTo(r + 2.4, cy - 4.4);
      ctx.lineTo(r + 2, cy - 2.2); ctx.lineTo(-r - 2.2, cy - 2.2); ctx.closePath(); ctx.fill();
    }
    if (g.crown) {
      shape(function () {
        ctx.moveTo(-8.4, cy - 8.6); ctx.lineTo(-8.4, cy - 15.4); ctx.lineTo(-4.2, cy - 11.6);
        ctx.lineTo(0, cy - 17); ctx.lineTo(4.2, cy - 11.6); ctx.lineTo(8.4, cy - 15.4);
        ctx.lineTo(8.4, cy - 8.6); ctx.closePath();
      }, '#f0c060', '#b8892a', 1.6);
    }
    if (g.halo) {
      ctx.strokeStyle = 'rgba(255,236,150,.95)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, cy - 15.5, 8.4, 3.2, 0, 0, TAU); ctx.stroke();
    }
  }

  function drawCape(g, p) {
    if (!g.cape) return;
    const t = p.t, moving = p.moving;
    const fl = Math.sin(t * 7.5 + (p.ph || 0)) * 2.4 + (moving ? 3.6 : 0);
    ctx.save();
    if (g.capeKind === 'scarf') {
      shape(function () {
        ctx.moveTo(-5.6, -46);
        ctx.quadraticCurveTo(-13, -42, -14.5, -36);
        ctx.quadraticCurveTo(-19 - fl, -31, -27 - fl * 1.5, -25 + fl);
        ctx.quadraticCurveTo(-17, -28, -11.5, -33);
        ctx.quadraticCurveTo(-8.4, -39, -5.6, -46);
        ctx.closePath();
      }, g.cape, '#a82a24', 1.7);
      shape(function () {
        ctx.moveTo(-6.2, -45.6); ctx.quadraticCurveTo(0, -48.8, 7.4, -45.2);
        ctx.quadraticCurveTo(0, -42.4, -6.2, -45.6); ctx.closePath();
      }, g.cape, '#a82a24', 1.6);
    } else {
      // 짧은 망토 (다리를 가리지 않게)
      shape(function () {
        ctx.moveTo(-4.6, -44);
        ctx.quadraticCurveTo(-14, -38, -18 - fl, -22);
        ctx.quadraticCurveTo(-10, -26, -4.4, -30);
        ctx.quadraticCurveTo(-1.4, -38, -4.6, -44);
        ctx.closePath();
      }, g.cape, '#2f5c33', 1.8);
      if (g.quiver) {
        ctx.save(); ctx.rotate(0.2);
        shape(function () { rr(-10, -48, 6.2, 15, 2.4); }, '#6a4a2a', '#4a3218', 1.5);
        ctx.strokeStyle = '#e8ddc4'; ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-8.6 + i * 2, -48); ctx.lineTo(-8.6 + i * 2, -52); ctx.stroke(); }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function rigHumanoid(g, p) {
    const atk = p.atk;
    const sw = atk != null ? swingOf(p.kind, atk) : null;
    const moving = p.moving;
    const ph = p.walk;
    const lean = sw ? sw.lean : (moving ? -0.05 + Math.sin(ph * 2) * 0.02 : Math.sin(p.t * 2.1) * 0.02);
    const bob = moving ? -Math.abs(Math.sin(ph)) * 2.0 : Math.sin(p.t * 2.1) * 0.7;

    const sA = moving ? Math.sin(ph) : Math.sin(p.t * 1.6) * 0.1;
    const sB = moving ? Math.sin(ph + PI) : -Math.sin(p.t * 1.6) * 0.1;
    const liftA = moving ? Math.max(0, Math.cos(ph)) * 3.6 : 0;
    const liftB = moving ? Math.max(0, Math.cos(ph + PI)) * 3.6 : 0;
    const footA = { x: HIP_X + sA * 7.6, y: -liftA };
    const footB = { x: -HIP_X + sB * 7.6, y: -liftB };

    const armMain = sw ? sw.main : (moving ? 0.34 + Math.sin(ph + PI) * 0.45 : 0.30 + Math.sin(p.t * 2.1) * 0.06);
    const armOff = sw ? sw.off : (moving ? 0.3 + Math.sin(ph) * 0.4 : 0.26 + Math.sin(p.t * 2.1 + 1.1) * 0.05);
    const wepAng = sw ? sw.wep : (moving ? 0.95 : 0.8);

    const pants = g.pants || g.clothShade;
    const pantsBack = g.pantsBack || '#00000055';
    const noLegs = !!p.noLegs;

    ctx.save();
    ctx.translate(0, bob);

    ctx.fillStyle = 'rgba(20,34,20,.24)';
    ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 3.2, 0, 0, TAU); ctx.fill();

    drawCape(g, p);

    // ---- 뒷팔 ----
    const sbX = -SH_X, sbY = SH_Y + 2.5;
    const handB = { x: sbX + Math.sin(armOff) * 15.5, y: sbY + Math.cos(armOff) * 15.5 };
    bone(sbX, sbY, handB.x, handB.y, -1.6, 1.2, 4.0, 3.4, g.sleeve || g.cloth, g.skinShade);

    // ---- 뒷다리 ----
    if (!noLegs) {
      bone(-HIP_X, HIP_Y, footB.x, footB.y - 2, 0.8, 1.2, 5.6, 4.6, pantsBack, pantsBack);
      ctx.fillStyle = g.bareLegs ? g.skinShade : (g.boot || '#5e3a1e');
      ctx.beginPath(); ctx.ellipse(footB.x + 1.2, footB.y - 1.2, 4.3, 2.5, 0, 0, TAU);
      ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = INK; ctx.stroke();
    }

    // ---- 몸통 ----
    ctx.save();
    ctx.rotate(lean * 0.55);
    shape(function () {
      ctx.moveTo(-6.2, HIP_Y + 1.8);
      ctx.quadraticCurveTo(-8.0, HIP_Y - 9, -7.4, SH_Y + 1);
      ctx.quadraticCurveTo(-3.8, SH_Y - 2.6, 0, SH_Y - 3);
      ctx.quadraticCurveTo(3.8, SH_Y - 2.6, 7.4, SH_Y + 1);
      ctx.quadraticCurveTo(8.0, HIP_Y - 9, 6.2, HIP_Y + 1.8);
      ctx.quadraticCurveTo(0, HIP_Y + 4, -6.2, HIP_Y + 1.8);
      ctx.closePath();
    }, g.loin ? g.skin : g.cloth, g.loin ? g.skinShade : g.clothShade, 1.9);
    if (g.loin) {
      ctx.fillStyle = '#f2ecd8'; ctx.strokeStyle = 'rgba(60,40,20,.5)'; ctx.lineWidth = 0.8;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-3.4 + i * 2.2, SH_Y + 3.4);
        ctx.lineTo(-2.4 + i * 2.2, SH_Y + 6.4);
        ctx.lineTo(-1.4 + i * 2.2, SH_Y + 3.4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    if (!g.loin) {
      ctx.fillStyle = g.trim || '#f0c060'; ctx.globalAlpha = 0.95;
      ctx.fillRect(-6.4, HIP_Y - 2.2, 12.8, 2.6); ctx.globalAlpha = 1;
      // 가슴 장식
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.moveTo(-5.2, SH_Y + 3); ctx.lineTo(0, SH_Y + 1.4); ctx.lineTo(5.2, SH_Y + 3);
      ctx.lineTo(4.2, SH_Y + 9); ctx.lineTo(-4.2, SH_Y + 9); ctx.closePath(); ctx.fill();
    } else {
      shape(function () {
        ctx.moveTo(-6.2, HIP_Y + 1.6); ctx.lineTo(6.2, HIP_Y + 1.6);
        ctx.lineTo(5.2, HIP_Y + 10); ctx.lineTo(1, HIP_Y + 6.4); ctx.lineTo(-2, HIP_Y + 11);
        ctx.lineTo(-5.6, HIP_Y + 6.2); ctx.closePath();
      }, g.cloth, g.clothShade, 1.6);
    }
    if (g.pauldron) {
      shape(function () { ctx.arc(-SH_X + 0.4, SH_Y + 2.6, 4.8, 0, TAU); }, g.metal || '#c9d4e8', '#7d8ba1', 1.7);
      shape(function () { ctx.arc(SH_X - 0.4, SH_Y + 2.6, 4.8, 0, TAU); }, g.metal || '#c9d4e8', '#7d8ba1', 1.7);
    }
    if (g.fur) {
      ctx.fillStyle = g.fur;
      ctx.beginPath(); ctx.ellipse(0, SH_Y - 0.4, 8.6, 3.8, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.restore();

    // ---- 방패(몸통 앞) ----
    if (g.shield) drawShield(g, handB.x, handB.y, armOff * 0.3 - 0.12, g.boss ? 1.5 : 1);

    // ---- 앞다리 ----
    if (!noLegs) {
      bone(HIP_X, HIP_Y, footA.x, footA.y - 2, 1.2, 1.4, 5.8, 4.8, pants, pants);
      ctx.fillStyle = g.bareLegs ? g.skin : (g.boot || '#5e3a1e');
      ctx.beginPath(); ctx.ellipse(footA.x + 1.4, footA.y - 1.2, 4.5, 2.7, 0, 0, TAU);
      ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
    }

    // ---- 머리 ----
    ctx.save();
    ctx.translate(lean * 5, 0);
    drawHead(g, p, atk);
    ctx.restore();

    // ---- 앞팔 + 무기 ----
    const haX = SH_X, haY = SH_Y + 2.5;
    const handA = { x: haX + Math.sin(armMain) * 16, y: haY + Math.cos(armMain) * 16 };
    bone(haX, haY, handA.x, handA.y, 1.4, 1.6, 4.3, 3.6, g.sleeve || g.cloth, g.skin);
    if (g.weapon) {
      g._pull = sw ? sw.pull : 0;
      const wAng = (g.weapon === 'bow' || g.weapon === 'shortbow') ? wepAng - 0.05 : wepAng;
      drawWeapon(g, handA.x, handA.y, wAng);
    }
    ctx.restore();
    return { hand: handA };
  }

  /* ============================================================
     말(기병) 리그
     ============================================================ */
  function rigHorse(g, p) {
    const ph = p.walk, run = p.moving ? 1 : 0.22;
    const bob = Math.sin(ph * 2) * 1.5 * run;
    const coat = '#a06a3c', coatS = '#7a4a28', maneC = '#4a2f18';
    ctx.save();
    ctx.translate(0, bob);
    // ---- 다리 4개 ----
    const legs = [[-10, 0, 0], [-7, PI * 0.85, 1], [9, PI, 0], [12, PI * 1.75, 1]];
    legs.forEach(function (L, i) {
      const sw = Math.sin(ph + L[1]) * 5 * run;
      const lift = Math.max(0, Math.cos(ph + L[1])) * 2.6 * run;
      const dark = L[2] === 1;
      bone(L[0], -22, L[0] + sw, -lift - 1.5, 0, 1.6, dark ? 4.4 : 5, dark ? 3.6 : 4.2, dark ? coatS : coat, dark ? coatS : coat);
      ctx.fillStyle = '#3a2a1a';
      ctx.beginPath(); ctx.ellipse(L[0] + sw + 1.4, -lift - 1.4, 3.4, 2, 0, 0, TAU); ctx.fill();
    });
    // ---- 꼬리 ----
    const tw = Math.sin(p.t * 6) * 2.6;
    shape(function () {
      ctx.moveTo(-14, -26);
      ctx.quadraticCurveTo(-22, -26 + tw, -24, -14 + tw * 1.4);
      ctx.quadraticCurveTo(-19, -20, -13, -23);
      ctx.closePath();
    }, maneC, null, 1.5);
    // ---- 몸통 ----
    shape(function () { ctx.ellipse(-1, -24, 15.5, 7.4, -0.04, 0, TAU); }, coat, coatS, 1.9);
    // ---- 목 ----
    shape(function () {
      ctx.moveTo(8, -27);
      ctx.quadraticCurveTo(12, -36, 16, -39);
      ctx.lineTo(20, -36);
      ctx.quadraticCurveTo(17, -31, 15, -25);
      ctx.closePath();
    }, coat, coatS, 1.8);
    // ---- 머리 ----
    ctx.save();
    ctx.translate(19, -38.5);
    ctx.rotate(-0.38);
    shape(function () { ctx.ellipse(0, 0, 7, 4.4, 0, 0, TAU); }, coat, coatS, 1.7);
    shape(function () { ctx.moveTo(-1, 2.4); ctx.quadraticCurveTo(5, 4.4, 8.4, 1.8); ctx.quadraticCurveTo(5, 6.4, -1, 5); ctx.closePath(); }, coatS, null, 1.4);
    // 귀
    shape(function () { ctx.moveTo(-4, -2.6); ctx.lineTo(-4.6, -8); ctx.lineTo(-0.6, -3.6); ctx.closePath(); }, coat, coatS, 1.3);
    // 눈
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(0.6, -1.2, 1.1, 0, TAU); ctx.fill();
    // 갈기
    ctx.strokeStyle = maneC; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.quadraticCurveTo(-7, 0, -8.5, 4); ctx.stroke();
    ctx.restore();
    // 갈기(목)
    ctx.fillStyle = maneC;
    ctx.beginPath();
    ctx.moveTo(15, -38);
    ctx.quadraticCurveTo(10, -36, 8, -30);
    ctx.quadraticCurveTo(9.5, -34, 13.5, -37);
    ctx.closePath(); ctx.fill();
    // 안장
    shape(function () { rr(-7, -31, 13, 5.5, 2.4); }, '#6b3f22', '#4a2a14', 1.4);
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-6, -26); ctx.lineTo(-4, -21); ctx.stroke();
    ctx.restore();
  }

  /* 기병: 말 다리 질주 + 말 위의 기수(랜스 돌진) */
  function rigUnit(g, p) {
    if (g && g.horse) {
      const bob = Math.sin(p.walk * 2) * (p.moving ? 1.4 : 0.35);
      ctx.save();
      ctx.scale(1.25, 1.25);
      rigHorse(g, { t: p.t, walk: p.walk, moving: p.moving, ph: 0 });
      ctx.restore();
      ctx.save();
      ctx.translate(1, -20 + bob * 0.4);
      ctx.scale(0.6, 0.6);
      const rider = g._rider || (g._rider = Object.assign({}, g, { horse: false, cape: null }));
      rigHumanoid(rider, {
        t: p.t, walk: p.walk, moving: p.moving, atk: p.atk, kind: p.kind, ph: 0, noLegs: true
      });
      ctx.restore();
      return;
    }
    rigHumanoid(g, p);
  }

  /* ============================================================
     늑대 리그
     ============================================================ */
  function rigWolf(g, p) {
    const ph = p.walk, moving = p.moving;
    const run = moving ? 1 : 0.18;
    const bob = Math.sin(ph * 2) * 1.8 * run;
    const bite = p.atk != null ? Math.sin(clamp(p.atk, 0, 1) * PI) : 0;
    const lunge = p.atk != null ? Math.sin(clamp(p.atk, 0, 1) * PI) * 4.5 : 0;
    const mane = g.mane || '#efe6d6';
    ctx.save();
    ctx.translate(lunge, bob);
    ctx.fillStyle = 'rgba(20,34,20,.24)';
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 4, 0, 0, TAU); ctx.fill();

    // ---- 다리 4개 ----
    const legs = [[-10, 0, 0], [-7, PI * 0.85, 1], [10, PI, 0], [13, PI * 1.75, 1]];
    legs.forEach(function (L, i) {
      const sw = Math.sin(ph + L[1]) * 6 * run;
      const lift = Math.max(0, Math.cos(ph + L[1])) * 3.4 * run;
      const dark = L[2] === 1;
      const col = dark ? g.skinShade : g.skin;
      bone(L[0], -17, L[0] + sw, -lift - 1, 0, 1.4, dark ? 4.2 : 5, dark ? 3.4 : 4, col, col);
      // 발
      ctx.fillStyle = '#3a3a42';
      ctx.beginPath(); ctx.ellipse(L[0] + sw + 1.6, -lift - 1, 3.4, 2, 0, 0, TAU); ctx.fill();
    });

    // ---- 꼬리 ----
    const tw = Math.sin(p.t * 5 + (p.ph || 0)) * 3.4;
    shape(function () {
      ctx.moveTo(-13, -22);
      ctx.quadraticCurveTo(-22, -27 + tw, -27, -32 + tw * 1.4);
      ctx.quadraticCurveTo(-25, -24 + tw, -20, -21);
      ctx.quadraticCurveTo(-16, -19, -13, -22);
      ctx.closePath();
    }, g.skin, g.skinShade, 1.7);
    ctx.fillStyle = mane;
    ctx.beginPath(); ctx.ellipse(-26, -32 + tw * 1.4, 3.4, 3, 0, 0, TAU); ctx.fill();

    // ---- 몸통 ----
    shape(function () { ctx.ellipse(-1, -21.5, 15.5, 8.6, -0.05, 0, TAU); }, g.skin, g.skinShade, 1.9);
    // 갈기(목덜미)
    shape(function () {
      ctx.moveTo(4, -26);
      for (let i = 0; i < 6; i++) {
        ctx.lineTo(2 + i * 3.4, -33 - (i % 2) * 3.6);
        ctx.lineTo(4.4 + i * 3.4, -27);
      }
      ctx.lineTo(20, -22);
      ctx.quadraticCurveTo(8, -16, -4, -18);
      ctx.closePath();
    }, mane, '#cfc2ad', 1.7);
    // 가슴 털
    ctx.fillStyle = mane;
    ctx.beginPath(); ctx.ellipse(9, -17, 6.4, 5.4, -0.3, 0, TAU); ctx.fill();

    // ---- 머리 ----
    ctx.save();
    ctx.translate(15, -27);
    ctx.rotate(-0.1 + bite * 0.16);
    // 귀
    shape(function () { ctx.moveTo(-4, -5.5); ctx.lineTo(-6.6, -15); ctx.lineTo(1.4, -8); ctx.closePath(); }, g.skin, g.skinShade, 1.5);
    shape(function () { ctx.moveTo(3, -6.4); ctx.lineTo(5.4, -15.4); ctx.lineTo(9.6, -6.8); ctx.closePath(); }, g.skin, g.skinShade, 1.5);
    ctx.fillStyle = 'rgba(190,70,70,.55)';
    ctx.beginPath(); ctx.moveTo(-3.4, -6.6); ctx.lineTo(-5.2, -13); ctx.lineTo(0.4, -8); ctx.closePath(); ctx.fill();
    // 머리통
    shape(function () { ctx.ellipse(0, 0, 8.6, 7.4, 0, 0, TAU); }, g.skin, g.skinShade, 1.8);
    // 주둥이
    shape(function () {
      ctx.moveTo(4, -1.6); ctx.quadraticCurveTo(12.4, -1.2, 14, 2.4);
      ctx.quadraticCurveTo(10, 4.6, 4, 4.4); ctx.closePath();
    }, mane, null, 1.6);
    ctx.fillStyle = '#22222a';
    ctx.beginPath(); ctx.arc(13.4, 1.2, 1.9, 0, TAU); ctx.fill();
    // 입 (공격 시 벌어짐)
    const jaw = 3.4 + bite * 5;
    ctx.fillStyle = '#7a2020';
    ctx.beginPath();
    ctx.moveTo(5, 3.4); ctx.quadraticCurveTo(11, jaw, 14, 2.8);
    ctx.quadraticCurveTo(9.4, 4.6 + bite * 2, 5, 3.4); ctx.fill();
    if (bite > 0.04) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(6.4, 3.4); ctx.lineTo(7.6, 3.4 + bite * 5.4); ctx.lineTo(8.8, 3.4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, 3.2); ctx.lineTo(11.4, 3.2 + bite * 5); ctx.lineTo(12.6, 3); ctx.closePath(); ctx.fill();
    }
    // 눈
    ctx.fillStyle = '#f5f0e2';
    ctx.beginPath(); ctx.ellipse(4.6, -2.2, 2.8, 2.2, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e83a3a';
    ctx.beginPath(); ctx.ellipse(4.9, -2.1, 1.8, 1.5, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(5.3, -2.1, 0.7, 0, TAU); ctx.fill();
    // 눈썹(사나운 눈매)
    ctx.strokeStyle = g.skinShade; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1.4, -5.4); ctx.lineTo(7.4, -4.2); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /* ============================================================
     화면 배경(캐시) — 밝고 선명한 전장
     ============================================================ */
  function themeOf(stageNo, isBounty) {
    if (isBounty) return stageNo <= 10 ? 'meadow' : 'forest';
    if (stageNo <= 5) return 'meadow';
    if (stageNo <= 10) return 'fort';
    if (stageNo <= 15) return 'forest';
    return 'gold';
  }

  function paintScene(g, theme) {
    /* 하늘은 화면의 16%만, 나머지 84%는 넓고 밝은 평야 전장 */
    const GY = H * 0.165;
    let sky, layers;
    if (theme === 'meadow') {
      sky = ['#63c2ef', '#a6e4f8', '#e8f8d6'];
      layers = { far: '#a9d8a0', far2: '#82c07c', ground: ['#a6dd72', '#5aa348'], path: 'rgba(232,212,158,.38)', tuft: 'rgba(52,120,44,.5)' };
    } else if (theme === 'fort') {
      sky = ['#6a6fc0', '#ffab6a', '#ffe4a8'];
      layers = { far: '#c08a66', far2: '#96654c', ground: ['#cbab74', '#82643c'], path: 'rgba(246,226,182,.3)', tuft: 'rgba(110,80,40,.45)' };
    } else if (theme === 'forest') {
      sky = ['#8ad6e2', '#cdecc6', '#f2f8da'];
      layers = { far: '#8bbd7a', far2: '#5e9a58', ground: ['#8ecb60', '#3f7734'], path: 'rgba(220,204,156,.3)', tuft: 'rgba(40,104,40,.5)' };
    } else {
      sky = ['#7cb8dd', '#ffd88c', '#fff2c8'];
      layers = { far: '#b8b258', far2: '#8b8840', ground: ['#bcc75c', '#6b8338'], path: 'rgba(242,226,174,.32)', tuft: 'rgba(96,110,30,.45)' };
    }
    const sg = g.createLinearGradient(0, 0, 0, GY + 8);
    sg.addColorStop(0, sky[0]); sg.addColorStop(0.62, sky[1]); sg.addColorStop(1, sky[2]);
    g.fillStyle = sg; g.fillRect(0, 0, W, GY + 8);

    // 해
    const sx = theme === 'fort' ? W * 0.2 : W * 0.82;
    const sy = theme === 'fort' ? GY * 0.95 : GY * 0.34;
    const sun = g.createRadialGradient(sx, sy, 0, sx, sy, GY * 0.9);
    sun.addColorStop(0, 'rgba(255,255,245,1)');
    sun.addColorStop(0.3, theme === 'fort' ? 'rgba(255,206,132,.9)' : 'rgba(255,250,222,.85)');
    sun.addColorStop(1, 'rgba(255,244,190,0)');
    g.fillStyle = sun; g.beginPath(); g.arc(sx, sy, GY * 0.9, 0, TAU); g.fill();
    g.fillStyle = theme === 'fort' ? '#fff4d2' : '#fffef4';
    g.beginPath(); g.arc(sx, sy, GY * 0.16, 0, TAU); g.fill();

    // 구름 (납작하게)
    function cloud(cx, cy, s, a) {
      g.fillStyle = 'rgba(255,255,255,' + a + ')';
      g.beginPath();
      g.arc(cx, cy, 7 * s, 0, TAU);
      g.arc(cx + 9 * s, cy + 1 * s, 5.5 * s, 0, TAU);
      g.arc(cx - 9 * s, cy + 1.5 * s, 4.6 * s, 0, TAU);
      g.arc(cx + 17 * s, cy + 2 * s, 3.6 * s, 0, TAU);
      g.fill();
    }
    cloud(W * 0.16, GY * 0.3, 1.0, 0.8);
    cloud(W * 0.58, GY * 0.18, 0.8, 0.62);
    cloud(W * 0.9, GY * 0.42, 0.62, 0.55);

    // 원경 능선 띠
    g.fillStyle = layers.far;
    g.beginPath();
    g.moveTo(0, GY + 4);
    for (let i = 0; i <= 8; i++) {
      const x = i * (W / 8);
      g.lineTo(x, GY - 8 - ((i * 37) % 13));
    }
    g.lineTo(W, GY + 6); g.lineTo(0, GY + 6); g.closePath(); g.fill();
    g.fillStyle = layers.far2;
    g.beginPath();
    g.moveTo(0, GY + 6);
    g.quadraticCurveTo(W * 0.22, GY - 18, W * 0.46, GY + 2);
    g.quadraticCurveTo(W * 0.7, GY - 14, W, GY + 4);
    g.lineTo(W, GY + 10); g.lineTo(0, GY + 10); g.closePath(); g.fill();

    // 멀리 성곽 · 탑 (테마별)
    if (theme === 'fort') {
      g.fillStyle = '#5a3c26';
      for (let i = 0; i < 22; i++) {
        const x = i * (W / 21);
        g.fillRect(x, GY - 16 - ((i * 29) % 8), 6, 20);
      }
      g.fillStyle = '#6b4629'; g.fillRect(W * 0.66, GY - 42, 26, 46);
      g.fillStyle = '#8a5a36'; g.fillRect(W * 0.66 - 4, GY - 48, 34, 8);
      g.fillStyle = '#c0392b';
      g.beginPath(); g.moveTo(W * 0.665, GY - 48); g.lineTo(W * 0.665, GY - 66); g.lineTo(W * 0.665 + 18, GY - 60); g.lineTo(W * 0.665, GY - 54); g.closePath(); g.fill();
    } else {
      // 성벽 + 탑 실루엣
      g.fillStyle = 'rgba(238,240,232,.85)';
      g.fillRect(W * 0.04, GY - 13, W * 0.2, 15);
      for (let i = 0; i < 6; i++) g.fillRect(W * 0.045 + i * 13, GY - 18, 6, 6);
      g.fillRect(W * 0.085, GY - 30, 14, 32);
      g.fillStyle = 'rgba(214,72,64,.9)';
      g.beginPath(); g.moveTo(W * 0.088, GY - 30); g.lineTo(W * 0.088, GY - 42); g.lineTo(W * 0.088 + 12, GY - 36); g.lineTo(W * 0.088, GY - 31); g.closePath(); g.fill();
      // 먼 나무
      for (let i = 0; i < 9; i++) {
        const x = W * 0.3 + i * (W / 12), hh = 9 + ((i * 23) % 7);
        g.fillStyle = layers.far2;
        g.beginPath(); g.arc(x, GY - hh * 0.5, hh * 0.5, 0, TAU); g.fill();
      }
    }

    // 평야 (화면의 80%+)
    const gg = g.createLinearGradient(0, GY, 0, H);
    gg.addColorStop(0, layers.ground[0]);
    gg.addColorStop(0.45, layers.ground[0]);
    gg.addColorStop(1, layers.ground[1]);
    g.fillStyle = gg;
    g.beginPath();
    g.moveTo(0, GY + 2);
    g.quadraticCurveTo(W * 0.5, GY - 4, W, GY + 3);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();

    // 밝은 띠 (평야 원근)
    for (let i = 0; i < 5; i++) {
      const y = GY + 18 + i * (H - GY) / 5.2;
      g.fillStyle = 'rgba(255,255,220,' + (0.07 - i * 0.008) + ')';
      g.beginPath(); g.ellipse(W * 0.5, y, W * (0.62 - i * 0.06), 10 + i * 5, 0, 0, TAU); g.fill();
    }

    // 흙길
    const pg = g.createRadialGradient(W * 0.46, H * 0.6, 10, W * 0.46, H * 0.6, W * 0.8);
    pg.addColorStop(0, layers.path);
    pg.addColorStop(1, 'rgba(226,205,150,0)');
    g.fillStyle = pg;
    g.beginPath(); g.ellipse(W * 0.46, H * 0.62, W * 0.8, H * 0.44, 0, 0, TAU); g.fill();

    // 풀 포기 / 꽃 / 돌
    for (let i = 0; i < 110; i++) {
      const x = (i * 61 + 13) % W;
      const yy = GY + 10 + ((i * 89) % Math.max(20, H - GY - 14));
      const s = 0.55 + ((i * 31) % 10) / 10 * 0.9;
      g.strokeStyle = i % 3 ? layers.tuft : 'rgba(140,200,96,.6)';
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x, yy); g.lineTo(x - 2.6 * s, yy - 5 * s);
      g.moveTo(x, yy); g.lineTo(x + 1 * s, yy - 6.4 * s);
      g.moveTo(x, yy); g.lineTo(x + 3.4 * s, yy - 4 * s);
      g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const x = (i * 97 + 27) % W, yy = GY + 16 + ((i * 53) % Math.max(20, H - GY - 20));
      g.fillStyle = i % 4 ? 'rgba(255,255,235,.85)' : 'rgba(255,214,120,.9)';
      g.beginPath(); g.arc(x, yy, 1.8, 0, TAU); g.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = (i * 113 + 40) % W, yy = GY + 26 + ((i * 71) % Math.max(30, H - GY - 30));
      g.fillStyle = 'rgba(150,152,142,.5)';
      g.beginPath(); g.ellipse(x, yy, 3.6 + (i % 3), 2.2 + (i % 2), 0, 0, TAU); g.fill();
    }
    // 채광
    const lg = g.createLinearGradient(W * 0.12, GY, W * 0.55, H);
    lg.addColorStop(0, 'rgba(255,252,214,.14)');
    lg.addColorStop(1, 'rgba(255,252,214,0)');
    g.fillStyle = lg;
    g.beginPath(); g.moveTo(W * 0.1, GY); g.lineTo(W * 0.34, GY); g.lineTo(W * 0.62, H); g.lineTo(W * 0.26, H); g.closePath(); g.fill();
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
     전투 시작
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
      allies: [], enemies: [], shots: [], nums: [], fx: [],
      loot: { bone: 0, claw: 0, stone: 0 },
      time: 0, speed: 1, paused: false, auto: !!st.settings.auto,
      over: false, win: false, endT: 0, waveTimer: 0, betweenWaves: false,
      shake: 0, scroll: scroll, shieldPct: shieldPct, gomaDown: false, campDebuff: 0,
      cds: { 1: 2.5, 2: 6, 3: 4 }, pending: [], bubbleT: 3, lastHit: 0, lastEnemyDamage: 0,
      potions: st.items.potion || 0, kills: 0, spark: 0, flash: 0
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
  function groundTopY() { return H * 0.175; }
  function groundBotY() { return H - 12; }

  /* 부대당 병사 정확히 10명 — 영웅 뒤 3열 종대 대열 */
  const FORM10 = [
    [-11, -10], [-11, -3], [-11, 4], [-11, 11],
    [-21, -14], [-21, -7], [-21, 0], [-21, 7],
    [-31, -8], [-31, 2]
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

  /* 진형별 10부대 초기 배치 — 부대가 겹치지 않게 3열 × 계단 대열 */
  function formationSlots(items) {
    const top = groundTopY() + 46, bot = groundBotY() - 18;
    const span = bot - top;
    const melee = [], mid = [], ranged = [], cav = [];
    items.forEach(function (it) {
      if (it.cls === 'cavalry') cav.push(it);
      else if (it.range >= 140) ranged.push(it);
      else if (it.range >= 100) mid.push(it);
      else melee.push(it);
    });
    const byDef = function (a, b) { return (b.def || 0) - (a.def || 0); };
    melee.sort(byDef);
    const place = function (list, x, y0, y1) {
      const n = list.length;
      list.forEach(function (it, i) {
        it.x = x;
        it.y = n === 1 ? (y0 + y1) / 2 : y0 + (i / (n - 1)) * (y1 - y0);
        it.rear = x < W * 0.22;
      });
    };
    const form = B.formation;
    if (form === 'ironwall') {
      place(melee.concat(cav), W * 0.315, top, bot);
      place(mid, W * 0.185, top + 30, bot - 30);
      place(ranged, W * 0.065, top + 10, bot - 10);
    } else if (form === 'wing') {
      place(melee, W * 0.20, top + span * 0.24, top + span * 0.76);
      const wings = cav.concat(ranged);
      wings.forEach(function (it, i) {
        const up = i % 2 === 0;
        const k = Math.floor(i / 2);
        it.x = W * (0.31 + (k % 2) * 0.04);
        it.y = up ? top + 6 + k * 34 : bot - 6 - k * 34;
        it.rear = false;
        it.wing = true;
      });
      place(mid, W * 0.105, top + 50, bot - 50);
    } else {
      const goma = items.find(function (it) { return it.unit && it.unit.base === 'goma'; });
      const rest = melee.filter(function (it) { return it !== goma; });
      if (goma) { goma.x = W * 0.325; goma.y = top + span * 0.5; goma.rear = false; goma.front = true; }
      rest.forEach(function (it, i) {
        const side = i % 2 === 0 ? -1 : 1;
        const rank = Math.floor(i / 2);
        it.x = W * 0.245 - rank * 16;
        it.y = top + span * 0.5 + side * (span * 0.15 + rank * 34);
        it.rear = false;
      });
      place(cav.concat(ranged).concat(mid), W * 0.075, top + 10, bot - 10);
    }
    items.forEach(function (it) {
      it.x = clamp(it.x + rnd(-2, 2), 24, W * 0.46);
      it.y = clamp(it.y, top - 10, bot + 8);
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
      let atk = Math.round(s.atk * buffs.atk * (isFront ? buffs.frontAtk : 1));
      let def = Math.round(s.def * buffs.def);
      let range = s.range;

      const hp = s.maxHp;
      const gkey = s.core ? (it.unit.base || 'goma') : it.cls;
      const gear = GEAR[gkey] || GEAR.infantry;
      const miniCls = s.core ? ({ goma: 'infantry', auden: 'shield', sophie: 'crossbow' })[it.unit.base] || 'infantry' : it.cls;
      const artPath = s.core ? (GS.CORE.find(function (c) { return c.id === it.unit.base; }) || {}).portrait : (GS.CLASSES[it.cls] || {}).img;
      B.allies.push({
        side: 'ally', uid: it.unit.uid, unit: it.unit, stats: s, core: !!s.core,
        name: s.name, cls: it.cls, icon: s.icon, gear: gear, gearKey: gkey,
        portrait: s.portrait || s.img || null, artPath: artPath,
        hp: hp, maxHp: hp, shield: Math.round(hp * (B.shieldPct + buffs.shieldPct)),
        x: it.x, y: it.y, homeX: it.x, homeY: it.y, rear: !!it.rear, face: 1,
        range: range, atk: atk, def: def, aspd: s.aspd * buffs.aspd, spd: s.spd * buffs.spd, size: s.size,
        color: s.color, alive: true, atkTimer: rnd(0.2, 0.9),
        swing: 0, swingT: 0, swingDur: 0.5, swingKind: 'sword',
        walk: rnd(0, TAU), moving: false, hit: 0, flash: 0, death: 0, downedAtk: 0,
        buffAtk: 1, buffSpd: 1, buffDef: 1, chargeCd: rnd(4, 8), chargeBuff: 0,
        bubble: null, lunge: 0, miniCls: miniCls, engrave: eng,
        engraveFx: eng === 'goblinHorn' ? '🔥일섬' : eng === 'wolfFang' ? '🎯관통' : eng === 'golemCore' ? '💠쉴드' : eng === 'dragonTooth' ? '🔥화살비' : null,
        hitCount: 0, stoneT: 8,
        minis: makeMinis(10, it.cls, 'ally')
      });
    });
    B.goma = B.allies.find(function (a) { return a.core && a.unit && a.unit.base === 'goma'; }) || B.allies[0];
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
    const top = groundTopY(), bot = groundBotY();
    const ey = top + 50 + clamp(yPct, 0, 1) * (bot - top - 62);
    const isWolf = type === 'wolf' || type === 'wolfWhite';
    const n = base.boss ? 0 : (isWolf ? 4 : 6);
    return {
      side: 'enemy', type: type, name: base.name, wolf: isWolf,
      hp: hp, maxHp: hp, atk: Math.round(base.atk * sc.atk), def: Math.round(base.def * sc.def),
      aspd: base.aspd, range: base.range, spd: base.spd,
      x: W + rnd(30, 78), y: ey, laneY: ey,
      size: base.size, color: base.color, boss: !!base.boss, img: base.img,
      gear: gearOfEnemy(type),
      alive: true, atkTimer: rnd(0.5, 1.3), swing: 0, swingT: 0, swingDur: 0.55, swingKind: 'club',
      walk: rnd(0, TAU), moving: true, hit: 0, flash: 0, death: 0,
      exp: base.exp, gold: base.gold, loot: base.loot || {},
      minis: base.boss ? [] : makeMinis(n, type, 'enemy'),
      entry: 0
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
        g.atkDash = { x0: g.x, y0: g.y, x1: t.x - 30, y1: t.y, t: 0, dur: 0.26 };
        g.swing = 0.001; g.swingT = 0.6; g.swingDur = 0.6; g.swingKind = 'greatsword';
        for (let i = 0; i < 6; i++) {
          B.fx.push({ type: 'ghost', x: g.x - i * 9, y: g.y, t: 0, life: 0.3 + i * 0.03, art: g.artPath, hpx: heroHpx(g), i: i });
        }
        B.fx.push({ type: 'line', x0: g.x, y0: g.y - 20, x1: t.x, y1: t.y - 20, t: 0, life: 0.35, color: '#fff6c0', w: 7 });
        B.pending.push({ t: 0.22, fn: function () {
          if (!t.alive) return;
          damage(t, g.atk * 5, true, '#ffe36e');
          B.enemies.forEach(function (e) {
            if (e !== t && e.alive && dist(e, t) < 78) damage(e, g.atk * 2.1, false, '#ffd166');
          });
          slashArc(t.x, t.y - 16, 46, 1.0, '#fff3b0');
          slashArc(t.x, t.y - 16, 34, -0.8, '#ffd166');
          if (B.engrave && B.engrave.goma === 'goblinHorn') {
            B.fx.push({ type: 'boom', x: t.x, y: t.y - 16, t: 0, life: .5, r: 62, color: '#ff8a3c' });
            B.enemies.forEach(function (e) { if (e.alive && e !== t && dist(e, t) < 74) damage(e, g.atk * 0.8, false, '#ffb26b'); });
            for (let i = 0; i < 12; i++) spark(t.x + rnd(-30, 30), t.y - 16 + rnd(-22, 22), '#ffc76b');
          }
          for (let i = 0; i < 14; i++) spark(t.x + rnd(-24, 24), t.y - 16 + rnd(-20, 20));
          B.shake = Math.max(B.shake, 15);
          B.flash = 0.22;
        } });
        g.bubble = { text: '머리! 손목! 허리!', t: 1.8 };
        showCutin(GS.CORE[0].portrait, '검도 머리치기 일섬', '머리! 손목! 허리!');
      }
    } else if (n === 2) {
      B.allies.forEach(function (a) {
        if (a.alive) { a.buffAtk = Math.max(a.buffAtk, 1.3); a.buffSpd = Math.max(a.buffSpd, 1.45); a.chargeBuff = 10; }
      });
      B.chargeBuff = 10;
      B.allies.forEach(function (a) { if (a.alive) a.bubble = { text: '돌격!!', t: 1.1 }; });
      if (B.goma) B.goma.bubble = { text: '전군 돌격! 따라와!', t: 1.8 };
      for (let i = 0; i < 16; i++) B.fx.push({ type: 'dust', x: rnd(W * .1, W * .8), y: rnd(groundTopY() + 40, H - 20), t: 0, life: .7, r: rnd(8, 20) });
      B.shake = Math.max(B.shake, 5);
      showMsg('전군 돌격!', 1.1);
      showCutin(GS.CORE[1].portrait, '전군 돌격', '어든: "방패벽! 따라와!"');
    } else if (n === 3) {
      scheduleVolley(0, 1.2);
      scheduleVolley(0.34, 1.2);
      scheduleVolley(0.68, 1.2);
      if (B.goma) B.goma.bubble = { text: '일제 사격! 쏴라!', t: 1.8 };
      showMsg('일제 사격!', 1.1);
      showCutin(GS.CORE[2].portrait, '일제 사격', '소피: "바람 왼쪽 2도. 쏴!"');
    }
  };

  function scheduleVolley(delay, mult) {
    B.pending.push({ t: delay, fn: function () {
      if (!B) return;
      const ranged = B.allies.filter(function (a) { return a.alive && (a.range >= 100); });
      const targets = B.enemies.filter(function (e) { return e.alive; });
      if (!targets.length) return;
      const shooters = ranged.length ? ranged : B.allies.filter(function (a) { return a.alive; });
      shooters.forEach(function (sh, i) {
        const t = targets[Math.floor(Math.random() * targets.length)];
        const fireShot = sh.engrave === 'dragonTooth';
        const dmg = Math.max(12, (sh.atk || 20) * 1.15 * (mult || 1) * (fireShot ? 1.5 : 1));
        const from = { x: sh.x + rnd(-10, 12), y: sh.y - 34 };
        sh.swing = 0.001; sh.swingT = 0.55; sh.swingDur = 0.55; sh.swingKind = 'bow';
        B.pending.push({ t: 0.14 + i * 0.03, fn: function () {
          if (!B) return;
          B.shots.push({
            type: 'arrow', x: from.x, y: from.y, tx: t.x, ty: t.y - 12,
            t: 0, dur: 0.34 + Math.random() * 0.14, target: t, dmg: dmg,
            aoe: 0, side: 'ally', color: fireShot ? '#ffc46b' : '#ffe8a3', arc: 22,
            pierce: sh.engrave === 'wolfFang', fire: fireShot
          });
        } });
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
    B.fx.push({
      type: 'spark', x: x, y: y, t: 0, life: rnd(0.2, 0.36),
      vx: rnd(-70, 70), vy: rnd(-90, 20), color: color || '#fff2b0', w: rnd(1.6, 3)
    });
  }
  function slashArc(x, y, r, dir, color) {
    B.fx.push({ type: 'slash', x: x, y: y, r: r, t: 0, life: 0.34, color: color || '#fff', rot: dir * 0.5, dir: dir });
  }

  /* 무기별 타격 이펙트 — 캐릭터 앞/옆에서 휘둘러지는 별도 연출 */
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
    } else if (kind === 'bow' || kind === 'crossbow') {
      B.fx.push({ type: 'muzzle', x: a.x + dir * 12, y: a.y - (a.core ? 34 : 22), t: 0, life: .24, r: 13, color: '#fff3b0' });
      B.fx.push({ type: 'ring', x: a.x + dir * 12, y: a.y - (a.core ? 34 : 22), t: 0, life: .26, r: 16, color: '#ffe8a3' });
    } else if (kind === 'staff' || kind === 'staffBig') {
      B.fx.push({ type: 'muzzle', x: a.x + dir * 10, y: a.y - (a.core ? 38 : 24), t: 0, life: .32, r: 16, color: '#9fe8ff' });
    } else {
      const rr2 = a.core ? 30 : 20;
      B.fx.push({ type: 'slash', x: px + dir * 10, y: py, r: rr2, t: 0, life: .3, color: '#ffffff', rot: dir > 0 ? 0.35 : -0.35, dir: dir });
      B.fx.push({ type: 'slash', x: px + dir * 6, y: py + 3, r: rr2 * 0.72, t: 0, life: .26, color: '#ffe9a8', rot: dir > 0 ? 0.55 : -0.55, dir: dir });
    }
  }

  function damage(t, raw, crit, color) {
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
    t.knock = (t.knock || 0) + (crit ? 3.4 : 1.5);
    B.lastHit = B.time;
    if (t.side === 'enemy') B.lastEnemyDamage = B.time;
    if (B.nums.length < 16 || crit) {
      B.nums.push({
        x: t.x + rnd(-8, 8), y: t.y - 46, text: (crit ? '★' : '') + dmg, t: 0,
        life: crit ? 0.95 : 0.75, color: color || (t.side === 'enemy' ? '#fff3b0' : '#ff9d9d'),
        vy: -44, size: crit ? 16.5 : 11.5, crit: !!crit
      });
    }
    if (B.fx.length < 90) for (let i = 0; i < (crit ? 6 : 2); i++) spark(t.x + rnd(-9, 9), t.y - 24 + rnd(-12, 12), crit ? '#fff8c0' : '#ffffff');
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
        if (t.unit && t.unit.base === 'goma') B.gomaDown = true;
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
    for (let i = B.pending.length - 1; i >= 0; i--) {
      B.pending[i].t -= dt;
      if (B.pending[i].t <= 0) { const fn = B.pending[i].fn; B.pending.splice(i, 1); if (fn) fn(); }
    }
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
    B.allies.forEach(function (a) { if (a.alive) allyTick(a, dt); else a.death += dt; });
    // 달릴 때 발밑 먼지
    B.allies.forEach(function (a) {
      if (!a.alive || !a.moving) { a.dustT = 0; return; }
      a.dustT = (a.dustT || 0) - dt;
      if (a.dustT <= 0 && B.fx.length < 110) {
        a.dustT = 0.17;
        B.fx.push({ type: 'dust', x: a.x - 7, y: a.y + 1, t: 0, life: .42, r: rnd(4, 8), color: 'rgba(235,226,190,.85)' });
      }
    });
    B.enemies.forEach(function (e) { if (e.alive) enemyTick(e, dt); });
    separate(B.allies, 40, 38);
    separate(B.enemies, 30, 28);
    pushSides();
    tickAnims(dt);
    // 탄환
    for (let i = B.shots.length - 1; i >= 0; i--) {
      const s = B.shots[i];
      s.t += dt;
      const p = Math.min(1, s.t / s.dur);
      if (p >= 1) {
        if (s.side === 'ally') {
          if (s.type === 'heal') {
            heal(s.target, s.dmg);
            B.fx.push({ type: 'ring', x: s.tx, y: s.ty, t: 0, life: .5, r: 22, color: '#8ff0bc' });
          } else if (s.aoe > 0) {
            B.enemies.forEach(function (e) {
              if (e.alive && dist(e, { x: s.tx, y: s.ty }) < s.aoe) damage(e, s.dmg, false, '#ffbe6e');
            });
            B.fx.push({ type: 'boom', x: s.tx, y: s.ty - 10, t: 0, life: .5, r: s.aoe, color: s.color || '#ffb86b' });
            for (let k = 0; k < 8; k++) spark(s.tx + rnd(-16, 16), s.ty - 10 + rnd(-12, 12), '#ffd28a');
            B.shake = Math.max(B.shake, 3);
          } else {
            let hit = null;
            if (s.target && s.target.alive) { hit = s.target; damage(s.target, s.dmg, false, s.color); }
            else {
              const cand = B.enemies.filter(function (e) { return e.alive; })
                .sort(function (a, b) { return dist(a, { x: s.tx, y: s.ty }) - dist(b, { x: s.tx, y: s.ty }); })[0];
              if (cand && dist(cand, { x: s.tx, y: s.ty }) < 34) { hit = cand; damage(cand, s.dmg, false, s.color); }
            }
            if (hit) {
              if (s.pierce) {
                const nxt = B.enemies.filter(function (e) { return e.alive && e !== hit && dist(e, hit) < 56; })[0];
                if (nxt) {
                  damage(nxt, s.dmg * 0.6, false, '#c9f0ff');
                  B.fx.push({ type: 'line', x0: hit.x, y0: hit.y - 20, x1: nxt.x, y1: nxt.y - 20, t: 0, life: .18, color: '#d8f4ff', w: 3 });
                }
              }
              if (s.fire) {
                B.enemies.forEach(function (e) { if (e.alive && e !== hit && dist(e, hit) < 34) damage(e, s.dmg * 0.4, false, '#ffb26b'); });
                B.fx.push({ type: 'boom', x: hit.x, y: hit.y - 16, t: 0, life: .34, r: 32, color: '#ff9a3c' });
                for (let k = 0; k < 5; k++) spark(hit.x + rnd(-12, 12), hit.y - 16 + rnd(-10, 10), '#ffc76b');
              }
            }
          }
        } else {
          if (s.target && s.target.alive) damage(s.target, s.dmg, false, '#ff9d9d');
        }
        B.shots.splice(i, 1);
      }
    }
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
    if (B.time > 240 && !B.over) { B.over = true; B.win = false; showMsg('시간 초과…', 2); return; }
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

  function tickAnims(dt) {
    const list = B.allies.concat(B.enemies);
    list.forEach(function (u) {
      u.hit = Math.max(0, u.hit - dt);
      u.flash = Math.max(0, u.flash - dt * 3.4);
      if (u.swingT > 0) {
        u.swingT -= dt;
        u.swing = clamp(1 - u.swingT / u.swingDur, 0, 1);
        if (u.swingT <= 0) { u.swing = 0; u.swingT = 0; }
      }
      if (u.knock) {
        const k = Math.min(u.knock, 26 * dt);
        u.x = Math.max(10, Math.min(W + 70, u.x + k * (u.side === 'ally' ? -1 : 1)));
        u.knock -= k;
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

  function separate(list, minX, minY) {
    const push = 0.9;
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; if (!a.alive) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; if (!b.alive) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const ox = minX - Math.abs(dx), oy = minY - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        if (oy <= ox) {
          const sgn = dy >= 0 ? 1 : -1;
          a.y -= sgn * push * 0.55; b.y += sgn * push * 0.55;
        } else {
          const sgn = dx >= 0 ? 1 : -1;
          a.x -= sgn * push * 0.5; b.x += sgn * push * 0.5;
        }
      }
    }
  }

  /* 아군과 적 대열이 한 덩어리로 겹치지 않게 좌우로 살짝 밀어낸다 */
  function pushSides() {
    for (let i = 0; i < B.allies.length; i++) {
      const a = B.allies[i]; if (!a.alive) continue;
      for (let j = 0; j < B.enemies.length; j++) {
        const e = B.enemies[j]; if (!e.alive) continue;
        const dx = e.x - a.x;
        if (dx > 20 || dx < -60) continue;
        if (Math.abs(e.y - a.y) > 26) continue;
        a.x -= 0.7; e.x += 0.7;
      }
    }
  }

  function pickTarget(from, list, tauntBias) {
    let best = null, bestD = 1e9;
    const lane = from.side === 'ally' ? (from.homeY || from.y) : (from.laneY || from.y);
    for (let i = 0; i < list.length; i++) {
      const t = list[i]; if (!t.alive) continue;
      let d = Math.abs(t.x - from.x) + Math.abs(t.y - from.y) * 0.55;
      d += Math.abs(t.y - lane) * (from.side === 'ally' ? 1.15 : 0.45);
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
    // 부대는 자기 레인을 지킨다 — 적 y를 쫓아가며 한 점에 뭉치지 않게
    const wantY = clamp(t.y, homeY - 30, homeY + 30);
    const ddy = wantY - a.y;
    if (Math.abs(ddy) > 4) { a.y += Math.sign(ddy) * Math.min(spd * 0.5 * dt, Math.abs(ddy)); moved = true; }
    // 아군은 전장 60% 선에서 대열을 유지하고 적이 들어오게 한다
    const maxAdvance = a.range >= 100 ? (a.homeX || 60) + 46 : W * 0.62;
    a.x = Math.max(16, Math.min(Math.min(W - 52, maxAdvance), a.x));
    a.y = clamp(a.y, groundTopY() + 42, groundBotY());
    a.moving = moved;
    if (moved) a.walk += dt * 13;
  }

  function squadStrike(a, target, kind, dur) {
    a.swing = 0.001; a.swingT = dur || 0.5; a.swingDur = dur || 0.5; a.swingKind = kind;
    let cnt = 0;
    (a.minis || []).forEach(function (m) {
      if (cnt >= 5) return;
      if (Math.random() < 0.6) { m.swing = 0.001; m.swingDur = dur || 0.5; m.swingKind = kind; cnt++; }
    });
  }

  function allyTick(a, dt) {
    const enemies = B.enemies;
    if (a.engrave === 'golemCore') {
      a.stoneT -= dt;
      if (a.stoneT <= 0) {
        a.stoneT = 10;
        a.shield = Math.max(a.shield || 0, Math.round(a.maxHp * 0.15));
        B.fx.push({ type: 'ring', x: a.x, y: a.y - 18, t: 0, life: .55, r: 30, color: '#9fe6ff' });
        B.fx.push({ type: 'pillar', x: a.x, y: a.y, t: 0, life: .6, r: 16, color: '#a8ecff' });
      }
    }
    let target = pickTarget(a, enemies, false);
    a.moving = false;
    if (!target) return;
    if (a.cls === 'cavalry') {
      a.chargeCd -= dt;
      if (a.chargeCd <= 0 && Math.abs(target.x - a.x) > 90) {
        a.chargeCd = rnd(7, 10);
        const dx = target.x - a.x;
        B.fx.push({ type: 'line', x0: a.x, y0: a.y - 12, x1: target.x, y1: a.y - 12, t: 0, life: .32, color: '#ffe0b0', w: 8 });
        a.x = Math.max(a.x, Math.min(a.x + Math.sign(dx) * 120, target.x - 20));
        squadStrike(a, target, 'lance', 0.45);
        later(0.16, function () { if (target.alive) damage(target, a.atk * 2.2, true, '#ffb86b'); B.shake = Math.max(B.shake, 4); });
      }
    }
    if (a.range >= 100 && Math.abs(target.x - a.x) < a.range * 0.45) {
      a.x = Math.max(16, a.x - a.spd * 0.45 * dt);
      a.moving = true; a.walk += dt * 8;
    }
    const inRange = Math.abs(target.x - a.x) <= a.range && Math.abs(target.y - a.y) <= 60;
    if (!inRange) { moveToward(a, target, dt); return; }
    if (a.cls === 'priest') {
      a.atkTimer -= dt;
      const hurt = B.allies.filter(function (x) { return x.alive && x.hp < x.maxHp * 0.92; })
        .sort(function (p, q) { return (p.hp / p.maxHp) - (q.hp / q.maxHp); })[0];
      if (hurt && a.atkTimer <= 0) {
        a.atkTimer = 2.2 / a.aspd;
        squadStrike(a, hurt, 'staff', 0.6);
        later(0.32, function () {
          if (!hurt.alive) return;
          B.shots.push({ type: 'heal', x: a.x, y: a.y - 34, tx: hurt.x, ty: hurt.y - 26, t: 0, dur: .36, target: hurt, dmg: Math.round(a.atk * 3 + hurt.maxHp * 0.10), side: 'ally', color: '#8ff0bc' });
          B.fx.push({ type: 'pillar', x: a.x, y: a.y, t: 0, life: .7, r: 14, color: '#8ff0bc' });
        });
      }
      return;
    }
    a.atkTimer -= dt;
    if (a.atkTimer <= 0) {
      a.atkTimer = 1 / (a.aspd || 1) * 1.35;
      const atk = a.atk * (a.buffAtk || 1) * (B.chargeBuff > 0 ? 1.1 : 1);
      if (a.range >= 100) {
        const isMage = a.cls === 'mage';
        const isBolt = a.cls === 'crossbow';
        squadStrike(a, target, isMage ? 'staffBig' : 'bow', isMage ? 0.62 : 0.5);
        weaponFx(a, isMage ? 'staffBig' : 'bow', target.x, target.y);
        later(isMage ? 0.34 : 0.18, function () {
          if (!B || !target.alive) return;
          B.shots.push({
            type: isMage ? 'magic' : 'arrow',
            x: a.x + rnd(-6, 10), y: a.y - (a.core ? 40 : 26), tx: target.x, ty: target.y - 18,
            t: 0, dur: isMage ? 0.5 : 0.3, target: target, dmg: atk,
            aoe: isMage ? 46 : 0, side: 'ally',
            color: isMage ? '#7fe0ff' : (isBolt ? '#c9b6ff' : '#ffe8a3'),
            arc: isMage ? 26 : 16,
            pierce: a.engrave === 'wolfFang', fire: a.engrave === 'dragonTooth'
          });
          if (isMage) B.fx.push({ type: 'muzzle', x: a.x, y: a.y - 34, t: 0, life: .3, r: 12, color: '#7fe0ff' });
        });
      } else {
        const kind = a.cls === 'shield' ? 'sword' : a.cls === 'cavalry' ? 'lance' : a.cls === 'spear' ? 'spear' : (a.stats && a.stats.core && a.unit && a.unit.base === 'auden') ? 'mace' : 'sword';
        squadStrike(a, target, kind, 0.48);
        weaponFx(a, kind, target.x, target.y);
        later(0.2, function () {
          if (!B || !target.alive) return;
          const crit = Math.random() < (B.buffs ? B.buffs.crit : 0.14);
          damage(target, atk, crit, null);
          // 마석 각인 — 강고마 일섬 화염 참격 (3회마다)
          if (a.engrave === 'goblinHorn') {
            a.hitCount = (a.hitCount || 0) + 1;
            if (a.hitCount % 3 === 0) {
              B.enemies.forEach(function (e) { if (e.alive && e !== target && dist(e, target) < 52) damage(e, a.atk * 0.45, false, '#ffb26b'); });
              B.fx.push({ type: 'boom', x: target.x, y: target.y - 16, t: 0, life: .42, r: 44, color: '#ff9a3c' });
              for (let i = 0; i < 8; i++) spark(target.x + rnd(-18, 18), target.y - 16 + rnd(-14, 14), '#ffc76b');
              B.shake = Math.max(B.shake, 4);
            }
          }
          if (kind === 'mace') {
            B.shake = Math.max(B.shake, 3.4);
          } else {
            slashArc(target.x, target.y - 20, 20, Math.random() < 0.5 ? 1 : -1, '#ffffff');
          }
        });
      }
    }
  }

  function enemyTick(e, dt) {
    let target = pickTarget(e, B.allies, true);
    if (!target) return;
    const impatient = (B.time - (B.lastEnemyDamage || 0)) > 6;
    const inRange = Math.abs(target.x - e.x) <= (impatient ? Math.min(e.range, 28) : e.range) && Math.abs(target.y - e.y) <= 46;
    e.moving = true;
    if (!inRange) {
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const sp = e.spd * (impatient ? 1.4 : 1);
      e.x += Math.sign(dx) * sp * dt;
      const lane = e.laneY || e.y;
      const wantY = Math.abs(target.y - e.y) > 44 ? target.y : clamp(target.y, lane - 28, lane + 28);
      const ddy = wantY - e.y;
      if (Math.abs(ddy) > 4) e.y += Math.sign(ddy) * Math.min(sp * 0.7 * dt, Math.abs(ddy));
      e.y = clamp(e.y, groundTopY() + 42, groundBotY());
      e.walk += dt * 12;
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
      later(0.24, function () {
        if (!B || !target.alive) return;
        if (e.range >= 100) {
          B.shots.push({ type: 'earrow', x: e.x - 6, y: e.y - 30, tx: target.x, ty: target.y - 20, t: 0, dur: .38, target: target, dmg: e.atk, side: 'enemy', color: '#d6ff8a', arc: 16 });
        } else {
          damage(target, e.atk, false, '#ff9d9d');
          if (e.boss) B.shake = Math.max(B.shake, 6);
        }
      });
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
    // 유닛 정렬 (y 순)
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
    if (B.flash > 0) {
      ctx.fillStyle = 'rgba(255,250,220,' + (B.flash * 0.5) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawAmbient(t) {
    // 흩날리는 꽃가루 / 잎
    for (let i = 0; i < 12; i++) {
      const x = ((i * 61 + t * (6 + i % 5)) % (W + 40)) - 20;
      const y = (i * 37 % (H - 40)) + 30 + Math.sin(t * 1.4 + i) * 8;
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 2 + i);
      ctx.fillStyle = B.theme === 'fort' ? '#ffe0a8' : '#eaffc0';
      ctx.beginPath(); ctx.ellipse(x, y, 2, 1.2, t + i, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* --- 아군 부대 그리기 --- */
  function depthScale(y) {
    const top = groundTopY(), bot = groundBotY();
    return 0.86 + 0.28 * clamp((y - top) / Math.max(1, bot - top), 0, 1);
  }

  /* ------------------------------------------------------------
     PNG 오리지널 일러스트 유닛 (영웅 · 보스)
     호진님 일러스트를 그대로 전장에 세우고, 위치/기울기/스쿼시로
     살아있는 모션(바운스 · 런지 · 넉백 · 쓰러짐)을 준다.
     ------------------------------------------------------------ */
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

  /* ------------------------------------------------------------
     병사·일반 몬스터 — 통통 2등신 SD 카툰 (굵은 검정 외곽선)
     ------------------------------------------------------------ */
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
    const armAng = atk != null ? (-1.15 + atk * 2.5) : (moving ? Math.sin(wk + PI) * 0.35 : -0.12);
    ctx.save();
    ctx.translate(16, -50);
    ctx.rotate(armAng);
    ink(function () { rr(-7, 0, 14, 26, 6); }, g.cloth);
    ink(function () { ctx.arc(0, 27, 6.4, 0, TAU); }, g.skin, 3.2);
    drawChibiWeapon(g, theme.weapon, 0, 26);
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

  function drawChibiWeapon(g, kind, hx, hy) {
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
      ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(6, -2, 20, -1.9, 1.9); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-3, -20); ctx.lineTo(-3, 16); ctx.stroke();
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
    for (let i = 0; i < MC.atk; i++) list.push(render({ t: 0.7, walk: 0, moving: false, atk: (i + 1) / (MC.atk + 1), ph: 0 }));
    list.push(render({ t: 0, walk: 0, moving: false, atk: null, ph: 0 }));
    list.push(render({ t: 1.8, walk: 0, moving: false, atk: null, ph: 0 }));
    list.meta = { design: MC.design };
    MINI_FRAMES[key] = list;
    return list;
  }

  function drawMiniSprite(cls, wolf, m, u, t, x, y, hpx, flip) {
    const fr = miniFrames(cls, wolf);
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

  function drawSquadAlly(a, t) {
    const ds = depthScale(a.y);
    const g = a.gear;
    const moving = a.moving;
    const walk = a.walk || 0;
    const bob = moving ? Math.abs(Math.sin(walk)) * 3.4 : Math.sin(t * 2.2 + (a.ph || 0)) * 0.9;
    const tilt = moving ? Math.sin(walk * 2) * 0.05 : 0;
    const atk = a.swingT > 0 ? a.swing : 0;
    const lunge = atk ? Math.sin(atk * PI) * 9 * a.face : 0;
    const shake = a.hit > 0 ? Math.sin(t * 80) * 2.6 * (a.hit / 0.16) : 0;
    const d = a.death || 0;
    const deathP = a.alive ? 0 : clamp(d / 1.1, 0, 1);
    const hpx = heroHpx(a) * ds;

    // 대열: 병사 10명 + 영웅을 y순으로
    const items = a.minis.map(function (m) {
      return { m: m, x: a.x + m.ox * ds, y: a.y + m.oy * ds, oy: m.oy };
    });
    items.push({ leader: true, x: a.x, y: a.y, oy: 0 });
    items.sort(function (p, q) { return (p.leader ? 1 : 0) - (q.leader ? 1 : 0) || p.y - q.y; });
    items.forEach(function (it) {
      if (!it.leader) {
        drawMiniSprite(a.miniCls, false, it.m, a, t, it.x, it.y, 19.5 * it.m.sc * ds, false);
        return;
      }
      artUnit(a.artPath, a.x + lunge + shake * 0.5, a.y, hpx, false, {
        ds: ds, bob: bob, tilt: tilt, flash: a.flash,
        rot: -deathP * 1.25, alpha: 1 - deathP * 0.55, death: deathP,
        dy: deathP * 3
      });
      // 발밑 링 (영웅 표시)
      ctx.save();
      ctx.strokeStyle = a.core ? 'rgba(255,214,110,.9)' : 'rgba(150,205,255,.5)';
      ctx.lineWidth = a.core ? 2 : 1.2;
      ctx.beginPath(); ctx.ellipse(a.x + lunge, a.y + 1, (a.core ? 18 : 14) * ds, 4.6 * ds, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    });

    // 이름 + 얇은 체력바 (초상 배지 없음)
    const topY = a.y - hpx - 9 * ds;
    a.badgeX = a.x; a.badgeY = topY;
    if (a.core) {
      ctx.save();
      ctx.font = '700 9px "Jua", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(20,16,10,.85)';
      ctx.strokeText(a.name, a.x, topY - 5);
      ctx.fillStyle = '#fff6d0';
      ctx.fillText(a.name, a.x, topY - 5);
      ctx.restore();
    }
    hpBar(a, topY, a.core ? 30 : 22);
    // 각인 표시 (체력바 아래 작게)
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

  function drawSquadEnemy(e, t) {
    const ds = depthScale(e.y);
    const moving = e.moving;
    const walk = e.walk || 0;
    const bob = moving ? Math.abs(Math.sin(walk)) * (e.boss ? 2.4 : 3) : Math.sin(t * 2 + 1) * 1.2;
    const tilt = moving ? Math.sin(walk * 2) * 0.04 : 0;
    const atk = e.swingT > 0 ? e.swing : 0;
    const lunge = atk ? Math.sin(atk * PI) * 9 * -1 : 0;
    const shake = e.hit > 0 ? Math.sin(t * 80) * 2.4 * (e.hit / 0.16) : 0;
    const d = e.death || 0;
    const deathP = e.alive ? 0 : clamp(d / 1.1, 0, 1);
    const hpx = (e.boss ? (e.type === 'bossDragon' ? 112 : 104) : 30) * (e.bossScale || 1) * ds;

    const items = e.minis.map(function (m) {
      return { m: m, x: e.x - m.ox * ds * 0.85, y: e.y + m.oy * ds };
    });
    items.push({ leader: true, x: e.x, y: e.y });
    items.sort(function (p, q) { return p.y - q.y; });
    items.forEach(function (it) {
      if (!it.leader) {
        drawMiniSprite(e.type, !!e.wolf, it.m, e, t, it.x, it.y, (e.wolf ? 26 : 21) * it.m.sc * ds, true);
        return;
      }
      if (e.boss) {
        artUnit(e.img, e.x + lunge + shake * 0.5, e.y, hpx, true, {
          ds: ds, bob: bob, tilt: tilt, flash: e.flash,
          rot: deathP * 1.2, alpha: 1 - deathP * 0.6, death: deathP, dy: deathP * 3
        });
      } else {
        const cls = e.type;
        ctx.save();
        const flipX = e.x + lunge + shake * 0.5;
        // 카툰 몬스터도 프레임 캐시 사용 (부대장 1명)
        drawMiniSprite(cls, !!e.wolf, { swing: e.swingT > 0 ? e.swing : null, walkPh: 0, ph: 0.6, sc: 1 },
          e, t, flipX, e.y, (e.wolf ? 30 : 26) * ds, true);
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = e.boss ? 'rgba(255,120,110,.9)' : 'rgba(255,120,110,.3)';
      ctx.lineWidth = e.boss ? 2.2 : 1;
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 1, (e.boss ? 34 : 15) * ds, (e.boss ? 7 : 4.2) * ds, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    });
    const topY = e.y - hpx - 8 * ds;
    e.badgeX = e.x; e.badgeY = topY;
    hpBar(e, topY, e.boss ? 54 : 24);
  }
  /* --- 배지/체력바/말풍선 --- */
  function drawBadge(path, x, y, r, gold) {
    const s = img(path);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = 'rgba(255,252,240,.96)'; ctx.fill();
    if (s && s.ok) {
      ctx.save(); ctx.clip();
      const im = s.el;
      const sw = Math.min(im.width, im.height * 0.72);
      ctx.drawImage(im, (im.width - sw) / 2, im.height * 0.02, sw, sw, x - r * 1.05, y - r * 1.05, r * 2.1, r * 2.1);
      ctx.restore();
    }
    ctx.lineWidth = Math.max(1.4, r * 0.18);
    ctx.strokeStyle = gold ? '#f0b429' : '#8a94a8';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
    ctx.restore();
  }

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

  function drawDowned(a) {
    if (a.death > 1.4) return;
    const p = clamp(a.death / 1.1, 0, 1);
    artUnit(a.artPath, a.x, a.y, heroHpx(a) * depthScale(a.y), false, {
      ds: depthScale(a.y), rot: -p * 1.25, alpha: 0.9 - p * 0.75, death: p, dy: p * 3
    });
  }

  /* --- 탄환 --- */
  function drawShot(s) {
    const p = Math.min(1, s.t / s.dur);
    const arc = s.arc || 12;
    const x = s.x + (s.tx - s.x) * p;
    const y = s.y + (s.ty - s.y) * p - Math.sin(p * PI) * arc;
    ctx.save();
    if (s.type === 'arrow' || s.type === 'earrow') {
      const ang = Math.atan2((s.ty - s.y) - Math.cos(p * PI) * arc * PI / s.dur * 0.02, s.tx - s.x);
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = s.type === 'arrow' ? '#c98a3c' : '#7a5a2a';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(5, 0); ctx.stroke();
      ctx.fillStyle = s.color || '#ffe8a3';
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(3, -3); ctx.lineTo(3, 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-16, 0); ctx.stroke();
    } else if (s.type === 'heal') {
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 10);
      grd.addColorStop(0, '#eafff4'); grd.addColorStop(1, 'rgba(79,209,139,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(143,240,188,.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.stroke();
    } else if (s.type === 'magic') {
      const grd = ctx.createRadialGradient(x, y, 0, x, y, 12);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.45, s.color || '#7fe0ff'); grd.addColorStop(1, 'rgba(80,180,255,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(x - i * 5, y + Math.sin(s.t * 20 + i) * 2, 4 - i, 0, TAU); ctx.fill();
      }
    }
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
      ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.4 + p * 1.5), f.r * (0.18 + p * 0.6), 0, 0, TAU); ctx.stroke();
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
    } else if (f.type === 'hit') {
      ctx.strokeStyle = f.color; ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * TAU + f.t * 6;
        ctx.beginPath(); ctx.moveTo(f.x + Math.cos(ang) * 4, f.y + Math.sin(ang) * 3);
        ctx.lineTo(f.x + Math.cos(ang) * (8 + p * 8), f.y + Math.sin(ang) * (6 + p * 6)); ctx.stroke();
      }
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
    }
    ctx.restore();
  }

  /* ============================================================
     HUD
     ============================================================ */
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
    document.getElementById('bossBar').hidden = true;
    document.getElementById('battleMsg').classList.remove('on');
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
  }
  Battle.preloadArt = preloadArt;

  /* 검증용 훅 — 캐릭터 시트 렌더(Pose Sheet)에서 사용 */
  Battle._rig = {
    chibi: chibiBody, wolf: chibiWolf, art: artUnit, gear: GEAR, state: function () { return B; },
    setCtx: function (c) { ctx = c; },
    setFlash: setFlash
  };

})(window);
