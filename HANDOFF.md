# 인수인계 — 《꼬마용병생존기》 (`little-mercenary-survival`)

> 기준 **v11 · 2026-12-06 · 라이브 `?v=11`** (대규모 군단전 — 넓은 전장·추적 카메라·방진·전선 충돌)
> 저장소 `https://github.com/hojin8811-dev/little-mercenary-survival` · 브랜치 `main` = GitHub Pages 루트
> 라이브 `https://hojin8811-dev.github.io/little-mercenary-survival/?v=11`
> 상세 소개는 `README.md`, 화면 캡처는 `preview/v1/`~`preview/v10/`, **v11 캡처는 `preview/v11/`**
> 액션 프레임 파이프라인은 `tools/anim/`(README·spec·gen·build_frames).

---

## 0. v11 핵심 (먼저 읽기)

- **전장이 화면 폭의 2.4배**(`WORLD_K = 2.4`, 844×390에서 2,025×390 월드)로 넓어졌다. 모든 좌표·이동·사거리는 **월드 좌표**이고, 그리기만 카메라 변환을 건다.
  - `WORLD{w,h,pad}` · `CAM{x,y,z,tz,hold}` · `Z_MIN 0.6 / Z_DEF 1.0 / Z_MAX 1.5`.
  - `toWorld/canvasXY/localXY`(입력) · `toScreen`(조이스틱) · `inView(x,y,m)`(컬링).
  - 카메라: `camTick()`이 지휘관(기본·근접) 또는 아군·적군 무리의 중간(조망)을 `1-exp(-dt*k)`로 부드럽게 따라간다. `CAM.hold` 동안은 고정(미니맵 탭·보스 등장 연출).
  - 줌: `Battle.zoomIn()/zoomOut()/setZoom(z)` — 우측 상단 `.bt-zoom` 버튼 2개, **두 손가락 핀치**, 마우스 휠, `+`/`-`/`q`/`e` 키.
  - `WORLD.pad`(844에서 130px)만큼 필드 위/아래를 더 그려 **최대 줌아웃에서도 검은 띠가 없다**. 배경 캔버스는 `WORLD.w × (H+2pad)`(DPR ≤ 1.5).
- **전선 미니맵**(`drawMinimap`, 캔버스 상단 42~59px): 점유 바 + 적(위)/아군(아래) 부대 점 + 교전 지점 금선 + 보이는 구간 사각형. **누르면 그 지점으로 카메라 이동**(`jumpCameraFromMinimap`).
- **군단 방진**: `FORM12`(3열×4행 = 부대당 12명) · 부대장 뒤에 블록으로 서고 **부대 군기**(`drawSquadFlag`)를 든다. `contactTick()`이 0.18초마다 주변 아군/적군 수를 세어 `press`(밀고 당김)·`engT`(교전)·`foe`(맞붙은 상대)를 정하고, `miniOffsets()`가 앞줄을 밀어 넣고 병사마다 다른 위상으로 흔든다. `drawFrontDust()`가 전선에 흙먼지·불꽃을 그린다.
- **유닛 크기**: 코어 34 / 용병 32 / 보스 54(화룡 58) / 병사 19 / 몬스터 18~20 (×`SC()`). 영웅 이름표·HP바는 그대로, **데미지 숫자는 `1/CAM.z` 역스케일**로 줌과 무관하게 화면 크기 유지.
- **규모**: 웨이브당 적 부대 6~16(보스 웨이브는 보스 + 호위 5), 아군 부대당 12명. 첫 웨이브는 전장 오른쪽 1/3(`startT 0.42`)에서, 다음 웨이브부터 전장 끝에서 **행군 속도 ×1.9**로 다가온다.
- **성능**: 화면 밖 유닛 컬링(`inView`) + 기존 `preSprite` 캐시 → 일반·최대 웨이브(적 26부대) **60 FPS**, 적 50부대 57~61 / 극한 139부대(약 1,000 스프라이트) 30~51.

### 0-b. v10 핵심 (이어지는 기반)

- **정지 그림 1장 → 상태별 액션 프레임**으로 바뀌었다. 유닛은 `idle / run1 / run2 / atk / hit` 5프레임을 상태에 따라 바꿔 그린다.
  - 대상: 코어 3(강고마·어든·소피) + 병과 7 + 몬스터 6 + 보스 4 = **20종 × 5포즈 = 100장** (`assets/anim/*.webp`, 3.9MB).
  - `js/battle.js` 의 **`ANIM` 표**가 `{ sh, f:{ pose:{h, ax} } }` 를 들고 있고, `artUnit(path, x, y, hpx, flip, {pose})` 가 경로·높이·앵커를 바꾼다.
  - `poseOf(u, atk, walk, dead)` — **공격 > 피격 > 이동 > 대기** 순으로 프레임 선택(이동은 `sin(walk*1.6)` 으로 run1/run2 교대).
  - 프레임이 아직 로드되지 않았으면 **초상화로 자동 폴백**(첫 프레임 깜박임 없음).
- **타격감**: 무기별 궤적(`slash`/`wave`), 충격파(`shock`), 창 섬광(`line`+`muzzle`), 방패 충격파, 마법 시전 링(`castRing`), 이동 먼지, 피격 흰 실루엣+넉백+스파크, 크리티컬 히트스톱 유지.
- **성능**: `preSprite` 1:1 프리스케일 캐시 유지(상한 2600) · 일반 60 FPS · 대군전 30~32 FPS(v8 31~35와 동급).
- **주의**: 프레임 파일은 **타이트 크롭 + 발 접점 앵커**다. `ANIM` 의 `h`/`ax` 를 손으로 고치지 말고 `tools/anim/build_frames.py` 로 다시 뽑아 표를 갱신한다.

---

## 1. 현재 상태 (실제로 확인한 값)

- **버전 v11** — **대규모 군단전·방진·카메라 대개편**(12-06). 사용자가 《미니삼국지: 실시간 천하통일》 영상과 함께 **“이렇게 더 자연스런 움직임.. 대규모 전쟁을 원해”**라고 지시 → ① 전장 폭 2.4배 + **부드러운 추적 카메라·줌(버튼·핀치·휠)** ② **전선 미니맵/점유 바**(탭하면 카메라 이동) ③ 부대 **사각 방진(3×4=12명)·군기·전선 충돌(밀고 당김·흙먼지·불꽃)** ④ 유닛 축소(병사 19·영웅 32/34·보스 54)와 부대 수 확대 ⑤ 병사별 위상·속도 차이, 부대 가속/감속 ⑥ 화면 밖 컬링으로 60 FPS 유지. 게임 규칙·세이브 구조·UI 레이아웃은 v10과 동일(`v:2`).
- **버전 v10** — **전투 액션·모션 대개편**(12-06). 사용자가 “아직도 전투씬이 그냥 그림들이 싸우는거 같음”이라고 제보 → ① 20종 전 유닛에 **달리기·공격·피격 액션 프레임**(`assets/anim`, 100장) ② 상태별 프레임 전환 ③ 무기별 궤적·충격파·마법진·시전 링·피격 리액션 강화. 게임 규칙·세이브 구조·UI 레이아웃은 v9와 동일(`v:2`).
- **버전 v9** — **모바일 실기 가로 최적화 + 주소창 없는 전체화면**(12-06). 사용자가 Android 인앱 브라우저(Custom Tab: 상단 주소창 + 시스템 바) 가로 스크린샷과 함께 "최적화", 이어서 **"주소창을 없애야지"**를 지시. → ① 거점을 **높이 밴드(flex) 레이아웃**으로 재구성해 **높이 260~390px 어느 구간에서도 명패·HUD·하단 패널 겹침 0** ② 낮은 화면에서도 `.tp-daily`(오늘의 할 일)를 한 줄로 유지 ③ 시작 버튼 제스처 안에서 `requestFullscreen({navigationUI:'hide'})` + `screen.orientation.lock('landscape')`, 거점·전투 HUD에 **전체화면 토글** ④ 주소창이 남는 브라우저에 **1회 닫기 가능한 전체화면 안내 팁** ⑤ 오버레이(준비·도움말·야영·암상인·배치·승패) 높이 압축으로 **스크롤 0**. 게임 내용·세이브 구조는 v8b와 동일(`v:2`).
- **index.html 로드**: `css/style.css?v=11`, `js/data.js?v=11`, `js/icons.js?v=11`, `js/game.js?v=11`, `js/sound.js?v=11`, `js/ui.js?v=11`, `js/battle.js?v=11`, `js/main.js?v=11`. `<head>`에 `manifest.webmanifest?v=11`, 192/512 아이콘, `apple-touch-icon(180)`, `mobile-web-app-capable`, `theme-color #0a0c12`. 타이틀 표기 `v11 · LANDSCAPE`.
- **PWA**: `manifest.webmanifest` — `orientation: "landscape"`, `start_url "./?v=11"`, `display standalone`(display_override에서 fullscreen 우선), 스크린샷 2장(`preview/v8/v8_battle.png`·`preview/v8/v8_town.png`, 1688×780) + `sw.js`(**Network-First**, 프리캐시 `lms-v11`, `icons.js`·`town_bg.webp` 포함). 액션 프레임(webp)은 프리캐시하지 않고 Network-First 런타임 캐시로 받는다.
- **전체화면(v9)**: `js/main.js`의 `FS` — 시작 버튼(`#btnNew`·`#btnContinue`·`#btnAdventure`·`#btnForceLandscape`) 클릭 제스처에서 `FS.boost()` → `requestFullscreen({navigationUI:'hide'})`, 성공 시 `screen.orientation.lock('landscape')`. `#btnTownFs`(거점 HUD)·`#btnBattleFs`(전투 HUD)로 언제든 토글. **지원하지 않는 브라우저(`document.fullscreenEnabled === false`)·설치된 앱(standalone)에서는 버튼을 숨기고** 자동 시도도 하지 않는다. 아이콘은 `expand`/`compress`(v9 신규), 켜짐 상태는 금장 배경.
- **가로 회전 안내**: `#rotateGate` — `#app` **밖(</body> 직전)** 의 `position:fixed` 레이어. CSS `@media (orientation: portrait)`에서만 `display:flex`. 844×390 가로에서는 `display:none`. 안에 **[가로 모드로 시작] 버튼**이 있다(v8b).
- **강제 가로 모드**(v8b): `body.force-landscape`일 때 `#app` = `position:fixed; width:100dvh; height:100dvw; transform-origin:0 0; transform: rotate(90deg) translateY(-100%)`. 레이아웃 크기는 그대로 844×390이라 게임 좌표계는 손대지 않고, **캔버스 터치 좌표만 `battle.js`의 `localXY()`가 역변환**한다. 실제 기기가 가로가 되면(`innerWidth > innerHeight`) 자동 해제되고, 세로로 돌아오면 사용자가 고른 적이 있을 때 다시 걸린다.
- **세이브 키**: `little-mercenary-survival-save` (버전 `v:2` — v8b에서 저장 구조 변경 없음). v1~v8 세이브 그대로 이어진다.
- **오류 수집**: `window.__ERRS` — 최종 QA에서 콘솔 에러 0, pageerror 0, 4xx 0.
- **검증 환경**: Playwright Chromium(`/workspace/.cache/pw-browsers/chromium-1255/chrome-linux64/chrome`), **`844×390`·`390×844`(세로 강제 가로), DPR 2**, 모바일 터치. (`PLAYWRIGHT_BROWSERS_PATH=/workspace/.cache/pw-browsers`, `LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu:/workspace/.cache/syslibs/lib/x86_64-linux-gnu`)

### 1-2a'''. 라이브(v11) 검증 — 2026-12-06, 커밋 `6e8f20e`, Pages `built`, `/workspace/tmp/v11qa/live.py`

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=11` → **200**. 타이틀 표기 `v11 · LANDSCAPE`, 스크립트 7종 전부 `?v=11`, SW **controller true**·캐시 **`lms-v11`**(다른 캐시 없음).
- **844×390 / 780×310**: 새 게임 → 프롤로그 건너뛰기 → 거점(문서 스크롤 = 뷰포트) → 전투 **아군 10부대 120명**(적 6부대 36병사). **FPS 61 / 60**(기본) · **60 조망(0.6)** · **61 근접(1.5)**.
- 액션 프레임 **100/100 로드**, 스킬 컷인 「검도 머리치기 일섬」 img 1000, 보스 바 「고블린 두목」 + `#btnAuto` **24px·글자 15px(1줄)** — 양 해상도 정상.
- 콘솔 에러 0 · pageerror 0 · 4xx 0 · requestfailed 0.
- 라이브 캡처 `preview/v11/live/`: `live_title_*` · `live_town_*` · `live_battle_*` · `live_far_*` · `live_close_*` · `live_cutin_*` · `live_boss_*`.

### 1-1f. v11 로컬 검증 (2026-12-06 14:2x~15:4x, 844×390 · 780×310 · 740×300 · 390×844 DPR2, `/workspace/tmp/v11qa/`)

**A. 넓은 전장·카메라·줌**
- 월드 `2,025×390`(844 기준, 폭 ×2.4), 카메라 줌 `0.6 / 1.0 / 1.5` — 기본 시점에서 전장의 42%가 보이고 조망에서 62%가 보인다(나머지는 미니맵이 담당).
- `#btnZoomOut` → `z 0.6`, `#btnZoomIn` ×2 → `z 1.5` **정상**. **두 손가락 핀치(CDP 실제 터치 2점)** `1.0 → 1.5` 동작.
- 지휘관 탭 이동: 화면 `(600,260)` 탭 → 지휘관 `(335.6,198.5) → (603.1,260.7)` (월드 좌표 일치). 미니맵 탭 → 카메라 `1594.7 → 1744.7`.
- 세로 390×844 **강제 가로**에서도 탭 `(195,480)` → `cmd (480,195)` → 지휘관 `324.3 → 486.7` (역회전 좌표 + 카메라 변환 정상).
- 배경: `WORLD.w × (H+2·pad)` 오프스크린 1회 캐시, DPR 1.5 상한. 최대 줌아웃(0.6)에서도 검은 띠 없음(테마 5종 확인).

**B. 방진·전선 충돌·규모**
- 아군 10부대 × **12명 = 120명**, 적 웨이브당 6~16부대(스테이지 9 = 10부대). 부대마다 **군기 1기**, 방진 3열×4행.
- 교전 실측: 전투 시작 **5.7초**에 접촉(첫 웨이브 `startT 0.42`), 6.5초에 `engT > 0.2` 부대 4~6개, `press 0.65~1.0` → 앞줄이 최대 5.6px 밀려 들어가고 흙먼지 띠·충돌 불꽃이 그려진다.
- 데미지 숫자·이름표·HP바는 줌과 무관한 화면 크기(숫자는 `1/CAM.z` 역스케일).

**C. 해상도·HUD**
- 844×390 / 780×310 / 740×300: `.bt-hud`·`.bh-left`·`.bh-right`·`.bt-actions`·`.bt-zoom`·`.joy-hint` **화면 밖 0**, 문서 스크롤 = 뷰포트.
- 보스전에서 `#btnAuto` 높이 **24px · 글자 15px(1줄)** — 두 줄 접힘 수정 확인.

**D. FPS**
- 일반 전투(10부대 120명 + 적 7~10부대): **60 / 61 FPS** (기본·줌인·줌아웃 모두).
- 대군전 단계별(아군 10부대 120명 고정, `q_stress.py`):
  - 적 **26부대(156병사)** — 실제 최대 웨이브 규모: **z1 60 / 조망 60 FPS**
  - 적 **50부대(300병사)**: **z1 57~61 / 조망 57~60 FPS**
  - 적 **139부대(834병사 · 화면 밖 포함 약 1,000 스프라이트)** — 실전에 없는 극한: **z1 30~51 / 조망 39~42 FPS**
  - v10 대군전(1,084 스프라이트 30~33)보다 전 구간 높다(컬링 + 작아진 유닛).
- 테마 5종(밤 12·바위 16·화산 19) 기본 60~61 · 조망 60~61.

**E. 흐름·회귀**
- 풀런(스테이지 9, 자동·2배속): 41.8초에 **승리**, 결과창 「승리! … +852 골드 +135 경험치」 정상. 전 구간 59~61 FPS.
- 보스 등장: 카메라가 보스 쪽으로 2.2초 이동(`cam 422 → 1604`) 후 지휘관 추적으로 복귀, 보스 바 「고블린 두목」.
- 스킬 컷인(일섬·일제 사격) `naturalWidth 1000`·제목 정상, 일시정지/재개, 전투 중 뒤로가기 확인 오버레이, 뒤로가기 가드 `armed true`·토스트.
- 거점 3해상도 **겹침 0·화면 밖 0**, 시설 7화면(`scr-castle/guild/tavern/forge/shop/barracks/stages`) 스크롤 = 뷰포트·화면 밖 요소 0, 세이브/이어하기(gold 1234) 정상.
- 콘솔 에러 0 · pageerror 0 · 4xx 0 (전 시나리오).

### 1-1e. v10 로컬 검증 (2026-12-06 11:0x~11:4x, 844×390 · 780×310 DPR2, `/workspace/tmp/v10qa/qa.py` · `reg.py` · `reg2.py` · `strip2.py`)

**A. 액션 프레임**
- 20종 × 5포즈 = **100장** `assets/anim/*.webp` (합 3.9MB). `preloadArt()` 가 타이틀(부팅 350ms 후)·전투 시작에 모두 미리 받는다.
- 프레임 전환 실측(전투 1.2초간 artUnit 호출 집계): **idle 2,429 · run1 1,280 · run2 1,295 · atk 471** — 상태별 전환 정상.
- 미로딩 프레임은 초상화 폴백(`a0.ok` 검사) — 전투 시작 순간 깜빡임 없음. 로드 실패 0.
- 프레임 검수 시트: `preview/v10/v10_frames_heroes_soldiers.png`, `v10_frames_monsters_bosses.png` (엔진 `_rig.art` 로 직접 그린 것) · 전후 비교 `v10_compare_844x390.png`(v9 worktree vs v10 같은 스테이지 5, 4.2초).

**B. 전투 (**양 해상도 동일**)**
- 캔버스 1688×780(844×390) / 1560×620(780×310), HUD·집결·스킬 4칸·물약 모두 화면 안(밖으로 나간 요소 0), 문서 스크롤 = 뷰포트.
- **FPS 60** (일반 전투·보스전 모두), `#sk1` 컷인 naturalWidth 1000, 보스 바 「고블린 두목」 표시.
- 콘솔 에러 0 · pageerror 0 · 4xx 0 · requestfailed 0.
- 대군전(아군 **10부대 100명** + 적 **164부대 984병사**): **32 / 30 / 31 FPS** — v8 기록(31~35)과 동급(회귀 없음). 일반 10부대 전투는 60 FPS.
- 캡처: `preview/v10/v10_battle_844x390.png`, `v10_battle_780x310.png`, `v10_boss_844x390.png`, `v10_stress_844x390.png`.

**C. 화면 회귀 (v9 기능 그대로)**
- 거점(844×390·780×310): 명패 6·HUD·패널·출전 **겹침 0 · 화면 밖 0**, 문서 스크롤 = 뷰포트, 아이콘 SVG 63개.
- 6개 시설: 활성 화면 `scrollWidth/Height == clientWidth/Height`, **화면 밖 요소 0**(스크롤 컨테이너 내부 제외 — v9 QA와 같은 판정).
- 전투 준비·도움말·야영·암상인·부대배치·승리·패배: `scrollHeight - clientHeight = 0`.
- 세이브/이어하기: `gold 1234` 저장 → 새로고침 → `이어하기` 노출 → 클릭 시 `scr-town` + gold 1234. 뒤로가기 가드 `armed: true` + 토스트 “한 번 더 누르면 종료됩니다”.
- PWA: `manifest.webmanifest?v=10` · `sw.js` · `css/style.css?v=10` · `js/battle.js?v=10` · `js/main.js?v=10` · `assets/anim/goma_atk.webp` · `bossDragon_hit.webp` 모두 **200**, SW 캐시 이름 **`lms-v10`**.

### 1-1. v7 로컬 검증 (2026-12-05, 844×390 DPR2, `/workspace/tmp/v7qa/final.py`)

- **부팅**: `GS.__booted true`, `innerWidth 844 · innerHeight 390 · DPR 2`, `scrollWidth 844 · scrollHeight 390`, 회전 안내 `display:none`, 아이콘 SVG 58개 주입.
- **타이틀**: 풀블리드 `title.jpg`, 금장 로고 플레이트, `새로 시작` (318×41) 화면 안, 이어하기는 세이브 있을 때만 노출.
- **거점**: 상단 메탈 리본 HUD(8,6,828×42) · 건물 명패 6개 모두 화면 안(`castle 78,67~218,113` … `shop 643,252~783,298`) · 좌하 가죽 패널(9,297,384×84) · 우하 황금 출전(576,319,258×62) · `#topbar` 숨김.
- **화면 순회(6개 시설)**: 영주성·용병소·주점·병영·대장간·상점 모두 `scrollWidth 844`, `scrollHeight 390`, 활성 화면 `scrollHeight == clientHeight`. 아이콘 SVG 6~44개, 미주입 `[data-ico]` 0.
- **전투 준비**: `.ov-card` 42,10~802,380 (스크롤 없음), `ov-actions` bottom 370 < 390. 5스테이지 보스 준비도 동일.
- **전투 진입**: 캔버스 **1688×780(DPR2) / CSS 844×390**, `scrollWidth 844`. 플로팅 HUD 우측 665~836, 집결 522,318 64×64, 스킬 4칸 594~834·326~382 모두 화면 안. 쿨다운 6.5초 시점 빈 값(준비 완료).
- **집결/스킬/컷인**: `#sk1` → 컷인 표시(`cin-blue`, `sk1_goma.webp` naturalWidth 1000, 제목 “검도 머리치기 일섬”), `#sk3` 일제 사격, `#btnRally` 집결 정상.
- **보스**: `_testBoss('bossGoblin')` → 보스 바 표시, 이름 `고블린 두목`, HP 100%.
- **뒤로가기 가드**: 전투 중 `history.back()` → “전투 중” 확인 오버레이(`scr-battle` 유지), “계속 싸운다”로 복귀. 거점 첫 뒤로 → 토스트 “한 번 더 누르면 종료됩니다”, 2초 안 재뒤로 → “용병단을 떠날까요?” 확인.
- **오버레이 넘침**: 도움말·야영·암상인·부대 배치·승리·패배 모두 `scrollHeight == clientHeight`, 카드 bottom ≤ 336, 액션 bottom ≤ 326.
- **세이브/이어하기**: `gold 1234` 저장 → 새로고침 후 `이어하기` 노출 → 진입 시 `scr-town`, `gold 1234` 유지.
- **리사이즈**: 740×360으로 줄여도 `scrollWidth 740`, `scrollHeight 360`, 거점 `scrollWidth 740`.
- **테마 5종**: 6(숲)·11(밤숲)·15(바위)·19(화산) 각각 **FPS 60**, 넘침 0.
- **스트레스**: 10부대(아군 100명) + 적 157명 = 257 스프라이트에서 **17~18 FPS** — **동일 조건 v6 워크트리 측정 18 FPS**로 v7 회귀 없음. (v6 HANDOFF의 57~60은 더 가벼운 스폰 조건이었다.) 상시 전투는 60.
- **PWA 자원**: `manifest`·`sw.js`·`style.css?v=7`·JS 7종(icons 포함)·`town_bg.webp`·아이콘 192·`preview/v7/v7_battle.png` 모두 **200**. SW `active true`, `controller true`.
- 캡처: `preview/v7/v7_title.png`, `v7_town.png`, `v7_battle.png`, `v7_shop.png`, `v7_tavern.png`, `v7_forge.png`, `v7_prep.png`, `v7_cutin.png` — 전부 눈으로 검수.

### 1-1b. v8 로컬 검증 (2026-12-06, 844×390 DPR2, `/workspace/tmp/v8qa/qa_v8.py`)

- **부팅**: `GS.__booted true`, 844×390 DPR2, `scrollWidth 844 · scrollHeight 390`, 회전 안내 `display:none`, 아이콘 SVG 58개, **BGM 모드 `town`**(첫 제스처 후 재생).
- **거점**: 상단 HUD(8,6,828×42) · 명패 6개 모두 화면 안(`castle 78,67~218,113` … `shop 643,252~783,298`, v7과 동일) · 좌하 패널(9,297,384×84) · 우하 출전(576,319,258×62) · `#topbar` 숨김.
- **랭크 방패**: `#townRank` 글자색 `rgb(255,244,210)`, `::before` `z-index:-1`(글자 뒤) — B/A/S 3등급 모두 캡처로 판독 확인(`preview/v8/v8_rank_badge.png`는 v7|v8 비교).
- **6개 시설**: 영주성·용병소·주점·병영·대장간·상점 모두 `scrollWidth 844`, `scrollHeight 390`, 활성 화면 `scrollHeight == clientHeight`, 미주입 `[data-ico]` 0.
- **전투 준비/전투**: `.ov-card` 42,10~802,380, 액션 bottom 370. 캔버스 **1688×780(DPR2)/CSS 844×390**, HUD 665~836, 집결 522,318 64×64, 스킬 3칸 모두 화면 안. BGM 모드 `battle`.
- **스킬 컷인**: `#sk1` → `cin-blue`, `sk1_goma.webp` naturalWidth 1000, 제목 "검도 머리치기 일섬". `#sk3` 일제 사격, `#btnRally` 집결 정상.
- **보스**: `_testBoss('bossGoblin')` → 보스 바 표시, 이름 `고블린 두목`, HP 100%.
- **뒤로가기 가드**: 전투 중 `history.back()` → "전투 중" 확인 → 복귀. 거점 첫 뒤로 → 토스트 "한 번 더 누르면 종료됩니다", 재뒤로 → "용병단을 떠날까요?".
- **오버레이 6종**(도움말·야영·암상인·부대배치·승리·패배): 전부 `scrollHeight == clientHeight`, 카드 bottom ≤ 380, 액션 bottom ≤ 372.
- **세이브/이어하기**: `gold 1234` 저장 → 새로고침 → `이어하기` 노출 → 진입 시 `scr-town`, gold 유지.
- **리사이즈**: 740×360에서 `scrollWidth 740`, `scrollHeight 360`.
- **테마 FPS**: 6·11·15·19 각각 **60 FPS**, 넘침 0.
- **대군전 스트레스**(10부대=아군 100명 + `_testSpawn(157)`=적 157부대, 병사 스프라이트 **1,084개**): **34 / 32 / 33 / 31 / 35 FPS**(측정 5회, 같은 조건 v7은 17~18). 일반 10부대 전투 **60 FPS**.
- **PWA 자원**: `manifest`·`sw.js`·`style.css?v=8`·JS 7종·`town_bg.webp`·아이콘 192·`preview/v8/v8_battle.png`·`v8_town.png` 모두 **200**. SW `active true`, `controller true`.
- **오류 0**: 콘솔 에러 0, pageerror 0, 4xx 0, `requestfailed` 0, `window.__ERRS` 빈 배열.
- **BGM 레벨 실측**(마스터 출력 analyser, 3초 창): 거점 RMS 0.0166 / 피크 0.105, 전투 RMS 0.0133 / 피크 0.142, 전투+효과음 피크 0.150 → BGM이 효과음 트랜지언트를 덮지 않는다. 음소거 시 오실레이터 생성 0(정지), 해제 시 원래 모드로 복귀.
- 캡처: `preview/v8/v8_title.png`, `v8_town.png`, `v8_battle.png`, `v8_shop.png`, `v8_tavern.png`, `v8_forge.png`, `v8_prep.png`, `v8_cutin.png`, `v8_stress_fps.png`, `v8_rank_badge.png`(v7|v8 비교), `v8_stone_path.png`(v7|v8 비교) — 전부 눈으로 검수.

### 1-1c. v8b 로컬 검증 (2026-12-06, `/workspace/tmp/v8bqa/qa_v8b.py` · `qa_v8b_edge.py` · `qa_v8b_pwa.py` · v8 전수 회귀 `qa_v8_regress.py`)

**A. 세로 390×844 (강제 가로 폴백)** — DPR 2, 모바일 터치
- 부팅: `#rotateGate` `display:flex` · z 300 · 390×844 전체 덮음, **버튼 `가로 모드로 시작` 336×48 (x27,y489) 화면 안**, 아이콘 SVG 59개.
- 버튼 클릭 → `body.force-landscape` true · 게이트 `display:none` · `#app` **offset 844×390**, `transform: matrix(0,1,-1,0,390,0)`(= rotate 90° + translateY(-100%)) · `getBoundingClientRect` **0,0,390,844**(화면 전체) · 타이틀 화면 · `새로 시작` 버튼 화면 안 · 문서 스크롤 390×844(넘침 0).
- 타이틀 → `새로 시작` → 프롤로그(`scr-intro`) → 건너뛰기 → **거점**(`scr-town`, 명패 6개, 출전 CTA 화면 안) → 모험 → 전투 준비 → 출전 → **전투**.
- 전투: 캔버스 **1688×780(DPR2) / 레이아웃 844×390**, 집결·스킬 슬롯 화면 안, **FPS 60**.
- **좌표 역변환**: 화면 정중앙 (clientX 195, clientY 422) 탭 → `B.cmd = (422, 195)` = 게임 좌표 정중앙 **정확히 일치**. 화면 아래로 90px 드래그 → `joy.dx=1 · dy=0`(게임 +x) → 지휘관 **x 333→453 (+120), y 198→201**(수직 낙차 없음).
- **전체화면**: `requestFullscreen` 성공(headless Chromium은 `screen.orientation.lock` 미지원·`portrait-primary` 유지) → 강제 회전이 그대로 게임을 보여 줌.
- **실제 가로 전환 시 자동 해제**: 뷰포트를 844×390으로 바꾸자 `force-landscape` 자동 해제 · `#app` 844×390 · 게이트 none(정상 가로). 다시 390×844로 돌리면 **재적용**(사용자가 고른 가로 모드 유지).
- **API 없는 환경**(`Element.prototype.requestFullscreen` 삭제 + `screen.orientation` undefined): 강제 회전 정상 · 전투 진입 · **DOM 버튼 실제 클릭 hit-test** — 집결(쿨 14.7), `#sk1` 컷인 「검도 머리치기 일섬」, 일시정지 오버레이 → 재개 — 모두 정상, **에러 0**.
- **작은 세로 360×640**(DPR 3): 게이트 버튼 316×48 (y388) 화면 안 · 강제 회전 `#app` 640×360 · 타이틀 화면 안 · 에러 0.
- **해상도 매트릭스**(`/workspace/tmp/v8bqa/sizes.py`): 320×480 · 360×640 · 360×780 · 412×915 · 430×932 모두 **게이트 버튼 화면 안** + 강제 회전 후 `새로 시작` 화면 안. 가장 작은 320×480에서도 안내 전체 높이 423px이 480 안에 들어오고, 넘칠 경우를 대비해 `#rotateGate{overflow-y:auto}` + `.rg-inner{margin:auto}`를 둠.

**B. 가로 844×390 (기존 흐름 회귀)**
- 게이트 none · `force-landscape` false · `#app` 844×390 · 스크롤 844×390 · 아이콘 59 · 타이틀 → 새로 시작 → 거점 → 전투 · 캔버스 1688×780(844×390) · 탭 (300,200) → `B.cmd (300,200)` · **FPS 60** · `#sk1` 컷인(naturalWidth 1000) · **에러 0**.

**C. v8 전수 회귀**(`qa_v8_regress.py`, v8 QA 스위트 그대로) — 6개 시설 · 전투 준비 · 오버레이 6종 · 뒤로가기 가드 · 세이브/이어하기(gold 1234) · 740×360 리사이즈 · 테마 4종 FPS 60 · 일반 10부대 60 FPS · 대군전(적 157부대·병사 984) **41/38 FPS** · 콘솔 에러 0 · 4xx 0 · `__ERRS` 빈 배열 — **v8과 동일하게 통과**.

**D. PWA** — `manifest.webmanifest?v=8b`(start_url `./?v=8b`, orientation landscape) · `sw.js`(SW `lms-v8b` active·controller) · `style.css?v=8b` · JS 7종 `?v=8b` · `title.jpg` · `town_bg.webp` · 아이콘 192 모두 **200**. 타이틀 표기 `v8b · LANDSCAPE`.

### 1-1d. v9 로컬 검증 (2026-12-06, 8해상도 × DPR2 모바일 터치, `/workspace/tmp/v9qa/qa_v9.py` · `chk2.py` · `chk3.py`)

측정 해상도: **844×390 · 880×350 · 800×320 · 800×315 · 780×310 · 740×300 · 720×290 · 800×275** (+ 경계 스윕 900×390~740×260, 안전영역 시뮬 780×310, 세로 390×844).

**A. 거점 — boundingRect 자동 겹침 검사(부모-자식 포함관계 제외)**
- 8해상도 **전부 `overlaps []` · `outside []`** — `.town-hud` / 명패 6개(`.t-castle`~`.t-shop`) / `.town-panel` / `.town-cta` 상호 겹침 **0건**, 화면 밖 **0건**. 경계 스윕(260·266·275·300·330·345·353·360·390)에서도 0건이며, HUD↔영주성 간격 **8px**, 대장간↔패널 간격 **6px** 로 일정하다.
- 컴팩트 단계 실측(변수 `--th-h/--ts-h/--tp-h`): 390·360·353 → `42/46/84` · 350·345·330·320 → `38/42/72` · 300·275 → `34/38/60`.
- `.tp-daily`(오늘의 할 일) **전 해상도 표시**(38→30→22px 한 줄). 264px 미만에서만 숨김(설계상 마지막 안전판). `.town-panel` 은 `scrollHeight == clientHeight`(내부 넘침 0).
- 문서 스크롤 `scrollWidth/Height == viewport`, 회전 안내 `display:none`, 주입 아이콘 SVG 63개.

**B. 전체화면·안내 팁**
- `document.fullscreenEnabled true`. 타이틀 `새로 시작` 클릭 → **`document.fullscreenElement` true**, 프롤로그 진입.
- 거점 HUD `#btnTownFs` **표시·`on` 상태·아이콘 `compress`·aria "전체화면 끄기"** → 클릭 끄기(`false`, aria "켜기") → 다시 켜기(`true`) **정상**. 전투 HUD `#btnBattleFs` 동일.
- 팁: 높이 380 미만에서만 노출(844×390에서는 미노출), ✕ 닫으면 `localStorage['lms-fs-tip-v9']='off'` 로 저장되어 **새로고침 후에도 다시 뜨지 않는다**. 타이틀 요소와 겹침 0(`tipOv []`, 좌상단 10,7~281,39).
- 전체화면 중 `display-mode` 변화와 무관하게 토글 버튼은 계속 보인다(standalone 판정에서 fullscreen 제외).

**C. 하위 화면·오버레이·전투**
- 6개 시설 + 모험: 활성 화면 `scrollWidth/Height == viewport`, 화면 밖 요소 **0**, 상단 탭 줄(`.tabs`/`.region-tabs`) 가로 넘침 0.
- 오버레이 8종(전투 준비·도움말·야영·암상인·부대배치·장비·승리·패배·일시정지): **`scrollHeight - clientHeight = 0`** — 카드가 스크롤 없이 화면 안. 높이 경계 스윕 268/275/285/300/315/330/340/345/350/360/380/384 에서도 준비·도움말·암상인 모두 0.
- 전투: `.bt-hud`·`.bh-left/.bh-right`·`.bt-actions`·`.act-rally`·`.act-skills`·`.joy-hint` 화면 밖 **0**, HUD 좌/우 겹침 false, 캔버스 `intrinsic = CSS×2`(예: 1600×630 / 800×315), **FPS 60~61**, `#sk1` 컷인 이미지 naturalWidth 1000.
- 콘솔 에러 **0**, pageerror **0**, 4xx **0** (전 해상도).

**D. 세로 390×844 (강제 가로 회귀)** — `#rotateGate` flex·버튼(27,489,336×48) 화면 안 → 클릭 → `force-landscape` · `#app` **844×390** · transform `matrix(0,1,-1,0,390,0)` · **전체화면 성공** → 새 게임 → 거점 **겹침 0** → 뷰포트를 844×390으로 바꾸자 **자동 해제**.

**E. 안전영역** — `--sat:6 --sab:8 --sal:22 --sar:22` 을 주입한 780×310에서 거점 **겹침 0·화면 밖 0**, 문서 스크롤 780×310 유지(HUD/명패/패널/출전이 인셋만큼 안쪽으로).

**F. 캡처** — `preview/v9/` 29장: `v9_title_*`·`v9_town_*`·`v9_stages_*`·`v9_prep_*`·`v9_battle_*`·`v9_cutin_*` (844×390·780×310·740×300·800×275), `v9_town_fullscreen_fsbtn`, `v9_fstip_title_*`, `v9_portrait_gate/_title/_town` — 전부 눈으로 검수.

### 1-2a''. 라이브(v10) 검증 — 2026-12-06, 커밋 `4650b65`, Pages `built`, `/workspace/tmp/v10qa/live.py` · `live_stress.py`

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=10` → **200**. 타이틀 표기 `v10 · LANDSCAPE`, 스크립트 7종 전부 `?v=10`, SW **controller true**·캐시 **`lms-v10`**.
- **844×390 / 780×310**: 새 게임 → 프롤로그 건너뛰기 → 거점 → 모험 → 준비 → 출전 → 전투 캔버스 1688×780 / 1560×620. **FPS 61 / 60**, 문서 스크롤 = 뷰포트.
- **액션 프레임 로드 100/100 장 성공**, 프레임 전환 실측(1.2초): 844×390 `idle 2,018 · run1 1,281 · run2 1,319 · atk 857` / 780×310 `idle 1,912 · run1 1,435 · run2 1,447 · atk 681`.
- 스킬 컷인 「검도 머리치기 일섬」 img 1000, 보스 바 「고블린 두목」 표시 — 양 해상도 정상.
- **대군전(아군 10부대 100명 + 적 164부대 984병사)**: **30 / 29 / 30 FPS**(저부하 튜닝 전), 튜닝 후 재측정 30~33, 일반 10부대 전투 **61 FPS**. 콘솔 오류 0 · 4xx 0.
- PWA 자원 **200**: `manifest.webmanifest?v=10`(start `./?v=10`, landscape, `#0a0c12`) · `sw.js` · `css/style.css?v=10` · `js/battle.js?v=10` · `js/main.js?v=10` · `assets/anim/goma_atk.webp` · `sophie_hit.webp` · `bossGolem_atk.webp` · `preview/v10/v10_battle_844x390.png`.
- 라이브 캡처 `preview/v10/live/`: `live_title_*` · `live_battle_*` · `live_cutin_*` · `live_boss_*`(844×390·780×310) · `live_stress.png`.

### 1-2a'. 라이브(v9) 검증 — 2026-12-06 10:5x KST, 커밋 `9ca88f4`, Pages `built`, `/workspace/tmp/v9qa/live_v9.py`

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=9` → **200**. 타이틀 표기 `v9 · LANDSCAPE`, 스크립트 7종 전부 `?v=9`, `manifest.webmanifest?v=9`, SW **active·controller** (스코프 라이브 루트).
- **780×310**: 거점 `ov [] / out []`, `.tp-daily` 30px 표시, 문서 스크롤 780×310, HUD 전체화면 버튼 표시. `새로 시작` 클릭 → **`document.fullscreenElement` true**(전체화면 진입) → 프롤로그 → 거점.
- **740×300**: 거점 `ov [] / out []`, daily 22px, 스크롤 740×300.
- **844×390**: 거점 `ov [] / out []`, daily 38px, 스크롤 844×390. (380px 이상이라 안내 팁 미노출 — 의도대로)
- **전투 준비**: 세 해상도 모두 `.ov-card` 넘침 **0**(카드 31~279 / 26~274 / 10~380).
- **전투**: 캔버스 1560×620(780×310) · 1480×600(740×300) · 1688×780(844×390), `.bt-hud`·`.bt-actions`·`#btnBattleFs` 화면 안, **FPS 60**, `#sk1` 컷인 naturalWidth 1000 「검도 머리치기 일섬」.
- **PWA 자원 200**: `css/style.css?v=9` · `js/main.js?v=9` · `js/icons.js?v=9` · `sw.js` · `manifest.webmanifest?v=9`(start `./?v=9`, landscape, display_override `fullscreen` 우선) · `assets/town_bg.webp` · `preview/v9/v9_town_780x310.png`.
- 오류 **0** — 콘솔 에러 0 · pageerror 0 · 4xx 0 · requestfailed 0 (세 해상도 모두).
- **세이브/이어하기·뒤로가기 가드 재확인** — `gold 1234` 저장 → 새로고침 → `이어하기` 노출 → 클릭 시 **전체화면 + `scr-town` + gold 1234 유지**, 거점에서 뒤로가기 → 토스트 "한 번 더 누르면 종료됩니다", 오류 0.
- `800×320`(주소창 포함 실기 폭) 타이틀·거점·준비·전투 캡처도 `preview/v9/v9_*_800x320.png`로 추가(명패 y 52~94/123~165/194~236, 패널과 6px 여유).
- 라이브 캡처 `preview/v9/live/`: `live_title_*`·`live_town_*`·`live_stages_*`·`live_prep_*`·`live_battle_*`·`live_cutin_*` (780×310 · 844×390 · 740×300) + `live_v9.json`.

### 1-2a. 라이브(v8b) 검증 — 2026-12-06 10:0x KST, 커밋 `1ba2dae`, Pages `built`, `/workspace/tmp/v8bqa/live_v8b.py`

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=8b` → **200**, Pages `built`(커밋 `1ba2dae`). 서빙 자원 `index.html`·`js/main.js?v=8b`·`js/battle.js?v=8b`·`css/style.css?v=8b`·`sw.js`·`manifest.webmanifest?v=8b` 모두 200, 스크립트 7종 전부 `?v=8b`.
- **세로 390×844**: `#rotateGate` `flex` · **버튼 336×48 (27,489) 화면 안** → 클릭 → `force-landscape` · 게이트 none · `#app` **844×390** · `transform matrix(0,1,-1,0,390,0)` · `새로 시작` 화면 안 → **타이틀 → 프롤로그 → 거점**(명판 6, 출전 CTA 화면 안) → 모험 → 준비 → 출전 → **전투**(캔버스 1688×780 / 844×390). 화면 정중앙 탭이 게임 좌표 **(422,195)** 와 **정확히 일치**, **FPS 60**. 뷰포트를 844×390으로 바꾸자 **강제 회전 자동 해제** · 캔버스 재배치.
- **가로 844×390**: 부팅 `v8b · LANDSCAPE` · 아이콘 59 · BGM `town` → 거점 → 모험 → 준비 → 전투(BGM `battle`, 캔버스 1688×780) **FPS 60** → `#sk1` **일섬 컷인**(naturalWidth 1000) → **고블린 두목** 보스 바 → 전투 중 뒤로가기 「전투 중」 확인. 세로 390×844로 바꾸자 **게이트 `flex` + 버튼(336×48)**.
- **PWA**: SW `lms-v8b` **active true · controller true**, 스코프 라이브 루트, `manifest.webmanifest?v=8b`(start_url `./?v=8b`, orientation landscape, theme #0a0c12).
- 오류 **0** — 콘솔 에러 0 · pageerror 0 · 4xx 0 · requestfailed 0(양쪽 뷰포트 모두).
- 라이브 캡처 `preview/v8b/live/`: `live_portrait_gate`, `live_portrait_title`, `live_portrait_town`, `live_portrait_battle`, `live_portrait_to_land`, `live_land_title`, `live_land_town`, `live_land_stages`, `live_land_prep`, `live_land_battle`, `live_land_cutin`, `live_land_boss`.

### 1-2. 라이브(v8) 검증 — 2026-12-06 09:2x KST, 커밋 `4e96c23`, Pages `built`, `/workspace/tmp/v8qa/live_v8.py``

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=8` → **200**, Pages `built`(커밋 `4e96c23`). 서빙된 `js/battle.js?v=8` md5가 로컬과 일치 확인.
- `window.__booted true`, **844×390 DPR2**, `scrollWidth 844 · scrollHeight 390`, 회전 안내 `display:none`. 스크립트 7종 모두 `?v=8` 서빙(`data/icons/game/sound/ui/battle/main.js`). **콘솔 에러 0 · 4xx 0 · pageerror 0**.
- 실서버 흐름: 새 게임 → 프롤로그 건너뛰기 → **거점(명패 6개·아이콘 62개)** + 랭크 방패 `B`(글자색 `rgb(255,244,210)`) + **BGM `town`** → 6개 시설 전부 진입(`844×390`) → 모험 → 전투 준비 → 출전 → 캔버스 **1688×780(844×390)** + **BGM `battle`** → **일섬 컷인(naturalWidth 1000)** → **고블린 두목 보스 바** → 전투 중 뒤로가기 "전투 중" 확인.
- FPS: 일반 전투·화면 **60**, 대군전(10부대 + 적 157부대 = 스프라이트 1,084개) **33 / 32**(2회 재측정 동일).
- PWA 자원 200: `manifest`·`sw.js`·`style.css?v=8`·JS 7종·`town_bg.webp`·`title.jpg`·`preview/v8/v8_battle.png`·`v8_town.png`. SW 스코프 `https://hojin8811-dev.github.io/little-mercenary-survival/`, `active true`, `controller true`.
- manifest `start_url ./?v=8` · `orientation landscape` · `theme #0a0c12` · v8 스크린샷 2장(1688×780, `preview/v8/v8_battle.png`·`v8_town.png`).
- 세로 390×844 → 회전 안내 `display:flex`.
- 라이브 캡처 `preview/v8/live/`: `live_title.png`, `live_town.png`, `live_shop.png`, `live_stages.png`, `live_prep.png`, `live_battle.png`, `live_cutin.png`, `live_boss.png`, `live_backbattle.png`, `live_stress.png`, `live_rotate_gate.png` + `live_result.json`.
- 비고: 브라우저가 manifest 스크린샷을 미리 받다 취소한 `requestfailed` 1건(`preview/v8/v8_town.png`) — 같은 URL 직접 fetch는 **200**(v7과 동일한 현상, 실제 4xx 아님).

### 1-3. 라이브(v7) 검증 — 2026-12-06 00:2x KST, 커밋 `0c5a904` (이전 기록)

- `https://hojin8811-dev.github.io/little-mercenary-survival/?v=7` → **200**, Pages `built`(커밋 `0c5a904`).
- `window.__booted true`, **844×390 DPR2**, `scrollWidth 844 · scrollHeight 390`, 회전 안내 `display:none`.
- 스크립트 7종 모두 `?v=7` 서빙: `data/icons/game/sound/ui/battle/main.js`. **콘솔 에러 0 · 4xx 0**.
- 실서버 흐름: 새 게임 → 프롤로그 건너뛰기 → **거점(명패 6개·아이콘 62개)** → 6개 시설 전부 진입(`844×390`) → 모험 → 전투 준비 → 출전 → 캔버스 **1688×780(844×390)** → 스킬 쿨 0(준비) → **일섬 컷인(naturalWidth 1000)** → **고블린 두목 보스 바** → 전투 중 뒤로가기 “전투 중” 확인.
- FPS **59**(결과/전투 화면).
- PWA 자원 200: `manifest`·`sw.js`·`style.css?v=7`·`icons.js?v=7`·`ui.js?v=7`·`battle.js?v=7`·`town_bg.webp`·`title.jpg`·`preview/v7/v7_battle.png`. SW 스코프 `…/little-mercenary-survival/`, `active true`, `controller true`.
- manifest `start_url ./?v=7` · `orientation landscape` · `theme #0a0c12` · v7 스크린샷 2장(1688×780).
- 세로 390×844 → 회전 안내 `display:flex`.
- 라이브 캡처 `preview/v7/live/`: `live_title.png`, `live_town.png`, `live_stages.png`, `live_prep.png`, `live_battle.png`, `live_cutin.png`, `live_boss.png`, `live_backbattle.png`, `live_rotate_gate.png` + `live_result.json`.
- 비고: 브라우저가 manifest 스크린샷을 미리 받다가 취소한 요청 1건(`v7_battle.png`)이 `requestfailed`로 잡혔으나, 같은 URL을 직접 fetch하면 **200**. 실제 4xx 아님.

## 2. 최근 변경 내역

| 커밋 | 날짜 | 내용 |
| --- | --- | --- |
| (v11) | 12-06 | **대규모 군단전·방진·카메라 대개편** — ① 전장 폭 **2.4배**(월드 2,025×390) + **부드러운 추적 카메라·줌 3단**(버튼·핀치·휠·키) ② **전선 미니맵**(점유 바·부대 점·교전 금선·보이는 구간, 탭하면 카메라 점프) ③ 부대 **사각 방진 3×4=12명·부대 군기·전선 충돌**(`press` 밀고 당김·흙먼지·불꽃) ④ 유닛 축소(병사 19·영웅 32/34·보스 54) + 웨이브당 적 6~16부대 + 행군 ×1.9 ⑤ 병사별 위상·속도·흔들림, 부대 가속/감속, 데미지 숫자 줌 역스케일 ⑥ 화면 밖 컬링 + 배경 확장(위아래 pad) ⑦ 보스전 「자동」 버튼 1줄 수정 |
| (v10) | 12-06 | **전투 액션·모션 대개편** — ① 20종(코어3·병과7·몬스터6·보스4) 전 유닛에 **달리기 2보폭·공격·피격 프레임**(`assets/anim`, 100장 webp) 생성, 초상 편집 → 마젠타 크로마키 → 5칸 슬라이스 → 발 접점 앵커 정렬 파이프라인(`tools/anim/`) ② `js/battle.js` `ANIM` 표 + `poseOf()` 로 상태별 프레임 전환 ③ 무기별 추적·충격파 `wave`·시전 링 `castRing`·창 섬광·방패 충격파·원거리 발사 반동 ④ `preSprite` 캐시를 타이트 크롭으로 되돌려 대군전 30~32 FPS 유지 | — ① 거점을 높이 밴드(flex) 레이아웃으로 재구성(`.town-stage/.town-rails/.trail/.town-foot`, 명패 절대 % 배치 폐지) → 높이 260~390 겹침 0 ② 낮은 화면 3단계 컴팩트 변수(`--th-h/--ts-h/--tp-h`) + `.tp-daily` 유지 ③ 시작 제스처에서 `requestFullscreen({navigationUI:'hide'})`+방향 고정, 거점/전투 HUD 전체화면 토글(`expand`/`compress` 아이콘) ④ 1회 닫기 가능한 전체화면 안내 팁(`lms-fs-tip-v9`) ⑤ 오버레이 컴팩트(≤384/≤344)로 전투 준비·도움말·야영·암상인·배치·승패 스크롤 0 ⑥ safe-area 보강(거점/전투 HUD/오버레이/회전 안내/타이틀) |
| (v8b) | 12-06 | **가로 시작 긴급 핫픽스** — `#rotateGate`에 「가로 모드로 시작」 버튼, 전체화면+방향고정 시도 → 실패 시 `body.force-landscape` 90도 폴백으로 즉시 플레이, 회전 캔버스 터치 좌표 역변환(`localXY`), `(max-width:720px)` 미디어쿼리를 `orientation:landscape`로 한정, `title-hero` pointer-events:none, SW `lms-v8b`·`?v=8b` |
| (v8) | 12-06 | **v8 상용화 폴리싱** — ① 랭크 방패 글자 가독성 복구(`.rank-badge::before` z-index:-1 + 아이보리 글자/그림자) ② 판석길 재작업(사각 타일 → 길을 따라 흐르는 풍화 판석 띠, 테마 톤 혼합·엇갈린 줄눈·빠진 판·이끼·자갈) ③ 대군전 FPS 2배(표시 크기별 1:1 프리스케일 스프라이트 캐시·회전 없는 고속 블릿·저부하 모드 틸트 생략·병사 배치 배열 재사용·사각 HP바, 16~17 → 31~35) ④ Web Audio BGM(거점·전투·보스 루프 + 스케줄러·크로스페이드·토글/제스처/탭숨김 연동) ⑤ 전 화면 전수조사 |
| (v7) | 12-05 | **v7 탈웹게임 비주얼 대개편** — 커스텀 SVG 아이콘 70종(`js/icons.js`), 요새 마을 일러스트 로비(`town_bg.webp`)+건물 명패 6개, 타이틀 풀블리드+금장 로고 플레이트, 가죽/무쇠/금장 패널·버튼 일괄 재질감, 전투 플로팅 메탈 HUD+커스텀 스킬 슬롯, 수관 텍스처 개선, SW `lms-v7` |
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
| `index.html` | ~21KB | 가로 화면 10개, **거점 로비 씬**, **플로팅 전투 HUD**, 컷인, 오버레이, **회전 안내**, PWA 메타 |
| `css/style.css` | ~70KB | 전체 가로 스타일 — 가죽/무쇠/금장 질감, 거점 **높이 밴드 레이아웃(v9)**, 플로팅 HUD, 컷인, 회전 안내, 전체화면 토글·안내 팁 |
| `manifest.webmanifest` | 2KB | PWA — standalone·**landscape**·`?v=8b`·가로 스크린샷 |
| `sw.js` | 2KB | Service Worker — Network-First + 프리캐시(`lms-v8b`) |
| `assets/icons/*` | — | 1024 원본, 512/192 any+maskable, apple-touch 180 |
| `js/icons.js` | ~29KB | **v7 신규** 커스텀 판타지 SVG 아이콘 72종 — `GS.ICON`, `GS.ic()`, `GS.hydrateIcons()` (v9 `expand`/`compress` 추가) |
| `js/data.js` | ~23KB | 코어 3인방·병과 7·적 10·스테이지 20·장비·상점·의뢰·랭크·프롤로그·스킬 + 진형 3·보급식 3·보스 파츠 4·야영 3·암상인 4 |
| `js/game.js` | ~28KB | 상태/세이브(`v:2`)·스탯·고용/편성/훈련·병영·진형·보급식·야영·각인 API |
| `js/sound.js` | ~19KB | Web Audio 합성 사운드 + **v8 BGM 엔진**(거점/전투/보스 루프, 스케줄러·크로스페이드) — `GS.Sound` |
| `js/ui.js` | ~40KB | 화면 렌더, 카드, 오버레이, **2단 전투 준비**, 병영, 야영/암상인, 각인 3열 |
| `js/battle.js` | ~190KB | Canvas 엔진 — 가로 스케일, 전장 배경/야영지/물결/파티클, 수관 텍스처, **v8 판석길·프리스케일 스프라이트 캐시**, **v10 액션 프레임(ANIM·poseOf·ax 앵커)**, **v11 넓은 월드·추적 카메라·줌·전선 미니맵·방진(FORM12/군기/`press`)·컬링**, 지휘관 조종/집결, 화살·화살비, 컷인, 사운드/BGM 훅 |
| `preview/v11/*` | 10장 | **v11 검증 캡처** — `v11_march_*`(방진 행군·조망) `v11_battle_*` `v11_close_*` `v11_far_*`(844×390·780×310) · `v11_boss_844x390` · `v11_stress_844x390` · 라이브 캡처 `preview/v11/live/` 13장 |
| `js/main.js` | ~23KB | 부팅, **아이콘 주입**, 프롤로그, `data-act` 위임, 사운드 토글, 뒤로가기 가드(`GS.Guard`)·SW 등록 |
| `assets/portraits/*.png` | 20장 | 오리지널 SD 캐릭터(320px 높이) — 영웅·병사·몬스터·보스 전부 이 그림 |
| `assets/anim/*.webp` | 100장 | **v10 액션 프레임** — `{이름}_{idle|run1|run2|atk|hit}`. 타이트 크롭·같은 픽셀 스케일(합 3.9MB) |
| `tools/anim/*` | 4개 | **v10 프레임 파이프라인** — `README.md`(절차·주의) · `spec.py`(캐릭터별 5포즈 프롬프트) · `gen.py`(스트립 생성) · `build_frames.py`(크로마키·슬라이스·앵커·webp) |
| `assets/cutins/*.webp` | 3장 | 강고마·어든·소피 스킬 컷인(1000×667) |
| `assets/intro/cut1~4.jpg` | 4장 | 1200px 웹툰 컷 |
| `assets/title.jpg` | 1장 | 타이틀 키 아트 (v7 풀블리드 배경) |
| `assets/town_bg.webp` | 1장 | **v7 거점 요새 마을 일러스트** (1672×941) |
| `preview/v8b/*` | 14장 | **v8b 검증 캡처** — `v8b_portrait_gate`(세로 안내+버튼) / `v8b_portrait_title`·`intro`·`town`·`battle`·`pause`(강제 가로) / `v8b_portrait_rotated_to_land`(실제 가로 전환) / `v8b_portrait_back` / `v8b_small_gate`·`small_title`(360×640) / `v8b_land_title`·`town`·`battle`·`cutin` |
| `preview/v8/*` | 11장 | **v8 검증 캡처** — `v8_title/town/battle/shop/tavern/forge/prep/cutin/stress_fps` + 비교 이미지 `v8_rank_badge`(v7|v8), `v8_stone_path`(v7|v8) |
| `preview/v10/*` | 7장 | **v10 검증 캡처** — `v10_battle_844x390`·`v10_battle_780x310`·`v10_boss_844x390`·`v10_stress_844x390`·`v10_frames_heroes_soldiers`·`v10_frames_monsters_bosses`·`v10_compare_844x390`(v9|v10 전후) |
| `preview/v9/*` | 29장 | **v9 검증 캡처** — 844×390·880×350·800×275·780×310·740×300 타이틀/거점/모험/준비/전투/컷인, `v9_town_fullscreen_fsbtn`, `v9_fstip_title_*`, `v9_portrait_gate/_title/_town` |
| `preview/v7/*` | 8장 | v7 검증 캡처(타이틀·거점·전장·상점·주점·대장간·준비·컷인) |
| `preview/v6/*` | 6장 | v6 검증 캡처(타이틀·거점·전장·이펙트·보스·컷인) |

## 4. v7 전장 렌더 구조 (v6 기반 · 다음 작업자가 꼭 알아야 할 것)

### 4-1. 가로 스케일 · 월드/카메라 (v11)
- `SC() = clamp(W / 844, 0.6, 1.4)`, `sz(v) = v * SC()`. **유닛 높이·대열 간격·사거리·분리 반경**이 여기에 맞춰 커진다. 844에서 SC=1.
- 이동 속도에는 `SPD_K = 1.55`를 곱한다(넓어진 전장에서 교전 템포 유지). 적도 동일.
- **월드**: `WORLD.w = W * 2.4`(844 → 2,025), `WORLD.h = H`, `WORLD.pad = ceil(H*(1/0.6-1)/2)`(844 → 130). `field()` = `{x0:13, y0:8, x1:WORLD.w-6, y1:H-7}`. 왼쪽 13px 여백에 마지노선·야영지.
- **그리기**: `ctx.translate(W/2,H/2) → scale(CAM.z) → translate(-CAM.x,-CAM.y)` 안에서 월드 좌표로 그린다. 배경은 `drawImage(bgCanvas, 0, -WORLD.pad, WORLD.w, H+2*pad)`. 조이스틱·미니맵·대기 파티클·화면 플래시는 **화면 좌표계**에서 그린다.
- **입력**: `canvasXY()`(강제 가로 역변환) → `toWorld()`. 탭 목표·조이스틱은 전부 월드 좌표. 미니맵 영역 탭은 `jumpCameraFromMinimap()`.
- **컬링**: `inView(x,y,m)`로 화면 밖 부대는 그리지 않고 저부하 판정(`QUALITY`)에서도 제외한다.
- `formationSlots()`의 아군 배치 구역은 `X0 = f.x0+sz(80)`, 폭 `min(WORLD.w*0.46, sz(620))` — 전장 왼쪽 1/4에 밀집, 나머지 3/4로 적이 행군해 온다.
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
- **크기(v11)**: `heroHpx` 코어 **34** / 용병 **29**(×SC), 병사 **19**, 적 **23**(늑대 25), 보스 **54**(화룡 58). `depthScale(y)` 0.94~1.06.
- 아군 대열 `FORM12`(v11)는 `makeMinis`에서 `SC()`를 곱해 저장 — 지휘관 뒤 **3열 × 4행 = 부대당 12명**, 사각 방진. 적은 6명(늑대 4명)을 같은 표로 깐다.
- **군기**: `drawSquadFlag()` — 방진 뒤쪽에 깃대, 아군 금색(코어)/청색, 적군 진홍. 군단 규모를 읽히게 한다.
- **전선**: `contactTick()`(0.18초 간격)이 반경 `sz(96)`의 아군/적군 수 차이로 `pressT`(밀고 당김 −1~1)·`engT`·`foe`를 정하고, `miniOffsets()`가 앞열 `press*5.6px` + 병사별 사인 흔들림으로 방진을 일렁이게 한다. `drawFrontDust()`가 맞붙은 두 부대 사이에 흙먼지 띠와 불꽃을 그린다.
- 그리는 순서: 부대 y정렬 → 부대 안 병사 뒤→앞 → 영웅. **지휘관(강고마)은 전체 유닛 중 맨 마지막에 다시 그린다**(대군에 묻히지 않게).
- **모션**: 이동 시 `bob = |sin(walk)|·sz(3.4)`, 틸트(진행 방향 + 공격). 공격은 `swing` 0→1을 **예비동작(0~0.3, 뒤로 당김) → 런지(0.3~1, sin)** 으로 해석. 병사·몬스터 `drawMiniSprite` 안에서 `miniTrail`(검 호·창 선·활 섬광·늑대 이빨)를 그린다.
- **v10 액션 프레임**: `artUnit(path, x, y, hpx, flip, {pose})` 에 `pose` 를 주면 `ANIM[animKey(path)]` 를 보고 `assets/anim/{이름}_{pose}.webp` 로 바뀌다.
  - `f[pose].h` = 프레임 높이 / 초상 높이 → `h = hpx * h`, `f[pose].ax` = **발 접점 x 비율** → 가로 앵커(`drawImage` x = `x - cw*ax`). `sh` = 몸통 폭/초상 높이 → 그림자 가로 크기.
  - `poseOf(u, atk, walk, dead)`: 죽었거나 `hit > 0.085` → `hit`, `atk > 0.3` → `atk`(0~0.3 은 idle 로 예비동작), 이동 중 → `sin(walk*1.6)` 부호로 `run1`/`run2`, 나머지 `idle`.
  - 프레임이 있으면 **bob· 틸트·런지를 반으로 줄이고**(그림에 이미 동작이 있음) `miniTrail`·대검 궤적 오버레이를 생략해 궤적이 두 번 겹치지 않게 했다.
  - 프레임이 아직 로드되지 않은 유닛은 초상화로 그리다가 로드되면 자동으로 프레임으로 넘어간다(오류·깜빡임 없음).
- **타격**: `damage()` — `flash=1`(감쇠 `dt*12` ≈ 0.083초 하얀 실루엣), `hit=0.15`, 넉백 `sz(13)`(크리 `sz(30)`), 스파크, 크리티컬은 `hitStop 0.045` + 셰이크 7 + 금색 `★ 데미지`(size `sz(21)`, `CRITICAL`). 병사 일부에도 flash를 준다.
- **지휘관 표식**: `drawCommanderMarker` — 머리 위 금색 아래 화살표 + 발밑 금색 오라 링. `drawSquadAlly`의 player 분기에도 방향 화살표 오라가 있다.
- **v8 프리스케일 스프라이트**: `artUnit`은 이제 `preSprite(path, hDev, flip, white)` 캐시를 쓴다. 160px 원본을 **기기 픽셀 높이(2px 단위 버킷)** 로 한 번만 축소해 두고, 그리기는 회전·찍힘이 없으면 변환 없이 기기 픽셀 1:1 블릿(`ctx.drawImage(pre, round(x), round(y))`)이다. 피격 흰 실루엣도 같은 캐시(white=true)로 뽑는다. 캐시는 `PRE`(키 `path|hDev|flip|white`), 900개를 넘으면 오래된 것부터 비운다.
- **저부하 모드**: `draw()`가 매 프레임 유닛 수를 세어 `QUALITY = load > 150 ? 0.45 : 1`. 낮으면 병사 그림자·팀 링을 생략하고, **병사(25px)의 틸트 회전도 생략**해 변환 없는 고속 블릿으로 그린다(회전 블릿이 소프트웨어 래스터라이저에서 가장 비쌌다). 유닛 자체는 절대 숨기지 않는다.
- **v10 저부하 추가**: 대군전에서 **병사 개별 피격 실루엣**(`flash`)과 **장식용 웨이브**(`wave`·`castRing`)를 생략한다. 핵심 궤적(`slash`/`shock`/`line`)과 부대 단위 피격 플래시·데미지 숫자는 그대로 남아 타격감이 유지되고, 1,084 스프라이트에서 29~30 → **30~33 FPS** 로 돌아왔다.
- **성능 실측(v8)**: 같은 조건(v7) 16~17 FPS → **31~35 FPS**. 프레임당 `drawImage` 1,306회·`save/restore` 1,748회 → 446회 수준으로 감소. 병사 배치 배열(`miniOffsets`)은 정렬 결과가 고정이라 한 번만 만들어 좌표만 갱신한다(프레임당 객체 ~1,000개·정렬 제거).
- **팀 링**: 아군 병사 발밑 얇은 타원(코어=금색, 일반=푸른색, alpha 0.2).
- **화살**: `launchArrow` → `B.shots`(꼬리 8점, 포물선, 박힌 화살). `arrowRain(30)`. `일제 사격` 3연사.

### 4-5. 전투 HUD (DOM) — v7 플로팅 메탈
- **상단 32px 바 없음.** 캔버스가 `inset:0`으로 390px 전체를 쓰고, 그 위 `.bt-hud`(absolute top 6px)가 배지 3개를 띄운다.
  - `.bh-left` — `#btnFlee`(◀) + `.bh-stage`(`#bhStage`, `#bhWave`)
  - `.bh-boss`(`#bossBar`) — `#bossName`, `#bossFill` / 아이콘은 `skull`
  - `.bh-right` — `#btnSound`, `#btnSpeed`, `#btnAuto`, `#btnPause` (`.hud-btn`)
- 액션: `#btnRally`(원형 64px, `.rally-cd`, 나팔 아이콘), `#sk1~3`(쿨 `#skNcd`, 아이콘 slash/banner/volley), `#btnPotion`(`#potionLeft`).
- **아이콘은 `GS.ic()`로 `innerHTML`에 넣는다** — `btnSpeed` = `speed + ×n`, `btnAuto` = `gear + 자동/자동 ON`, `btnPause` = `play/pause`, `btnSound` = `sound/mute`. (v6의 `textContent` 대입 금지: 이모지를 지웠다.)
- `updateHud()`는 **값이 바뀔 때만 DOM을 쓴다**(쿨 초·보스 HP·집결 텍스트 캐시). 매 프레임 DOM 쓰기 금지.
- `#bossBar`는 `.bt-hud` 가운데 배지다. 보스가 없고 대기열에도 없으면 숨김.
- **성능 주의**: 전장 위 HUD에 `backdrop-filter`를 쓰지 않는다(캔버스 위 blur는 프레임마다 재합성). v7에서 제거함.

### 4-6. 사운드 `GS.Sound`
- `js/sound.js` — `AudioContext` + compressor + master. 첫 pointer/key/touch에서 unlock, 탭 숨김 시 suspend.
- API: `slash(pan) hit(crit,pan) bow arrowHit magic heal boom skill(n) rally victory defeat boss levelup coin click error step`, `toggle()/setMuted/isMuted/unlock`.
- 종류별 최소 간격(`MIN_GAP`)으로 100명 난타전에서 소리가 뭉개지지 않게 한다. `localStorage['lms-sound']='0'`이면 음소거.
- 전투 훅: 공격 `weaponFx`→slash, 활 `launchArrow`→bow, 적중 `damage`→hit(crit), 화살 적중→arrowHit, 집결→rally, 스킬→skill(n), 승/패→victory/defeat, 보스 등장→boss, 레벨업→levelup. UI 버튼은 `main.js` 클릭 위임에서 click(전투 액션 바 제외).
- 상단 `#btnSound` — 🔊/🔇 토글, `syncSound()`.

### 4-6b. BGM (v8)
- `S.playBgm('town'|'battle'|'boss')`, `S.stopBgm(fade)`, `S.bgmMode()`.
- 외부 음원 없이 합성 루프. **거점** 84BPM C–Am–F–G(패드 3성부 + 아르페지오 + 가끔 멜로디), **전투** 132BPM D단조(8분 베이스 오스티나토 + 킥/스네어/하이햇 + 2마디마다 금관 스탭 + 4마디 끝 리프), **보스** 144BPM 강화(스네어 롤·3성부 스탭).
- 스케줄러: `setInterval(120ms)`로 **0.32초 앞을 미리 예약**(`scheduleBgm`). `AudioContext`가 `running`이 아니면 예약하지 않는다(첫 제스처 전 몰아치기 방지).
- 전용 버스 `BGM.bus`(로우패스 7.2kHz) → master. 모드 전환은 0.8초 크로스페이드, 음소거/탭 숨김은 0.25초 페이드 후 정지, 복귀 시 원래 모드로 재생(`syncBgm`).
- 훅: `Battle.start` → `battle`, 보스 스폰 → `boss`, `Battle.stop` → `town`, 부팅(타이틀) → `town`. 소리 토글(`setMuted`)과 자동 연동.
- 레벨: 거점 RMS 0.017 / 피크 0.105, 전투 RMS 0.013 / 피크 0.142, 전투+효과음 피크 0.150 — **BGM이 효과음을 덮지 않는** 수준(마스터 게인 0.42, 컴프레서 -18dB/8:1).

## 5. 가로 UI 구조 (CSS)

- `#app` = `100vw × 100dvh`, `overflow:hidden`. `--tb:34px`(상단 바), `--sat/--sab/--sal/--sar` 세이프에어리어.
- `.screen` = absolute inset 0, flex column. `.screen.sub`는 `padding-top: calc(var(--tb)+sat)`.
- **타이틀**: `#scr-title` — `.title-hero`(absolute 풀블리드 `title.jpg` + `.title-shade` 그라데이션/비네트) + `.title-wrap`(우측 430px, 금장 `.logo` 플레이트·`.title-btns`·`.title-feats`).
- **프롤로그**: `#scr-intro` flex-row, `.intro-main`(comic) + `.intro-side` 176px.
- **거점(v9)**: `.town-scene` absolute inset 0. `.town-bg`(cover) + `.town-shade` + `.town-hud`(상단 메탈 리본, 높이 `--th-h`) + **`.town-stage`**(HUD 아래 ~ 바닥, flex column) 안에 **`.town-rails`**(좌·우 `.trail` 2열, `justify-content:space-between` 으로 명패 3개씩 세로 분배) + **`.town-foot`**(`.town-panel` + `.town-cta` 가로 배치).
  - **명패는 절대좌표가 아니다.** `#scr-town`의 변수 `--th-h`(HUD) `--ts-h/--ts-w`(명패) `--tsq-h/--tp-h`(패널) `--tc-h`(출전)가 높이 단계(≤352 / ≤302 / ≤264)마다 줄어들고, 남는 세로 공간은 flex가 나눠 갖는다 → **높이 260~390 겹침 0**. 명패 가로 위치만 `.trail.tl .t-castle{margin-left:32%}` 처럼 트레일 폭 대비 % 로 준다(뷰포트 단위 금지 — 강제 가로 회전에서 깨진다).
  - 배경 그림과 명패 위치가 어긋나면 `.trail.* .t-*` 의 margin %만 조정한다(트레일 폭이 기준).
- **서브**: `.sub-head` 39px(back + 제목 + 인라인 탭), `.sub-body` 2단/3단. `.card-grid.three` 3열, `.two` 2열.
- **주점**: 상단 가로 탭, 고용 3열 카드, 편성 2열×5행(`grid-auto-flow:column`), 대기 3열.
- **대장간**: 상단 가로 탭, 제작/보유 3열, 장착 2열, 각인 3열(`.engrave-list`).
- **병영**: `.three-col` 300px / 1fr / 236px.
- **모험**: `.stage-list` 4열, `grid-auto-rows:minmax(66px,1fr)`로 높이 채움.
- **오버레이**: `#overlay` 중앙 정렬, `.ov-card` `min(760px,94%)`·`max-height:100%`·스크롤, `box-shadow` 3겹(검정·가죽·금장) 테두리. `.ov-actions`는 **sticky bottom**으로 항상 노출. 전투 준비는 `.prep-2col` 2단.
- **질감 토큰**: `--mt`(무쇠 그라데이션) · `--bev`/`--bev-sm`(베벨 그림자) · `--leather` · `--gold-btn`(금장 버튼). `.btn-gold`/`.btn-iron` 두 종류, `.panel`은 모서리 리벳 4개(radial-gradient) + 금장 헤어라인.
- **컷인**: `.cutin-banner` 높이 148px, 108% 폭, -3도 기울기, 1.15초. 텍스트 30px.
- **회전 안내**: `#rotateGate` — `@media (orientation: portrait)`에서 `display:flex`. 폰 일러스트 회전 애니메이션 + 안내 문구.

## 6. 뒤로가기 가드 · PWA

- **가드 위치** — `js/main.js`의 `GS.Guard`(IIFE). 부팅 직후 `Guard.init()`이 `history.pushState({lmGuard:1}, '', location.href)`로 히스토리 한 칸을 미리 쌓고 `popstate`를 잡는다.
- **popstate 처리 순서** — ① 전투 화면: 끝난 전투면 결과창 걷고 거점, 오버레이(일시정지/후퇴)면 닫고 재개, 아니면 `Battle.pause(true)` + “전투 중입니다. 거점으로 돌아갈까요?” ② 열린 오버레이 → 닫기 ③ 프롤로그 → 타이틀 ④ 서브 화면 → `UI.back()` ⑤ 타이틀/거점 → 첫 번째는 토스트 “한 번 더 누르면 종료됩니다”(2초), 2초 안 두 번째는 “용병단을 떠날까요?” 확인 → `나가기`에서 `history.back()` 되감기.
- **중요** — 처리 후 **항상 `arm()`**. 서브 화면/오버레이 처리 시 2초 종료 타이머(`lastBack`) 리셋.
- **PWA** — `sw.js`는 Network-First: 성공분만 `lms-v9` 캐시, 실패 시 `caches.match(ignoreSearch:true)` → 내비게이션이면 캐시된 `index.html`. **절대 Cache-First로 바꾸지 말 것**(`?v=` 갱신이 막힌다).
- **가로 고정** — manifest `orientation:landscape`. 설치된 앱(standalone)에서는 첫 pointerdown에 `screen.orientation.lock('landscape')` 시도(실패 무시). 브라우저 탭에서는 회전 안내 오버레이로 안내.
- `UI.overlay()`는 토스트를 숨겨 모달을 가리지 않는다. `UI.toast(msg, ms)`.

## 7. 시스템 수치

- **병영** — 점호: 훈련도 +25(최대 100), 비용 60+45×오늘 횟수, 하루 3회. 삽질: 130+클리어×12+랭크×40 골드, 하루 3회.
- **보급식** — 짬밥(공+20%) / 전투식량(방+25%·보호막12%) / 특식(공+15%·방+15%·보호막20%).
- **진형** — 철벽(방어+15%·후열 피해-25%) / 학익(공속+18%·치명+12%) / 송곳(이동+30%·선봉 공격+35%).
- **야영(5·10·15·20 첫 클리어)** — 팔씨름 / 소피 요리 / 암상인.
- **보스 파츠·각인** — 5 고블린 왕의 뿔 / 10 늑대 왕의 송곳니 / 15 골렘 마석 코어 / 20 화룡의 이빨.
- **코어** — 강고마 540/36/사거리30, 어든 1080/17/방34, 소피 380/30/사거리168. 레벨업 EXP `50+(lvl-1)*40`. 적 HP ×(1+0.155(n-1)).
- **조종·교전 수치(844 기준, v6부터 동일)** — 지휘관 이동 `104×1.55 ≈ 161px/s`(돌격 시 ×1.22), 자동 베기 0.58/aspd초·사거리 `sz(56)=56`, 집결 지속 7초·쿨 15초, 적 추격 반경 `sz(185)=185`, 아군 교전 반경 185·레인 ±185·전진 한계 `homeX+sz(105)`, 분리 반경 아군 38/적 29/교차 29.
- **유닛 크기(v11)** — 코어 34 / 용병 32 / 병사 19 / 적 23(늑대 25) / 보스 54(화룡 58) × `SC()`. `FORM12` x -12·-26.5·-41, y ±18.5·±6.2 (×SC).
- **카메라·줌** — `Z_MIN 0.6 / Z_DEF 1.0 / Z_MAX 1.5`, 팔로우 지연 `6.0/s`(조망 `3.0/s`), 줌 전환 `9/s`. 보스 등장 시 `CAM.hold 2.2초`.
- **저부하 임계** — 유닛(병사) 수 150 초과 시 그림자·팀 링 생략.

## 8. 화면·상태 흐름

- `UI.show(id)` 화면 전환 + 스택. 상단 바는 거점 계열 화면에서 표시.
- 전투 결과 오버레이 `ov-close` → `scr-battle`이면 `Battle.stop()` 후 거점, 아니면 대기 중인 야영(`GS.campPending()`) 표시.
- 주요 버튼은 `data-act` 위임. 액션: `fac, back, claim, rank-up, bounty, hire, reroll, slot, assign, unassign, train, release, craft, enhance, sell, gearpick, equip, buy, stage, prep-tent, prep-scroll, prep-form, prep-meal, drill, dig, cook, camp, camp-done, merchant-buy, engrave, unengrave, prep-start, ov-close, nextstage, retry, flee-yes/no, back-stay/town, exit-no/yes, pause-resume/flee, title-help, confirm-new/cancel`.
- 화면 id: `scr-title, scr-intro, scr-town, scr-castle, scr-guild, scr-tavern, scr-forge, scr-shop, scr-barracks, scr-stages, scr-battle`.
- **v9 DOM 변경**: `.town-stage > .town-rails > .trail(.tl/.tr)` + `.town-foot > .town-panel/.town-cta`, 거점 HUD `#btnTownFs`, 전투 HUD `#btnBattleFs`, `#app` 안의 `#fsTip`(전체화면 안내 배너). JS는 `GS.FS`(`supported/isOn/request/exit/toggle/sync/boost`) · `GS.FsTip`.
- **v7 DOM 변경**: `.bt-top` 폐지 → `.bt-hud`(`.bh-left/.bh-boss/.bh-right`), `.town-scene/.town-hud/.tsign×6/.town-panel/.town-cta`, `.title-hero`. `#townNote`·`.town-wrap`·`.facility-grid` 제거. `#townSquad`·`#townPower`·`#townRankName`·`#townFaces`·`#townDaily` 신설, 상단/거점 자원은 `<i data-ico>` + `<b>` 값 구조.
- Canvas 조이스틱·목표 링·지휘관 마커는 **DOM 없이 Canvas에 직접** 그린다.

## 9. 저장 구조 (v3~v7 동일)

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
- 별도 키: `localStorage['lms-sound']` = `'0'`(음소거) / `'1'`, `localStorage['lms-fs-tip-v9']` = `'off'`(전체화면 안내 다시 보지 않기).

## 10. v12에서 이어갈 것 (우선순위 제안)

0. **전선 전투 깊이** — 부대별 개별 명령(돌격/후퇴/측면 기동), 부대가 전멸하면 빈자리를 후열이 메우는 전선 이동, `press`를 실제 위치에 반영(밀려나는 전선).
1. **액션 프레임 확장** — 영웅·보스에 공격 2타 프레임(올려베기/내려찍기), 피격 정지 프레임 추가, 병사 다듬기. `tools/anim/spec.py` 에 포즈를 추가하면 된다(프레임 1장당 webp ~40KB).
2. **조종 손맛 확장** — 강고마 회피/구르기, 대시 쿨, 길게 눌러 강공격, 자동 조준 보조.
3. **21~50 스테이지** — 언데드 지하묘지·바위산, 속성 상성, 신규 몬스터. 배경은 이제 전장 폭을 따라 그려지므로 새 테마도 `paintScene`에만 추가하면 된다.
4. **사운드 확장** — 테마별 BGM 변주(숲·밤·화산), 스테이지 보스 전용 곡, 승리 결과창 짧은 팡파르 루프, 설정에 BGM/효과음 개별 볼륨 슬라이더.
5. **대군전 추가 최적화** — 유닛 y정렬을 정적 버킷으로, 병사 스프라이트 아틀라스(1장에 모아 배칭), 줌아웃 시 저해상도 배경 체인.
6. **컷인 확장** — 마석 각인 발동·보스 등장·레벨업 컷인. 컷인 중 카메라 줌/히트스톱.
7. **동료 스카우트/사기** — 주점 코어 대사 이벤트, 사기 게이지(집결 성공 시 상승).
8. **가로 UI 다듬기** — 영주성/용병소의 남는 우측 공간에 의뢰 상세·랭크 혜택 패널.
9. **밸런스 로그** — 조종 난이도별 클리어 시간 비교, 100명 대군 밀도 조절.

## 11. 배포 절차

```bash
cd /workspace/work-mercenary   # = 이 작업 폴더
# index.html·sw.js·manifest의 ?v=·VER를 함께 올린 뒤
git add -A && git commit -m "v9: ..." && git push origin main
gh api repos/hojin8811-dev/little-mercenary-survival/pages --jq '.html_url,.status'
```

- Pages는 `main` 루트에서 자동 빌드. 라이브 확인은 `?v=` 쿼리로 캐시를 피한다.
- `sw.js` 프리캐시 목록을 바꾸면 `VER`(`lms-v9`)을 올린다. Network-First이므로 HTML·JS 갱신은 `VER`을 안 올려도 네트워크 우선으로 반영된다.

## 12. 주의

- **시스템 이모지 금지 (v7 규칙).** 새 아이콘은 `js/icons.js`의 `ICONS`에 24×24 SVG로 추가하고 `GS.ic('이름')`으로 렌더한다. 정적 HTML은 `<span data-ico="이름">`(부팅 시 `GS.hydrateIcons()`가 주입). `ui.js`/`battle.js`/`main.js`에서 `textContent`로 아이콘 자리에 문자열을 넣지 말 것 — `innerHTML` + `GS.ic()`.
- **거점 명패 위치**는 배경 그림과 한 몸이다. `town_bg.webp`를 바꾸면 `.trail.tl/.tr .t-*` 의 margin %를 새 그림의 건물 위치로 다시 맞춘다. **명패를 다시 `position:absolute; top:%` 로 되돌리지 말 것** — 낮은 가로(주소창 포함 실기)에서 반드시 겹친다.
- **전체화면은 사용자 제스처 안에서만** 요청할 수 있다. `FS.request()`를 클릭 핸들러 밖(타이머·부팅)에서 부르면 조용히 거절된다. 거절·미지원 환경을 전제로 레이아웃이 항상 성립해야 한다.
- **전장 위 DOM에 `backdrop-filter` 금지** — 캔버스가 매 프레임 바뀌어 성능이 급락한다(측정: 60→17fps).
- **좌표계(v11)**: 전투 로직·이펙트·말풍선·데미지 숫자는 **월드 좌표**다. 화면 좌표를 쓰는 것은 `drawMinimap`·`drawJoystick`·`drawEnvParticles`·화면 플래시뿐. 새 UI를 캔버스로 그릴 때 어느 좌표계인지 먼저 정하라.
- **`localXY()`는 이제 월드 좌표를 돌려준다.** 화면 좌표가 필요하면 `canvasXY()`를 쓴다(조이스틱·미니맵 판정).
- **카메라 클램프(`clampCam`)를 건너뛰지 말 것.** 줌을 바꾸거나 `CAM.x`를 직접 만지면(미니맵 점프·보스 연출) 반드시 호출해야 배경 밖으로 나가지 않는다.
- **`WORLD.pad`는 `Z_MIN`과 한 몸**이다. 최대 줌아웃을 더 넓히면 `WORLD.pad`가 자동으로 커지지만(배경 캔버스도 커짐) 모바일 메모리를 보라(BGDPR 1.5 상한).
- **유닛 크기·방진을 바꾸면 `FORM12`·`heroHpx`·`drawSquadEnemy`의 hpx·HP바 폭을 함께 본다.** 데미지 숫자는 `1/CAM.z` 역스케일이라 건드릴 필요 없다.

- 일러스트는 전부 이 프로젝트에서 새로 생성한 오리지널이다. 새 몬스터·보스·컷인도 같은 화풍(굵은 외곽선 SD)으로 생성해 넣는다.
- **가로 전용**이다. 새 화면을 추가하면 844×390에서 잘리지 않는지, `scrollWidth <= 844`인지, 주요 버튼이 390px 안에 있는지 확인한다. 세로 대응은 회전 안내만.
- **유닛은 전부 `assets/portraits/*.png`를 쓴다.** 도형으로 병사를 새로 그리지 말 것(v5에서 `chibiBody` 계열 삭제).
- **전투 중 그림은 `assets/anim/*.webp`(v10).** `artUnit` 에 `pose` 를 넘기는 것만으로 상태 전환이 된다. 새 유닛을 추가하면 `tools/anim` 파이프라인으로 프레임을 뽑고 `ANIM` 표에 `{sh, f:{...}}` 를 넣는다 — 표에 없으면 초상화만으로 그렸다(v9) 동작. `h`/`ax` 는 반드시 스크립트 출력값을 쓸 것(손보정하면 발이 뚝뚝 끊긴다).
- **프레임 webp 는 100장·3.9MB** — `preloadArt()` 가 타이틀에서 미리 받는다. 프레임을 더 늘릴 때는 `preSprite` 캐시 상한(2600)과 모바일 첫 로딩을 같이 보라.
- **스프라이트 캐시** — `img()`가 로드되면 `buildSprite()`가 160px 높이 캔버스를 만든다. 새 초상 경로는 `preloadArt()`에 넣는다.
- **Canvas path 주의**: `roundRect`/`arc`는 `beginPath()` 없이 쓰면 이전 경로에 이어 붙는다. 도형마다 `beginPath()`.
- 적이 화면 밖에서 멈춰 교착되지 않도록 인내심(7초) 로직이 있다.
- **`updateHud()`는 매 프레임 DOM을 쓰지 않는다.** 값 캐시를 유지할 것(성능).
- **`QUALITY` 저부하 모드**는 150 초과에서 그림자·링·병사 틸트만 생략한다. 유닛 자체를 숨기지 말 것.
- **스프라이트는 `preSprite()` 캐시로 그린다(v8).** `artUnit`을 거치지 않고 `ctx.drawImage(s.cv, ...)`로 160px 원본을 직접 축소해 그리면 대군전 FPS가 다시 반토막 난다. 새 유닛 그림도 `preloadArt()`에 경로만 넣으면 캐시가 알아서 만든다.
- **회전 블릿은 비싸다.** 유닛 수가 많을 때(`QUALITY < 1`) 작은 병사에 `tilt`/`rot`를 주지 말 것(측정: 16 → 35 FPS 차이).
- **랭크 방패 글자는 `.rank-badge::before`(판)보다 위에 있어야 한다.** 판은 `z-index:-1` + 부모 `isolation:isolate`로 뒤에 깐다. 판을 `z-index:auto`로 되돌리면 v7처럼 글자가 완전히 가려진다.
- **BGM은 `playBgm/stopBgm`만 쓴다.** 오디오 노드를 직접 만들지 말고, 새 곡은 `townStep`/`battleStep` 패턴 함수에 추가한다. `AudioContext`가 `running`이 아닐 때 예약하면 첫 제스처에서 음이 몰아친다.
- **판석길(`stonePath`)**은 배경 캐시에 한 번만 그려진다. 판 크기·줄 수는 구간 길이(`span`)에서 계산하니 `t0/t1`만 바꾸면 자동으로 맞춰진다.
- **뒤로가기 가드**를 건드릴 때는 `GS.Guard.info()`로 `armed`가 항상 `true`인지 확인. popstate 처리 뒤 `arm()` 누락은 곧 페이지 이탈 버그.
- **Service Worker**는 Network-First 유지.
- 앱 아이콘은 `assets/icons/icon-1024.png` 원본에서 리사이즈한다(텍스트·테두리 금지, 강고마 얼굴·검·붉은 스카프). maskable은 안전영역 82%.
- **회전 안내/강제 가로를 함부로 지우지 말 것 (v8b).** 사용자 제보(「가로로 눕혔는데 시작안됨」)의 원인이 `@media (orientation: portrait)` 게이트가 버튼 없이 화면을 덮는 것이었다. `#rotateGate`는 **`#app` 밖**에 두고(`fixed`가 `#app` 회전에 끌려가지 않게), 안의 `#btnForceLandscape`와 `main.js`의 `GS.Rotate`를 유지한다. 폴백 회전은 **CSS 한 곳**(`body.force-landscape #app`)에서만 결정하고, `battle.js`의 `localXY`가 `rotate(90deg) translateY(-100%)`의 역변환(`x=clientY-oy, y=ah-clientX-ox`)을 쓴다 — 회전 각도나 origin을 바꿔면 이 식도 같이 고쳐야 한다.
- **회전 상태에서 `getBoundingClientRect()`를 레이아웃 크기로 쓰지 말 것.** 90° 돌면 AABB가 뒤바뀐다. `battle.js`의 `layoutBox()`(강제 가로일 때 `offsetWidth/offsetHeight`)를 통해서만 읽는다.
- **`@media (max-width: 720px)` 블록은 `(orientation: landscape)` 조건이 필수(v8b).** 강제 가로에서는 뷰포트 폭이 390이라 이 블록이 844 레이아웃을 2열로 깨뜨린다.
- **장식 레이어는 `pointer-events: none`.** `.title-hero`(안에 `.title-shade`·`.title-ember`)가 타이틀 버튼 클릭을 가리지 않게 유지한다.
- `preview/v8b/` 캡처는 `390×844`(DPR2)와 `844×390`(DPR2) 두 가지를 함께 찍는다. 회전 안내 화면은 세로에서, 나머지는 강제 가로(세로 뷰포트) 상태로 찍으면 사용자가 실제로 보는 화면이 된다.
- `preview/v8/` 캡처는 `844×390 DPR2`(1688×780)로 다시 찍는다. manifest 스크린샷 경로와 크기를 함께 맞출 것(현재 `preview/v8/v8_battle.png`·`v8_town.png`).
