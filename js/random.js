// 결정적 랜덤 — 오늘의 랜덤 세트(날짜 시드)와 룰렛에서 사용

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 날짜 시드 기반 오늘의 세트: 카테고리 중복 없이 3~4개
export function dailySet(exercises, dateStr, seatOnly) {
  const rng = mulberry32(hashString(dateStr));
  const pool = seatOnly ? exercises.filter((e) => e.space === 'seat') : exercises.slice();
  const count = 3 + Math.floor(rng() * 2); // 3 또는 4
  const shuffled = shuffle(pool, rng);
  const set = [];
  const usedCats = new Set();
  for (const ex of shuffled) {
    if (usedCats.has(ex.category)) continue;
    set.push(ex);
    usedCats.add(ex.category);
    if (set.length === count) break;
  }
  return set;
}

export function pickRandom(pool, rng = Math.random) {
  return pool[Math.floor(rng() * pool.length)];
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
