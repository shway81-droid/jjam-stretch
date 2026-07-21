// 동작 실행 엔진 — 교사 조작 없이 카운트다운→진행→좌우 전환→완료까지 자동 진행
import { renderFigure, setFigureFrame } from './figures.js';
import { SPACE_LABELS } from './data.js';
import * as audio from './audio.js';
import * as store from './store.js';

let token = 0;
let currentExit = null;

export function stop() {
  token++;
}

const alive = (t) => t === token;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const PREP_NOTES = {
  room: '책상 사이로 나와 주세요!',
  partner: '짝과 마주 보세요!',
  chair: '의자를 준비해 주세요!',
  desk: '책상 옆에 서 주세요!',
};

// ── 공개 API ───────────────────────────────────────────────

export async function playExercise(container, ex, opts = {}) {
  const t = ++token;
  currentExit = opts.onExit || null;
  if (ex.space === 'room' || ex.space === 'partner') {
    const ok = await showPrep(container, ex, t, null);
    if (!alive(t) || !ok) return;
  }
  const done = await runOne(container, ex, t, null);
  if (!alive(t) || !done) return;
  showComplete(container, t, { replay: () => playExercise(container, ex, opts) });
}

export async function playSet(container, title, list, opts = {}) {
  const t = ++token;
  currentExit = opts.onExit || null;
  for (let i = 0; i < list.length; i++) {
    const ex = list[i];
    const setCtx = { title, index: i, total: list.length };
    const ok = await showPrep(container, ex, t, setCtx);
    if (!alive(t) || !ok) return;
    const done = await runOne(container, ex, t, setCtx);
    if (!alive(t) || !done) return;
    if (i < list.length - 1) audio.beep();
  }
  showComplete(container, t, { setTitle: title });
}

// ── 준비 화면 (세트 동작 간 5초 / room·partner 안내) ────────

function showPrep(container, ex, t, setCtx) {
  return new Promise((resolve) => {
    container.innerHTML = '';
    const wrap = el('div', 'play-wrap');
    wrap.appendChild(topBar(setCtx));
    const big = el('div', 'play-big');
    const note = PREP_NOTES[ex.space];
    big.innerHTML = `
      <div class="big-emoji">${ex.icon}</div>
      <div class="big-sub">${setCtx ? `다음 동작 (${setCtx.index + 1}/${setCtx.total})` : '준비'}</div>
      <div class="big-text">${ex.name}</div>
      ${note ? `<div class="big-sub">📢 ${note}</div>` : ''}
      <div class="count-num" data-count>5</div>`;
    const skip = el('button', 'btn-primary');
    skip.type = 'button';
    skip.textContent = '바로 시작 ▶';
    big.appendChild(skip);
    wrap.appendChild(big);
    container.appendChild(wrap);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      resolve(true);
    };
    skip.addEventListener('click', finish);

    (async () => {
      const countEl = big.querySelector('[data-count]');
      for (let c = 5; c >= 1; c--) {
        if (!alive(t) || finished) return;
        countEl.textContent = c;
        if (c <= 3) audio.countTick();
        await wait(1000);
      }
      if (!alive(t)) return;
      finish();
    })();
  });
}

// ── 동작 1개 자동 진행 ─────────────────────────────────────

async function runOne(container, ex, t, setCtx) {
  container.innerHTML = '';
  const wrap = el('div', 'play-wrap');
  wrap.appendChild(topBar(setCtx));

  // 제목 + 즐겨찾기
  const name = el('h2', 'play-name');
  name.innerHTML = `<span>${ex.icon}</span><span>${ex.name}</span>`;
  const fav = el('button', 'fav-inline' + (store.isFavorite(ex.id) ? ' on' : ''));
  fav.type = 'button';
  fav.textContent = store.isFavorite(ex.id) ? '⭐' : '☆';
  fav.setAttribute('aria-label', '즐겨찾기');
  fav.addEventListener('click', () => {
    const on = store.toggleFavorite(ex.id);
    fav.classList.toggle('on', on);
    fav.textContent = on ? '⭐' : '☆';
  });
  name.appendChild(fav);
  wrap.appendChild(name);

  // 무대: 그림 + 단계
  const stage = el('div', 'play-stage');
  const figBox = el('div', 'figure-box');
  const figure = renderFigure(ex, 0);
  figBox.appendChild(figure);
  stage.appendChild(figBox);
  const stepsPanel = el('div', 'steps-panel');
  const stepEls = ex.steps.map((s, i) => {
    const line = el('div', 'step-line' + (i === 0 ? ' now' : ''));
    line.textContent = `${i + 1}. ${s}`;
    stepsPanel.appendChild(line);
    return line;
  });
  stage.appendChild(stepsPanel);
  wrap.appendChild(stage);

  // HUD: 원형 타이머 + 좌우/횟수
  const hud = el('div', 'play-hud');
  const R = 70;
  const CIRC = 2 * Math.PI * R;
  const ring = el('div', 'timer-ring');
  ring.innerHTML = `
    <svg width="170" height="170" viewBox="0 0 170 170">
      <circle class="ring-bg" cx="85" cy="85" r="${R}" fill="none" stroke-width="14"/>
      <circle class="ring-fg" cx="85" cy="85" r="${R}" fill="none" stroke-width="14"
        stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="0"/>
    </svg>
    <div class="timer-num" data-num>0</div>`;
  hud.appendChild(ring);
  const info = el('div', 'hud-info');
  const sideEl = el('div', 'hud-side');
  const repsEl = el('div', 'hud-reps');
  const phaseEl = el('div', 'hud-phase');
  info.append(sideEl, repsEl, phaseEl);
  hud.appendChild(info);
  wrap.appendChild(hud);

  // 효과·주의
  const benefit = el('div', 'play-benefit');
  benefit.textContent = `💡 ${ex.benefit}`;
  wrap.appendChild(benefit);
  const caution = el('div', 'play-caution');
  caution.textContent = `⚠️ ${ex.caution} · 아프면 바로 멈춰요`;
  wrap.appendChild(caution);

  container.appendChild(wrap);

  const ringFg = ring.querySelector('.ring-fg');
  const numEl = ring.querySelector('[data-num]');

  // 시작 3-2-1
  phaseEl.textContent = '준비…';
  for (let c = 3; c >= 1; c--) {
    numEl.textContent = c;
    ringFg.style.strokeDashoffset = String(CIRC * (1 - c / 3));
    audio.countTick();
    await wait(1000);
    if (!alive(t)) return false;
  }
  audio.goSound();

  // 본 진행
  const sideCount = ex.sides ? 2 : 1;
  const cycles = ex.holdSec > 0 ? ex.reps : 1;
  const cycleSec = ex.holdSec > 0 ? ex.holdSec : Math.max(8, Math.round(ex.durationSec / sideCount));

  for (let side = 0; side < sideCount; side++) {
    if (ex.sides) sideEl.textContent = side === 0 ? '① 한쪽부터!' : '② 반대쪽!';
    if (side === 1) {
      audio.beep();
      phaseEl.textContent = '반대쪽으로 바꿔요!';
      await wait(1500);
      if (!alive(t)) return false;
    }
    for (let cyc = 0; cyc < cycles; cyc++) {
      if (cycles > 1) repsEl.textContent = `${cyc + 1}/${cycles}회`;
      phaseEl.textContent = ex.holdSec > 0 ? '그대로 유지!' : '천천히 따라 해요';
      const ok = await runTimer(cycleSec, t, (elapsed, remain) => {
        numEl.textContent = String(Math.ceil(remain));
        ringFg.style.strokeDashoffset = String(CIRC * (elapsed / cycleSec));
        // 단계 하이라이트
        const stepIdx = Math.min(ex.steps.length - 1, Math.floor((elapsed / cycleSec) * ex.steps.length));
        stepEls.forEach((s, i) => s.classList.toggle('now', i === stepIdx));
        // 그림 프레임 (1초마다 전환)
        setFigureFrame(figure, ex, Math.floor(elapsed));
        // 홀드 없는 반복 동작은 횟수 자동 카운트
        if (ex.holdSec === 0 && ex.reps > 1) {
          const r = Math.min(ex.reps, 1 + Math.floor((elapsed / cycleSec) * ex.reps));
          repsEl.textContent = `${r}/${ex.reps}회`;
        }
      });
      if (!ok) return false;
      if (cyc < cycles - 1) audio.beep();
    }
  }
  return true;
}

function runTimer(seconds, t, onTick) {
  return new Promise((resolve) => {
    const startAt = performance.now();
    const iv = setInterval(() => {
      if (!alive(t)) {
        clearInterval(iv);
        resolve(false);
        return;
      }
      const elapsed = (performance.now() - startAt) / 1000;
      const remain = Math.max(0, seconds - elapsed);
      onTick(Math.min(elapsed, seconds), remain);
      if (elapsed >= seconds) {
        clearInterval(iv);
        resolve(true);
      }
    }, 100);
  });
}

// ── 완료 화면 ──────────────────────────────────────────────

function showComplete(container, t, opts = {}) {
  if (!alive(t)) return;
  audio.chime();
  confetti();
  container.innerHTML = '';
  const wrap = el('div', 'play-wrap');
  wrap.appendChild(topBar(null));
  const big = el('div', 'play-big');
  big.innerHTML = `
    <div class="big-emoji">🎉</div>
    <div class="big-text">참 잘했어요!</div>
    <div class="big-sub">${opts.setTitle ? `${opts.setTitle} 완료!` : '몸이 한결 가벼워졌어요'}</div>`;
  const actions = el('div', 'roulette-actions');
  if (opts.replay) {
    const again = el('button', 'btn-ghost');
    again.type = 'button';
    again.textContent = '🔁 한 번 더';
    again.addEventListener('click', opts.replay);
    actions.appendChild(again);
  }
  const home = el('button', 'btn-primary');
  home.type = 'button';
  home.textContent = '🏠 홈으로';
  home.addEventListener('click', () => exitToHome());
  actions.appendChild(home);
  big.appendChild(actions);
  wrap.appendChild(big);
  container.appendChild(wrap);
}

function confetti() {
  const colors = ['#12A57C', '#FFB93C', '#FF7A6B', '#4FA8E8', '#9B7FE8'];
  for (let i = 0; i < 44; i++) {
    const p = el('div', 'confetti-piece');
    p.style.left = `${Math.random() * 100}vw`;
    p.style.background = colors[i % colors.length];
    p.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    p.style.animationDelay = `${Math.random() * 0.5}s`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 4200);
  }
}

// ── 공통 헬퍼 ──────────────────────────────────────────────

function topBar(setCtx) {
  const top = el('div', 'play-top');
  const exit = el('button', 'play-exit');
  exit.type = 'button';
  exit.textContent = '← 그만하기';
  exit.addEventListener('click', exitToHome);
  top.appendChild(exit);
  if (setCtx) {
    const prog = el('div', 'set-progress');
    const pct = ((setCtx.index) / setCtx.total) * 100;
    prog.innerHTML = `
      <div class="set-progress-label">${setCtx.title} · ${setCtx.index + 1}/${setCtx.total}</div>
      <div class="set-progress-bar"><div class="set-progress-fill" style="width:${pct}%"></div></div>`;
    top.appendChild(prog);
  }
  top.appendChild(el('span'));
  return top;
}

function exitToHome() {
  stop();
  if (currentExit) currentExit();
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}
