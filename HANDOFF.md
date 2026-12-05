# 인수인계 — 《꼬마용병생존기》 (`little-mercenary-survival`)

> 기준 **v5 · 2026-12-05 · 라이브 `?v=5`**
> 저장소 `https://github.com/hojin8811-dev/little-mercenary-survival` · 브랜치 `main` = GitHub Pages 루트
> 라이브 `https://hojin8811-dev.github.io/little-mercenary-survival/?v=5`
> 상세 소개는 `README.md`, 화면 캡처는 `preview/v1/`(v1) · `preview/v2/`(v2) · `preview/v3/`(v3) · `preview/v4/`(v4) · `preview/v4b/`(v4b 토스트·확인창) · `preview/v5/`(v5 넓은 전장·집결·보스).

---

## 1. 현재 상태 (실제로 확인한 값)

- **버전 v5** — 성벽 제거·전장 확장·유닛 축소 + **병사·몬스터를 영웅과 같은 `assets/portraits` SD 일러스트로 통일**하고 이동/공격 모션을 강화한 업데이트. 게임 내용·저장 구조는 v4b와 동일(세이브 그대로).
- **index.html 로드**: `css/style.css?v=5`, `js/data.js?v=5`, `js/game.js?v=5`, `js/ui.js?v=5`, `js/battle.js?v=5`, `js/main.js?v=5`. `<head>`에 `manifest.webmanifest?v=5`, 192/512 아이콘, `apple-touch-icon(180)`, `mobile-web-app-capable`, `apple-mobile-web-app-*`, `theme-color #151a2b`.
- **PWA**: `manifest.webmanifest`(standalone·portrait·start_url `./?v=5`·192/512 any+maskable·스크린샷 2장 = `preview/v5/v5_wide_battle.png`·`v5_rally_combat.png`) + `sw.js`(**Network-First**, 프리캐시 `lms-v5`, 오프라인 시 캐시 폴백).
- **세이브 키**: `little-mercenary-survival-save` (버전 `v:2` — v5에서 저장 구조 변경 없음). v1~v4b 세이브 그대로 이어진다.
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

### 1-3. v4b 로컬 검증 (2026-12-05, 390×844 DPR2, Python Playwright)

- **PWA**: `manifest.webmanifest?v=4b` 200 · JSON 파싱 정상(name/short_name `꼬마용병생존기`, `display standalone`, `orientation portrait`, `start_url ./?v=4b`, theme/bg `#151a2b`, icons 192·512 any + 192·512 maskable + 180). 아이콘 4종 모두 200(`fetch` + `Image.naturalWidth` 192/512/180 실측). `style.css?v=4b` 200.
- **Service Worker**: 등록 스코프 `http://…/` · `activated` · `controller true`. **오프라인 전환 후 새로고침 → 타이틀 화면 부팅 성공**(캐시 폴백). Network-First라 `?v=` 새 파일도 항상 네트워크 우선.
- **뒤로가기 가드**(`GS.Guard.info()`로 상태 확인, `history.back()` 실제 호출):
  - 서브 화면(영주성) → **거점 복귀**, 가드 재장전(`armed:true`).
  - 전투 준비 오버레이 → **오버레이만 닫힘**, `scr-stages` 유지.
  - 전투 중 → `paused:true` + 확인창 “전투 중입니다. 거점으로 돌아갈까요?” · `계속 싸운다` → 재개(`paused:false`), `거점으로` → `scr-town`·`Battle.state()` null.
  - 거점 첫 뒤로가기 → URL 그대로 · 토스트 “한 번 더 누르면 종료됩니다”(2초) · 가드 재장전. 2.3초 뒤 다시 누르면 또 첫 번째로 취급(이탈 안 됨).
  - 2초 안에 두 번 → “용병단을 떠날까요?” 확인창(armed 유지). `계속 하기` → 닫힘.
  - `나가기` → 직전 페이지로 실제 이탈 확인(테스트에서 `live_topdown.png`로 이동), 앞 페이지가 없으면 안내 토스트.
  - 전투 종료(`over`) 상태에서 뒤로가기 → 결과창 걷우고 거점 복귀. UI ◀ 버튼도 정상.
- 콘솔 에러 0 · pageerror 0 · 4xx 0 · 가로 넘침 0(`scrollWidth 390`).
- 캡처: `preview/v4b/v4b_back_toast.png`, `v4b_battle_back_confirm.png`, `v4b_exit_confirm.png`, `v4b_exit_left.png`, 아이콘 시트 `preview/v4b_app_icon.png`, 결과 JSON `/workspace/tmp/v4b-qa/result.json`·`result2.json`.
- **라이브(v4b) 검증 — 2026-12-05, 커밋 `73db5e9`, Pages `built`**: `?v=4b` 200 · `manifest.webmanifest` 200 (`application/manifest+json`) · 아이콘 192/512/apple-touch 200 · `sw.js` 200 · `js/main.js?v=4b` 200 · `style.css?v=4b` 200. 실서버에서 SW `activated`·`controller true`, 거점 뒤로가기 → 토스트 “한 번 더 누르면 종료됩니다”, 2초 안 재뒤로 → “용병단을 떠날까요?” 확인창. 콘솔 에러 0 · 가로 넘침 0. 캡처 `preview/v4b/live/live_back_toast.png`·`live_exit_confirm.png`.

### 1-4. v5 로컬 검증 (2026-12-05, 390×844 DPR2, Python Playwright)

- **성벽 제거 확인** — `field()` = `{x0:13, y0:8, x1:384, y1:676}`(캔버스 390×683). 소스에 `paintGate` 없음, 배경에는 `paintAllyLine()`(삭선+깃발 4기)만. 왼쪽 58px 벽·망루·성문·말뚝 전부 사라짐.
- **유닛 축소 확인** — `heroHpx` 코어 39 / 용병 33, 병사 23, 적 22(늑대 24), 보스 53(화룡 56). `_rig` 실측 `heroSizes [39, 33]`.
- **병사·몬스터 일러스트 통일 확인** — `GS.Battle._rig.chibi === undefined`(chibiBody/chibiWolf/miniFrames 삭제). `miniPath()`가 `assets/portraits/{infantry,spear,crossbow,shield,priest,mage,cavalry}.png`를 반환. **초상 스프라이트 캐시 23개 로드·생성 완료**(160px 높이 오프스크린 캔버스).
- **10부대 100명** — `minisPerSquad [10]`, 아군 병사 100명. 적 150~156명(25부대) 스트레스에서도 **FPS 60**(측정 3회 모두 60: 대기/집결/스트레스).
- **지휘관 조종** — 탭 (201,356)→(246,421), 조이스틱 드래그 → (281,433). 자동 베기·집결(지속 5.4초 남음, 쿨 13.4초) 정상.
- **화살** — 일제 사격 시 `B.shots` 34발(화살비 30 + 일반 4).
- **컷인** — `#cutin` 표시, `sk1_goma.webp` naturalWidth 1000.
- **보스** — `_testBoss` 즉시 등장, 보스 바 표시(고블린 두목/늑대 왕).
- **뒤로가기 가드** — 서브 화면 → 거점 복귀(`armed:true`), 전투 중 → “⚔️ 전투 중” 확인창(`paused:true`, `armed:true`).
- **PWA** — `manifest.webmanifest?v=5` 200(시작 URL `./?v=5`, 스크린샷 `preview/v5/*`), SW `activated`·`controller true`, 아이콘 192 200.
- **에러·넘침** — 콘솔 0 · pageerror 0 · 4xx 0 · `scrollWidth 390 === innerWidth 390`.
- 캡처: `preview/v5/v5_wide_battle.png`, `v5_rally_combat.png`, `v5_boss_battle.png`. 결과 JSON `/workspace/tmp/v5/final_local.json`.

### 1-5. v5 라이브 검증 — 2026-12-05, 커밋 `36d6be6`, Pages `built`

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=5` 200 · `js/battle.js?v=5` 200(내용에 `drawMiniSprite` 5회, `chibiBody`는 주석 1회) · `style.css` · `manifest.webmanifest` · `sw.js` 모두 200.
- 실서버 흐름: 새 게임 → 프롤로그 → 거점 → 모험 → 전투 준비 → 출전 → 10부대 100명 렌더 → 탭 이동 (206,356)→(225,450) → 적 증원 + 집결 → 일제 사격 34발 → 일섬 컷인(naturalWidth 1000) → 고블린 두목 보스 바 → 전투 중 뒤로가기 “⚔️ 전투 중” 확인창(`armed:true`).
- 실서버 FPS 60(대군·전투 중), 콘솔 0 · pageerror 0 · 4xx 0 · 가로 넘침 0.
- 캡처 `preview/v5/live/`: `live_wide.png`, `live_rally.png`, `live_arrows.png`, `live_cutin.png`, `live_boss.png`, `live_back_confirm.png`.

## 1-6. 최근 변경 내역

| 커밋 | 날짜 | 내용 |
| --- | --- | --- |
| (v5) | 12-05 | **v5 넓은 전장·SD 통일** — 성벽/성문/망루 제거(얇은 마지노선+깃발만), 전장 58~322px → 13~371px, 영웅 39/33px·병사 22~24px·보스 53~56px, **`chibiBody`/`chibiWolf` 폐기 → portraits 오프스크린 캐시 drawImage**, 달리기 바운스/틸트/먼지·공격 런지/무기 궤적, 영웅을 부대 맨 위에 그리기 |
| (v4b) | 12-05 | **v4b 홈 화면 앱 아이콘·PWA** — 강고마 앱 아이콘 1024/512/192/180 + maskable, `manifest.webmanifest`, Network-First `sw.js`, 메타 태그, **뒤로가기 가드**(오버레이 닫기→서브 화면 복귀→전투 확인→두 번 눌러 종료) |
| (v4) | 12-05 | **v4 탑뷰 전장 대개편** — 탑다운 전장(성문·3갈래 길·테마 5종·나무/바위/웅덩이/깃발), 지휘관 직접 조종(조이스틱·탭·WASD) + 집결, 활 당김·화살 궤적·화살비, 스킬 컷인 전용 일러스트 3장 + 배너 |
| `d70d197` | 12-01 | v3 문서·라이브 병영 캡처 갱신 |
| `36c55f4` **v2** | 12-01 | v2 전장 풀 모션(파츠 리그), 병사 100명, 전장 4테마 |
| `c1d4902` **v1.1** | 11-30 | 전장 오브제·진형 y레인·카이팅·인내심 |
| `8410ac1` **v1** | 11-30 | 최초 구현 |

## 2. 파일 지도

| 파일 | 크기 | 역할 |
| --- | --- | --- |
| `index.html` | ~16KB | 화면 10개, 상단 바, 오버레이, **v4 컷인 배너**, **집결 버튼**, **v4b PWA 메타** |
| `css/style.css` | ~38KB | 전체 스타일 + v3(병영·진형·야영·각인) + **v4 컷인 배너·집결 버튼** |
| `manifest.webmanifest` | 2KB | **v4b 신규** PWA 매니페스트 — standalone·portrait·192/512 any+maskable·스크린샷 |
| `sw.js` | 2KB | Service Worker — Network-First + 앱 껍데기 프리캐시(`lms-v5`) |
| `assets/icons/icon-1024.png` | 1.1MB | **v4b 신규** 원본 앱 아이콘(1024×1024) |
| `assets/icons/icon-512.png` · `icon-192.png` | 341/56KB | **v4b 신규** any 아이콘 |
| `assets/icons/icon-512-maskable.png` · `icon-192-maskable.png` | 242/39KB | **v4b 신규** maskable(82% 안전영역) 아이콘 |
| `assets/icons/apple-touch-icon.png` | 50KB | **v4b 신규** iOS 홈 화면 180×180 |
| `js/data.js` | ~23KB | 코어 3인방·병과 7·적 10·스테이지 20·장비·상점·의뢰·랭크·프롤로그·스킬 + 진형 3·보급식 3·보스 파츠 4·야영 3·암상인 4 |
| `js/game.js` | ~28KB | 상태/세이브(`v:2`)·스탯·고용/편성/훈련·병영·진형·보급식·야영·각인 API |
| `js/ui.js` | ~38KB | 화면 렌더, 카드, 오버레이, 전투 준비, 병영, 야영/암상인, 대장간 각인 탭 |
| `js/battle.js` | ~117KB | **v5 Canvas 엔진** — 탑뷰 배경 `paintScene`(성벽 없는 들판+언덕), 지휘관 조종/집결, 2D 추격·분리, 화살·화살비, 컷인, **초상 스프라이트 캐시 유닛 렌더**(영웅·병사·몬스터·보스 공통) |
| `js/main.js` | ~20KB | 부팅, 프롤로그, `data-act` 위임, **집결 버튼 바인딩**, **v4b 뒤로가기 가드(`GS.Guard`)·SW 등록** |
| `assets/portraits/*.png` | 20장 | 오리지널 SD 캐릭터(320px 높이) — **영웅·병사·몬스터·보스 전부 이 그림을 쓴다** |
| `assets/cutins/sk1_goma.webp` | 162KB | **v4 신규** 강고마 일섬 컷인 (1000×667) |
| `assets/cutins/sk2_auden.webp` | 152KB | **v4 신규** 어든 전군 돌격 컷인 |
| `assets/cutins/sk3_sophie.webp` | 134KB | **v4 신규** 소피 일제 사격 컷인 |
| `assets/intro/cut1~4.jpg` | 4장 | 1200px 웹툰 컷 |
| `assets/title.jpg` | 1장 | 타이틀 키 아트 |

## 3. v5 전장 렌더 구조 (다음 작업자가 꼭 알아야 할 것)

- **좌표계** — `field()` = `{x0:13, y0:8, x1:W-6, y1:H-7}`. **성벽은 없다** — 화면 전체가 들판이고 왼쪽 끝 13px만 여백이다. 모든 유닛은 `clampField`/`separate()`로 이 안에 묶인다. 이동·사거리·분리 모두 `dist()` 2D.
- **길** — `ROUTES`(정규화 3갈래) → `routePts()/routeAt()`가 픽셀 좌표로 변환. 배경도 같은 `ROUTES`로 그린다. 적은 `e.wp`가 가리키는 웨이포인트를 따라 진군하고, 아군이 150px 안에 들어오면 추격으로 전환.
- **배경** — `paintScene(g, theme)`이 `bgCanvas`에 1회 캐시. 위에서 아래 순서: 바닥 그라데이션 → 얼룩 → 흙길 3갈래(그림자/외곽/본길/중심/바퀴자국) → 자갈 → 웅덩이 → 풀·꽃 → 바위·통나무·버섯·수정·용암 균열 → **완만한 언덕(`hillTop`)** → 나무(캐노피+그림자, y정렬) → 관목 → **아군 마지노선(`paintAllyLine`: 눌린 흙+흰 삭선+깃발 4기, 성벽 아님)** → 채광·비네트. 테마: `meadow(1~5) forest(6~10) night(11~14) rock(15~18) volcano(19~20`, 현상수배는 meadow/forest).
- **유닛 그리기 (v5 공통)** — 모든 유닛이 `artUnit(path, x, y, hpx, flip, o)` 하나로 그려진다. `img(path)`가 이미지 로드 시 `buildSprite()`로 **160px 높이 오프스크린 캔버스(`s.cv`)를 1회 생성**하고, 매 프레임은 그 캔버스를 `drawImage`로 축소해 그린다(원본 320px PNG를 매 프레임 축소하지 않는다). 그림자·바운스(`bob`)·틸트(`tilt`)·회전(`rot`)·깨짐(`death`)·피격 실루엣(`flash`)·투명도(`alpha`)는 `o`로 넘긴다.
- **병사·몬스터 (v5)** — `drawMiniSprite(cls, wolf, m, u, t, x, y, hpx, flip)`가 `portraitOf(cls)`(= `GS.CLASSES[cls].img` 또는 `GS.ENEMIES[cls].img`)를 골라 `artUnit`으로 그린다. **`chibiBody`/`chibiWolf`/`miniFrames`/`MC` 프레임 캐시는 v5에서 완전히 삭제**했다(도형·도트 금지). 이동 중에는 `m.walkPh + u.walk`로 바운스·틸트, 공격 중에는 `m.swing`(0~1)의 `sin` 곡선으로 **런지 + 반동 틸트 + `miniTrail()` 무기 궤적**(검/몬둥이 베기 호, 창 찌르기, 활 놓는 섬광, 늑대 이빨). 아군 병사는 `miniRing()`으로 발밑에 얇은 팀 링(코어 부대=금색, 일반=푸른색)을 긋는다. 이름·체력바는 없다(부대 대표 체력바만).
- **그리는 순서** — 부대 단위로 y정렬하고, 부대 안에서는 **병사들을 뒤→앞으로 먼저 그린 뒤 지휘관(영웅)을 맨 위에** 그린다. 무리에 영웅이 묻히지 않게 하려는 v5 규칙이다.
- **크기** — `heroHpx(u)` = 코어 **39** / 용병 **33** × `bossScale`. 병사 **23**(적 22, 늑대 24), 일반 몬스터 지휘관 24(늑대 27), 보스 **53**(화룡 56). `depthScale(y)`가 0.94~1.06을 곱한다.
- **방향** — 유닛은 `face(-1/1)`만 쓴다(좌우 반전). 병사 대열 `FORM10` 오프셋도 `face`로 미러. 위/아래 이동은 바운스와 발밑 그림자로 표현.
- **지휘관** — `B.goma.player = true`. `commanderTick()`이 입력(조이스틱 `B.joy.dx/dy`, 키 `B.keys`, 탭 목표 `B.cmd.tx/ty`, 자동 AI)을 합쳐 이동, 52px 내 적을 0.58/aspd초마다 자동 베기(최대 2명).
- **집결** — `B.rally = {t, cd}` (지속 7초/쿨 15초). `rally.t>0`이면 아군은 자기 방어선을 버리고 지휘관 뒤 슬롯으로 붙고, 사거리 내 적과 교전.
- **방어 모드** — 아군은 `homeX-16~+90` 대열선을 지키고, 자기 레인(`|e.y-homeY|<150`) 근처 적만 상대한다(10부대가 한 점에 뭉치지 않게).
- **화살** — `launchArrow()`가 `B.shots`에 넣는다. `updateShots()`가 포물선 위치·꼬리(`trail` 8점)를 갱신하고 `drawShot()`이 땅 그림자 + 빛 꼬리 + 화살대/촉/깃털을 그린다. 적중 시 `hitSpark` + `stuck`(박힌 화살). `arrowRain(n)`은 하늘(y-320)에서 내려오는 `type:'rain'` 30발.
- **컷인** — `showCutin(path, title, sub, {tag, kind})` → `#cutin.cin-{blue|gold|green}` + `.cutin-banner` 애니메이션 1.15초. 이미지는 `assets/cutins/*.webp` (1000×667, `object-fit:cover`).
- **검증 훅** — `GS.Battle._rig`(`mini`·`miniPath`·`sprite`·`sprites()`·`art`·`gear`·`state`·`field`·`routes`), `GS.Battle._testSpawn(n, yPct)`(적 즉시 추가), `GS.Battle._testBoss(type)`(보스 즉시 등장) — 모두 QA 전용.

### 3-1. v4b 히스토리 가드 · PWA

- **가드 위치** — `js/main.js`의 `GS.Guard`(IIFE). 부팅 직후 `Guard.init()`이 `history.pushState({lmGuard:1}, '', location.href)`로 **히스토리 한 칸을 미리 쌓아 두고** `popstate`를 잡는다. 일반적인 인앱 이동은 `UI.show`만 쓰므로 히스토리를 건드리지 않는다.
- **popstate 처리 순서** — ① 전투 화면: 끝난 전투면 결과창 걷고 거점, 오버레이(일시정지/후퇴)면 닫고 재개, 아니면 `Battle.pause(true)` + “전투 중입니다. 거점으로 돌아갈까요?” 확인 ② 열려 있는 오버레이 → 닫기 ③ 프롤로그 → 타이틀 ④ 서브 화면 → `UI.back()` ⑤ 타이틀/거점 → 첫 번째는 토스트 “한 번 더 누르면 종료됩니다”(2초), 2초 안의 두 번째는 “용병단을 떠날까요?” 확인 → `나가기`에서 `history.back()` 되감기.
- **중요** — 처리 후에는 **항상 `arm()`으로 다시 pushState**해야 한다(안 하면 다음 뒤로가기가 페이지를 이탈시킨다). 서브 화면/오버레이를 처리할 때는 **2초 종료 타이머(`lastBack`)를 리셋**해, 시설을 나오는 길에 두 번 눌러 종료창이 뜨지 않게 했다.
- **나가기** — `leaving=true`이면 popstate마다 `history.back()`을 이어서 불러(최대 4회) 같은 문서 히스토리까지 끝까지 되감는다. standalone이면 `window.close()`도 시도하고, 그래도 페이지가 남아 있으면 모드별 안내 토스트.
- **PWA** — `sw.js`는 Network-First: `fetch` 성공분만 `lms-v5` 캐시에 넣고, 실패 시 `caches.match(ignoreSearch:true)` → 내비게이션이면 캐시된 `index.html`. **절대 Cache-First로 바꾸지 말 것**(`?v=` 갱신이 막힌다). `UI.overlay()`는 토스트를 숨겨 모달을 가리지 않는다. `UI.toast(msg, ms)`로 노출 시간 조절.

## 4. 시스템 수치 (v3 그대로)

- **병영** — 점호: 훈련도 +25(최대 100), 비용 60+45×오늘 횟수, 하루 3회. 삽질: 130+클리어×12+랭크×40 골드, 하루 3회.
- **보급식** — 짬밥(공+20%) / 전투식량(방+25%·보호막12%) / 특식(공+15%·방+15%·보호막20%).
- **진형** — 철벽(방어+15%·후열 피해-25%) / 학익(공속+18%·치명+12%) / 송곳(이동+30%·선봉 공격+35%).
- **야영(5·10·15·20 첫 클리어)** — 팔씨름 / 소피 요리 / 암상인.
- **보스 파츠·각인** — 5 고블린 왕의 뿔 / 10 늑대 왕의 송곳니 / 15 골렘 마석 코어 / 20 화룡의 이빨.
- **코어** — 강고마 540/36/사거리30, 어든 1080/17/방34, 소피 380/30/사거리168. 레벨업 EXP `50+(lvl-1)*40`. 적 HP ×(1+0.155(n-1)).
- **v4 조종 수치** — 지휘관 이동 104px/s(돌격 버프 시 ×1.22), 자동 베기 0.58/aspd초·사거리 52px, 집결 지속 7초·쿨 15초, 방어 대열선 `homeX-16~+90`, 적 추격 반경 150px, 아군 교전 반경 205px·레인 ±150px.
- **v5 크기·간격** — 유닛 높이: 코어 영웅 39px / 용병 33px / 병사 23px(적 22px) / 보스 53px(화룡 56px). 병사 대열 `FORM10` = 3열(x -12·-30·-47), y ±25·±27·±14 (부대 폭 약 50px). 부대 간 분리 반경 아군 34 / 적 26 / 교차 26. 진형 X는 `X(0.155~0.46)`, 지휘관 최소 x는 `field.x0+58`(병사 대열이 화면 밖으로 나가지 않게).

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

## 7. v6에서 이어갈 것 (우선순위 제안)

1. **조종 손맛 확장** — 강고마 전용 회피/구르기, 대시 쿨, 강공격(길게 누르기), 자동 조준 보조.
2. **집결 응용** — 부대별 개별 집결(1~10부대), 진형 유지한 채 전진, 집결 중 공격력 버프.
3. **21~50 스테이지** — 언데드 지하묘지·바위산, 속성 상성, 신규 몬스터.
4. **컷인 확장** — 마석 각인 발동·보스 등장·레벨업 컷인. 컷인 중 카메라 줌/히트스톱.
5. **동료 스카우트/사기** — 주점 코어 대사 이벤트, 사기 게이지(집결 성공 시 상승).
6. **사운드**(BGM·활시위·타격음) — PWA·오프라인 껍데기는 v4b에서 완료. 설치 배너·업데이트 안내 UI는 다음 후보.
7. **밸런스 로그** — 조종 난이도별 클리어 시간 비교.

## 8. 배포 절차

```bash
cd /workspace/little-mercenary-survival   # = 이 작업 폴더(work-mercenary)
# index.html의 ?v= 값을 올린 뒤 (sw.js의 VER·SHELL 쿼리도 함께)
git add -A && git commit -m "v4b: ..." && git push origin main
gh api repos/hojin8811-dev/little-mercenary-survival/pages --jq '.html_url,.status'
```

- Pages는 `main` 루트에서 자동 빌드. 라이브 확인은 `?v=` 쿼리로 캐시를 피한다.
- `sw.js`나 프리캐시 목록을 바꿀 때는 `VER`(`lms-v4b`)을 올린다. Network-First이므로 HTML·JS 갱신은 `VER`을 안 올려도 네트워크 우선으로 반영된다.

## 9. 주의

- 일러스트는 전부 이 프로젝트에서 새로 생성한 오리지널이다. 새 몬스터·보스·컷인도 같은 화풍(굵은 외곽선 SD)으로 생성해 넣는다.
- 유닛 PNG 크기는 `heroHpx()`(코어 39 / 용병 33), 병사 23px·보스 53px. 병사는 부대당 **정확히 10명**.
- **유닛은 전부 `assets/portraits/*.png`를 쓴다.** 도형(`Path`)으로 병사를 새로 그리지 말 것 — v5에서 `chibiBody` 계열을 지웠고, 그 화풍이 영웅과 섞이면 사용자가 바로 지적했다(실제 v4 피드백).
- `hpBar`는 얇은 바(3px) + 보호막 라인. 초상 배지 없음.
- **성벽은 v5에서 제거됐다.** 배경 캐시에는 `paintAllyLine()`(얇은 마지노선+깃발 4기)만 있다. 경계를 다시 그리려면 `field()`의 `x0`와 함께 손봐야 한다.
- **스프라이트 캐시** — `img()`가 로드되면 `buildSprite()`가 160px 높이 캔버스를 만든다. `artUnit()`은 항상 이 캐시를 쓴다(원본 대형 PNG를 매 프레임 축소하지 않는다). 새 초상 경로를 추가하면 `preloadArt()`에 넣어야 첫 프레임 낌이 없다.
- **Canvas path 주의**: `roundRect`/`arc`는 `beginPath()` 없이 쓰면 이전 경로에 이어 붙어 엉뚱한 도형이 채워진다(v4에서 성문 등불이 회색 원으로 덮였던 원인). 도형마다 `beginPath()`를 명시할 것.
- 적이 화면 밖에서 멈춰 교착되지 않도록 인내심(7초) 로직이 있다.
- 새 진형을 추가하면 `GS.FORMATIONS` + `formationSlots()` 분기 + 진형 카드 CSS를 함께 손본다.
- **뒤로가기 가드**를 건드릴 때는 `GS.Guard.info()`로 `armed`가 항상 `true`인지 확인한다. popstate 처리 뒤 `arm()` 누락은 곧바로 페이지 이탈 버그가 된다.
- **Service Worker**는 Network-First를 유지한다. 캐시 우선으로 바꾸면 `?v=` 업데이트가 사용자 기기에 눌러쏟아진다. 새 파일을 프리캐시에 넣으면 `VER`을 올린다.
- 앱 아이콘은 `assets/icons/icon-1024.png` 원본에서 리사이즈한다(텍스트·테두리 금지, 강고마 얼굴·검·붉은 스카프). maskable은 안전영역 82%.
