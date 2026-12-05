# 인수인계 — 《꼬마용병생존기》 (`little-mercenary-survival`)

> 기준 **v4 · 2026-12-05 · 라이브 `?v=4`**
> 저장소 `https://github.com/hojin8811-dev/little-mercenary-survival` · 브랜치 `main` = GitHub Pages 루트
> 라이브 `https://hojin8811-dev.github.io/little-mercenary-survival/?v=4`
> 상세 소개는 `README.md`, 화면 캡처는 `preview/v1/`(v1) · `preview/v2/`(v2) · `preview/v3/`(v3) · `preview/v4/`(v4).

---

## 1. 현재 상태 (실제로 확인한 값)

- **버전 v4** — **탑뷰 전장 대개편**(위에서 내려다보는 전장 + 우리 성문/성벽 + 3갈래 흙길) + **지휘관 강고마 직접 조종**(터치 조이스틱·탭 이동·WASD) + **집결(나를 따르라)** + **활 당김/화살 궤적/화살비** + **스킬 컷인 배너 3종**(전용 일러스트 신규 생성).
- **index.html 로드**: `css/style.css?v=4`, `js/data.js?v=4`, `js/game.js?v=4`, `js/ui.js?v=4`, `js/battle.js?v=4`, `js/main.js?v=4`
- **세이브 키**: `little-mercenary-survival-save` (버전 `v:2` — **v4에서 저장 구조 변경 없음**). v1·v2·v3 세이브 그대로 이어진다(검증 완료).
- **오류 수집**: `window.__ERRS` — Playwright 검증에서 콘솔 에러 0, pageerror 0, 4xx 0.
- **검증 환경**: Playwright Chromium(`/workspace/.cache/pw-browsers/chromium-1255/chrome-linux64/chrome`), `390×844`, DPR 2, 모바일 터치. (`LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu:/workspace/.cache/syslibs/lib/x86_64-linux-gnu`)

### 1-1. v4 로컬 검증 (2026-12-05, 390×844 DPR2)

- **실제 UI 흐름**: 새로 시작 → 프롤로그 건너뛰기 → 거점 → 모험 출전 배너 → 스테이지 1 카드 → 전투 준비 → **출전** → `scr-battle` 진입. 콘솔·pageerror 0.
- **탑뷰 전장 렌더**: 왼쪽 성벽(돌 블록·망루 2기·깃발·성문 통로·횃불) + 성문 앞 말뚝 방벽, 오른쪽 3갈래 흙길(위·가운데·아래)이 성문 앞에서 합류. 테마 5종(초원·숲·밤 숲·바위/동굴·화룡 화산) 모두 렌더 확인.
- **지휘관 조종**: 캔버스 드래그 → 조이스틱 표시 + 강고마 좌표 실제 이동(`x 179→246`, `y 345→290`), 탭 → 목표 링 표시 후 이동, WASD/방향키 바인딩. 이동 중 사거리(52px) 내 적 자동 베기.
- **집결(📣)**: 쿨 15초·지속 7초. 발동 시 부대가 강고마 뒤 대형으로 붙고, 교전 중이면 그 자리에서 계속 싸운다. 부대 좌표 `[[328,251],[260,315],[188,336]]` → 지휘관 쪽으로 실제 이동 확인.
- **화살**: 소피·석궁병의 시위 당김(활대 휨 + 장력선 + 겨눈 화살 발광, 2등신 병사는 프레임에 반영), 화살촉·깃털·빛 꼬리·땅 그림자, 적중 스파크 + 박힌 화살. `일제 사격` 시 **화살비 30발**(`B.shots`에 동시 10발 이상 in-flight 확인).
- **스킬 컷인**: 1/2/3 발동 시 `assets/cutins/sk1_goma.webp` / `sk2_auden.webp` / `sk3_sophie.webp` 배너 표시(가로 110% 기울어진 배너 + 속도선 + 태그 + 스킬명 + 대사, 약 1.15초). 세 이미지 모두 눈으로 검수(캐릭터 일관성·텍스트 없음·깨짐 없음).
- **성능**: 10부대(영웅 10 + 병사 **정확히 100명**) + 적 20마리에서 **FPS 60~61** (DPR2).
- **스테이지 클리어·저장**: 승리 → 결과 오버레이 → `GS.state.cleared['1']=true` → 새로고침 후에도 유지.
- **v3 세이브 호환**: `formation·barracks·meals·camp·pendingCamp·campDebuff·parts·engrave·perm` 필드를 지운 세이브를 주입 → `sanitize()`가 기본값(`ironwall` 등) 채우고 전투 진입 정상.
- **가로 넘침 0** (`scrollWidth 390 == innerWidth 390`).

### 1-2. 라이브(v4) 검증 — 2026-12-05 18:5x KST

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=4` → HTTP 200, Pages `built` (커밋 `9466877`).
- 스크립트 5종 모두 `?v=4` 서빙, `#btnRally`·컷인 배너 DOM 확인.
- 실서버에서 새 게임 → 프롤로그 → 거점 → 모험 → 전투 준비 → **출전** → 드래그로 지휘관 이동(x 244·y 330) → 집결(부대가 `[[314,252],[253,316],[178,336]]`으로 따라붙음) → 일제 사격 화살비 → 일섬 컷인(라이브 `assets/cutins/sk1_goma.webp` 자연폭 1000 로드) → 스테이지 1 클리어·세이브 → 새로고침 복원.
- 콘솔 에러 0 · pageerror 0 · 4xx 0 · 가로 넘침 0.
- 라이브 캡처 6장 `preview/v4/live/` (`live_topdown`, `live_rally`, `live_arrows`, `live_arrow_rain`, `live_cutin`, `live_result`).

## 1-3. 최근 변경 내역

| 커밋 | 날짜 | 내용 |
| --- | --- | --- |
| (v4) | 12-05 | **v4 탑뷰 전장 대개편** — 탑다운 전장(성문·3갈래 길·테마 5종·나무/바위/웅덩이/깃발), 지휘관 직접 조종(조이스틱·탭·WASD) + 집결, 활 당김·화살 궤적·화살비, 스킬 컷인 전용 일러스트 3장 + 배너 |
| `d70d197` | 12-01 | v3 문서·라이브 병영 캡처 갱신 |
| `36c55f4` **v2** | 12-01 | v2 전장 풀 모션(파츠 리그), 병사 100명, 전장 4테마 |
| `c1d4902` **v1.1** | 11-30 | 전장 오브제·진형 y레인·카이팅·인내심 |
| `8410ac1` **v1** | 11-30 | 최초 구현 |

## 2. 파일 지도

| 파일 | 크기 | 역할 |
| --- | --- | --- |
| `index.html` | ~15KB | 화면 10개, 상단 바, 오버레이, **v4 컷인 배너**, **집결 버튼** |
| `css/style.css` | ~38KB | 전체 스타일 + v3(병영·진형·야영·각인) + **v4 컷인 배너·집결 버튼** |
| `js/data.js` | ~23KB | 코어 3인방·병과 7·적 10·스테이지 20·장비·상점·의뢰·랭크·프롤로그·스킬 + 진형 3·보급식 3·보스 파츠 4·야영 3·암상인 4 |
| `js/game.js` | ~28KB | 상태/세이브(`v:2`)·스탯·고용/편성/훈련·병영·진형·보급식·야영·각인 API |
| `js/ui.js` | ~38KB | 화면 렌더, 카드, 오버레이, 전투 준비, 병영, 야영/암상인, 대장간 각인 탭 |
| `js/battle.js` | ~131KB | **v4 Canvas 엔진** — 탑뷰 배경 `paintScene`, 지휘관 조종/집결, 2D 추격·분리, 화살·화살비, 컷인, PNG 유닛 + 2등신 카툰 |
| `js/main.js` | ~16KB | 부팅, 프롤로그, `data-act` 위임, **집결 버튼 바인딩** |
| `assets/portraits/*.png` | 20장 | 오리지널 SD 캐릭터(320px 높이) |
| `assets/cutins/sk1_goma.webp` | 162KB | **v4 신규** 강고마 일섬 컷인 (1000×667) |
| `assets/cutins/sk2_auden.webp` | 152KB | **v4 신규** 어든 전군 돌격 컷인 |
| `assets/cutins/sk3_sophie.webp` | 134KB | **v4 신규** 소피 일제 사격 컷인 |
| `assets/intro/cut1~4.jpg` | 4장 | 1200px 웹툰 컷 |
| `assets/title.jpg` | 1장 | 타이틀 키 아트 |

## 3. v4 전장 렌더 구조 (다음 작업자가 꼭 알아야 할 것)

- **좌표계** — `field()` = `{x0:58, y0:10, x1:W-8, y1:H-10}`. 왼쪽 58px는 성벽. 모든 유닛은 `clampField`/`separate()`로 이 안에 묶인다. **더 이상 x축 전용 이동이 아니다** — 이동·사거리·분리 모두 `dist()` 2D.
- **길** — `ROUTES`(정규화 3갈래) → `routePts()/routeAt()`가 픽셀 좌표로 변환. 배경도 같은 `ROUTES`로 그린다. 적은 `e.wp`가 가리키는 웨이포인트를 따라 진군하고, 아군이 150px 안에 들어오면 추격으로 전환.
- **배경** — `paintScene(g, theme)`이 `bgCanvas`에 1회 캐시. 위에서 아래 순서: 바닥 그라데이션 → 얼룩 → 흙길 3갈래(그림자/외곽/본길/중심/바퀴자국) → 자갈 → 웅덩이 → 풀·꽃 → 바위·통나무·버섯·수정·용암 균열 → 나무(캐노피+그림자, y정렬) → 관목 → **성벽/성문/망루/깃발/말뚝** → 채광·비네트. 테마: `meadow(1~5) forest(6~10) night(11~14) rock(15~18) volcano(19~20`, 현상수배는 meadow/forest).
- **유닛 그리기** — 영웅·보스는 기존 `artUnit()` PNG(바운스·기울기·런지·피격 실루엣·쓰러짐). 병사·일반 몬스터는 `chibiBody/chibiWolf` 프레임 캐시(`MC`: 76×82, 0.34배). **v4 추가**: 병사 발밑 그림자, **활 당김(`pull`)** — `chibiBody`가 `theme.weapon`이 bow/crossbow면 팔을 뒤로 당기고 `drawChibiWeapon`이 활대를 휘게 그리며 장력선·겨눔 화살·발광을 그린다. 프레임 캐시의 공격 5프레임이 `pull` 0→1을 훑는다.
- **방향** — 유닛은 `face(-1/1)`만 쓴다(좌우 반전). 병사 대열 `FORM10` 오프셋도 `face`로 미러. 위/아래 이동은 바운스와 발밑 그림자로 표현.
- **지휘관** — `B.goma.player = true`. `commanderTick()`이 입력(조이스틱 `B.joy.dx/dy`, 키 `B.keys`, 탭 목표 `B.cmd.tx/ty`, 자동 AI)을 합쳐 이동, 52px 내 적을 0.58/aspd초마다 자동 베기(최대 2명).
- **집결** — `B.rally = {t, cd}` (지속 7초/쿨 15초). `rally.t>0`이면 아군은 자기 방어선을 버리고 지휘관 뒤 슬롯으로 붙고, 사거리 내 적과 교전.
- **방어 모드** — 아군은 `homeX±(40~86)` 대열선을 지키고, 자기 레인(`|e.y-homeY|<150`) 근처 적만 상대한다(10부대가 한 점에 뭉치지 않게).
- **화살** — `launchArrow()`가 `B.shots`에 넣는다. `updateShots()`가 포물선 위치·꼬리(`trail` 8점)를 갱신하고 `drawShot()`이 땅 그림자 + 빛 꼬리 + 화살대/촉/깃털을 그린다. 적중 시 `hitSpark` + `stuck`(박힌 화살). `arrowRain(n)`은 하늘(y-320)에서 내려오는 `type:'rain'` 30발.
- **컷인** — `showCutin(path, title, sub, {tag, kind})` → `#cutin.cin-{blue|gold|green}` + `.cutin-banner` 애니메이션 1.15초. 이미지는 `assets/cutins/*.webp` (1000×667, `object-fit:cover`).
- **검증 훅** — `GS.Battle._rig`(chibi/wolf/art/gear/state/field/routes), `GS.Battle._testSpawn(n, yPct)` (적 즉시 추가 — QA 전용).

## 4. 시스템 수치 (v3 그대로)

- **병영** — 점호: 훈련도 +25(최대 100), 비용 60+45×오늘 횟수, 하루 3회. 삽질: 130+클리어×12+랭크×40 골드, 하루 3회.
- **보급식** — 짬밥(공+20%) / 전투식량(방+25%·보호막12%) / 특식(공+15%·방+15%·보호막20%).
- **진형** — 철벽(방어+15%·후열 피해-25%) / 학익(공속+18%·치명+12%) / 송곳(이동+30%·선봉 공격+35%).
- **야영(5·10·15·20 첫 클리어)** — 팔씨름 / 소피 요리 / 암상인.
- **보스 파츠·각인** — 5 고블린 왕의 뿔 / 10 늑대 왕의 송곳니 / 15 골렘 마석 코어 / 20 화룡의 이빨.
- **코어** — 강고마 540/36/사거리30, 어든 1080/17/방34, 소피 380/30/사거리168. 레벨업 EXP `50+(lvl-1)*40`. 적 HP ×(1+0.155(n-1)).
- **v4 조종 수치** — 지휘관 이동 104px/s(돌격 버프 시 ×1.22), 자동 베기 0.58/aspd초·사거리 52px, 집결 지속 7초·쿨 15초, 방어 대열선 `homeX-40~+86`, 적 추격 반경 150px, 아군 교전 반경 205px·레인 ±150px.

## 5. 화면·상태 흐름

- `UI.show(id)` 화면 전환 + 스택. 상단 바는 거점 계열 화면에서 표시.
- 전투 결과 오버레이 `ov-close` → `scr-battle`이면 `Battle.stop()` 후 거점, 아니면 대기 중인 야영(`GS.campPending()`) 표시.
- 주요 버튼은 `data-act` 위임. 새 액션(v3): `drill, dig, cook, prep-form, prep-meal, camp, camp-done, merchant-buy, engrave, unengrave`.
- **v4 추가 DOM**: `#btnRally`(집결, `main.js`에서 `Battle.rally()`), `#cutin > .cutin-banner > .cutin-streaks/.cutin-art/.cutin-txt`. 캔버스 조이스틱·목표 링·힌트는 **DOM 없이 Canvas에 직접** 그린다.

## 6. 저장 구조 (v3와 동일)

```js
formation: 'ironwall',
barracks: { date, drill(0~100), drills, digs, line },
meals: { jjambap, ration, feast },
camp: { 5:'armwrestle', ... },
pendingCamp: 0, campDebuff: 0,
parts: { goblinHorn, wolfFang, golemCore, dragonTooth },
engrave: { goma, auden, sophie },
perm: { allHp, gomaHp, ... }
settings: { auto: false, speed: 1 }   // auto는 v4부터 전투 시작 시 항상 OFF(수동 진입)
```

## 7. v5에서 이어갈 것 (우선순위 제안)

1. **조종 손맛 확장** — 강고마 전용 회피/구르기, 대시 쿨, 강공격(길게 누르기), 자동 조준 보조.
2. **집결 응용** — 부대별 개별 집결(1~10부대), 진형 유지한 채 전진, 집결 중 공격력 버프.
3. **21~50 스테이지** — 언데드 지하묘지·바위산, 속성 상성, 신규 몬스터.
4. **컷인 확장** — 마석 각인 발동·보스 등장·레벨업 컷인. 컷인 중 카메라 줌/히트스톱.
5. **동료 스카우트/사기** — 주점 코어 대사 이벤트, 사기 게이지(집결 성공 시 상승).
6. **PWA/오프라인 + 사운드**(BGM·활시위·타격음).
7. **밸런스 로그** — 조종 난이도별 클리어 시간 비교.

## 8. 배포 절차

```bash
cd /workspace/little-mercenary-survival   # = 이 작업 폴더(work-mercenary)
# index.html의 ?v= 값을 올린 뒤
git add -A && git commit -m "v4: ..." && git push origin main
gh api repos/hojin8811-dev/little-mercenary-survival/pages --jq '.html_url,.status'
```

- Pages는 `main` 루트에서 자동 빌드. 라이브 확인은 `?v=` 쿼리로 캐시를 피한다.

## 9. 주의

- 일러스트는 전부 이 프로젝트에서 새로 생성한 오리지널이다. 새 몬스터·보스·컷인도 같은 화풍(굵은 외곽선 SD)으로 생성해 넣는다.
- 영웅 PNG 크기는 `heroHpx()`(코어 54 / 용병 46). 병사는 부대당 **정확히 10명**.
- `hpBar`는 얇은 바(3px) + 보호막 라인. 초상 배지 없음.
- **성벽·성문은 배경 캐시 안에 있다.** 성문 좌표를 바꾸면 `paintGate()`와 `field()`를 함께 손봐야 한다.
- **Canvas path 주의**: `roundRect`/`arc`는 `beginPath()` 없이 쓰면 이전 경로에 이어 붙어 엉뚱한 도형이 채워진다(v4에서 성문 등불이 회색 원으로 덮였던 원인). 도형마다 `beginPath()`를 명시할 것.
- 적이 화면 밖에서 멈춰 교착되지 않도록 인내심(7초) 로직이 있다.
- 새 진형을 추가하면 `GS.FORMATIONS` + `formationSlots()` 분기 + 진형 카드 CSS를 함께 손본다.
