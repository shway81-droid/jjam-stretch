# 짬짬이 스트레칭 (jjam-stretch)

교실 자투리 시간용 초등 스트레칭 가이드 정적 SPA. jjam(짬짬이 교실)의 자매 프로젝트.

## 구조

- 빌드 도구 없음. Vanilla HTML/CSS/JS(ES modules). GitHub Pages(gh-pages 브랜치) 배포.
- `index.html` — 홈/실행 화면 마크업. 해시 라우팅: `#/`, `#/play/:id`, `#/set/:presetId`
- `js/app.js` — 부트스트랩·라우팅·홈 렌더(메뉴 8종, 필터·검색, 최근·즐겨찾기)
- `js/player.js` — 자동 진행 엔진 (3-2-1 → 유지/반복 → 좌우 전환 → 완료). `stop()`으로 취소(token 방식)
- `js/figures.js` — 관절 각도 포즈 데이터(`POSES`) 기반 스틱피겨 SVG. 눈·호흡 계열은 이모지+CSS 모션
- `js/roulette.js` / `js/random.js` — 룰렛 연출, 날짜 시드(mulberry32) 오늘의 랜덤
- `js/store.js` — localStorage (`jjam-stretch:favorites`, `jjam-stretch:recent`, `jjam-stretch:muted`)
- `data/exercises.json` — 동작 100개 (num 1~100, 카테고리 10종 × 10개)
- `data/presets.json` — 홈 버튼 8종과 1:1 매핑
- `sw.js` — 앱셸·데이터 network-first, 정적 cache-first. CACHE_NAME은 배포 시 커밋 SHA로 치환됨

## 규칙

- `npm test` (node --test) 필수 통과 — 데이터 스키마·공간 태그 매핑(PRD §7-1)·프리셋 무결성·금지 표현 검증
- 외부 이미지·영상·폰트·라이브러리 의존 금지 (오프라인·저작권)
- cross(교차 협응) 카테고리에 "좌우뇌" 등 과학적 단정 표현 금지 — 테스트로 강제됨
- 문구는 아이들 언어, "~에 도움이 돼요" 톤. 의료적 효능 단정 금지
- 요구사항 원본: `jjam-stretch_PRD.md`, 설계: `docs/superpowers/specs/`
