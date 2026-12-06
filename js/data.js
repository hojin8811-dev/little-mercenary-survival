/* ============================================================
   《꼬마용병생존기》 v1 — 게임 데이터
   세계관·캐릭터·스테이지·적·장비·상점·프롤로그 대사
   ============================================================ */
(function (global) {
  'use strict';

  const GS = global.GS = global.GS || {};

  /* ---------- 코어 3인방 (고정 출진) ---------- */
  GS.CORE = [
    {
      id: 'goma', name: '강고마', title: '단장 · 근접 딜러',
      portrait: 'assets/portraits/goma.png',
      cls: 'leader', role: '근접 딜러 / 지휘관',
      hp: 540, atk: 36, def: 15, aspd: 1.15, range: 30, spd: 78, size: 15,
      color: '#e8524a', accent: '#ffd166',
      desc: '23세 말년병장 영혼 + 대한검도 3단 + 독학한 마나 일섬. 능글맞은 군대 짬바, 실전에선 냉철한 야전 지휘관.',
      lines: ['야전삽으로도 이 정도는 판다ㅋ', '말년병장 5년차한테 덤벼?', '머리! 손목! 허리!', '이거 다 반납하면 전역이야ㅋㅋ', '대한검도 삼단 모르지?']
    },
    {
      id: 'auden', name: '어든', title: '메인 탱커 · 수호자',
      portrait: 'assets/portraits/auden.png',
      cls: 'tanker', role: '메인 탱커 / 방패벽',
      hp: 1080, atk: 17, def: 34, aspd: 0.8, range: 28, spd: 56, size: 17,
      color: '#4a7fd4', accent: '#c9d6ff',
      desc: '멧돼지를 맨손으로 제압한 괴력의 소유자. 거대 방패와 철퇴. 고마를 절대적으로 믿는 철벽 방패.',
      lines: ['고마, 뒤는 맡겨!', '방패벽! 아무도 못 지나간다!', '으아아! 밀리지 않아!', '한 번 더 버티면 된다!']
    },
    {
      id: 'sophie', name: '소피', title: '원거리 딜러 · 명사수',
      portrait: 'assets/portraits/sophie.png',
      cls: 'archer', role: '원거리 딜러 / 명사수',
      hp: 380, atk: 30, def: 9, aspd: 1.3, range: 168, spd: 66, size: 14,
      color: '#3fb07a', accent: '#d8ffe8',
      desc: '베테랑 사냥꾼의 딸. 숲의 지형과 바람을 읽는 천재 스나이퍼. 고마의 군대 헛소리에 팩트 폭격을 날리는 실세 총무.',
      lines: ['단장님, 그거 군대 헛소리예요.', '바람 왼쪽 2도. 조준 완료.', '또 삽 타령이네…', '적 후방 사수 포착!', '이러다 또 내가 다 해먹겠네.']
    }
  ];

  /* ---------- 고용 병과 7종 ---------- */
  GS.CLASSES = {
    infantry: { key: 'infantry', img: 'assets/portraits/infantry.png', name: '근접 보병', icon: 'sword', role: '근접 딜러',
      hp: 460, atk: 23, def: 13, aspd: 1.0, range: 28, spd: 70, size: 14, color: '#c98a3c',
      cost: 140, desc: '값싸고 튼튼한 앞줄 요원. 10부대의 근육.' },
    spear: { key: 'spear', img: 'assets/portraits/spear.png', name: '창병', icon: 'spear', role: '견제형 근접',
      hp: 400, atk: 21, def: 11, aspd: 0.95, range: 46, spd: 70, size: 14, color: '#8fa1c7',
      cost: 150, desc: '긴 사거리로 앞줄을 2열에서 찌른다.' },
    crossbow: { key: 'crossbow', img: 'assets/portraits/crossbow.png', name: '석궁병', icon: 'bow', role: '원거리 딜러',
      hp: 320, atk: 25, def: 8, aspd: 1.05, range: 168, spd: 64, size: 14, color: '#7b6bd6',
      cost: 180, desc: '느리지만 묵직한 한 방. 소피의 화력 지원.' },
    shield: { key: 'shield', img: 'assets/portraits/shield.png', name: '중장 방패병', icon: 'shield', role: '서브 탱커',
      hp: 820, atk: 13, def: 28, aspd: 0.75, range: 26, spd: 52, size: 15, color: '#5e7d99',
      cost: 190, desc: '어든과 함께 방패벽을 만든다.' },
    priest: { key: 'priest', img: 'assets/portraits/priest.png', name: '사제', icon: 'sparkle', role: '힐러',
      hp: 340, atk: 9, def: 9, aspd: 1.0, range: 150, spd: 62, size: 14, color: '#e5c1e8',
      cost: 220, desc: '가장 다친 아군을 회복시킨다. 난타전의 생명줄.' },
    mage: { key: 'mage', img: 'assets/portraits/mage.png', name: '원소 마법사', icon: 'staff', role: '범위 마법',
      hp: 300, atk: 28, def: 6, aspd: 0.85, range: 160, spd: 60, size: 14, color: '#66c8e0',
      cost: 260, desc: '화염구가 터지면 몬스터가 뭉텅이로 날아간다.' },
    cavalry: { key: 'cavalry', img: 'assets/portraits/cavalry.png', name: '기병대', icon: 'swords', role: '돌격',
      hp: 560, atk: 27, def: 15, aspd: 0.95, range: 32, spd: 104, size: 15, color: '#d0703f',
      cost: 300, desc: '빠르게 치고 들어와 충격 피해를 준다.' }
  };

  /* ---------- 적 ---------- */
  GS.ENEMIES = {
    goblin:      { key: 'goblin', img: 'assets/portraits/goblin.png', name: '고블린', hp: 135, atk: 9, def: 4, aspd: 1.0, range: 24, spd: 62, size: 14, color: '#6aa84f', exp: 8, gold: 5, loot: { bone: 1 } },
    goblinBow:   { key: 'goblinBow', img: 'assets/portraits/goblinBow.png', name: '고블린 궁수', hp: 105, atk: 8, def: 3, aspd: 1.0, range: 155, spd: 54, size: 13, color: '#8bbf5a', exp: 9, gold: 6, loot: { bone: 1 } },
    goblinBrute: { key: 'goblinBrute', img: 'assets/portraits/goblinBrute.png', name: '고블린 투사', hp: 250, atk: 14, def: 7, aspd: 0.8, range: 26, spd: 50, size: 18, color: '#4f8a3a', exp: 14, gold: 9, loot: { bone: 2 } },
    wolf:        { key: 'wolf', img: 'assets/portraits/wolf.png', name: '들늑대', hp: 160, atk: 12, def: 4, aspd: 1.15, range: 22, spd: 96, size: 16, color: '#7a8a9a', exp: 11, gold: 7, loot: { claw: 1 } },
    wolfWhite:   { key: 'wolfWhite', img: 'assets/portraits/wolfWhite.png', name: '흰늑대', hp: 225, atk: 15, def: 6, aspd: 1.1, range: 22, spd: 100, size: 17, color: '#cfd8e6', exp: 16, gold: 10, loot: { claw: 2 } },
    wolfShaman:  { key: 'wolfShaman', img: 'assets/portraits/wolfShaman.png', name: '늑대 주술사', hp: 180, atk: 10, def: 4, aspd: 0.9, range: 150, spd: 58, size: 14, color: '#9a7ac8', exp: 15, gold: 10, loot: { stone: 1 } },
    bossGoblin:  { key: 'bossGoblin', img: 'assets/portraits/bossGoblin.png', name: '고블린 두목', hp: 1350, atk: 21, def: 10, aspd: 0.85, range: 32, spd: 46, size: 28, color: '#3f7a2c', exp: 70, gold: 90, loot: { bone: 6, stone: 2 }, boss: true },
    bossWolf:    { key: 'bossWolf', img: 'assets/portraits/bossWolf.png', name: '늑대 왕', hp: 1850, atk: 27, def: 9, aspd: 1.05, range: 30, spd: 82, size: 32, color: '#9aa7b8', exp: 110, gold: 150, loot: { claw: 8, stone: 3 }, boss: true },
    bossGolem:   { key: 'bossGolem', img: 'assets/portraits/bossGolem.png', name: '바위 골렘', hp: 1900, atk: 28, def: 20, aspd: 0.7, range: 38, spd: 40, size: 34, color: '#8a8f9a', exp: 150, gold: 210, loot: { stone: 6, bone: 4 }, boss: true },
    bossDragon:  { key: 'bossDragon', img: 'assets/portraits/bossDragon.png', name: '화룡', hp: 1950, atk: 30, def: 13, aspd: 0.9, range: 92, spd: 62, size: 34, color: '#d8542a', exp: 200, gold: 300, loot: { claw: 6, stone: 8 }, boss: true }
  };

  /* ---------- 스테이지 1~20 ---------- */
  const STAGE_INFO = [
    ['고블린 부락 입구', '부락 초입. 고블린 몇 마리가 길을 막고 있다.'],
    ['부서진 다리', '개울을 건너는 낡은 다리. 궁수가 위에서 노린다.'],
    ['슬라임 웅덩이', '미끄러운 웅덩이 너머로 고블린 순찰대가 지나간다.'],
    ['고블린 막사', '잘 곳도 빼앗긴 부락의 막사. 투사들이 몰려온다.'],
    ['부락 외곽', '부락 외곽에 고블린 두목이 나와 있다. 첫 보스전.'],
    ['검은 숲 길목', '부락 안쪽 길목. 이제 숲이 본격적으로 시작된다.'],
    ['버섯 동굴', '독버섯이 가득한 동굴. 궁수가 어둠에 숨어 쏜다.'],
    ['고블린 사냥꾼', '사냥꾼 무리가 덫을 놓고 기다린다.'],
    ['부락 성채', '목책 성채. 투사와 궁수가 섞여 나온다.'],
    ['고블린 대두목', '부락의 주인, 대두목이다. 고블린 부락 최종전.'],
    ['늑대 숲 입구', '안개 낀 늑대 숲. 발소리가 사방에서 들린다.'],
    ['붉은 달 아래', '붉은 달이 뜨면 늑대가 미쳐 날뛴다.'],
    ['얼어붙은 개울', '얼음 위는 미끄럽다. 늑대는 상관없어 보인다.'],
    ['늑대 굴', '늑대 굴 앞. 새끼를 지키는 무리가 덤벼든다.'],
    ['바위 골렘의 계곡', '숲 안쪽 거대 바위 계곡. 잠들어 있던 골렘이 깨어난다.'],
    ['안개 낀 수렵지', '사냥꾼의 흔적이 남은 수렵지. 주술사가 기다린다.'],
    ['버려진 오두막', '주인이 떠난 오두막. 벽을 등지고 싸운다.'],
    ['달빛 바위', '달빛이 내리쬐는 거대 바위. 흰늑대의 영역.'],
    ['잿더미 언덕', '불에 탄 숲의 끝자락. 재 속에서 화룡의 그림자가 움직인다.'],
    ['화룡의 둥지', '숲을 태워 온 화룡. 변경백령의 마지막 시험.']
  ];

  GS.STAGES = STAGE_INFO.map(function (info, i) {
    const no = i + 1;
    const region = no <= 10 ? 0 : 1;
    const isBoss = no % 5 === 0;
    const waves = isBoss ? 3 : 2;
    return {
      no: no, region: region, regionName: region === 0 ? '고블린 부락' : '늑대 숲',
      name: info[0], desc: info[1], waves: waves, boss: isBoss,
      gold: 90 + no * 28, exp: 45 + no * 10,
      firstBonus: { gold: 150 + no * 40, stone: no % 5 === 0 ? 2 : 0, bone: 2 + Math.floor(no / 3), claw: region ? 2 : 0 }
    };
  });

  /* 스테이지별 웨이브 구성 */
  GS.buildWaves = function (stage) {
    const no = stage.no, boss = stage.boss, list = [];
    const gobPool = ['goblin', 'goblinBow', 'goblinBrute'];
    const wolfPool = ['wolf', 'wolfWhite', 'wolfShaman'];
    const pool = no <= 10 ? gobPool : wolfPool;
    for (let w = 0; w < stage.waves; w++) {
      const last = w === stage.waves - 1;
      if (boss && last) {
        const BOSS = { 5: 'bossGoblin', 10: 'bossWolf', 15: 'bossGolem', 20: 'bossDragon' };
        list.push({ type: BOSS[no] || (no <= 10 ? 'bossGoblin' : 'bossWolf'), side: 300, y: 0.5, delay: 0.2 });
        const adds = no <= 10 ? 'goblinBrute' : 'wolfWhite';
        for (let k = 0; k < 5; k++) list.push({ type: adds, y: 0.14 + k * 0.19, delay: 0.9 + k * 0.3 });
      } else {
        /* v11 — 대규모 군단전: 한 웨이브 부대 수를 늘려 방진이 겹쳐 밀려오게 한다 */
        const count = Math.min(16, 6 + Math.floor(no / 2) + w * 2);
        for (let k = 0; k < count; k++) {
          let t = pool[0];
          if (no >= 4 && k % 4 === 3) t = pool[1];
          if (no >= 7 && k % 5 === 4) t = pool[2];
          list.push({ type: t, y: 0.10 + ((k * 0.163) % 0.80), delay: k * 0.34 + w * 0.2 });
        }
      }
    }
    return { waves: list, totalWaves: stage.waves, perWave: (function () {
      const out = [], flat = list;
      let idx = 0;
      for (let w = 0; w < stage.waves; w++) {
        const last = w === stage.waves - 1;
        const n = (boss && last) ? 6 : Math.min(16, 6 + Math.floor(no / 2) + w * 2);
        out.push(flat.slice(idx, idx + n)); idx += n;
      }
      return out;
    })() };
  };

  GS.enemyScale = function (stageNo) {
    return { hp: 1 + (stageNo - 1) * 0.155, atk: 1 + (stageNo - 1) * 0.095, def: 1 + (stageNo - 1) * 0.05 };
  };

  /* ---------- 대장간 장비 ---------- */
  GS.ITEMS = {
    boneDagger:  { id: 'boneDagger', name: '뼈 단검', slot: 'weapon', icon: 'dagger', atk: 7, mats: { bone: 3 }, gold: 80, tier: 1, desc: '고블린 뼈를 갈아 만든 초보자용 단검.' },
    ironSword:   { id: 'ironSword', name: '철 검', slot: 'weapon', icon: 'sword', atk: 13, mats: { bone: 4, claw: 2 }, gold: 240, tier: 2, desc: '대장간 기본기. 어딘가 듬직하다.' },
    steelBlade:  { id: 'steelBlade', name: '강철 대검', slot: 'weapon', icon: 'greatsword', atk: 24, mats: { stone: 5, claw: 3 }, gold: 620, tier: 3, desc: '마석을 벼려 만든 대검. 일섬이 무거워진다.' },
    hunterBow:   { id: 'hunterBow', name: '사냥꾼의 장궁', slot: 'weapon', icon: 'bow', atk: 16, mats: { claw: 4, bone: 2 }, gold: 320, tier: 2, desc: '소피가 탐내는 늑대 힘줄 장궁.' },
    manaStaff:   { id: 'manaStaff', name: '마석 지팡이', slot: 'weapon', icon: 'staff', atk: 19, mats: { stone: 4, bone: 2 }, gold: 460, tier: 2, desc: '마석이 박힌 지팡이. 마법이 커진다.' },
    leatherArmor:{ id: 'leatherArmor', name: '가죽 갑옷', slot: 'armor', icon: 'armor', def: 6, mats: { claw: 2, bone: 3 }, gold: 110, tier: 1, desc: '늑대 가죽을 꿰맨 가벼운 갑옷.' },
    chainMail:   { id: 'chainMail', name: '사슬 갑옷', slot: 'armor', icon: 'chain', def: 13, mats: { stone: 3, claw: 4 }, gold: 420, tier: 2, desc: '고블린 철 조각을 엮은 사슬 갑옷.' },
    bulwark:     { id: 'bulwark', name: '철벽 방패', slot: 'armor', icon: 'shield', def: 20, mats: { bone: 6, stone: 4 }, gold: 560, tier: 3, desc: '어든이 들면 진짜 성벽이 된다.' }
  };
  GS.ENHANCE_MAX = 5;

  /* ---------- 상점 ---------- */
  GS.SHOP = [
    { id: 'potion', name: '회복 물약', icon: 'potion', price: 70, desc: '전투 중 아군 전체 회복 30% · 1개 소모' },
    { id: 'tent', name: '야영 장비', icon: 'tent', price: 130, desc: '출전 시 아군 전체에 최대 체력 18% 보호막' },
    { id: 'scrollShield', name: '진형 전술서 · 방패벽', icon: 'bookShield', price: 300, desc: '출전 시 12초간 아군 방어력 +50%' },
    { id: 'scrollVolley', name: '진형 전술서 · 화살비', icon: 'bookVolley', price: 340, desc: '출전 즉시 적 전체에 화살비 피해' },
    { id: 'scrollCharge', name: '진형 전술서 · 돌격', icon: 'bookCharge', price: 320, desc: '출전 시 12초간 아군 공격력 +35%·이동 +30%' }
  ];

  /* ---------- 영주성 메인 의뢰 ---------- */
  GS.REQUESTS = [
    { id: 'r1', title: '고블린 부락 소탕', desc: '부락 외곽의 두목을 처리하라.', need: 5, gold: 600, medal: 1, mats: { bone: 6 } },
    { id: 'r2', title: '늑대 숲 정찰', desc: '붉은 달이 뜨기 전에 숲 입구를 확보하라.', need: 12, gold: 1100, medal: 1, mats: { claw: 8 } },
    { id: 'r3', title: '검은 숲 변경 방어', desc: '무리의 습격을 막고 변경을 지켜라.', need: 15, gold: 1700, medal: 2, mats: { stone: 4 } },
    { id: 'r4', title: '변경백의 인장', desc: '늑대 왕을 토벌하고 변경백의 인장을 받아라.', need: 20, gold: 3000, medal: 3, mats: { stone: 8, claw: 6 } }
  ];

  /* ---------- 랭크 ---------- */
  GS.RANKS = [
    { key: 'B', name: 'B급 용병단', desc: '동네 고블린은 쫓아낼 수 있는 수준', needStage: 0, needMedal: 0, mult: 1.0 },
    { key: 'A', name: 'A급 용병단', desc: '변경백령에서 이름이 통하는 용병단', needStage: 10, needMedal: 2, mult: 1.1 },
    { key: 'S', name: 'S급 용병단', desc: '대륙이 주목하는 최정예 용병단', needStage: 20, needMedal: 5, mult: 1.25 }
  ];

  /* ---------- 4컷 프롤로그 ---------- */
  GS.INTRO = [
    {
      img: 'assets/intro/cut1.jpg', label: '1컷 · 2026년 가을',
      narr: '전역까지 D-3. 대한민국 육군 말년병장은 그날도 삽을 들고 있었다.',
      who: '말년병장', bubble: '“드디어 전역이 눈앞이다…!”'
    },
    {
      img: 'assets/intro/cut2.jpg', label: '2컷 · 루마 왕국',
      narr: '눈을 떠 보니 검과 마법의 대륙. 남서쪽 루마 왕국의 12살 용병 아들 ‘강고마’로 환생했다.',
      who: '강고마', bubble: '“뭐? 13살 생일 지나면 혼자 독립해야 한다고?! 복지 수준 실화냐!”'
    },
    {
      img: 'assets/intro/cut3.jpg', label: '3컷 · 5년의 솔플',
      narr: '목검 하나 차고 슬라임과 고블린 숲으로. 대한검도 삼단(머리! 손목! 허리!)에 군대 짬바 야전 생존술을 접목해 5년을 버텼다.',
      who: '강고마', bubble: '“머리! 손목! 허리! …그리고 야전삽!”'
    },
    {
      img: 'assets/intro/cut4.jpg', label: '4컷 · 18세, B급 용병',
      narr: '5년 후 18세 청년으로 늠름하게 성장한 강고마. 소꿉친구 어든·소피와 함께 마침내 B급 공인 용병패를 땄다.',
      who: '강고마', bubble: '“혼자 개고생하는 건 끝났다. 오늘부터 용병단 차려서 돈 좀 쓸어담아 볼까?”'
    }
  ];

  /* ---------- 일일 현상수배 ---------- */
  GS.BOUNTIES = [
    { name: '고블린 사냥꾼 토벌', desc: '부락 근처에서 사냥꾼 무리를 소탕하라.', enemy: 'goblinBow', stageNo: 6 },
    { name: '들늑대 떼 소탕', desc: '숲길을 막는 들늑대 떼를 몰아내라.', enemy: 'wolf', stageNo: 12 },
    { name: '고블린 투사 색출', desc: '막사에 숨은 투사들을 끌어내라.', enemy: 'goblinBrute', stageNo: 9 },
    { name: '흰늑대 추적', desc: '달빛 아래 흰늑대의 흔적을 쫓아라.', enemy: 'wolfWhite', stageNo: 16 }
  ];

  /* ---------- 코어 레벨업 ---------- */
  GS.coreExpNeed = function (lvl) { return 60 + (lvl - 1) * 45; };
  GS.unitExpNeed = function (lvl) { return 50 + (lvl - 1) * 40; };

  GS.SKILLS = [
    { id: 1, name: '검도 머리치기 일섬', short: '일섬', icon: 'slash', cd: 13, desc: '강고마가 가장 강한 적에게 돌진해 5배 참격 + 주변 2배 피해' },
    { id: 2, name: '전군 돌격', short: '전군 돌격', icon: 'banner', cd: 20, desc: '10초간 아군 전체 공격력 +30%, 이동속도 +45%' },
    { id: 3, name: '일제 사격', short: '일제 사격', icon: 'volley', cd: 16, desc: '원거리 부대가 3연속 화살비를 퍼붓는다' }
  ];

  /* ============================================================
     v3 — 4대 킬러 콘텐츠 데이터
     ============================================================ */

  /* ---------- 10부대 진형(Formation) 3종 ---------- */
  GS.FORMATIONS = {
    ironwall: {
      key: 'ironwall', name: '철벽 진형', icon: 'shield', tag: '방어형',
      desc: '방패병·탱커를 전열에 세우고 원거리는 후열에 붙인다. 후열 피해 -25%, 전군 방어 +15%.',
      buffs: { def: 0.15, rearDamage: -0.25 }
    },
    wing: {
      key: 'wing', name: '학익진', icon: 'wing', tag: '포위형',
      desc: '기병·원거리를 좌우 날개로 펼친다. 공격속도 +18%, 치명타 +12%.',
      buffs: { aspd: 0.18, crit: 0.12 }
    },
    spear: {
      key: 'spear', name: '송곳 진형', icon: 'spike', tag: '돌파형',
      desc: '강고마를 선봉 중앙에 세워 돌파한다. 이동속도 +30%, 선봉 공격력 +35%.',
      buffs: { spd: 0.30, frontAtk: 0.35 }
    }
  };
  GS.FORMATION_ORDER = ['ironwall', 'wing', 'spear'];

  /* ---------- 취사반 보급 요리 ---------- */
  GS.MEALS = {
    jjambap: {
      id: 'jjambap', name: '부대 짬밥', icon: 'bowl', gold: 40, mats: { bone: 2, claw: 1 },
      desc: '다음 전투 전군 공격력 +20%', buff: { atk: 0.20 }
    },
    ration: {
      id: 'ration', name: '전투식량', icon: 'ration', gold: 70, mats: { claw: 2, stone: 1 },
      desc: '다음 전투 전군 방어 +25% · 보호막 12%', buff: { def: 0.25, shield: 0.12 }
    },
    feast: {
      id: 'feast', name: '원기회복 특식', icon: 'pot', gold: 150, mats: { bone: 4, claw: 3, stone: 2 },
      desc: '다음 전투 공격 +15% · 방어 +15% · 보호막 20%', buff: { atk: 0.15, def: 0.15, shield: 0.20 }
    }
  };
  GS.MEAL_ORDER = ['jjambap', 'ration', 'feast'];

  /* ---------- 보스 파츠 & 마석 각인 ---------- */
  GS.BOSS_PARTS = {
    goblinHorn: {
      id: 'goblinHorn', name: '고블린 왕의 뿔', icon: 'horn', stage: 5, boss: 'bossGoblin',
      owner: 'goma', ownerName: '강고마',
      effect: '일섬 화염 참격',
      desc: '강고마의 참격이 3회마다 화염 참격으로 터진다. 주변 적에게 45% 피해.'
    },
    wolfFang: {
      id: 'wolfFang', name: '늑대 왕의 송곳니', icon: 'tooth', stage: 10, boss: 'bossWolf',
      owner: 'sophie', ownerName: '소피',
      effect: '관통 사격',
      desc: '소피의 사거리 +35, 화살이 뒤쪽 적 1명을 관통해 60% 피해.'
    },
    golemCore: {
      id: 'golemCore', name: '골렘 마석 코어', icon: 'core', stage: 15, boss: 'bossGolem',
      owner: 'auden', ownerName: '어든',
      effect: '스톤 쉴드',
      desc: '어든이 10초마다 최대 체력 15%의 마석 보호막을 두른다.'
    },
    dragonTooth: {
      id: 'dragonTooth', name: '화룡의 이빨', icon: 'flame', stage: 20, boss: 'bossDragon',
      owner: 'sophie', ownerName: '소피',
      effect: '화염 일제사격',
      desc: '소피의 화살비·일제 사격 피해 +50%, 화살이 착탄점에서 화염 폭발을 일으킨다.'
    }
  };
  GS.PART_ORDER = ['goblinHorn', 'wolfFang', 'golemCore', 'dragonTooth'];

  /* ---------- 모닥불 야영 이벤트 (5·10·15·20) ---------- */
  GS.CAMP_STAGES = [5, 10, 15, 20];
  GS.CAMP = {
    armwrestle: {
      key: 'armwrestle', name: '어든과 팔씨름', icon: 'fist',
      desc: '어든의 신력이 각성한다. 어든 최대 체력 +10%, 공격력 +6% (영구)',
      lines: ['어든: "단장, 한 번 붙어 볼까요?"', '강고마: "말년병장한테 팔씨름을? ㅋ"']
    },
    cook: {
      key: 'cook', name: '소피의 요리', icon: 'pan',
      desc: '소피표 야영 요리. 대박 버프(전군 체력 +4% 영구) 아니면 배탈(다음 전투 공격 -15%)',
      lines: ['소피: "불 조절은 자신 있어요."', '강고마: "이번엔… 설마?"']
    },
    merchant: {
      key: 'merchant', name: '떠돌이 암상인 조우', icon: 'pack',
      desc: '희귀 재료를 시장가 40% 할인에 판다. 필요한 것만 골라 사자.',
      lines: ['암상인: "쉿… 왕국에 알리지 말아 주시죠."']
    }
  };

  /* 암상인 할인 상품 */
  GS.MERCHANT_OFFERS = [
    { id: 'mStone', name: '마석 꾸러미', icon: 'gem', mats: { stone: 6 }, price: 320, was: 540 },
    { id: 'mBone', name: '뼈 무더기', icon: 'bone', mats: { bone: 12 }, price: 200, was: 340 },
    { id: 'mClaw', name: '늑대 발톱 자루', icon: 'claw', mats: { claw: 10 }, price: 260, was: 430 },
    { id: 'mGear', name: '강철 대검 +2', icon: 'sword', gear: 'steelBlade', lvl: 2, price: 700, was: 1150 }
  ];

  /* ---------- 병영 (말년병장의 군대 짬바) ---------- */
  GS.BARRACKS = {
    drillStep: 25,
    drillMax: 3,
    drillLines: [
      '야, 줄 똑바로 안 서냐? 군기가 빠졌어!',
      '머리! 손목! 허리! 이게 기본이야!',
      '삽도 못 들고 뭘 할 거야! 각개전투 나간다!',
      '말년병장 5년차의 노하우, 눈으로 훔쳐가라 ㅋ',
      '점호 끝! 다음은 진지공사다, 삽 들어!' 
    ],
    digStep: 3,
    digBase: 130,
    digPerStage: 12
  };

  GS.TIPS = [
    '어든이 앞에서 버티고, 소피가 뒤에서 쏜다. 강고마는 일섬으로 마무리.',
    '병영에서 점호로 훈련도를 올려 두면 다음 전투 전군이 강해진다.',
    '진형을 바꾸면 전장 10부대의 시작 위치와 버프가 함께 바뀐다.',
    '5·10·15·20 보스를 잡으면 보스 파츠가 떨어진다. 대장간 마석 각인에 쓰자.',
    '사제를 한 부대 넣으면 난타전 생존율이 확 올라간다.',
    '대장간 장비는 강화할수록 효과가 커진다. +5까지 가능.',
    '물약은 전투 중 오른쪽 아래 버튼으로 쓴다.',
    '배속 ×2로 밀리는 스테이지를 빠르게 다시 도전해 보자.'
  ];

})(window);
