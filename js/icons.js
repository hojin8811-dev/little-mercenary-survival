/* ============================================================
   《꼬마용병생존기》 v8 — 커스텀 판타지 게임 아이콘 시스템
   · 시스템 이모지 대체: 24×24 인라인 SVG (굵은 외곽선 2톤)
   · GS.ic('name') → SVG 문자열, <span data-ico="name"> 자동 주입
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS = global.GS || {};
  const O = 'stroke="#1a1206" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"';
  function g(inner, extra) { return '<g ' + O + (extra ? ' ' + extra : '') + '>' + inner + '</g>'; }

  /* ---------- 전술서(책) 공통 ---------- */
  function book(cover, glyph) {
    return g('<path d="M12 5.4C9.5 3.9 6.6 3.6 3.9 4.4v13.4c2.7-.8 5.6-.5 8.1 1 2.5-1.5 5.4-1.8 8.1-1V4.4c-2.7-.8-5.6-.5-8.1 1z" fill="' + cover + '"/>' +
      '<path d="M12 5.4v13.4" fill="none"/>' +
      '<path d="M6 7.4c1.4-.2 2.7 0 4 .6M6 10c1.4-.2 2.7 0 4 .6M14 8c1.3-.6 2.6-.8 4-.6M14 10.6c1.3-.6 2.6-.8 4-.6" stroke="#f2e6c8" stroke-width=".75" fill="none"/>' +
      glyph);
  }
  function gearTeeth() {
    let s = '';
    for (let i = 0; i < 8; i++) s += '<rect x="11.05" y="1.5" width="1.9" height="3.2" rx=".6" fill="#9aa4bd" transform="rotate(' + (i * 45) + ' 12 12)"/>';
    return s;
  }
  const starPts = 'M12 3.2l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.4l5.9-.8z';

  const ICONS = {
    /* ------ 자원 ------ */
    coin: g('<ellipse cx="12" cy="17.4" rx="7.3" ry="2.9" fill="#a96c1c"/><ellipse cx="12" cy="16.3" rx="7.3" ry="2.9" fill="#e8a92c"/>' +
      '<circle cx="12" cy="11" r="6.6" fill="#f0b02e"/><circle cx="12" cy="11" r="4.7" fill="none" stroke="#ffe9a6" stroke-width="1"/>' +
      '<path d="M12 7.6l1 2.2 2.3.2-1.8 1.5.6 2.3-2.1-1.3-2.1 1.3.6-2.3-1.8-1.5 2.3-.2z" fill="#ffe9a6" stroke="none"/>'),
    bone: g('<g transform="rotate(-38 12 12)"><rect x="7.2" y="10.7" width="9.6" height="2.7" rx="1.3" fill="#efe6cf"/>' +
      '<circle cx="6.6" cy="10.1" r="2.1" fill="#efe6cf"/><circle cx="6.6" cy="14" r="2.1" fill="#efe6cf"/>' +
      '<circle cx="17.4" cy="10.1" r="2.1" fill="#efe6cf"/><circle cx="17.4" cy="14" r="2.1" fill="#efe6cf"/>' +
      '<path d="M8.2 11.3h7.6" stroke="#c9bda0" stroke-width=".8"/></g>'),
    claw: g('<g fill="none"><path d="M5.6 3.4c-1.8 5.2-1.4 11.2 1.8 16.6" stroke="#2a1a0e" stroke-width="3.4"/><path d="M5.6 3.4c-1.8 5.2-1.4 11.2 1.8 16.6" stroke="#e8d3a8" stroke-width="1.9"/>' +
      '<path d="M11.4 2.6c-1.4 5.6-.6 12 2.8 17.4" stroke="#2a1a0e" stroke-width="3.2"/><path d="M11.4 2.6c-1.4 5.6-.6 12 2.8 17.4" stroke="#f5e4bd" stroke-width="1.7"/>' +
      '<path d="M17.4 3.6c-.8 5.2.2 10.6 3.2 15" stroke="#2a1a0e" stroke-width="3"/><path d="M17.4 3.6c-.8 5.2.2 10.6 3.2 15" stroke="#e8d3a8" stroke-width="1.6"/></g>'),
    gem: g('<path d="M12 2.8l6.2 5.1-6.2 13.3L5.8 7.9z" fill="#5fc6e0"/><path d="M12 2.8l6.2 5.1H5.8z" fill="#bdf1fb"/>' +
      '<path d="M12 2.8v18.4M5.8 7.9L12 21.2l6.2-13.3" fill="none" stroke="#2a7d96" stroke-width=".9"/>' +
      '<path d="M8.6 6.4l2.2 2.2" stroke="#fff" stroke-width="1" fill="none"/>'),
    medal: g('<path d="M7.4 2.6h3.4l1.2 6.2H8.9z" fill="#c0392b"/><path d="M16.6 2.6h-3.4L12 8.8h3.1z" fill="#e8524a"/>' +
      '<circle cx="12" cy="15.2" r="5.9" fill="#d99a26"/><circle cx="12" cy="15.2" r="4.4" fill="#f4c95d"/>' +
      '<path d="M12 12.4l.9 1.9 2.1.2-1.6 1.3.5 2-1.9-1.1-1.9 1.1.5-2-1.6-1.3 2.1-.2z" fill="#a9761b" stroke="none"/>'),

    /* ------ 거점 시설 ------ */
    castle: g('<path d="M3.4 20.6v-9.2h4.2V8.2h2.4v3.2h4V8.2h2.4v3.2h4.2v9.2z" fill="#a8aec2"/>' +
      '<path d="M3.4 11.4V9.2h1.5v2.2M5 9.2h1.7M8.8 6.2h1.8v2M13.4 6.2h1.8v2M17.6 9.2h1.7v2.2M19.3 9.2h1.4v2.2" fill="#cfd6e8"/>' +
      '<path d="M10 20.6V16a2.1 2.1 0 0 1 4.2 0v4.6z" fill="#3b2a1d"/>' +
      '<path d="M2.4 20.6h19.2" stroke-width="1.7"/><path d="M6.6 12.2v-1.4h2.2v1.4M15.2 12.2v-1.4h2.2v1.4" fill="#7d849c"/>' +
      '<path d="M6.2 4.4V1.9" stroke="#c9a44a" stroke-width="1.2"/><path d="M6.2 2l3.1.9-3.1 1z" fill="#e8524a"/>' +
      '<path d="M17.4 4.6V2.4" stroke="#c9a44a" stroke-width="1.2"/><path d="M17.4 2.5l2.6.8-2.6.9z" fill="#e8524a"/>'),
    scroll: g('<path d="M6.4 6c0-1.4 1.1-2.5 2.5-2.5h8.2c1.4 0 2.5 1.1 2.5 2.5v12.4c0 1.4-1.1 2.4-2.5 2.4H8.9c-1.4 0-2.5-1-2.5-2.4z" fill="#f2e3c0"/>' +
      '<path d="M6.4 6.2h13M6.4 17.6h13" stroke="#c8af7e"/><path d="M9.2 9.4h7.2M9.2 12h7.2M9.2 14.6h4.6" stroke="#9c885f" stroke-width="1"/>' +
      '<circle cx="15.6" cy="17" r="2.6" fill="#c0392b"/><path d="M15.6 15.7l.5 1.1 1.2.1-.9.8.3 1.2-1.1-.7-1.1.7.3-1.2-.9-.8 1.2-.1z" fill="#f4c95d" stroke="none"/>'),
    mug: g('<path d="M6.4 8.4h9.2v9.2a2.2 2.2 0 0 1-2.2 2.2H8.6a2.2 2.2 0 0 1-2.2-2.2z" fill="#c9964f"/>' +
      '<path d="M15.6 10h1.9a2.6 2.6 0 0 1 0 5.2h-1.9" fill="none" stroke-width="1.7"/>' +
      '<path d="M6.2 8.6c.2-2.3 2.1-3.6 4.8-3.6s4.6 1.3 4.8 3.6c-1.9 1-3.3.2-4.8.9-1.5-.7-2.9.1-4.8-.9z" fill="#fff8e6"/>' +
      '<path d="M6.4 9h9.2M6.4 12h9.2M6.4 15h9.2" stroke="#8a5a26" stroke-width=".8"/>'),
    helmet: g('<path d="M5.8 12a6.2 6.2 0 0 1 12.4 0v6.2a2 2 0 0 1-2 2H7.8a2 2 0 0 1-2-2z" fill="#b7bfd2"/>' +
      '<path d="M8.4 11.6h7.2" stroke="#2b3242" stroke-width="1.7"/><path d="M12 5.6v6" stroke="#eef3ff" stroke-width="1"/>' +
      '<path d="M8.6 16.6h6.8" stroke="#59627c" stroke-width="1.2"/><path d="M9.4 19.4v1.2M14.6 19.4v1.2" stroke="#59627c" stroke-width="1.1"/>' +
      '<path d="M12 5.6c2.2-2 4.4-1.7 5.4.2-1.4-.5-2.4-.2-3.1.6" fill="#e8524a" stroke="#1a1206" stroke-width=".9"/>'),
    anvil: g('<path d="M3.6 10.2h9.2c2.2 0 3.6 1.1 3.6 2.5s-1.4 2.5-3.4 2.5H7.4z" fill="#98a1b4"/>' +
      '<path d="M7 15.2h6.2l-1.4 2.6H5.4l.9-1.4z" fill="#7b8499"/><path d="M8.6 17.8h4.2l.6 2.6H8z" fill="#6a7388"/>' +
      '<path d="M15.4 3.4l2.2 1.3-1.7 2.7-2.2-1.3z" fill="#c3cbdd"/><path d="M13.9 6.7l-3.4 5.4" stroke="#8b5a2b" stroke-width="1.7"/>' +
      '<path d="M4 10.2h8.8" stroke="#5e6a80" stroke-width=".9"/>'),
    cart: g('<path d="M3 9.2h13.2v7.2H3z" fill="#a9743f"/><path d="M3 9.2l2.2-4.4h11.4l1.4 4.4z" fill="#e8524a"/>' +
      '<path d="M6.4 4.8L5.6 9.2M9.6 4.8L8.8 9.2M12.8 4.8l-.8 4.4M16 4.8l-.8 4.4" stroke="#f7e6c4" stroke-width="1.1"/>' +
      '<path d="M3 9.2h13.2" stroke="#7a4c25"/><circle cx="6.4" cy="18.4" r="2.1" fill="#5a3a1c"/><circle cx="14" cy="18.4" r="2.1" fill="#5a3a1c"/>' +
      '<path d="M3 16.4h13.2" stroke="#7a4c25" stroke-width="1.4"/><path d="M16.2 11h2.6v3h-2.6z" fill="#8a6a35"/>'),
    map: g('<path d="M3.2 6.4l5.2-2 7 2 5.4-2v13.2l-5.4 2-7-2-5.2 2z" fill="#eddfbc"/>' +
      '<path d="M8.4 4.4v13.2M15.4 6.4v13.2" stroke="#c3ad7e"/>' +
      '<path d="M5.4 15.2c2.8-.8 4-5.6 6.4-5.2s2 4.4 5.2 3.6" fill="none" stroke="#c0392b" stroke-dasharray="1.5 1.5"/>' +
      '<path d="M16.6 12.4l1.8 1.8M18.4 12.4l-1.8 1.8" stroke="#8a2b20" stroke-width="1.4"/>'),
    crown: g('<path d="M4 16.6L2.8 8.4l4.7 3.2L12 5.2l4.5 6.4 4.7-3.2-1.2 8.2z" fill="#f4c95d"/>' +
      '<rect x="3.6" y="16.6" width="16.8" height="3.2" rx="1" fill="#d99a26"/>' +
      '<circle cx="12" cy="12.8" r="1.4" fill="#e8524a" stroke-width=".8"/><circle cx="7.2" cy="13.6" r="1" fill="#6aa9ff" stroke-width=".8"/><circle cx="16.8" cy="13.6" r="1" fill="#6aa9ff" stroke-width=".8"/>' +
      '<circle cx="12" cy="5.2" r="1.1" fill="#fff3c8" stroke-width=".8"/>'),
    shield: g('<path d="M12 2.6l7.4 2.6v6.4c0 4.6-3.2 8-7.4 9.8-4.2-1.8-7.4-5.2-7.4-9.8V5.2z" fill="#8fa3c8"/>' +
      '<path d="M12 2.6l7.4 2.6v6.4c0 4.6-3.2 8-7.4 9.8" fill="#6d82a8" stroke="none"/>' +
      '<path d="M12 5.2v14.4M7.4 10.2h9.2" stroke="#dbe4f2" stroke-width="1.5" fill="none"/><circle cx="12" cy="10.2" r="1.7" fill="#e0b03a" stroke-width=".8"/>'),

    /* ------ 무기 · 병과 ------ */
    sword: g('<g transform="rotate(45 12 12)"><path d="M12 1.4l1.7 2.4v10.2h-3.4V3.8z" fill="#dbe4f2"/>' +
      '<path d="M12 4v9.6" stroke="#9fb0cc" stroke-width=".7"/><path d="M7.4 13.8h9.2v1.9H7.4z" fill="#e0b03a"/>' +
      '<path d="M10.5 15.6h3v4.2h-3z" fill="#7a4c25"/><circle cx="12" cy="20.6" r="1.6" fill="#e0b03a"/></g>'),
    greatsword: g('<g transform="rotate(45 12 12)"><path d="M12 0.8l2.3 2.8v10.8H9.7V3.6z" fill="#e6eefb"/>' +
      '<path d="M12 3.6v10.4" stroke="#9fb0cc" stroke-width=".8"/><path d="M6.2 13.8h11.6v2.2H6.2z" fill="#c99a2e"/>' +
      '<path d="M10.2 16h3.6v4.4h-3.6z" fill="#5a3a1c"/><circle cx="12" cy="21" r="1.9" fill="#e0b03a"/></g>'),
    dagger: g('<g transform="rotate(40 12 12)"><path d="M12 4.2l1.5 2.2v7.4h-3V6.4z" fill="#dbe4f2"/>' +
      '<path d="M8.8 13.6h6.4v1.8H8.8z" fill="#c99a2e"/><path d="M10.7 15.4h2.6v3.4h-2.6z" fill="#7a4c25"/></g>'),
    spear: g('<g transform="rotate(38 12 12)"><path d="M12 0.8l2.6 5.2-2.6 4.4-2.6-4.4z" fill="#cdd7e8"/>' +
      '<path d="M10.9 9.6h2.2v12.2h-2.2z" fill="#8b5a2b"/><path d="M8.8 9.6h6.4" stroke="#c99a2e" stroke-width="1.6"/></g>'),
    bow: g('<path d="M6.4 2.6c7.4 2.4 9.4 9.6 5.2 18.4" fill="none" stroke="#7a4c25" stroke-width="3.2"/>' +
      '<path d="M6.4 2.6c7.4 2.4 9.4 9.6 5.2 18.4" fill="none" stroke="#c9964f" stroke-width="1.9"/>' +
      '<path d="M6.2 3L11.6 21" stroke="#f2e6c8" stroke-width=".9" fill="none"/>' +
      '<path d="M4 11.4h12.4" stroke="#dbe4f2" stroke-width="1.7"/><path d="M16.4 11.4l-3.2-2.2v4.4z" fill="#dbe4f2"/><path d="M4 11.4l-1.4-1.6M4 11.4l-1.4 1.6" stroke="#c9a44a" stroke-width="1.2" fill="none"/>'),
    staff: g('<path d="M6.6 21.4L15 7.2" stroke="#7a4c25" stroke-width="2.6"/><path d="M6.6 21.4L15 7.2" stroke="#b9824f" stroke-width="1.1"/>' +
      '<circle cx="16.4" cy="5.6" r="4" fill="#3d8fbe"/><circle cx="16.4" cy="5.6" r="2.7" fill="#7fd8ff"/>' +
      '<path d="M16.4 3.4l.8 2.2 2 .2-1.6 1.3.5 2-1.7-1.1-1.7 1.1.5-2-1.6-1.3 2-.2z" fill="#eafcff" stroke="none"/>'),
    armor: g('<path d="M7.4 4.6l4.6-1.8 4.6 1.8 1.8 5-2.8 1.4v7.6l-3.6 1.6-3.6-1.6V11L5.6 9.6z" fill="#9aa4bd"/>' +
      '<path d="M12 2.8v16.6" stroke="#5e6a80" stroke-width="1"/><path d="M5.8 9.8h12.4" stroke="#e0b03a" stroke-width="1.2"/>' +
      '<path d="M8.6 12.6h6.8" stroke="#5e6a80" stroke-width=".8"/><circle cx="12" cy="9.8" r="1.4" fill="#c9a44a" stroke-width=".7"/>'),
    chain: g('<path d="M7.4 4.6l4.6-1.8 4.6 1.8 1.8 5-2.8 1.4v7.6l-3.6 1.6-3.6-1.6V11L5.6 9.6z" fill="#8792a8"/>' +
      '<path d="M8.2 5.4l1.2 1.2m-1.2 3l1.2 1.2m-1.4 3l1.2 1.2M12 3.8l1.2 1.2m-1.2 2.8l1.2 1.2m-1.2 2.8l1.2 1.2m0 2.6l1.2 1.2M16.6 5.4L15.4 6.6m1.4 2.8l-1.2 1.2" stroke="#c9d3e6" stroke-width=".9"/>' +
      '<path d="M5.8 9.8h12.4" stroke="#e0b03a" stroke-width="1.2"/>'),
    potion: g('<path d="M9.6 2.4h4.8v2.6h-1v2.2l3.4 5.6v5.6a2.4 2.4 0 0 1-2.4 2.4h-4.8a2.4 2.4 0 0 1-2.4-2.4v-5.6l3.4-5.6V5h-1z" fill="#dfe9f7"/>' +
      '<path d="M6.9 14.4h10.2v4a2 2 0 0 1-2 2H8.9a2 2 0 0 1-2-2z" fill="#e8524a"/>' +
      '<rect x="8.8" y="1.4" width="6.4" height="2.2" rx="1" fill="#a9743f"/>' +
      '<path d="M8.6 15.8c1.6-.9 2.6 1 4.4.2" stroke="#ffbdb5" stroke-width="1" fill="none"/>'),
    tent: g('<path d="M12 3.2L2.4 20.4h19.2z" fill="#d9c9a6"/><path d="M12 3.2l-5 17.2h10z" fill="#b8a37c"/>' +
      '<path d="M12 20.4l2.8-8.2 2.8 8.2z" fill="#4a3524"/><path d="M2.4 20.4h19.2" stroke-width="1.5"/>' +
      '<path d="M12 3.2V1.4" stroke="#7a4c25" stroke-width="1.2"/><path d="M12 1.6l2.8.9-2.8 1z" fill="#e8524a"/>'),
    fire: g('<path d="M12 2.4c2.2 3.4 5.6 5 5.6 9.6A5.6 5.6 0 0 1 12 17.8a5.6 5.6 0 0 1-5.6-5.8C6.4 8.2 8.8 6 12 2.4z" fill="#ef8a2c"/>' +
      '<path d="M12 7.4c1.4 2 3 2.8 3 5.2a3 3 0 0 1-6 0c0-2.4 1.6-3.6 3-5.2z" fill="#ffd166"/>' +
      '<path d="M5.2 20.2l13.6-.2" stroke="#7a4c25" stroke-width="2.2"/><path d="M7 18.6l3-2.6M17 18.6l-3-2.6" stroke="#8b5a2b" stroke-width="1.6"/>'),
    skull: g('<path d="M12 2.8a7.2 7.2 0 0 1 7.2 7.2c0 2.2-1 3.8-2.4 4.8v2.8a1.8 1.8 0 0 1-1.8 1.8H9a1.8 1.8 0 0 1-1.8-1.8v-2.8C5.8 13.8 4.8 12.2 4.8 10A7.2 7.2 0 0 1 12 2.8z" fill="#efe9dc"/>' +
      '<circle cx="9.1" cy="9.8" r="1.9" fill="#2a2320"/><circle cx="14.9" cy="9.8" r="1.9" fill="#2a2320"/>' +
      '<path d="M11.9 12.6l-1 1.7h2z" fill="#2a2320" stroke-width=".8"/><path d="M10.4 15.8v1.4M13.6 15.8v1.4" stroke="#2a2320" stroke-width="1"/>'),
    trophy: g('<path d="M8 3h8v5.2a4 4 0 0 1-8 0z" fill="#f4c95d"/>' +
      '<path d="M8 4.4H5.2a2.7 2.7 0 0 0 2.8 4.4M16 4.4h2.8a2.7 2.7 0 0 1-2.8 4.4" fill="none" stroke-width="1.5"/>' +
      '<path d="M12 12.4v3.8" stroke="#c99a2e" stroke-width="2.4"/><path d="M7.8 20.6h8.4l-1.2-3.2H9z" fill="#b8862a"/><path d="M10 12.4h4" stroke="#c99a2e" stroke-width="1.4"/>'),
    star: g('<path d="' + starPts + '" fill="#f4c95d"/><path d="M12 6.6l1.5 3.2 3.4.4" fill="none" stroke="#fff3c8" stroke-width="1"/>'),
    flame: g('<path d="M12 2.2c1.8 3 4.8 4.6 4.8 8.6A4.8 4.8 0 0 1 12 15.6 4.8 4.8 0 0 1 7.2 10.8C7.2 7.4 9.4 5.2 12 2.2z" fill="#ef8a2c"/>' +
      '<path d="M12 7.2c1.1 1.7 2.4 2.4 2.4 4.4a2.4 2.4 0 0 1-4.8 0c0-2 1.3-2.8 2.4-4.4z" fill="#ffd166"/>' +
      '<path d="M4.6 20.8h14.8" stroke="#7a4c25" stroke-width="2"/>'),
    sparkle: g('<path d="M12 2.2l1.9 5.9 5.9 1.9-5.9 1.9L12 17.8l-1.9-5.9L4.2 10l5.9-1.9z" fill="#ffe9a6"/>' +
      '<path d="M18.6 15.4l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="#f4c95d" stroke-width=".8"/>'),

    /* ------ 스킬 ------ */
    slash: g('<path d="M3 18.6C5.6 9.8 12.6 4 20.8 4.2c-4.2 2.2-7.2 4.8-9.4 8.6-2 3.4-4.4 5.2-8.4 5.8z" fill="#eaf3ff"/>' +
      '<path d="M3.8 18.8c4.2-1 6.8-2.4 9.2-5.2" stroke="#7fd8ff" stroke-width="1.3" fill="none"/>' +
      '<path d="M16.8 12.2l1.3 2.1 2.4.3-1.8 1.6.5 2.3-2.1-1.3-2.2 1.3.5-2.3-1.8-1.6 2.4-.3z" fill="#ffd166" stroke-width=".9"/>'),
    horse: g('<path d="M3.6 14.2h3.2M2.8 17.2h2.6" stroke="#ffe3a1" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M19.8 8.2c.4 2.2-.5 3.5-1.9 4.6l.5 1.6-1.5 1 .2 2.3-3 2.4-2.6 3H6.4l1.3-3.6-1.9-1.8-.7-4.4 1.2-3.8 2.3 1.5 2.1-2 2.3 1.3 2.4-2.1z" fill="#d98a4a"/>' +
      '<path d="M13.4 10.2c1.6-1.8 3.2-3.8 4-5.2l1.2 1.6c-.8 1.6-2.2 3.2-3.4 4.4z" fill="#f0cf9a"/>' +
      '<path d="M14.6 3.4l1.8 3.2" stroke="#b56a30" stroke-width="2.4"/>' +
      '<circle cx="14.4" cy="7.7" r="1.05" fill="#fff6e6" stroke-width=".6"/><circle cx="14.4" cy="7.7" r=".5" fill="#2a1a0e" stroke="none"/>' +
      '<path d="M18.4 9.6c.5-.3 1-.3 1.4 0" stroke="#8a4423" stroke-width=".9" fill="none"/>' +
      '<path d="M10.4 15.4l-2.2 2.8M15.6 12.8l1.3 1.6" stroke="#8a4423" stroke-width="1"/>'),
    charge: g('<path d="M4 20.4L19.6 4.8" stroke="#2a1a0e" stroke-width="4.2"/><path d="M4 20.4L19.6 4.8" stroke="#b9824f" stroke-width="2.4"/>' +
      '<path d="M18.4 2.2l4.2 1-2.6 3.4-2.4-2.6z" fill="#e6eefb"/>' +
      '<path d="M8.2 15.4l5 5-4.6 1.4-.6-3.6z" fill="#e8524a"/>' +
      '<path d="M7.6 14.8l1.2 1.2M10.2 18l1 1" stroke="#8a2b20" stroke-width=".8"/>' +
      '<path d="M2.4 6.6h4.2M1.6 9.6h3.4M2.8 12.6h3" stroke="#ffe3a1" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M9.4 12.2l3.4 3.4" stroke="#5a3a1c" stroke-width="2.6"/>'),
    volley: g('<path d="M4.4 4.6l3.2 12.8M9.4 2.8l3.2 12.8M14.6 1.8l3.2 12.8" stroke="#e8dcc0" stroke-width="1.6"/>' +
      '<path d="M3.6 4.2l2.4-1.6.6 2.8zM8.6 2.4L11 0.8l.6 2.8zM13.8 1.4l2.4-1.6.6 2.8z" fill="#f4c95d"/>' +
      '<path d="M17.2 14.4c-3.2 1-5.4 3.2-6.6 6" stroke="#c9a44a" stroke-width="1.2" fill="none" stroke-dasharray="1.6 1.6"/>'),
    horn: g('<path d="M3.4 20.8L5.6 18.6C8.4 12.4 13.2 8.2 18.4 6.2l1.6-2 1.4 3.8-2 1.4c-4.2 1.6-7.6 4.8-9.6 9l-1.8 3.4z" fill="#e0b03a"/>' +
      '<path d="M18.6 6.6l1.8-2 1.2 3.4-2 1.2z" fill="#f4dfa2"/>' +
      '<path d="M4 20.2l-1.8 1.2 1-3.2 1.8-1z" fill="#8a6a35"/>' +
      '<path d="M9.6 16.2l2.4 1.8" stroke="#8a5a1f" stroke-width="1.2"/>' +
      '<path d="M6.6 18.4c2.2-3.6 5.2-6.2 9.2-7.8" stroke="#a9761b" stroke-width=".9" fill="none"/>' +
      '<path d="M13.8 18.2c.8-1 1.8-1.6 3-1.9" stroke="#e8524a" stroke-width="1.5" fill="none"/>'),
    banner: g('<path d="M7 21.6V2.4" stroke="#8a6a35" stroke-width="2.2"/><path d="M7 3.2c4.4-1.4 7.8 1.6 12 .4v8.6c-4.2 1.2-7.6-1.8-12-.4z" fill="#c0392b"/>' +
      '<path d="M7 5.4c4-1.2 7 1.4 10.8.6M7 8.2c4-1.2 7 1.4 10.8.6" stroke="#f4c95d" stroke-width=".9" fill="none"/>' +
      '<circle cx="7" cy="2.6" r="1.3" fill="#f4c95d"/>'),
    wing: g('<path d="M3.4 17.4C6 9.6 12 4.4 20.6 3.2c-1.6 3.8-4.4 6.4-8 8.2 3 .2 5.4-.4 7.6-1.8-.8 3.6-3.4 6.2-7.2 7.4 2 .2 3.8-.2 5.4-1-1.6 3.4-4.8 5-8.6 4.2z" fill="#9fc4e8"/>' +
      '<path d="M6.6 16.6c3.2-4 7-6.8 11.6-8.6" stroke="#e8f3ff" stroke-width="1.1" fill="none"/>'),
    spike: g('<path d="M12 1.8l4.6 7.4-3 1.8 1.6 10.8-6.4-8.2-3-1.6z" fill="#c9d3e6"/>' +
      '<path d="M12 1.8l4.6 7.4-3 1.8M12 1.8L9.6 8.6l2.2 2.4" fill="none" stroke="#7c8aa4" stroke-width=".9"/>' +
      '<path d="M4.4 20.8l4.8-6M19.6 20.8l-4.8-6" stroke="#8a6a35" stroke-width="1.6"/>'),
    bookShield: book('#8f2f2f', '<path d="M12 7.2l2.6 1v2.4c0 1.7-1.2 3-2.6 3.6-1.4-.6-2.6-1.9-2.6-3.6V8.2z" fill="#f4c95d" stroke-width=".8"/>'),
    bookVolley: book('#2f6a45', '<path d="M8.6 12.8l3.2-5.2M12 13.4l3.2-5.2M15.4 14l2.6-4.2" stroke="#f4c95d" stroke-width="1.3"/>'),
    bookCharge: book('#2f4a7c', '<path d="M9 8.6l3 3.2-3 3.2M13 8.6l3 3.2-3 3.2" stroke="#f4c95d" stroke-width="1.4" fill="none"/>'),

    /* ------ 상태 · UI ------ */
    lock: g('<path d="M8.2 10.2V7.6a3.8 3.8 0 0 1 7.6 0v2.6" fill="none" stroke-width="1.8"/>' +
      '<rect x="5.2" y="10" width="13.6" height="9.8" rx="2.2" fill="#8a6a35"/><circle cx="12" cy="14.2" r="1.7" fill="#2a2320" stroke-width=".8"/><path d="M12 15.6v2.2" stroke="#2a2320" stroke-width="1.4"/>'),
    check: g('<path d="M5 12.6l4.6 4.6L19.4 6.8" fill="none" stroke="#4fd18b" stroke-width="3"/>'),
    cross: g('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#ef5b5b" stroke-width="3"/>'),
    plus: g('<path d="M12 5v14M5 12h14" fill="none" stroke="#c9d3e6" stroke-width="2.6"/>'),
    back: g('<path d="M15 4.6L7.4 12l7.6 7.4" fill="none" stroke="#e8dcc0" stroke-width="2.6"/>'),
    chevron: g('<path d="M9 5l7 7-7 7" fill="none" stroke="#c9a44a" stroke-width="2.4"/>'),
    refresh: g('<path d="M19.2 12a7.2 7.2 0 1 1-2.4-5.4" fill="none" stroke="#c9d3e6" stroke-width="2"/>' +
      '<path d="M19.6 3.4v4.2h-4.2" fill="none" stroke="#c9d3e6" stroke-width="2"/>'),
    magnifier: g('<path d="M15.2 15.2l5.4 5.4" stroke="#3a2410" stroke-width="3.6"/><path d="M15.2 15.2l5.4 5.4" stroke="#a9743f" stroke-width="1.7"/>' +
      '<circle cx="10.4" cy="10.4" r="7.4" fill="#d9b45e"/><circle cx="10.4" cy="10.4" r="6.2" fill="#bfe6ef"/>' +
      '<circle cx="10.4" cy="10.4" r="6.2" fill="none" stroke="#1a1206" stroke-width="1.3"/>' +
      '<path d="M7 8.4a4.4 4.4 0 0 1 3-2.2" stroke="#fff" stroke-width="1.3" fill="none"/>' +
      '<circle cx="15.6" cy="15.6" r="1.4" fill="#e0b03a" stroke-width=".8"/>'),
    bulb: g('<path d="M12 2.6a6 6 0 0 1 3.6 10.8v2.2H8.4v-2.2A6 6 0 0 1 12 2.6z" fill="#ffe08a"/>' +
      '<path d="M9.6 18h4.8M10.2 20.4h3.6" stroke="#8a6a35" stroke-width="1.6"/>' +
      '<path d="M12 6.4a3.4 3.4 0 0 0-2.6 2" stroke="#fff" stroke-width="1" fill="none"/>'),
    gear: g(gearTeeth() + '<circle cx="12" cy="12" r="6.8" fill="#8b95ab"/><circle cx="12" cy="12" r="3" fill="#2b3242"/><circle cx="12" cy="12" r="1.2" fill="#c9d3e6"/>'),
    speed: g('<path d="M4.6 5.4L11 12l-6.4 6.6M12.6 5.4L19 12l-6.4 6.6" fill="none" stroke="#ffe3a1" stroke-width="2.6"/>'),
    pause: g('<rect x="6.4" y="5" width="4" height="14" rx="1.2" fill="#e8dcc0"/><rect x="13.6" y="5" width="4" height="14" rx="1.2" fill="#e8dcc0"/>'),
    play: g('<path d="M7 4.4L19 12 7 19.6z" fill="#ffe3a1"/>'),
    sound: g('<path d="M3.4 9.4h3.2L11.4 5v14L6.6 14.6H3.4z" fill="#cfd8e8"/>' +
      '<path d="M14.6 8.6c1.4 1 2.2 2.2 2.2 3.4s-.8 2.4-2.2 3.4M17.2 6.2c2 1.4 3 3.4 3 5.8s-1 4.4-3 5.8" fill="none" stroke="#ffe3a1" stroke-width="1.5"/>'),
    mute: g('<path d="M3.4 9.4h3.2L11.4 5v14L6.6 14.6H3.4z" fill="#cfd8e8"/>' +
      '<path d="M15 9l5 5M20 9l-5 5" fill="none" stroke="#ef5b5b" stroke-width="2"/>'),
    target: g('<circle cx="12" cy="12" r="8" fill="none" stroke="#c0392b" stroke-width="1.8"/><circle cx="12" cy="12" r="4.4" fill="none" stroke="#e8dcc0" stroke-width="1.6"/>' +
      '<circle cx="12" cy="12" r="1.5" fill="#e8524a"/><path d="M12 1.6v4M12 18.4v4M1.6 12h4M18.4 12h4" stroke="#c9a44a" stroke-width="1.4"/>'),
    help: g('<circle cx="12" cy="12" r="9" fill="#2f3a52"/><circle cx="12" cy="12" r="9" fill="none" stroke-width="1.5"/>' +
      '<path d="M9.6 9.4a2.6 2.6 0 1 1 3.6 2.4c-.8.3-1.2.9-1.2 1.8" fill="none" stroke="#ffe3a1" stroke-width="1.8"/>' +
      '<circle cx="12" cy="17" r="1.2" fill="#ffe3a1" stroke="none"/>'),
    swords: g('<g transform="rotate(45 12 12)"><path d="M11 2.4h2v12h-2z" fill="#dbe4f2"/><path d="M8 14h8v1.8H8z" fill="#c99a2e"/><path d="M10.8 15.8h2.4v3.4h-2.4z" fill="#5a3a1c"/></g>' +
      '<g transform="rotate(-45 12 12)"><path d="M11 2.4h2v12h-2z" fill="#c3cbdd"/><path d="M8 14h8v1.8H8z" fill="#c99a2e"/><path d="M10.8 15.8h2.4v3.4h-2.4z" fill="#5a3a1c"/></g>' +
      '<circle cx="12" cy="19.6" r="1.6" fill="#e0b03a"/>'),
    shovel: g('<path d="M13.4 3.2l7.4 7.4" stroke="#8b5a2b" stroke-width="2.6"/><path d="M13.4 3.2l1.8-1.8 7.4 7.4-1.8 1.8z" fill="#a9743f" stroke-width=".8"/>' +
      '<path d="M12.6 6.6l-8 8c-1.2 1.2-1.2 2.8-.2 4l1 1c1.2 1 2.8 1 4-.2l8-8z" fill="#9aa4bd"/>' +
      '<path d="M4.4 18.6l3 3" stroke="#5e6a80" stroke-width="1.4"/>'),
    bowl: g('<path d="M3.4 11.4h17.2c0 5-3.8 8.6-8.6 8.6s-8.6-3.6-8.6-8.6z" fill="#d9c9a6"/>' +
      '<path d="M6 11.4c.4-3 2.8-4.6 6-4.6s5.6 1.6 6 4.6z" fill="#fff8e6"/>' +
      '<path d="M17.6 5.4l3.4-2.6M19 7.4l3.6-1.6" stroke="#8b5a2b" stroke-width="1.8"/>' +
      '<path d="M7.6 9.4c.6-1.6 2-2.6 3.8-2.8" stroke="#c9a44a" stroke-width="1" fill="none"/>'),
    ration: g('<rect x="4.6" y="6.4" width="14.8" height="11.2" rx="1.6" fill="#8a5a2b"/>' +
      '<path d="M4.6 9.4h14.8M4.6 14.6h14.8" stroke="#5a3a1c" stroke-width="1.2"/><path d="M9.4 6.4v11.2M14.6 6.4v11.2" stroke="#c99a2e" stroke-width="1"/>' +
      '<rect x="10.6" y="9.8" width="2.8" height="4.8" rx=".6" fill="#f2e6c8" stroke-width=".8"/>'),
    pot: g('<path d="M4.4 10.4h15.2v5.4a4 4 0 0 1-4 4H8.4a4 4 0 0 1-4-4z" fill="#5e6a80"/>' +
      '<path d="M3 10.4h18" stroke="#c9a44a" stroke-width="1.8"/><path d="M6.4 7.2h11.2" stroke="#8b95ab" stroke-width="1.8"/>' +
      '<circle cx="12" cy="6" r="1.4" fill="#c9a44a"/><path d="M8.2 13.4c1.6-.6 2.8.6 4.4 0" stroke="#c9d3e6" stroke-width="1" fill="none"/>' +
      '<path d="M8 3.2c.6-.8 1.6-.8 2.2 0M13.8 3.2c.6-.8 1.6-.8 2.2 0" stroke="#c9d3e6" stroke-width="1" fill="none"/>'),
    pan: g('<ellipse cx="10" cy="14" rx="6.6" ry="4.6" fill="#3a3f4c"/><ellipse cx="10" cy="13.4" rx="5.6" ry="3.8" fill="#8b95ab"/>' +
      '<circle cx="10" cy="13.4" r="2.6" fill="#fff3c8"/><circle cx="10" cy="13.4" r="1.2" fill="#f4a72e"/>' +
      '<path d="M16.2 12.2l5.4-4" stroke="#8b5a2b" stroke-width="2.4"/><path d="M6.4 9.4c1-1 2.2-1 3.2 0" stroke="#c9d3e6" stroke-width="1" fill="none"/>'),
    pack: g('<path d="M6.4 8.4h11.2v11.2a1.6 1.6 0 0 1-1.6 1.6H8a1.6 1.6 0 0 1-1.6-1.6z" fill="#8a5a2b"/>' +
      '<path d="M9 8.4V7a3 3 0 0 1 6 0v1.4" fill="none" stroke-width="1.5"/>' +
      '<rect x="6.4" y="11.4" width="11.2" height="3.6" fill="#a9743f"/><rect x="10.2" y="12.2" width="3.6" height="2" fill="#f4c95d" stroke-width=".7"/>' +
      '<path d="M8.4 17.4h7.2" stroke="#5a3a1c" stroke-width="1"/>'),
    fist: g('<path d="M9.6 9.4V5.6a2 2 0 0 1 4 0v3.4" fill="#e8b98a"/><path d="M13.6 8.8V6a2 2 0 0 1 4 0v4.2" fill="#e8b98a"/>' +
      '<path d="M5.4 12.4c0-1.6 1.2-2.8 2.8-2.8h7.6a4.6 4.6 0 0 1 4.6 4.6v1.8a5 5 0 0 1-5 5H10a4.6 4.6 0 0 1-4.6-4.6z" fill="#e8b98a"/>' +
      '<path d="M8.2 12.4v-1.6M11.4 12.4v-1.6M14.6 12.4V10" stroke="#b9855c" stroke-width="1.1"/>' +
      '<path d="M8 16.6c1.6.8 3.4.8 5 0" stroke="#b9855c" stroke-width="1" fill="none"/>' +
      '<path d="M5.4 13.2c-1.4-.6-2.4-1.6-2.4-3" stroke="#e8524a" stroke-width="1.6" fill="none"/>'),
    tooth: g('<path d="M12 2.6c3.8 0 6.4 2.6 6.4 6.2 0 3-1.2 4.2-1.8 7.2-.4 2.2-.8 4-1.8 4-1.2 0-1.2-4.2-2.8-4.2s-1.6 4.2-2.8 4.2c-1 0-1.4-1.8-1.8-4-.6-3-1.8-4.2-1.8-7.2 0-3.6 2.6-6.2 6.4-6.2z" fill="#f6efdf"/>' +
      '<path d="M9.4 6.8c.8-1 2-1.4 3.2-1.2" stroke="#c9a44a" stroke-width="1" fill="none"/>'),
    core: g('<circle cx="12" cy="12" r="8.4" fill="#28324a"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#6aa9ff" stroke-width="1.2"/>' +
      '<path d="M12 4.8l3.6 4.2-3.6 10.2-3.6-10.2z" fill="#7fd8ff"/><path d="M12 4.8l3.6 4.2h-7.2z" fill="#d9f6ff"/>' +
      '<path d="M12 4.8v14.4M8.4 9h7.2" stroke="#2a7d96" stroke-width=".8" fill="none"/>'),
    crusade: g('<path d="M4 20V9l8-5 8 5v11H4Z" fill="#8a95ab"/><path d="M9 20v-6h6v6" fill="#3b2a1d"/><path d="M4 20V9l8-5 8 5v11" fill="none" stroke="#c9a44a" stroke-width="1.3"/>'),
    hourglass: g('<path d="M6.4 2.6h11.2M6.4 21.4h11.2" stroke="#c9a44a" stroke-width="2"/>' +
      '<path d="M7.4 3.6h9.2L12 12l4.6 8.4H7.4L12 12z" fill="#c9d3e6"/><path d="M9 18h6L12 12z" fill="#e0b03a"/>'),
    /* ------ v9: 전체화면 토글 ------ */
    expand: g('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="#dfe6f5" stroke-width="2.1"/>' +
      '<path d="M9.4 9.4h5.2v5.2H9.4z" fill="#8fa0bd" opacity=".55"/>'),
    compress: g('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="#dfe6f5" stroke-width="2.1"/>' +
      '<path d="M9.4 9.4h5.2v5.2H9.4z" fill="#8fa0bd" opacity=".55"/>'),
    /* ------ v11: 전장 줌 토글 ------ */
    zoomIn: g('<circle cx="10.4" cy="10.4" r="6.2" fill="none" stroke="#dfe6f5" stroke-width="2"/>' +
      '<path d="M15.2 15.2L21 21" stroke="#dfe6f5" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M7.4 10.4h6M10.4 7.4v6" stroke="#ffe3a1" stroke-width="1.6" stroke-linecap="round"/>'),
    zoomOut: g('<circle cx="10.4" cy="10.4" r="6.2" fill="none" stroke="#dfe6f5" stroke-width="2"/>' +
      '<path d="M15.2 15.2L21 21" stroke="#dfe6f5" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M7.4 10.4h6" stroke="#ffe3a1" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M4 4h6M4 4v6M20 4h-6M20 4v6M4 20h6M4 20v-6M20 20h-6M20 20v-6" stroke="#8fa0bd" stroke-width="1.2" fill="none" opacity=".8"/>')
  };

  GS.ICON = ICONS;
  GS.ic = function (name, cls) {
    const d = ICONS[name] || ICONS.star;
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>';
  };
  /* 정적 HTML(<span data-ico="...">)을 아이콘으로 치환 */
  GS.hydrateIcons = function (root) {
    const scope = root || document;
    const list = scope.querySelectorAll('[data-ico]');
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      if (el.dataset.icoDone === '1') continue;
      el.innerHTML = GS.ic(el.dataset.ico);
      el.dataset.icoDone = '1';
      el.classList.add('ico-holder');
    }
  };
})(window);
