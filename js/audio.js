// Web Audio 효과음 — 외부 파일 없이 오실레이터로 생성 (jjam engine.js 패턴)
import { isMuted } from './store.js';

let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.14, delay = 0) {
  if (isMuted()) return;
  const c = ac();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(g);
  g.connect(c.destination);
  const t = c.currentTime + delay;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// 시작 카운트다운 3-2-1
export function countTick() { tone(660, 0.12, 'square', 0.1); }
// 카운트다운 끝 "시작!"
export function goSound() { tone(880, 0.15, 'square', 0.12); tone(1320, 0.25, 'square', 0.09, 0.12); }
// 단계·좌우 전환 삐
export function beep() { tone(990, 0.18, 'sine', 0.15); }
// 완료 차임
export function chime() { tone(784, 0.2, 'sine', 0.13); tone(988, 0.2, 'sine', 0.13, 0.18); tone(1319, 0.5, 'sine', 0.15, 0.36); }
// 룰렛 회전음
export function rouletteTick() { tone(480 + Math.random() * 240, 0.05, 'square', 0.06); }
