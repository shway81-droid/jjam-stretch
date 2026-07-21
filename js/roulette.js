// 룰렛 오버레이 — jjam 슬롯머신 연출 포팅. 멈춘 동작을 즉시 실행.
import { pickRandom } from './random.js';
import * as audio from './audio.js';

let overlay = null;

export function openRoulette(pool) {
  if (!pool || !pool.length) return;
  closeRoulette();

  overlay = document.createElement('div');
  overlay.className = 'roulette-overlay';
  overlay.innerHTML = `
    <div class="roulette-frame">
      <div class="roulette-title">🎲 어떤 스트레칭이 나올까?</div>
      <div class="roulette-window spinning">
        <div class="roulette-icon">❓</div>
        <div class="roulette-name">두구두구…</div>
      </div>
      <div class="roulette-actions">
        <button class="btn-primary" data-act="start" type="button">돌리기!</button>
        <button class="btn-ghost" data-act="close" type="button">닫기</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const win = overlay.querySelector('.roulette-window');
  const iconEl = overlay.querySelector('.roulette-icon');
  const nameEl = overlay.querySelector('.roulette-name');
  const startBtn = overlay.querySelector('[data-act="start"]');
  const closeBtn = overlay.querySelector('[data-act="close"]');

  win.classList.remove('spinning');
  closeBtn.addEventListener('click', closeRoulette);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeRoulette();
  });

  let spinning = false;
  startBtn.addEventListener('click', async () => {
    if (spinning) return;
    spinning = true;
    startBtn.disabled = true;
    startBtn.textContent = '두구두구…';
    win.classList.add('spinning');

    // 점점 느려지는 슬롯 연출 (약 2.8초)
    const winner = pickRandom(pool);
    let delay = 55;
    const endAt = performance.now() + 2800;
    while (performance.now() < endAt) {
      const ex = pickRandom(pool);
      iconEl.textContent = ex.icon;
      nameEl.textContent = ex.name;
      audio.rouletteTick();
      await new Promise((r) => setTimeout(r, delay));
      if (!overlay) return; // 도중에 닫힘
      delay = Math.min(260, delay * 1.09);
    }

    win.classList.remove('spinning');
    iconEl.textContent = winner.icon;
    nameEl.textContent = winner.name;
    audio.chime();
    await new Promise((r) => setTimeout(r, 900));
    if (!overlay) return;
    closeRoulette();
    location.hash = `#/play/${winner.id}`;
  });
}

export function closeRoulette() {
  if (overlay) {
    overlay.remove();
    overlay = null;
  }
}
