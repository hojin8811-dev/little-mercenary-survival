# 인수인계 — 《꼬마용병생존기》 (`little-mercenary-survival`)

> 기준 **v2 · 2026-12-01 · 라이브 `?v=2`**
> 저장소 `https://github.com/hojin8811-dev/little-mercenary-survival` · 브랜치 `main` = GitHub Pages 루트
> 라이브 `https://hojin8811-dev.github.io/little-mercenary-survival/?v=2`
> 상세 소개는 `README.md`, 화면 캡처는 `preview/v1/`(v1) · `preview/v2/`(v2).

---

## 1. 현재 상태 (실제로 확인한 값)

- **버전 v2** — 1막 프로토타입 위에 **전장 풀 모션(파츠 애니메이션) + 대군 난타전** 대개조.
- **index.html 로드**: `css/style.css?v=2`, `js/data.js?v=2`, `js/game.js?v=2`, `js/ui.js?v=2`, `js/battle.js?v=2`, `js/main.js?v=2`
- **세이브 키**: `little-mercenary-survival-save` (버전 `v:1`). 없거나 깨지면 새 게임 상태로 복구.
- **오류 수집**: `window.__ERRS` — Playwright 검증에서 콘솔 에러 0, pageerror 0, 4xx 0 확인.
- **검증 환경**: Playwright Chromium, `390×844`, DPR 2, 모바일 터치. (실행 시 `LD_LIBRARY_PATH=/workspace/.cache/syslibs/usr/lib/x86_64-linux-gnu` 필요)
- **라이브 검증(2026-11-30 00:45 KST)**: GitHub Pages `built`(`main` / root). 라이브 URL에서 콘솔/pageerror/4xx 0, 전 화면 가로 넘침 0, 이미지 23장 정상 로드, 새 게임→4컷→거점→주점 6부대 고용→스테이지1 승리(5.6초)→대장간 제작→새로고침 세이브 복원(골드 422·클리어 1·장비 1 유지) 확인. 라이브 캡처 `preview/v1/live/`.
- **확인한 플레이 흐름**: 타이틀 → 4컷 → 거점 → 주점 고용·10부대 편성 → 스테이지1 전투 승리 → 영주성 보상 → 용병소 A급 승급 → 대장간 제작·강화·장착 → 새로고침 세이브 복원. 추가로 스테이지10 보스 승리(10부대, 107초), 스테이지12 패배 화면까지 확인.

## 1-1. 최근 변경 내역

| 커밋 | 날짜 | 내용 |
| --- | --- | --- |
| (v2) | 12-01 | **v2 전장 풀 모션** — 정지 PNG 폐기, 파츠 분리형 SD 관절 리그(다리 스텝·팔 스윙·망토 펄럭임·무기 궤적), 부대당 병사 10명×10부대=100명 대열, 적 무리 웨이브, 밝은 전장 4종(초원/요새/숲/황금), 피격 플래시·넉백·카메라 쉐이크, 화살비·마법 폭발·빛기둥, 병사 스프라이트 캐시로 60fps 유지 |
| `6d730fc` | 11-30 | 코어 역할 표기 정리(근접 딜러/탱커/궁수) |
| `c1d4902` **v1.1** | 11-30 | 전장 배경 오브제(고블린 천막·늑대 숲 고목), 대열 간격·진형 y레인 개선, 원거리 카이팅, 적 인내심(교착 방지), 고용 후보 1회 제한, 시작 골드 600·고용가 조정, 검증 스크린샷 23장 정리 |
| `8410ac1` **v1** | 11-30 | 최초 구현 — 4컷 프롤로그, 5대 시설, 10부대 실시간 난타전, 스테이지 1~20, 오리지널 SD 일러스트 18종 |

## 2. 파일 지도

| 파일 | 크기 | 역할 |
| --- | --- | --- |
| `index.html` | ~13KB | 화면 9개(타이틀/프롤로그/거점/영주성/용병소/주점/대장간/상점/스테이지/전투), 상단 바, 오버레이, 스킬 컷인 |
| `css/style.css` | ~22KB | 전체 스타일. 세로 390 기준, `[hidden]{display:none!important}` 필수 |
| `js/data.js` | ~13KB | 코어 3인방·병과 7·적 8·스테이지 20·장비 8·상점 5·의뢰 4·랭크·프롤로그·스킬 정의. `buildWaves`, `enemyScale` |
| `js/game.js` | ~17KB | 상태/세이브(`save`,`load`,`sanitize`), 스탯 계산(`statsOf`), 고용/편성/훈련/해고, 제작/강화/장착/판매, 보상/랭크/현상수배 |
| `js/ui.js` | ~19KB | 화면 렌더, 카드, 오버레이, 전투 준비 모달, 결과/패배 |
| `js/battle.js` | ~100KB | Canvas 엔진: **파츠 분리형 SD 리그**(`rigHumanoid`/`rigWolf`), 병사 스프라이트 프레임 캐시(8보행+6공격+2대기), 전장 배경 4종 캐시, 진형/전진/카이팅, 스킬 3종, 웨이브, 보상 처리 |
| `js/main.js` | ~9KB | 부팅, 프롤로그, `data-act` 이벤트 위임, 전투 조작 버튼 |
| `assets/portraits/*.png` | 18장 | 흰 배경 제거한 오리지널 SD 캐릭터(320px 높이). `goma, auden, sophie`, 병과 7, 몬스터 8 |
| `assets/intro/cut1~4.jpg` | 4장 | 1200px 웹툰 컷 |
| `assets/title.jpg` | 1장 | 타이틀 키 아트(1024×1536) |

## 3. 화면·상태 흐름

- `UI.show(id)`가 화면 전환 + 스택 관리. 하위 화면의 ◀(`data-act="back"`)는 `UI.back()`.
- 상단 바는 `scr-town`, `scr-castle`, `scr-guild`, `scr-tavern`, `scr-forge`, `scr-shop`, `scr-stages`에서 표시. 하위 화면은 `padding-top:48px`으로 상단 바를 비켜 둔다.
- 전투 결과 오버레이의 `ov-close`는 `scr-battle`이면 `Battle.stop()` 후 `scr-town`으로 보낸다.
- 주요 버튼은 전부 `data-act`(+`data-a`, `data-b`) 위임. `id`만 있는 버튼은 `main.js`에서 직접 연결.

## 4. 시스템 수치 (v1)

- **코어**: 강고마 HP 540/ATK 36, 어든 1080/17/방34, 소피 380/30/사거리168
- **병과**: 보병·창병·석궁·중장방패·사제·마법사·기병(고용가 87~250, 레벨에 따라 상승)
- **레벨업**: 필요 EXP `50 + (lvl-1)*40`, 레벨당 HP +10%, ATK +7.5%, DEF +6%
- **적 스케일**: 스테이지 n에서 HP ×(1+0.155(n-1)), ATK ×(1+0.095(n-1))
- **스테이지**: 2웨이브(보스 3웨이브), 첫 클리어 보너스 골드+전리품
- **랭크**: B → A(스테이지10 + 훈장2) → S(스테이지20 + 훈장5), 전리품 배율 1.0/1.1/1.25
- **전술서**: 방패벽(12초 방어 +50%), 화살비(출전 즉시 3연사), 돌격(12초 공격 +35%·이동 +20%)
- **야영 장비**: 최대 체력 18% 보호막

## 5. v3에서 이어갈 것 (우선순위 제안)

1. **21~50 스테이지** (언데드 지하묘지·골렘 바위산) — 적 6종 추가, 속성(화염/냉기) 상성
2. **동료 스카우트/사기 시스템** — 주점에서 어든·소피 대사 이벤트, 사기 버프
3. **장비 세트·전용 무기** — 코어 3인방 전용 장비, 장착 시 외형/스킬 강화
4. **스킬 4~6종** — 소피 저격, 어든 방패 강타, 부대별 액티브
5. **일일 현상수배 종류 확대 + 주간 보스**
6. **PWA/오프라인**(manifest + service worker), 사운드(BGM/타격음)
7. **밸런스**: 10부대 풀 편성 기준 스테이지별 클리어 시간 로그 수집(현재 1스테이지 ~11초, 10스테이지 ~107초)

## 6. 배포 절차

```bash
cd /workspace/little-mercenary-survival
# index.html의 ?v= 값을 올린 뒤
git add -A && git commit -m "v2: ..." && git push origin main
# Pages는 main 루트에서 자동 빌드 (Settings > Pages > Deploy from a branch)
gh api repos/hojin8811-dev/little-mercenary-survival/pages --jq '.html_url,.status'
```

- Pages 최초 활성화: `gh api -X POST repos/hojin8811-dev/little-mercenary-survival/pages -f source.branch=main -f source.path=/`
- 라이브 확인은 `?v=` 쿼리를 바꿔 캐시를 피한다.

## 6-1. v2 전장 렌더 구조 (다음 작업자가 꼭 알아야 할 것)

- **`GEAR`** — 캐릭터별 팔레트·장비 정의(코어 3인방 + 병과 7 + 몬스터 5). 새 캐릭터는 여기에 추가하면 `rigHumanoid`가 그대로 그린다.
- **`SWING`** — 무기 종류별 공격 키프레임(팔 각도·무기 각도·몸통 기울기·활 당김). 새 무기는 키프레임 표만 추가.
- **`rigHumanoid(g, pose)`** — 머리/몸통/팔/다리/무기/방패를 파츠로 그린다. `pose = {t, walk, moving, atk(0~1|null), kind, ph}`.
- **병사 캐시** — `miniFrames(cls, wolf)`가 16프레임을 오프스크린 캔버스(96×84, DPR1.5)에 미리 그려 `drawImage`로 100명을 그린다. 병사 애니메이션을 바꾸려면 캐시를 지우고 다시 만들어야 한다(전투 시작 시 자동 생성).
- **전장 배경** — `paintScene()`이 테마별 배경을 한 번 그려 `bgCanvas`에 캐시한다. 스테이지→테마는 `themeOf()`.
- **검증용 훅** — `GS.Battle._rig` (= `{human, wolf, gear, setCtx, setFlash}`)로 캐릭터 시트를 렌더해 확인할 수 있다.

## 7. 주의

- 일러스트는 전부 이 프로젝트에서 새로 생성한 오리지널이다. 《미니삼국지》는 **대열/군단 난타전 구조의 모티브**일 뿐, 화풍·캐릭터를 모방하지 않는다.
- 전장의 미니 병사는 Canvas 캐시(병과별 장비 실루엣)로 그린다. 새 병과 추가 시 `miniCanvas()`에 실루엣을 추가할 것.
- 몬스터/캐릭터 이미지를 추가하면 `data.js`의 `img` 경로와 `battle.js`의 `preloadArt()`가 자동 반영된다.
- 적이 화면 밖에서 멈춰 교착되지 않도록 `lastEnemyDamage` 기반 인내심 로직이 있다. 밸런스 조정 시 이 값(5초)을 확인.
