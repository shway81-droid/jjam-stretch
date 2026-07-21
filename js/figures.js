// 동작 그림 렌더러 — 포즈 데이터 기반 스틱피겨 SVG 또는 큰 이모지 애니메이션
//
// 포즈 파라미터 (모두 선택, 생략 시 기본값):
//   seated : 의자에 앉음 (posture가 sit이면 자동 true)
//   torso  : 몸통 기울기(도, +오른쪽)
//   hdx/hdy: 머리 위치 오프셋(px) — 턱 당기기·좌우 보기 등 표현
//   armL/armR: [위팔 각도, 아래팔 각도] — 몸 옆 0도, 바깥·위로 갈수록 커짐(180=만세)
//   legL/legR: [허벅지 각도, 정강이 각도] — 음수는 안쪽/뒤쪽
//   lift   : 어깨·머리 들어올림(px) — 으쓱
//   drop   : 엉덩이 내림(px) — 스쿼트/웅크리기
//   jump   : 전체 점프 높이(px)

const SVG_NS = 'http://www.w3.org/2000/svg';
const rad = (d) => (d * Math.PI) / 180;

const DEFAULT_STAND = { seated: false, torso: 0, hdx: 0, hdy: 0, armL: [10, 10], armR: [10, 10], legL: [8, 8], legR: [8, 8], lift: 0, drop: 0, jump: 0 };
const DEFAULT_SIT = { ...DEFAULT_STAND, seated: true, legL: [50, 5], legR: [50, 5] };

// ── 동작별 포즈 프레임 (id → 프레임 배열) ──────────────────
export const POSES = {
  'neck-01': [{}, { hdy: 7 }],
  'neck-02': [{ armR: [165, 115], hdx: 4 }, { armR: [165, 110], hdx: 9 }],
  'neck-03': [{ hdx: -9 }, { hdx: 9 }],
  'neck-04': [{ armL: [35, 115], armR: [35, 115] }, { armL: [35, 120], armR: [35, 120], hdy: -7 }],
  'neck-05': [{ armL: [150, 60], armR: [150, 60] }, { armL: [150, 55], armR: [150, 55], hdy: 8 }],
  'neck-06': [{ hdx: -8, hdy: 2 }, { hdy: -6 }, { hdx: 8, hdy: 2 }],
  'neck-07': [{ hdx: -6, hdy: -2 }, { hdx: 6, hdy: 2 }],
  'neck-08': [{ hdy: 2 }, { hdy: -7 }],
  'neck-09': [{ hdy: 6 }, { hdy: -4 }, { hdx: -7 }, { hdx: 7 }],
  'neck-10': [{ armL: [95, 155], armR: [95, 155] }, { armL: [75, 165], armR: [75, 165], hdy: -4 }],
  'shoulder-01': [{}, { lift: 8 }],
  'shoulder-02': [{ armL: [15, 20], armR: [15, 20] }, { armL: [45, 30], armR: [45, 30] }],
  'shoulder-03': [{ armL: [45, 30], armR: [45, 30] }, { armL: [15, 5], armR: [15, 5] }],
  'shoulder-04': [{ armL: [65, 145], armR: [65, 145] }, { armL: [45, 165], armR: [45, 165] }],
  'shoulder-05': [{ armR: [95, 150], armL: [60, 110] }, { armR: [100, 160], armL: [60, 115] }],
  'shoulder-06': [{ armL: [150, 160], armR: [150, 160] }, { armL: [172, 178], armR: [172, 178], hdy: -3 }],
  'shoulder-07': [{ armL: [-15, -20], armR: [-15, -20] }, { armL: [-20, -30], armR: [-20, -30], hdy: -3 }],
  'shoulder-08': [{ armL: [70, 165], armR: [70, 165] }, { armL: [110, 170], armR: [110, 170] }],
  'shoulder-09': [{ armR: [170, 95], armL: [115, 150] }, { armR: [172, 90], armL: [120, 155] }],
  'shoulder-10': [{ armL: [90, 90], armR: [90, 90] }, { armL: [95, 105], armR: [95, 105] }],
  'hand-01': [{ armR: [88, 88], armL: [55, 110] }, { armR: [88, 80], armL: [55, 118] }],
  'hand-02': [{ armR: [88, 88], armL: [55, 110] }, { armR: [88, 100], armL: [55, 118] }],
  'hand-03': [{ armL: [75, 80], armR: [75, 80] }, { armL: [78, 92], armR: [78, 92] }],
  'hand-08': [{ armL: [85, 88], armR: [85, 88] }, { armL: [85, 70], armR: [85, 70] }],
  'hand-09': [{ armL: [40, 135], armR: [40, 135] }, { armL: [60, 150], armR: [60, 150] }],
  'hand-10': [{ armR: [95, 150], armL: [15, 10] }, { armR: [85, 135], armL: [15, 10] }],
  'back-01': [{ torso: -10, armL: [30, 40] }, { torso: 10, armR: [30, 40] }],
  'back-02': [{ armL: [55, 65], armR: [55, 65], hdy: 4 }, { armL: [60, 70], armR: [60, 70], hdy: 10 }],
  'back-03': [{ armL: [25, 5], armR: [25, 5] }, { armL: [35, -5], armR: [35, -5], hdy: -5 }],
  'back-04': [{ armR: [170, 178], torso: -10 }, { armL: [170, 178], torso: 10 }],
  'back-05': [{ hdy: 8, armL: [20, 25], armR: [20, 25] }, { hdy: 16, armL: [30, 35], armR: [30, 35] }],
  'back-06': [{ legR: [40, 95], armL: [45, 100], armR: [45, 100] }, { legR: [30, 110], armL: [50, 110], armR: [50, 110] }],
  'back-07': [{ armL: [40, 110], armR: [40, 110] }, { armL: [40, 115], armR: [40, 115], hdy: -6, torso: -3 }],
  'back-08': [{ armL: [160, 170], armR: [160, 170] }, { armL: [175, 178], armR: [175, 178], jump: 5, hdy: -3 }],
  'back-09': [{ armL: [45, 60], armR: [20, 10], torso: -6 }, { armR: [45, 60], armL: [20, 10], torso: 6 }],
  'back-10': [{ armL: [115, 120], armR: [115, 120], hdy: 6 }, { armL: [125, 130], armR: [125, 130], hdy: 10 }],
  'leg-01': [{ legL: [50, 5], legR: [50, 5] }, { legL: [50, 25], legR: [50, 25] }],
  'leg-02': [{ legR: [45, 30] }, { legR: [55, 15] }],
  'leg-03': [{ legR: [40, 40], armR: [60, 70] }, { legR: [42, 48], armR: [70, 80] }],
  'leg-04': [{ legL: [60, 5], armR: [50, 70] }, { legR: [60, 5], armL: [50, 70] }],
  'leg-05': [{}, { jump: 5, hdy: -2 }],
  'leg-06': [{ armL: [80, 85], armR: [80, 85] }, { armL: [80, 85], armR: [80, 85], drop: 16, legL: [25, 55], legR: [25, 55] }],
  'leg-07': [{ legR: [-25, -18], armL: [40, 50], armR: [40, 50] }, { legR: [-32, -22], armL: [45, 55], armR: [45, 55] }],
  'leg-08': [{ legR: [8, -110], armR: [30, -40], armL: [70, 80] }, { legR: [12, -120], armR: [32, -45], armL: [70, 80] }],
  'leg-10': [{ legR: [20, 25] }, { legR: [35, 10] }],
  'cross-01': [{ armR: [70, 120], legL: [55, 90] }, { armL: [70, 120], legR: [55, 90] }],
  'cross-06': [{ legR: [8, -105], armL: [25, -35] }, { legL: [8, -105], armR: [25, -35] }],
  'cross-08': [{ armL: [55, 120], armR: [55, 120] }, { armL: [35, 65], armR: [35, 65] }],
  'cross-09': [{ armL: [75, 85], armR: [110, 95] }, { armL: [110, 95], armR: [75, 85] }],
  'cross-10': [{ legR: [45, 40], armL: [75, 100] }, { legL: [45, 40], armR: [75, 100] }],
  'energize-01': [{ drop: 16, legL: [25, 55], legR: [25, 55], armL: [20, 30], armR: [20, 30] }, { jump: 14, armL: [160, 172], armR: [160, 172] }],
  'energize-02': [{ armL: [40, 100], armR: [40, 100] }, { armL: [40, 110], armR: [40, 110], jump: 8 }],
  'energize-03': [{}, { armL: [145, 160], armR: [145, 160], legL: [28, 25], legR: [28, 25], jump: 8 }],
  'energize-04': [{ drop: 14, legL: [30, 60], legR: [30, 60], armL: [30, 45], armR: [30, 45] }, { jump: 10, armL: [140, 150], armR: [140, 150] }],
  'energize-05': [{ armL: [70, 160], armR: [70, 160] }, { armL: [20, 35], armR: [20, 35], torso: 8, hdy: 4 }],
  'energize-06': [{ armR: [170, 178], armL: [30, 60] }, { armL: [170, 178], armR: [30, 60] }],
  'energize-07': [{ legL: [55, 5], armR: [45, 100], armL: [15, -20] }, { legR: [55, 5], armL: [45, 100], armR: [15, -20] }],
  'energize-08': [{ armL: [95, 75], armR: [85, 105] }, { armL: [85, 105], armR: [95, 75] }],
  'energize-09': [{ legL: [45, 30], armR: [50, 60], jump: 3 }, { legL: [12, 8], armR: [15, 15] }],
  'energize-10': [{ armL: [50, 60], armR: [50, 60] }, { armL: [120, 130], armR: [120, 130] }],
  'balance-01': [{ armL: [90, 90], armR: [90, 90], legR: [40, 95] }, { armL: [90, 90], armR: [90, 90], legR: [45, 100] }],
  'balance-02': [{ armL: [50, 60], armR: [50, 60] }, { armL: [50, 60], armR: [50, 60], jump: 5, hdy: -2 }],
  'balance-03': [{ armL: [70, 75], armR: [70, 75], legR: [35, 90] }, { armL: [70, 75], armR: [70, 75], legR: [40, 95] }],
  'balance-04': [{ armL: [90, 90], armR: [90, 90], legR: [-30, -25], hdy: 4, torso: 5 }, { armL: [95, 95], armR: [95, 95], legR: [-38, -30], hdy: 6, torso: 8 }],
  'balance-05': [{ armL: [80, 85], armR: [80, 85], legL: [20, 5] }, { armL: [80, 85], armR: [80, 85], legR: [20, 5] }],
  'balance-06': [{ armL: [40, 135], armR: [40, 135], legR: [35, -70] }, { armL: [45, 145], armR: [45, 145], legR: [35, -75] }],
  'balance-07': [{ armL: [40, 105], armR: [40, 105], legR: [60, 115] }, { armL: [40, 105], armR: [40, 105], legL: [60, 115] }],
  'balance-08': [{ armL: [60, 70], legR: [30, 25] }, { armL: [60, 70], legR: [-30, -25] }],
  'balance-09': [{ armL: [80, 85], armR: [80, 85], drop: 14, legL: [28, 60], legR: [28, 60] }, { armL: [80, 85], armR: [80, 85], drop: 17, legL: [30, 64], legR: [30, 64] }],
  'balance-10': [{ armL: [90, 90], armR: [50, 60] }, { armR: [90, 90], armL: [50, 60] }],
  'calm-03': [{ armL: [30, 35], armR: [30, 35] }, { armL: [165, 172], armR: [165, 172], hdy: -3 }],
  'calm-06': [{ lift: 7 }, { lift: 0, hdy: 2 }],
  'calm-09': [{ armL: [150, 165], armR: [150, 165], hdy: -4 }, { armL: [172, 178], armR: [172, 178], hdy: -6 }],
};

// ── 스틱피겨 지오메트리 ────────────────────────────────────

function limb(from, len1, len2, [a1, a2], sideSign) {
  const mid = {
    x: from.x + sideSign * len1 * Math.sin(rad(a1)),
    y: from.y + len1 * Math.cos(rad(a1)),
  };
  const end = {
    x: mid.x + sideSign * len2 * Math.sin(rad(a2)),
    y: mid.y + len2 * Math.cos(rad(a2)),
  };
  return [mid, end];
}

function computeGeometry(pose) {
  const p = pose;
  const jump = p.jump || 0;
  const drop = p.drop || 0;
  const lift = p.lift || 0;
  const hip = { x: 100, y: (p.seated ? 138 : 122) + drop - jump };
  const torsoLen = 44;
  const neck = {
    x: hip.x + torsoLen * Math.sin(rad(p.torso || 0)),
    y: hip.y - torsoLen * Math.cos(rad(p.torso || 0)) - lift,
  };
  const head = { cx: neck.x + (p.hdx || 0), cy: neck.y - 15 + (p.hdy || 0), r: 13 };
  const lines = [];
  // 몸통
  lines.push([hip.x, hip.y, neck.x, neck.y]);
  // 다리 (앉으면 짧게)
  const thigh = p.seated ? 26 : 33;
  const shin = p.seated ? 24 : 32;
  for (const [key, sign] of [['legL', -1], ['legR', 1]]) {
    const [knee, foot] = limb(hip, thigh, shin, p[key], sign);
    lines.push([hip.x, hip.y, knee.x, knee.y], [knee.x, knee.y, foot.x, foot.y]);
  }
  // 팔
  for (const [key, sign] of [['armL', -1], ['armR', 1]]) {
    const [elbow, hand] = limb(neck, 26, 24, p[key], sign);
    lines.push([neck.x, neck.y, elbow.x, elbow.y], [elbow.x, elbow.y, hand.x, hand.y]);
  }
  return { head, lines, seated: p.seated, jump };
}

function fullPose(ex, frame) {
  const base = ex.posture === 'sit' ? DEFAULT_SIT : DEFAULT_STAND;
  return { ...base, ...frame };
}

function framesFor(ex) {
  return POSES[ex.id] || [{}, ex.posture === 'sit' ? { hdy: -3 } : { armL: [20, 25], armR: [20, 25] }];
}

// ── 공개 API ───────────────────────────────────────────────

// 컨테이너 요소를 만들어 반환. pose형은 setFigureFrame으로 프레임 전환 가능.
export function renderFigure(ex, frameIndex = 0) {
  if (ex.figure?.type === 'emoji') {
    const wrap = document.createElement('div');
    wrap.className = `figure-emoji motion-${ex.figure.motion || 'zoom'}`;
    wrap.textContent = ex.icon;
    return wrap;
  }
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.dataset.exId = ex.id;
  const geo = computeGeometry(fullPose(ex, framesFor(ex)[0]));
  // 바닥/의자
  if (geo.seated) {
    const chair = document.createElementNS(SVG_NS, 'path');
    chair.setAttribute('d', 'M76 140 L124 140 M80 140 L80 188 M120 140 L120 188 M76 108 L76 140');
    chair.setAttribute('stroke', '#C4D9CF');
    chair.setAttribute('stroke-width', '6');
    chair.setAttribute('stroke-linecap', 'round');
    chair.setAttribute('fill', 'none');
    svg.appendChild(chair);
  } else {
    const ground = document.createElementNS(SVG_NS, 'line');
    ground.setAttribute('x1', '30'); ground.setAttribute('y1', '190');
    ground.setAttribute('x2', '170'); ground.setAttribute('y2', '190');
    ground.setAttribute('stroke', '#C4D9CF');
    ground.setAttribute('stroke-width', '5');
    ground.setAttribute('stroke-linecap', 'round');
    svg.appendChild(ground);
  }
  // 몸 선분 9개 (몸통1 + 다리4 + 팔4)
  for (let i = 0; i < 9; i++) {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('stroke', '#16323C');
    line.setAttribute('stroke-width', '7');
    line.setAttribute('stroke-linecap', 'round');
    line.classList.add('fig-line');
    svg.appendChild(line);
  }
  const headEl = document.createElementNS(SVG_NS, 'circle');
  headEl.setAttribute('fill', '#16323C');
  headEl.classList.add('fig-head');
  svg.appendChild(headEl);
  setFigureFrame(svg, ex, frameIndex);
  return svg;
}

// 프레임 전환 — line 좌표를 갱신하면 CSS transition이 보간해 움직임을 보여줌
export function setFigureFrame(svg, ex, frameIndex) {
  if (!(svg instanceof SVGElement)) return;
  const frames = framesFor(ex);
  const frame = frames[((frameIndex % frames.length) + frames.length) % frames.length];
  const geo = computeGeometry(fullPose(ex, frame));
  const lineEls = svg.querySelectorAll('.fig-line');
  geo.lines.forEach((coords, i) => {
    const el = lineEls[i];
    if (!el) return;
    el.setAttribute('x1', coords[0].toFixed(1));
    el.setAttribute('y1', coords[1].toFixed(1));
    el.setAttribute('x2', coords[2].toFixed(1));
    el.setAttribute('y2', coords[3].toFixed(1));
  });
  const headEl = svg.querySelector('.fig-head');
  headEl.setAttribute('cx', geo.head.cx.toFixed(1));
  headEl.setAttribute('cy', geo.head.cy.toFixed(1));
  headEl.setAttribute('r', geo.head.r);
}

export function frameCount(ex) {
  return ex.figure?.type === 'emoji' ? 1 : framesFor(ex).length;
}
