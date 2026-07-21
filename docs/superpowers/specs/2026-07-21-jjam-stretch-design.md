# 짬짬이 스트레칭 (jjam-stretch) — 설계 문서

> 요구사항의 원본은 [jjam-stretch_PRD.md](../../../jjam-stretch_PRD.md)이다.
> 이 문서는 PRD가 확정하지 않은 **구현 설계 결정**만 기록한다. 내용이 충돌하면 PRD가 우선한다.

## 결정 사항

### 1. 앱 구조 — 단일 페이지 앱(SPA)

jjam은 게임마다 독립 폴더를 가진 멀티페이지 구조지만, 스트레칭은 화면 3개(홈 / 동작 실행 / 세트 재생)가
동일한 데이터(`exercises.json`)와 상태(즐겨찾기, 최근 사용, 진행 중 세트)를 공유하므로 SPA로 만든다.
화면 전환은 JS로 섹션 show/hide + `location.hash` 라우팅(`#/`, `#/play/:id`, `#/set/:presetId`)을 사용해
뒤로가기·새로고침·URL 공유가 자연스럽게 동작하게 한다.

### 2. 파일 구조

```
index.html          # 3개 화면 마크업 + 룰렛 오버레이
css/style.css       # 전자칠판(1920×1080) 우선 반응형, 고대비, 큰 글씨
js/app.js           # 부트스트랩·해시 라우팅·홈 렌더(버튼 8종, 최근, 카드 그리드, 필터·검색)
js/player.js        # 동작 실행 엔진: 카운트다운→유지→좌우 전환→반복→완료 자동 진행, 세트 연속 재생
js/roulette.js      # jjam index.html의 룰렛 오버레이 포팅 (공간 필터 토글 추가)
js/audio.js         # Web Audio 효과음 (3-2-1, 삐, 완료 차임, 룰렛음) — jjam engine.js 발췌
js/figures.js       # 스틱피겨 SVG 생성 (아래 §3)
js/store.js         # localStorage 래퍼 (jjam-stretch:favorites, jjam-stretch:recent)
data/exercises.json # 동작 100개 (PRD §7 스키마 + §7-1 공간 태그)
data/presets.json   # 프리셋 세트 8종 (PRD §9)
manifest.json       # PWA (jjam 패턴, landscape)
sw.js               # jjam 전략 재사용: 디렉토리 파일 network-first, 나머지 cache-first,
                    # 배포 시 커밋 SHA로 CACHE_NAME 자동 치환
favicon.svg
.github/workflows/pages.yml  # GitHub Pages 배포 + CACHE_NAME 치환 (jjam 패턴)
```

### 3. 동작 그림 — 포즈 데이터 기반 스틱피겨

100개 동작 × 2~3프레임을 개별 SVG로 그리지 않는다. 대신:

- `figures.js`가 관절 각도 포즈 데이터(머리, 몸통 기울기, 좌/우 상완·전완, 좌/우 대퇴·종아리, 앉음/섬)로
  스틱피겨 SVG 한 프레임을 그리는 함수를 제공한다.
- 각 동작은 프레임 2~3개의 포즈 배열을 가지며, 실행 화면에서 단계에 맞춰 프레임을 전환한다
  (SVG line 좌표를 CSS transition으로 보간해 움직임 표시).
- 눈(F)·호흡(J)·손가락 세밀 동작 등 스틱피겨로 표현이 어려운 동작은 **큰 이모지 + 화살표/확대 축소
  CSS 애니메이션**으로 대체한다. 어떤 방식을 쓸지는 동작별 `figure` 필드(`pose` 배열 또는 `emoji` 지정)로 선언한다.
- 포즈 데이터는 exercises.json이 아니라 figures.js 안의 매핑 테이블에 둔다
  (데이터 파일은 PRD §7 스키마 그대로 유지).

### 4. 실행 엔진 상태 기계 (player.js)

`준비 안내(room/partner만) → 시작 3-2-1 → [단계 n: 유지 홀드 or 반복 카운트] → (sides면 좌→우) → 완료`
- 원형 카운트다운은 SVG stroke-dashoffset으로 그린다.
- 세트 재생은 동일 엔진을 큐로 감싸고, 동작 사이 5초 준비 카운트 + 전체 진행바를 얹는다.
- 완료 시 "참 잘했어요" 폭죽 연출(CSS), 세트면 다음 동작 자동 진행.

### 5. 오늘의 랜덤 시드

`YYYY-MM-DD` 문자열을 해시(mulberry32 계열)해 시드로 사용 → 같은 날은 모든 기기에서 같은 세트.
카테고리 중복 없이 3~4개 추출, "자리에서만" 토글 시 seat만 후보.

### 6. 배포

- GitHub 저장소 `shway81-droid/jjam-stretch` (공개) 생성, GitHub Pages(Actions 방식) 배포.
- 테스트: jjam처럼 `scripts/` + `npm test`로 데이터 검증(스키마 필수 필드, 동작 100개, 프리셋 참조 무결성)을 CI에 넣는다.

## 범위

MVP = PRD §10 구현 순서 1~6. §10-7(사용 통계, 교사 커스텀 세트 편집)은 이번 범위에서 제외.
