# 인수인계 — 《꼬마용병생존기》 (`little-mercenary-survival`)

> 기준 **v6 · 2026-12-05 · 라이브 `?v=6`**
> 저장소 `https://github.com/hojin8811-dev/little-mercenary-survival` · 브랜치 `main` = GitHub Pages 루트
> 라이브 `https://hojin8811-dev.github.io/little-mercenary-survival/?v=6`
> 상세 소개는 `README.md`, 화면 캡처는 `preview/v1/`~`preview/v5/`, **v6 가로 캡처는 `preview/v6/`(로컬) · `preview/v6/live/`(라이브)**.

---

## 1. 현재 상태 (실제로 확인한 값)

- **버전 v6** — **844×390 가로 전용(Landscape) 대개편**. 모든 화면 가로 레이아웃, 전장 배경 퀄리티 업(입체 나무·폐허 돌길·야영지·물결·테마 파티클), 예비동작→런지 모션·피격 플래시·금색 크리티컬·히트스톱, Web Audio 사운드 추가. 게임 내용·세이브 구조는 v5와 동일(`v:2`).
- **index.html 로드**: `css/style.css?v=6`, `js/data.js?v=6`, `js/game.js?v=6`, **`js/sound.js?v=6`(신규)**, `js/ui.js?v=6`, `js/battle.js?v=6`, `js/main.js?v=6`. `<head>`에 `manifest.webmanifest?v=6`, 192/512 아이콘, `apple-touch-icon(180)`, `mobile-web-app-capable`, `theme-color #101526`.
- **PWA**: `manifest.webmanifest` — `orientation: "landscape"`, `start_url "./?v=6"`, `display standalone`, 스크린샷 2장(`preview/v6/v6_battle_wide.png` 1688×780, `v6_combat_fx.png`) + `sw.js`(**Network-First**, 프리캐시 `lms-v6`, `sound.js` 포함).
- **가로 회전 안내**: `index.html`의 `#rotateGate` — CSS `@media (orientation: portrait)`에서만 `display:flex`. 844×390 가로에서는 `display:none`.
- **세이브 키**: `little-mercenary-survival-save` (버전 `v:2` — v6에서 저장 구조 변경 없음). v1~v5 세이브 그대로 이어진다.
- **오류 수집**: `window.__ERRS` — 최종 QA에서 콘솔 에러 0, pageerror 0, 4xx 0.
- **검증 환경**: Playwright Chromium(`/workspace/.cache/pw-browsers/chromium-1255/chrome-linux64/chrome`), **`844×390`, DPR 2**, 모바일 터치. (`LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu:/workspace/.cache/syslibs/lib/x86_64-linux-gnu`)

### 1-1. v6 로컬 검증 (2026-12-05, 844×390 DPR2, 결과 `/workspace/tmp/v6qa/final_result.json`)

- **부팅**: `GS.__booted true`, `innerWidth 844 · innerHeight 390 · DPR 2`, `scrollWidth 844`, 회전 안내 `display:none`, `GS.Sound` 로드.
- **화면 순회(8개)**: 거점·영주성·용병소·주점·대장간·상점·병영·모험 모두 `scrollWidth 844`, `scrollHeight 390`(가로 넘침 0). 탭 3종(고용/편성/대기) 전환 정상.
- **전투 준비**: 2단 가로 레이아웃, `ov-card` 379→**368px**(=화면 안), `출전` 버튼 `bottom 376 < 390` 노출.
- **전투 진입**: `scr-battle`, 캔버스 **844×358**, 아군 3부대(신규 세이브) · 적 3부대. 상단 바 32px, 액션 바(집결 62×62, x540 y320) 모두 화면 안.
- **드래그 조종**: 마우스 드래그 700ms에 강고마 `(321.0,182.5) → (343.9,193.9)` 이동(25.6px, 가속 램프 포함).
- **집결**: 발동 후 `rally.t 6.5 · cd 14.5`, 버튼 `on` 클래스.
- **스킬/컷인**: 일섬 컷인 `#cutin` 표시, `sk1_goma.webp` naturalWidth 1000, `cin-blue`.
- **일제 사격**: `B.shots` 동시 31발(화살비 30 + 일반).
- **보스**: `_testBoss('bossGoblin')` → 상단 보스 바 표시, 이름 `고블린 두목`, HP 100%.
- **토글**: `▶×2` · `🤖 자동 ON`(클래스 `on`) · 일시정지 오버레이 “⏸ 일시정지” → 계속 정상.
- **승리**: 적 HP 1 처리로 2웨이브 클리어 → 결과 오버레이 “🏆 승리!”, 보상/레벨업 표시, `마을로`/`다음 스테이지` 버튼 화면 안.
- **FPS**: 전투 중 **60**(2초 측정). 10부대 **100명 + 적 27부대 150명** 스트레스(총 250+ 스프라이트)에서 **57~60**.
- **뒤로가기 가드**: 서브 화면 → 거점 복귀, 전투 중 → “⚔️ 전투 중” 확인(`paused:true`, `armed:true`), 거점 첫 뒤로 → 토스트 “한 번 더 누르면 종료됩니다”, 2초 안 재뒤로 → “👋 용병단을 떠날까요?”.
- **PWA 자원**: `manifest.webmanifest`·`sw.js`·`css/style.css?v=6`·`js/sound.js?v=6`·`js/battle.js?v=6`·아이콘 192/512/apple-touch·`preview/v6/v6_battle_wide.png`·`v6_title.png` 모두 **200**. SW 등록 스코프 `http://127.0.0.1:8123/`, `active true`, `controller true`.
- **manifest 내용**: `orientation landscape`, `start_url ./?v=6`, 스크린샷 v6 2장, `display standalone`.
- **테마 5종 렌더**: 초원(1)·숲(6)·밤숲(11)·바위(15)·화산(19) 각각 FPS 60~62, 콘솔 에러 0.
- **세이브**: 10부대 저장 → 새로고침 후 타이틀 `이어하기` 노출, `GS.state.squad` 10부대 유지.
- **화면 리사이즈**: 740×360으로 줄여도 `scrollWidth 740`, 캔버스/field 재계산 정상.
- 캡처: `preview/v6/v6_title.png`, `v6_town.png`, `v6_battle_wide.png`, `v6_combat_fx.png`, `v6_boss.png`, `v6_cutin.png` — 전부 눈으로 검수.

### 1-2. 라이브(v6) 검증 — 2026-12-05 23:35 KST, 커밋 `09c02d8`, Pages `built`

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=6` → **200**, Pages `built`(커밋 `09c02d8`).
- `window.__booted true`, 844×390 DPR2, `scrollWidth 844`, 회전 안내 `display:none`.
- 스크립트 6종 모두 `?v=6` 서빙: `data/game/sound/ui/battle/main.js`. 콘솔 에러 0 · 4xx 0 · `__ERRS []`.
- 실서버 흐름: 새 게임 → 프롤로그 건너뛰기 → 거점 → 모험 → **전투 준비(368=368, 출전 버튼 노출)** → 출전 → 초원 테마(웅덩이 4) 전장 844×358 → 드래그 조종 → **집결(t 6.2·cd 14.2)** → **일제 사격 31발** → **일섬 컷인(naturalWidth 1000)** → **고블린 두목 보스 바** → 2웨이브 승리 → 결과 오버레이(버튼 노출) → 거점 첫 뒤로 토스트 → 두 번째 “용병단을 떠날까요?” 확인.
- 자원 14종 200: `manifest`(`application/manifest+json`) · `sw.js` · `style.css?v=6` · JS 6종 · 아이콘 192/512/apple-touch · `title.jpg` · `preview/v6/v6_battle_wide.png`.
- manifest `orientation landscape` · `start_url ./?v=6` · v6 스크린샷 2장. SW 스코프 `…/little-mercenary-survival/`, `active true`, `controller true`.
- FPS 58(결과 화면 기준), 전투 중 58~61.
- 라이브 캡처 `preview/v6/live/`: `live_title.png`, `live_town.png`, `live_prep.png`, `live_battle.png`, `live_cutin.png`, `live_boss.png`, `live_result.png`, **`live_rotate_gate.png`(세로 390×844 회전 안내)** + `live_result.json`.

## 2. 최근 변경 내역

| 커밋 | 날짜 | 내용 |
| --- | --- | --- |
| (v6) | 12-05 | **v6 가로 전용 대개편** — 844×390 전 화면 재설계 + 회전 안내, 전장 배경(입체 나무·유적 판석·야영지 모닥불/군기·물결·테마 파티클·광원), 예비동작→런지 모션·0.08s 피격 플래시·금색 크리티컬/히트스톱·지휘관 금색 오라/마커, Web Audio 사운드(`js/sound.js`), 상단 32px 바 + 풀와이드 캔버스 + 플로팅 액션 HUD, PWA 가로 고정 |
| (v5) | 12-05 | v5 넓은 전장·SD 통일 — 성벽/성문/망루 제거, 전장 13~371px, 영웅 39/33px·병사 22~24px, `chibiBody` 폐기 → portraits 오프스크린 캐시, 달리기 바운스/틸트/먼지·공격 런지/무기 궤적 |
| (v4b) | 12-05 | v4b 홈 화면 앱 아이콘·PWA — 아이콘 1024/512/192/180 + maskable, `manifest.webmanifest`, Network-First `sw.js`, 뒤로가기 가드(`GS.Guard`) |
| (v4) | 12-05 | v4 탑뷰 전장 대개편 — 탑다운 전장(테마 5종), 지휘관 직접 조종 + 집결, 활 당김·화살 궤적·화살비, 스킬 컷인 3장 |
| `d70d197` | 12-01 | v3 문서·라이브 병영 캡처 갱신 |
| `36c55f4` **v2** | 12-01 | v2 전장 풀 모션(파츠 리그), 병사 100명, 전장 4테마 |
| `c1d4902` **v1.1** | 11-30 | 전장 오브제·진형 y레인·카이팅·인내심 |
| `8410ac1` **v1** | 11-30 | 최초 구현 |

## 3. 파일 지도

| 파일 | 크기 | 역할 |
| --- | --- | --- |
| `index.html` | ~20KB | 가로 화면 10개, 상단 바, **플로팅 전투 HUD**, 컷인, 오버레이, **회전 안내**, PWA 메타 |
| `css/style.css` | ~48KB | 전체 가로 스타일 + 회전 안내 + 전투 HUD/컷인 |
| `manifest.webmanifest` | 2KB | PWA — standalone·**landscape**·`?v=6`·가로 스크린샷 |
| `sw.js` | 2KB | Service Worker — Network-First + 프리캐시(`lms-v6`) |
| `assets/icons/*` | — | 1024 원본, 512/192 any+maskable, apple-touch 180 |
| `js/data.js` | ~23KB | 코어 3인방·병과 7·적 10·스테이지 20·장비·상점·의뢰·랭크·프롤로그·스킬 + 진형 3·보급식 3·보스 파츠 4·야영 3·암상인 4 |
| `js/game.js` | ~28KB | 상태/세이브(`v:2`)·스탯·고용/편성/훈련·병영·진형·보급식·야영·각인 API |
| `js/sound.js` | ~10KB | **v6 신규** Web Audio 합성 사운드 — `GS.Sound` |
| `js/ui.js` | ~40KB | 화면 렌더, 카드, 오버레이, **2단 전투 준비**, 병영, 야영/암상인, 각인 3열 |
| `js/battle.js` | ~135KB | **v6 Canvas 엔진** — 가로 스케일, 전장 배경/야영지/물결/파티클, 지휘관 조종/집결, 초상 캐시 유닛, 화살·화살비, 컷인, 사운드 훅 |
| `js/main.js` | ~22KB | 부팅, 프롤로그, `data-act` 위임, **사운드 토글**, 뒤로가기 가드(`GS.Guard`)·SW 등록 |
| `assets/portraits/*.png` | 20장 | 오리지널 SD 캐릭터(320px 높이) — 영웅·병사·몬스터·보스 전부 이 그림 |
| `assets/cutins/*.webp` | 3장 | 강고마·어든·소피 스킬 컷인(1000×667) |
| `assets/intro/cut1~4.jpg` | 4장 | 1200px 웹툰 컷 |
| `assets/title.jpg` | 1장 | 타이틀 키 아트 |
| `preview/v6/*` | 6장 | v6 검증 캡처(타이틀·거점·전장·이펙트·보스·컷인) |

## 4. v6 전장 렌더 구조 (다음 작업자가 꼭 알아야 할 것)

### 4-1. 가로 스케일
- `SC() = clamp(W / 844, 0.6, 1.4)`, `sz(v) = v * SC()`. **유닛 높이·대열 간격·사거리·분리 반경**이 여기에 맞춰 커진다. 844에서 SC=1.
- 이동 속도에는 `SPD_K = 1.55`를 곱한다(넓어진 전장에서 교전 템포 유지). 적도 동일.
- `field()` = `{x0:13, y0:8, x1:W-6, y1:H-7}` → 844×358에서 **13,8 ~ 838,351**. 성벽은 없다. 왼쪽 13px 여백에 마지노선과 야영지가 있다.
- 캔버스 CSS 크기는 `#battleCanvas`가 `position:absolute; inset:0`으로 `.bt-stage`(390-32=358px)를 채운다. `resize()`가 DPR(≤2)까지 반영.

### 4-2. 배경 `paintScene(g, theme, scene)`
- `buildBackground()`가 `B.scene = makeSceneData(B.theme)`을 만든 뒤 `bgCanvas`(DPR2 오프스크린)에 1회 캐시.
- 그리는 순서: 바닥 그라데이션 → 가로 광원 → 얼룩 120 → 빛/그늘 덩어리 12 → 잔풀 텍스처 420 → 흙길 3갈래(그림자 46/외곽 40/본길 33/중심 19 + 풀 자국 + 수레바퀴 + 중앙 하이라이트) → **유적 판석**(`stonePath`: 가운데 길 0.50~0.68, 위 길 0.63~0.70, 테마별 `pal.ruin` 2줄) → 길가 자갈 150 → 웅덩이(`scene.puddles`, 길에서 46px 이상 떨어진 곳만) → 풀 포기 150~340 → 꽃 군락 26 → 바위 18~34·돌무더기 6~10·부서진 목책 3·통나무 2·버섯 10·수정 8·용암 균열 10 → 언덕 2~3(윤곽선 없는 옅은 명암) → 나무 8~44(y 정렬, 입체 3단 수관/3단 침엽) → 관목 15~20 → 마지노선(`paintAllyLine`) → **야영지**(`paintCampBase`: 천막 2동·화덕 돌·장작·깃대 3기·보급 상자) → 채광(밤 달빛/화산 용암광/사선 빛줄기) → 비네트.
- 테마: `meadow(1~5) forest(6~10) night(11~14) rock(15~18) volcano(19~20`, 현상수배는 meadow/forest). 팔레트 `PAL`에 `ground/mottle/road/roadEdge/roadIn/rut/tree/rock/water/tuft/flower/shade/ruin`이 있다.

### 4-3. 실시간 환경 애니메이션 (캐시 아님, 매 프레임)
- `drawWaterFx(t)` — 웅덩이 클립 안에서 잔물결 3줄 + 반짝임 5점. **화산 테마는 생략**(용암).
- `drawCampFx(t)` — 모닥불 온기 그라데이션 + 불꽃 3겹(사인 흔들림) + 불티 8 + 연기 2 + **군기 3기**(사인 곡선 깃발). 천막·화덕은 배경 캐시.
- `drawEnvParticles(t)` — 초원(꽃잎 16·민들레 홀씨 7) / 숲(나뭇잎 14·반딧불 9) / 밤(푸른 도깨비불 14·안개 3) / 바위(먼지 20) / 화산(불씨 26·용암 맥동). 유닛 **위에** 그려 공기감을 준다(`draw()`에서 `drawEnvParticles` 호출 위치).
- `drawAmbient(t)` = 물결 + 야영지 (유닛 아래).

### 4-4. 유닛
- 모든 유닛은 `artUnit(path, x, y, hpx, flip, o)` — 160px 높이 오프스크린 캐시를 `drawImage`. 그림자·바운스·틸트·회전·깊이·피격 실루엣·투명도는 `o`.
- **크기(v6)**: `heroHpx` 코어 **44** / 용병 **36**(×SC), 병사 **26**, 적 **27**(늑대 30), 보스 **62**(화룡 66). `depthScale(y)` 0.94~1.06.
- 아군 대열 `FORM10`은 `makeMinis`에서 `SC()`를 곱해 저장. 지휘관 뒤 3열, 부대당 정확히 10명.
- 그리는 순서: 부대 y정렬 → 부대 안 병사 뒤→앞 → 영웅. **지휘관(강고마)은 전체 유닛 중 맨 마지막에 다시 그린다**(대군에 묻히지 않게).
- **모션**: 이동 시 `bob = |sin(walk)|·sz(3.4)`, 틸트(진행 방향 + 공격). 공격은 `swing` 0→1을 **예비동작(0~0.3, 뒤로 당김) → 런지(0.3~1, sin)** 으로 해석. 병사·몬스터 `drawMiniSprite` 안에서 `miniTrail`(검 호·창 선·활 섬광·늑대 이빨)를 그린다.
- **타격**: `damage()` — `flash=1`(감쇠 `dt*12` ≈ 0.083초 하얀 실루엣), `hit=0.15`, 넉백 `sz(13)`(크리 `sz(30)`), 스파크, 크리티컬은 `hitStop 0.045` + 셰이크 7 + 금색 `★ 데미지`(size `sz(21)`, `CRITICAL`). 병사 일부에도 flash를 준다.
- **지휘관 표식**: `drawCommanderMarker` — 머리 위 금색 아래 화살표 + 발밑 금색 오라 링. `drawSquadAlly`의 player 분기에도 방향 화살표 오라가 있다.
- **저부하 모드**: `draw()`가 매 프레임 유닛 수를 세어 `QUALITY = load > 150 ? 0.45 : 1`. 낮으면 병사 그림자·팀 링을 생략(250+ 스프라이트에서도 FPS 57~60).
- **팀 링**: 아군 병사 발밑 얇은 타원(코어=금색, 일반=푸른색, alpha 0.2).
- **화살**: `launchArrow` → `B.shots`(꼬리 8점, 포물선, 박힌 화살). `arrowRain(30)`. `일제 사격` 3연사.

### 4-5. 전투 HUD (DOM)
- `#btnFlee`, `#bhStage`, `#bhWave`, `#bossBar`(`#bossName`,`#bossFill`), `#btnSound`, `#btnSpeed`, `#btnAuto`, `#btnPause`.
- 액션: `#btnRally`(원형 62px, `.rally-cd`), `#sk1~3`(쿨 `#skNcd`), `#btnPotion`(`#potionLeft`).
- `updateHud()`는 **값이 바뀔 때만 DOM을 쓴다**(쿨 초·보스 HP·집결 텍스트 캐시). 매 프레임 DOM 쓰기 금지.
- `Battle.start`는 `btnSpeed '▶×n'`, `btnAuto '🤖 자동'`(+`.on`), 보스 바 숨김, 조이스틱 힌트 7초 후 페이드.
- `#bossBar`는 상단 바 안에 인라인으로 들어간다(별도 줄 아님). 보스가 없고 대기열에도 없으면 숨김.

### 4-6. 사운드 `GS.Sound`
- `js/sound.js` — `AudioContext` + compressor + master. 첫 pointer/key/touch에서 unlock, 탭 숨김 시 suspend.
- API: `slash(pan) hit(crit,pan) bow arrowHit magic heal boom skill(n) rally victory defeat boss levelup coin click error step`, `toggle()/setMuted/isMuted/unlock`.
- 종류별 최소 간격(`MIN_GAP`)으로 100명 난타전에서 소리가 뭉개지지 않게 한다. `localStorage['lms-sound']='0'`이면 음소거.
- 전투 훅: 공격 `weaponFx`→slash, 활 `launchArrow`→bow, 적중 `damage`→hit(crit), 화살 적중→arrowHit, 집결→rally, 스킬→skill(n), 승/패→victory/defeat, 보스 등장→boss, 레벨업→levelup. UI 버튼은 `main.js` 클릭 위임에서 click(전투 액션 바 제외).
- 상단 `#btnSound` — 🔊/🔇 토글, `syncSound()`.

## 5. 가로 UI 구조 (CSS)

- `#app` = `100vw × 100dvh`, `overflow:hidden`. `--tb:34px`(상단 바), `--sat/--sab/--sal/--sar` 세이프에어리어.
- `.screen` = absolute inset 0, flex column. `.screen.sub`는 `padding-top: calc(var(--tb)+sat)`.
- **타이틀**: `#scr-title` flex-row, `.title-art` 44% + `.title-wrap` 나머지.
- **프롤로그**: `#scr-intro` flex-row, `.intro-main`(comic) + `.intro-side` 176px.
- **거점**: `.town-wrap` flex-row, `.town-left` 292px(hero·adventure·squad·daily·note) + `.facility-grid` 2×3. `.facility`는 CSS grid(아이콘 2행 span + 이름/설명).
- **서브**: `.sub-head` 39px(back + 제목 + 인라인 탭), `.sub-body` 2단/3단. `.card-grid.three` 3열, `.two` 2열.
- **주점**: 상단 가로 탭, 고용 3열 카드, 편성 2열×5행(`grid-auto-flow:column`), 대기 3열.
- **대장간**: 상단 가로 탭, 제작/보유 3열, 장착 2열, 각인 3열(`.engrave-list`).
- **병영**: `.three-col` 300px / 1fr / 236px.
- **모험**: `.stage-list` 4열, `grid-auto-rows:minmax(66px,1fr)`로 높이 채움.
- **오버레이**: `#overlay` 중앙 정렬, `.ov-card` `min(760px,94%)`·`max-height:100%`·스크롤. `.ov-actions`는 **sticky bottom**으로 항상 노출. 전투 준비는 `.prep-2col` 2단.
- **컷인**: `.cutin-banner` 높이 148px, 108% 폭, -3도 기울기, 1.15초. 텍스트 30px.
- **회전 안내**: `#rotateGate` — `@media (orientation: portrait)`에서 `display:flex`. 폰 일러스트 회전 애니메이션 + 안내 문구.

## 6. 뒤로가기 가드 · PWA

- **가드 위치** — `js/main.js`의 `GS.Guard`(IIFE). 부팅 직후 `Guard.init()`이 `history.pushState({lmGuard:1}, '', location.href)`로 히스토리 한 칸을 미리 쌓고 `popstate`를 잡는다.
- **popstate 처리 순서** — ① 전투 화면: 끝난 전투면 결과창 걷고 거점, 오버레이(일시정지/후퇴)면 닫고 재개, 아니면 `Battle.pause(true)` + “전투 중입니다. 거점으로 돌아갈까요?” ② 열린 오버레이 → 닫기 ③ 프롤로그 → 타이틀 ④ 서브 화면 → `UI.back()` ⑤ 타이틀/거점 → 첫 번째는 토스트 “한 번 더 누르면 종료됩니다”(2초), 2초 안 두 번째는 “용병단을 떠날까요?” 확인 → `나가기`에서 `history.back()` 되감기.
- **중요** — 처리 후 **항상 `arm()`**. 서브 화면/오버레이 처리 시 2초 종료 타이머(`lastBack`) 리셋.
- **PWA** — `sw.js`는 Network-First: 성공분만 `lms-v6` 캐시, 실패 시 `caches.match(ignoreSearch:true)` → 내비게이션이면 캐시된 `index.html`. **절대 Cache-First로 바꾸지 말 것**(`?v=` 갱신이 막힌다).
- **가로 고정** — manifest `orientation:landscape`. 설치된 앱(standalone)에서는 첫 pointerdown에 `screen.orientation.lock('landscape')` 시도(실패 무시). 브라우저 탭에서는 회전 안내 오버레이로 안내.
- `UI.overlay()`는 토스트를 숨겨 모달을 가리지 않는다. `UI.toast(msg, ms)`.

## 7. 시스템 수치

- **병영** — 점호: 훈련도 +25(최대 100), 비용 60+45×오늘 횟수, 하루 3회. 삽질: 130+클리어×12+랭크×40 골드, 하루 3회.
- **보급식** — 짬밥(공+20%) / 전투식량(방+25%·보호막12%) / 특식(공+15%·방+15%·보호막20%).
- **진형** — 철벽(방어+15%·후열 피해-25%) / 학익(공속+18%·치명+12%) / 송곳(이동+30%·선봉 공격+35%).
- **야영(5·10·15·20 첫 클리어)** — 팔씨름 / 소피 요리 / 암상인.
- **보스 파츠·각인** — 5 고블린 왕의 뿔 / 10 늑대 왕의 송곳니 / 15 골렘 마석 코어 / 20 화룡의 이빨.
- **코어** — 강고마 540/36/사거리30, 어든 1080/17/방34, 소피 380/30/사거리168. 레벨업 EXP `50+(lvl-1)*40`. 적 HP ×(1+0.155(n-1)).
- **v6 조종·교전 수치(844 기준)** — 지휘관 이동 `104×1.55 ≈ 161px/s`(돌격 시 ×1.22), 자동 베기 0.58/aspd초·사거리 `sz(56)=56`, 집결 지속 7초·쿨 15초, 적 추격 반경 `sz(185)=185`, 아군 교전 반경 185·레인 ±185·전진 한계 `homeX+sz(105)`, 분리 반경 아군 38/적 29/교차 29.
- **v6 크기** — 코어 44 / 용병 36 / 병사 26 / 적 27(늑대 30) / 보스 62(화룡 66) × `SC()`. `FORM10` x -12·-30·-47, y ±25·±27·±14 (×SC).
- **저부하 임계** — 유닛(병사) 수 150 초과 시 그림자·팀 링 생략.

## 8. 화면·상태 흐름

- `UI.show(id)` 화면 전환 + 스택. 상단 바는 거점 계열 화면에서 표시.
- 전투 결과 오버레이 `ov-close` → `scr-battle`이면 `Battle.stop()` 후 거점, 아니면 대기 중인 야영(`GS.campPending()`) 표시.
- 주요 버튼은 `data-act` 위임. 액션: `fac, back, claim, rank-up, bounty, hire, reroll, slot, assign, unassign, train, release, craft, enhance, sell, gearpick, equip, buy, stage, prep-tent, prep-scroll, prep-form, prep-meal, drill, dig, cook, camp, camp-done, merchant-buy, engrave, unengrave, prep-start, ov-close, nextstage, retry, flee-yes/no, back-stay/town, exit-no/yes, pause-resume/flee, title-help, confirm-new/cancel`.
- 화면 id: `scr-title, scr-intro, scr-town, scr-castle, scr-guild, scr-tavern, scr-forge, scr-shop, scr-barracks, scr-stages, scr-battle`.
- **v6 추가 DOM**: `#rotateGate`, `#btnSound`, `#joyHint`, `.bt-top/.bt-tools/.act-rally/.act-skills`, `#townDaily`.
- Canvas 조이스틱·목표 링·지휘관 마커는 **DOM 없이 Canvas에 직접** 그린다.

## 9. 저장 구조 (v3~v6 동일)

```js
formation: 'ironwall',
barracks: { date, drill(0~100), drills, digs, line },
meals: { jjambap, ration, feast },
camp: { 5:'armwrestle', ... },
pendingCamp: 0, campDebuff: 0,
parts: { goblinHorn, wolfFang, golemCore, dragonTooth },
engrave: { goma, auden, sophie },
perm: { allHp, gomaHp, ... }
settings: { auto: false, speed: 1 }   // auto는 전투 시작 시 항상 OFF(수동 진입)
```
- 별도 키: `localStorage['lms-sound']` = `'0'`(음소거) / `'1'`.

## 10. v7에서 이어갈 것 (우선순위 제안)

1. **조종 손맛 확장** — 강고마 회피/구르기, 대시 쿨, 길게 눌러 강공격, 자동 조준 보조.
2. **집결 응용** — 부대별 개별 집결(1~10부대), 진형 유지 전진, 집결 중 공격력 버프.
3. **21~50 스테이지** — 언데드 지하묘지·바위산, 속성 상성, 신규 몬스터.
4. **컷인 확장** — 마석 각인 발동·보스 등장·레벨업 컷인. 컷인 중 카메라 줌/히트스톱.
5. **동료 스카우트/사기** — 주점 코어 대사 이벤트, 사기 게이지(집결 성공 시 상승).
6. **사운드 확장** — BGM(테마별 루프), 보스 전용 BGM, 설치 배너·업데이트 안내 UI.
7. **가로 UI 다듬기** — 영주성/용병소의 남는 우측 공간에 의뢰 상세·랭크 혜택 패널, 시설 카드 아트.
8. **밸런스 로그** — 조종 난이도별 클리어 시간 비교, 100명 대군 밀도 조절.

## 11. 배포 절차

```bash
cd /workspace/work-mercenary   # = 이 작업 폴더
# index.html·sw.js·manifest의 ?v=·VER를 함께 올린 뒤
git add -A && git commit -m "v6: ..." && git push origin main
gh api repos/hojin8811-dev/little-mercenary-survival/pages --jq '.html_url,.status'
```

- Pages는 `main` 루트에서 자동 빌드. 라이브 확인은 `?v=` 쿼리로 캐시를 피한다.
- `sw.js` 프리캐시 목록을 바꾸면 `VER`(`lms-v6`)을 올린다. Network-First이므로 HTML·JS 갱신은 `VER`을 안 올려도 네트워크 우선으로 반영된다.

## 12. 주의

- 일러스트는 전부 이 프로젝트에서 새로 생성한 오리지널이다. 새 몬스터·보스·컷인도 같은 화풍(굵은 외곽선 SD)으로 생성해 넣는다.
- **가로 전용**이다. 새 화면을 추가하면 844×390에서 잘리지 않는지, `scrollWidth <= 844`인지, 주요 버튼이 390px 안에 있는지 확인한다. 세로 대응은 회전 안내만.
- **유닛은 전부 `assets/portraits/*.png`를 쓴다.** 도형으로 병사를 새로 그리지 말 것(v5에서 `chibiBody` 계열 삭제).
- **스프라이트 캐시** — `img()`가 로드되면 `buildSprite()`가 160px 높이 캔버스를 만든다. 새 초상 경로는 `preloadArt()`에 넣는다.
- **Canvas path 주의**: `roundRect`/`arc`는 `beginPath()` 없이 쓰면 이전 경로에 이어 붙는다. 도형마다 `beginPath()`.
- 적이 화면 밖에서 멈춰 교착되지 않도록 인내심(7초) 로직이 있다.
- **`updateHud()`는 매 프레임 DOM을 쓰지 않는다.** 값 캐시를 유지할 것(성능).
- **`QUALITY` 저부하 모드**는 150 초과에서 그림자·링만 생략한다. 유닛 자체를 숨기지 말 것.
- **뒤로가기 가드**를 건드릴 때는 `GS.Guard.info()`로 `armed`가 항상 `true`인지 확인. popstate 처리 뒤 `arm()` 누락은 곧 페이지 이탈 버그.
- **Service Worker**는 Network-First 유지.
- 앱 아이콘은 `assets/icons/icon-1024.png` 원본에서 리사이즈한다(텍스트·테두리 금지, 강고마 얼굴·검·붉은 스카프). maskable은 안전영역 82%.
- `preview/v6/` 캡처는 `844×390 DPR2`(1688×780)로 다시 찍는다. manifest 스크린샷 경로와 크기를 함께 맞출 것.
