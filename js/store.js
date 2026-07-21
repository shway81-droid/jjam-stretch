// localStorage 래퍼 — 즐겨찾기·최근 사용·음소거 (로그인 없음, 기기별 저장)

const KEY_FAV = 'jjam-stretch:favorites';
const KEY_RECENT = 'jjam-stretch:recent';
const KEY_MUTED = 'jjam-stretch:muted';
const RECENT_MAX = 5;

const memory = new Map();

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return memory.has(key) ? memory.get(key) : fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    memory.set(key, value);
  }
}

export function getFavorites() {
  return read(KEY_FAV, []);
}

export function isFavorite(id) {
  return getFavorites().includes(id);
}

// 토글 후 현재 상태(true=즐겨찾기됨)를 반환
export function toggleFavorite(id) {
  const favs = getFavorites();
  const idx = favs.indexOf(id);
  if (idx >= 0) favs.splice(idx, 1);
  else favs.push(id);
  write(KEY_FAV, favs);
  return idx < 0;
}

// entry: "ex:<id>" 또는 "set:<presetId>"
export function getRecent() {
  return read(KEY_RECENT, []);
}

export function pushRecent(entry) {
  const recent = getRecent().filter((r) => r !== entry);
  recent.unshift(entry);
  write(KEY_RECENT, recent.slice(0, RECENT_MAX));
}

export function isMuted() {
  return read(KEY_MUTED, false);
}

export function setMuted(muted) {
  write(KEY_MUTED, !!muted);
}
