# 액션 프레임 파이프라인 (v10)

전투 유닛의 **달리기·공격·피격 포즈 프레임**을 만들고 `assets/anim/`에 넣는 도구 모음.
엔진(`js/battle.js`)의 `ANIM` 표가 이 결과와 짝을 이룬다.

```
assets/anim/{이름}_{idle|run1|run2|atk|hit}.webp   ← 실제로 게임이 그리는 프레임(타이트 크롭)
js/battle.js 의 ANIM = {
  이름: { sh: 그림자폭/초상높이,
          f: { idle:{h:프레임높이/초상높이, ax:발접점 x비율}, ... } }
}
```

## 절차

1. **초상 자르기** — `assets/portraits/{name}.png` 를 알파 bbox로 크롭해 `strips/{name}_crop.png` 로 저장.
2. **스트립 생성** — `python3 tools/anim/gen.py goma auden ...`
   - `images` 커맨드로 `assets/portraits/{name}.png` 를 편집해 **가로 5포즈 스프라이트 스트립**을 만든다.
   - 프롬프트는 `spec.py` 의 `SPEC[name]` (캐릭터 설명 + 5포즈, 마젠타 배경). 캐릭터를 추가하려면 여기에 넣는다.
   - 결과: `strips/{name}_strip.png` (마젠타 배경, 5포즈, 공통 지면선).
3. **후처리** — `python3 tools/anim/build_frames.py goma auden ...`
   - 마젠타 크로마키 → 5칸 슬라이스(잉크 최소 컬럼) → 초상 높이 기준 공통 스케일 → **발 접점 앵커** 정렬
   - `assets/anim/*.webp` 저장 + `strips/meta.json` 에 `{sh, poses:{h, ax, ar}}` 기록
4. **ANIM 표 갱신** — `strips/meta.json` 을 `js/battle.js` 의 `ANIM` 에 반영
   (`name: { sh, f: { idle:{h,ax}, ... } }` 형식).

## 주의

- 초상 높이 = `hpx`(배틀에서 그리는 몸 높이). `idle` 프레임의 전체 높이를 초상 높이에 맞추므로,
  무기를 세로로 든 프레임(spear·priest)은 `h > 1` 이 되어도 **몸 크기는 같다**.
- `ax` 는 **발(하단 18%) 무게중심**이다. 프레임마다 몸 중심이 달라도 지면 접점이 고정돼 흔들리지 않는다.
- 배경은 반드시 **#ff00ff 마젠타**로 요청한다. 다른 색이면 크로마키가 남는다.
- `js/battle.js` 의 `preSprite` 캐시 상한(2600)은 프레임 5종 × 유닛 20종 × 표시 높이 버킷을 견디도록 잡혀 있다.
