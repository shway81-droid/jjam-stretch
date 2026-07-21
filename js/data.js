// 데이터 로딩 — exercises.json / presets.json (1회 fetch 후 캐시)

let cache = null;

export async function loadData() {
  if (cache) return cache;
  const [exercises, presets] = await Promise.all([
    fetch('data/exercises.json').then((r) => r.json()),
    fetch('data/presets.json').then((r) => r.json()),
  ]);
  cache = { exercises, presets };
  return cache;
}

export const CATEGORY_LABELS = {
  neck: '목',
  shoulder: '어깨',
  hand: '팔·손목',
  back: '등·허리',
  leg: '다리',
  eye: '눈',
  cross: '교차 협응',
  energize: '전신 각성',
  balance: '균형',
  calm: '호흡·진정',
};

export const SPACE_LABELS = {
  seat: '🪑 자리에서',
  chair: '💺 의자 필요',
  desk: '🫲 책상 필요',
  room: '↕️ 앞뒤 공간',
  partner: '🧑‍🤝‍🧑 짝 필요',
};

export const POSTURE_LABELS = {
  sit: '앉아서',
  stand: '서서',
  both: '앉아/서서',
};

export function durationLabel(sec) {
  if (sec >= 60) {
    const m = Math.round(sec / 30) / 2;
    return `약 ${m}분`;
  }
  return `${sec}초`;
}
