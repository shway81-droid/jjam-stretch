# 짬짬이 스트레칭 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 교사가 딸깍 한 번으로 교실 스트레칭을 자동 진행하는 정적 SPA를 만들어 GitHub Pages(`shway81-droid/jjam-stretch`)에 배포한다.

**Architecture:** 단일 index.html + ES 모듈 SPA. 해시 라우팅(`#/`, `#/play/:id`, `#/set/:setId`)으로 홈/실행/세트 화면 전환. 데이터는 `data/exercises.json`(100개) + `data/presets.json`(8종). 순수 로직(시드 랜덤, 세트 추출, 데이터 검증)은 node `--test`로 검증하고, 화면은 브라우저에서 확인한다.

**Tech Stack:** Vanilla HTML/CSS/JS(ES modules, 빌드 없음), Web Audio API, SVG, PWA(service worker), GitHub Pages(Actions).

## Global Constraints

- 요구사항 원본: `jjam-stretch_PRD.md` (충돌 시 PRD 우선). 설계 결정: `docs/superpowers/specs/2026-07-21-jjam-stretch-design.md`
- 외부 이미지·영상·폰트·라이브러리 의존 금지 (오프라인·저작권)
- localStorage 키: `jjam-stretch:favorites`, `jjam-stretch:recent`
- 브레인짐(G 카테고리) 효과 문구는 "집중 전환에 도움" 수준까지만. 의료적 단정 금지, "~에 도움이 돼요" 톤
- 전자칠판 1920×1080 기준 큰 글씨(본문 최소 32px 상당)·고대비, 반응형
- 동작 steps는 최대 3단계, 각 문장 15자 내외의 아이들 언어
- 모든 커밋 메시지 끝: `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`
- jjam 참조 코드 위치: `$TMPDIR/jjam-ref` (룰렛: index.html, 효과음: shared/engine.js, PWA: sw.js·manifest.json·.github/workflows/pages.yml)

---

### Task 1: 프로젝트 뼈대 + 데이터 검증 테스트 하네스

**Files:**
- Create: `package.json`, `scripts/validate-data.mjs`, `.gitignore`

**Interfaces:**
- Produces: `npm test` → `node --test scripts/` 실행. `validate-data.mjs`는 exercises.json/presets.json 스키마·무결성 검증 (Task 2가 통과시킬 대상)

- [ ] **Step 1: package.json / .gitignore 작성**

```json
{
  "name": "jjam-stretch",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test scripts/" }
}
```

`.gitignore`: `node_modules/`

- [ ] **Step 2: 실패하는 데이터 검증 테스트 작성**

`scripts/validate-data.mjs` — node:test 기반. 검증 항목:
- exercises.json이 정확히 100개, id 중복 없음
- 필수 필드: id, name, category(10종 enum), purpose, benefit, posture(sit|stand|both), space(seat|chair|desk|room|partner), mood(calm|energize|neutral), durationSec(number>0), reps(number≥1), holdSec(number≥0), sides(boolean), steps(1~3개 문자열 배열), caution(문자열), icon(비어있지 않은 문자열)
- PRD §7-1 공간 태그 매핑 일치: 31·46·89→chair, 40·48·83→desk, 37~39·45·47·50·66·69·71~79·81·82·84~88→room, 90→partner, 나머지→seat (동작 번호는 id의 `num` 필드로 검증)
- 카테고리별 정확히 10개
- presets.json 8종, 각 프리셋의 동작 번호가 PRD §9와 일치하고 실제 동작을 참조
- G(cross) 카테고리 benefit/purpose에 "좌우뇌", "두뇌 통합" 문자열 없음

- [ ] **Step 3: `npm test` 실행 → 파일 없음으로 FAIL 확인**
- [ ] **Step 4: 커밋** `chore: 테스트 하네스 + 데이터 검증 스크립트`

### Task 2: exercises.json (100개) + presets.json

**Files:**
- Create: `data/exercises.json`, `data/presets.json`

**Interfaces:**
- Produces: exercise 객체 스키마 = PRD §7 + 추가 필드 `num`(PRD 동작 번호 1~100, 정수), `figure`(`{"type":"pose","poses":[...]}` 또는 `{"type":"emoji","emoji":"👀","motion":"..."}` — 실제 포즈 데이터는 Task 5에서 figures.js에 두므로 여기서는 `{"type":"pose"}` 또는 `{"type":"emoji","motion":"blink|breathe|arrow-lr|arrow-ud|zoom"}`만 선언)
- preset 객체: `{ "id":"sleepy", "name":"😴 졸릴 때", "emoji":"😴", "nums":[71,73,44,76], "estMin":3, "autoplay":true }`. 랜덤/룰렛용 특수 프리셋 id: `daily`, `roulette` (nums 없이 `"kind":"daily"|"roulette"`)

- [ ] **Step 1: PRD §8 표 100개를 스키마로 변환** — id는 `카테고리영문-번호2자리`(예: `neck-01`…`calm-100`은 `calm-10`처럼 카테고리 내 순번), steps는 PRD 방법 요약을 3문장 이내 아이들 언어로, 시간/횟수를 durationSec/reps/holdSec/sides로 환산, §7-1 매핑으로 space 지정, 카테고리별 mood 지정(H=energize, J=calm, 나머지 neutral 기본·동작 성격 따라 조정), 동작별 icon 이모지 지정
- [ ] **Step 2: presets.json 작성** — PRD §9 표 8종 그대로
- [ ] **Step 3: `npm test` → PASS 확인**
- [ ] **Step 4: 커밋** `feat: 동작 100개 + 프리셋 8종 데이터`

### Task 3: 순수 로직 모듈 — store.js / random.js

**Files:**
- Create: `js/store.js`, `js/random.js`, `scripts/random.test.mjs`

**Interfaces:**
- Produces:
  - `store.js`: `getFavorites():string[]`, `toggleFavorite(id):boolean`, `isFavorite(id):boolean`, `getRecent():string[]`(최대 5, 최신순), `pushRecent(entry:string)` — entry는 `ex:<id>` 또는 `set:<presetId>`. localStorage 불가 시 메모리 폴백
  - `random.js`: `mulberry32(seed:number)`, `hashString(s:string):number`, `dailySet(exercises, dateStr, seatOnly):Exercise[]` — 날짜 시드로 카테고리 중복 없이 3~4개, `pickRandom(exercises, rng)` (룰렛용)

- [ ] **Step 1: `scripts/random.test.mjs` 작성 (실패 확인)** — 같은 dateStr이면 같은 세트, 다른 날짜면 (대개) 다른 세트, 카테고리 중복 없음, seatOnly=true면 전부 space==='seat', 3~4개 길이
- [ ] **Step 2: 구현 → `npm test` PASS**
- [ ] **Step 3: 커밋** `feat: localStorage 스토어 + 날짜 시드 랜덤`

### Task 4: index.html + style.css + app.js (홈 화면·라우팅)

**Files:**
- Create: `index.html`, `css/style.css`, `js/app.js`, `favicon.svg`

**Interfaces:**
- Consumes: store.js, random.js, data/*.json (fetch)
- Produces: 화면 섹션 `#screen-home`, `#screen-play`, `#screen-set`(Task 6·7이 채움), 해시 라우터 `route()` — `#/play/<id>`·`#/set/<presetId>` 진입 시 커스텀 이벤트 `play-exercise`/`play-set` 발행. 전역 앱 상태 `window.__appData = { exercises, presets }` 대신 ES 모듈 `js/data.js`의 `loadData()` 공유

- [ ] **Step 1: 홈 마크업/렌더** — 게임 메뉴 버튼 8종(프리셋), 최근 사용 가로줄(탭=재실행), ⭐ 즐겨찾기 탭(모아보기 + 즐겨찾기만 룰렛), 전체 카드 그리드(카테고리 10 필터 + 공간 5 필터 + 검색창), 카드 = 아이콘·이름·시간 뱃지·자세 뱃지·공간 뱃지·⭐ 토글
- [ ] **Step 2: style.css** — jjam 톤(밝은 놀이 느낌) 참조하되 독자 색상(진정 계열 민트/블루), 1920×1080 우선, 버튼 최소 터치 타깃 80px, prefers-reduced-motion 대응
- [ ] **Step 3: 로컬 서버로 브라우저 확인** — 홈 버튼 8개·필터·검색·⭐ 토글·최근 줄 동작
- [ ] **Step 4: 커밋** `feat: 홈 화면 + 해시 라우팅`

### Task 5: figures.js 스틱피겨/이모지 렌더러

**Files:**
- Create: `js/figures.js`

**Interfaces:**
- Produces: `renderFigure(exercise, stepIndex):SVGElement|HTMLElement` — pose형은 관절 각도 테이블(`POSES[exercise.id]` = 프레임 배열)로 스틱피겨 SVG 생성, 프레임 전환 시 CSS transition으로 선분 보간. emoji형은 큰 이모지 + motion 클래스(blink/breathe/arrow-lr/arrow-ud/zoom CSS 애니메이션). `POSES`에 없는 pose형 id는 기본 서있기/앉기 실루엣 + 화살표 폴백

- [ ] **Step 1: 스틱피겨 좌표 엔진 구현** — 관절 파라미터(neckTilt, torsoTilt, shoulderL/R, elbowL/R, hipL/R, kneeL/R, seated)를 받아 head circle + 7 line SVG 생성
- [ ] **Step 2: 카테고리 대표 포즈 + 동작별 포즈 데이터 작성** — 최소한 pose형으로 선언한 모든 동작에 2~3프레임. 눈(F)·호흡(J) 등은 emoji형이므로 제외
- [ ] **Step 3: 브라우저에서 표본 동작(1, 10, 34, 61, 73, 81) 프레임 전환 확인**
- [ ] **Step 4: 커밋** `feat: 스틱피겨/이모지 동작 그림 렌더러`

### Task 6: player.js 실행 엔진 + audio.js

**Files:**
- Create: `js/player.js`, `js/audio.js`

**Interfaces:**
- Consumes: figures.renderFigure, store.pushRecent, data.loadData
- Produces: `playExercise(ex, opts)` / `playSet(name, exercises)` — 상태 기계: `room/partner 준비 안내 → 3-2-1(효과음) → 단계 진행(원형 카운트다운 SVG, 홀드/반복 카운트 표시, sides면 좌→우) → 완료 연출(도장/폭죽 + 차임)`. 세트는 동작 간 5초 준비 + 상단 전체 진행바. audio.js: `beep()`, `countTick()`, `chime()`, `rouletteTick()` + 음소거 토글(`jjam-stretch:muted` 저장)

- [ ] **Step 1: audio.js 작성** — jjam engine.js의 Web Audio 패턴 발췌
- [ ] **Step 2: player.js 단일 동작 자동 진행 구현** — 화면: 동작 이름·그림(단계 하이라이트)·단계 문장(최대 3)·원형 타이머·반복 카운트(예: 3/5회)·"왜 좋을까?" 한 줄·공통 안전 문구·⭐ 토글·음소거·나가기
- [ ] **Step 3: 세트 연속 재생 구현**
- [ ] **Step 4: 브라우저 확인** — 임의 동작이 교사 조작 없이 완료까지 자동 진행, sides 동작 좌우 전환, room 동작 준비 안내
- [ ] **Step 5: 커밋** `feat: 동작 실행·세트 재생 자동 진행 엔진`

### Task 7: roulette.js + 오늘의 랜덤 연결

**Files:**
- Create: `js/roulette.js`
- Modify: `js/app.js` (버튼 연결)

**Interfaces:**
- Consumes: random.pickRandom, player.playExercise, audio.rouletteTick
- Produces: `openRoulette(pool, {seatOnly})` — jjam 룰렛 오버레이 포팅(두구두구 슬롯 연출 + 효과음 + 감속 정지) → 멈춘 동작 즉시 실행. "자리에서만" 토글(룰렛·오늘의 랜덤 공용), "즐겨찾기만 룰렛" 진입점

- [ ] **Step 1: 룰렛 오버레이 포팅 + 토글**
- [ ] **Step 2: 🎯 오늘의 랜덤 버튼 → dailySet → playSet 연결**
- [ ] **Step 3: 브라우저 확인** — 룰렛 연출·정지·즉시 실행, seatOnly 토글 시 seat만, 같은 날 랜덤 세트 동일
- [ ] **Step 4: 커밋** `feat: 룰렛 + 오늘의 랜덤`

### Task 8: PWA + 배포

**Files:**
- Create: `manifest.json`, `sw.js`, `.github/workflows/pages.yml`, `README.md`, `CLAUDE.md`

**Interfaces:**
- Consumes: jjam-ref의 sw.js 전략(디렉토리 network-first + 커밋 SHA 캐시명 치환), pages.yml

- [ ] **Step 1: manifest.json + sw.js + 등록 코드** — precache: index.html, css, js, data, favicon
- [ ] **Step 2: pages.yml 포팅** — npm test 통과 시에만 배포, CACHE_NAME SHA 치환
- [ ] **Step 3: README.md(사용법·스크린샷 자리)·CLAUDE.md(구조·규칙) 작성**
- [ ] **Step 4: `gh repo create shway81-droid/jjam-stretch --public` + push + Pages(Actions) 활성화**
- [ ] **Step 5: 배포 URL 접속 → 완료 기준(PRD §11) 전 항목 확인, 오프라인 동작 확인**
- [ ] **Step 6: 커밋/푸시** `feat: PWA + GitHub Pages 배포`

## Self-Review 결과

- PRD §11 완료 기준 ↔ 태스크 매핑: 데이터·필터·검색(2·4), 공간 뱃지·준비 안내(4·6), seatOnly 토글(7), 자동 진행(6), 그림+3단계(5·2), 즐겨찾기·최근(3·4), 브레인짐 표현(1의 테스트로 강제), 대화면 가독(4), 오프라인(8) — 공백 없음
- 인터페이스 명칭 태스크 간 일치 확인 (renderFigure, playExercise/playSet, dailySet, pickRandom, store API)
