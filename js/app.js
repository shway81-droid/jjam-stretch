// 부트스트랩 · 해시 라우팅 · 홈 화면 렌더
import { loadData, CATEGORY_LABELS, SPACE_LABELS, POSTURE_LABELS, durationLabel } from './data.js';
import * as store from './store.js';
import { dailySet } from './random.js';

const $ = (sel) => document.querySelector(sel);

const state = {
  data: null,
  catFilter: 'all',
  spaceFilter: 'all',
  favOnly: false,
  search: '',
};

// ── 화면 전환 ──────────────────────────────────────────────

function showScreen(name) {
  $('#screen-home').hidden = name !== 'home';
  $('#screen-play').hidden = name !== 'play';
  window.scrollTo(0, 0);
}

async function route() {
  const hash = location.hash || '#/';
  const { exercises, presets } = state.data;

  if (hash.startsWith('#/play/')) {
    const id = decodeURIComponent(hash.slice('#/play/'.length));
    const ex = exercises.find((e) => e.id === id);
    if (!ex) { location.hash = '#/'; return; }
    store.pushRecent(`ex:${id}`);
    showScreen('play');
    const player = await import('./player.js');
    player.playExercise($('#screen-play'), ex, { onExit: goHome });
    return;
  }

  if (hash.startsWith('#/set/')) {
    const pid = decodeURIComponent(hash.slice('#/set/'.length));
    let list = null;
    let title = '';
    if (pid === 'daily') {
      const today = new Date().toISOString().slice(0, 10);
      list = dailySet(exercises, today, seatOnly());
      title = '🎯 오늘의 랜덤 스트레칭';
    } else {
      const preset = presets.find((p) => p.id === pid);
      if (preset && preset.nums) {
        list = preset.nums.map((n) => exercises.find((e) => e.num === n)).filter(Boolean);
        title = `${preset.emoji} ${preset.name}`;
      }
    }
    if (!list || !list.length) { location.hash = '#/'; return; }
    store.pushRecent(`set:${pid}`);
    showScreen('play');
    const player = await import('./player.js');
    player.playSet($('#screen-play'), title, list, { onExit: goHome });
    return;
  }

  // 홈
  stopPlayer();
  showScreen('home');
  renderRecent();
}

function goHome() {
  if (location.hash && location.hash !== '#/') location.hash = '#/';
  else route();
}

async function stopPlayer() {
  const mod = await import('./player.js').catch(() => null);
  mod?.stop?.();
}

function seatOnly() {
  return $('#seat-only').checked;
}

// ── 홈: 게임 메뉴 버튼 8종 ─────────────────────────────────

function renderMenu() {
  const grid = $('#menu-grid');
  grid.innerHTML = '';
  state.data.presets.forEach((p, i) => {
    const btn = document.createElement('button');
    btn.className = `menu-btn menu-c${i % 8}`;
    btn.type = 'button';
    btn.innerHTML = `
      <span class="menu-emoji">${p.emoji}</span>
      <span class="menu-name">${p.name}</span>
      <span class="menu-desc">${p.desc || ''}</span>
      <span class="menu-time">⏱ 약 ${p.estMin}분</span>`;
    btn.addEventListener('click', () => launchPreset(p));
    grid.appendChild(btn);
  });
}

async function launchPreset(preset) {
  if (preset.kind === 'roulette') {
    const pool = filterPool(state.data.exercises);
    const roulette = await import('./roulette.js');
    roulette.openRoulette(pool);
    return;
  }
  location.hash = `#/set/${preset.id}`;
}

function filterPool(exercises) {
  return seatOnly() ? exercises.filter((e) => e.space === 'seat') : exercises;
}

// ── 홈: 최근 사용 ──────────────────────────────────────────

function renderRecent() {
  const entries = store.getRecent();
  const section = $('#recent-section');
  const row = $('#recent-row');
  section.hidden = entries.length === 0;
  row.innerHTML = '';
  const { exercises, presets } = state.data;
  for (const entry of entries) {
    const [kind, id] = [entry.slice(0, entry.indexOf(':')), entry.slice(entry.indexOf(':') + 1)];
    let emoji = '❓', name = '';
    if (kind === 'ex') {
      const ex = exercises.find((e) => e.id === id);
      if (!ex) continue;
      emoji = ex.icon; name = ex.name;
    } else {
      if (id === 'daily') { emoji = '🎯'; name = '오늘의 랜덤'; }
      else {
        const p = presets.find((x) => x.id === id);
        if (!p) continue;
        emoji = p.emoji; name = p.name;
      }
    }
    const btn = document.createElement('button');
    btn.className = 'recent-chip';
    btn.type = 'button';
    btn.innerHTML = `<span>${emoji}</span> ${name}`;
    btn.addEventListener('click', () => {
      const target = kind === 'ex' ? `#/play/${id}` : `#/set/${id}`;
      if (location.hash === target) route();
      else location.hash = target;
    });
    row.appendChild(btn);
  }
}

// ── 홈: 전체 동작 그리드 + 필터 ────────────────────────────

function renderChips() {
  const catChips = $('#cat-chips');
  catChips.innerHTML = '';
  const cats = [['all', '전체'], ...Object.entries(CATEGORY_LABELS)];
  for (const [key, label] of cats) {
    catChips.appendChild(makeChip(label, key === state.catFilter, () => {
      state.catFilter = key;
      renderChips(); renderGrid();
    }));
  }
  const spaceChips = $('#space-chips');
  spaceChips.innerHTML = '';
  const spaces = [['all', '어디서든'], ...Object.entries(SPACE_LABELS)];
  for (const [key, label] of spaces) {
    spaceChips.appendChild(makeChip(label, key === state.spaceFilter, () => {
      state.spaceFilter = key;
      renderChips(); renderGrid();
    }));
  }
  const favBtn = $('#fav-only');
  favBtn.classList.toggle('active', state.favOnly);
  favBtn.setAttribute('aria-pressed', String(state.favOnly));
}

function makeChip(label, active, onClick) {
  const chip = document.createElement('button');
  chip.className = 'chip' + (active ? ' active' : '');
  chip.type = 'button';
  chip.textContent = label;
  chip.addEventListener('click', onClick);
  return chip;
}

function filteredExercises() {
  const q = state.search.trim().toLowerCase();
  return state.data.exercises.filter((e) => {
    if (state.catFilter !== 'all' && e.category !== state.catFilter) return false;
    if (state.spaceFilter !== 'all' && e.space !== state.spaceFilter) return false;
    if (state.favOnly && !store.isFavorite(e.id)) return false;
    if (q && !`${e.name} ${e.purpose} ${e.benefit}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderGrid() {
  const grid = $('#card-grid');
  grid.innerHTML = '';
  const list = filteredExercises();
  $('#lib-count').textContent = `${list.length}개`;
  if (!list.length) {
    grid.innerHTML = '<p class="empty">조건에 맞는 동작이 없어요 🙈</p>';
    return;
  }
  for (const ex of list) {
    grid.appendChild(makeCard(ex));
  }
}

function makeCard(ex) {
  const card = document.createElement('div');
  card.className = 'ex-card';
  card.innerHTML = `
    <button class="ex-card-main" type="button">
      <span class="ex-icon">${ex.icon}</span>
      <span class="ex-name">${ex.name}</span>
      <span class="ex-badges">
        <span class="badge badge-time">⏱ ${durationLabel(ex.durationSec)}</span>
        <span class="badge badge-posture">${POSTURE_LABELS[ex.posture]}</span>
        <span class="badge badge-space">${SPACE_LABELS[ex.space]}</span>
      </span>
    </button>
    <button class="fav-toggle ${store.isFavorite(ex.id) ? 'on' : ''}" type="button" aria-label="즐겨찾기">${store.isFavorite(ex.id) ? '⭐' : '☆'}</button>`;
  card.querySelector('.ex-card-main').addEventListener('click', () => {
    location.hash = `#/play/${ex.id}`;
  });
  const favBtn = card.querySelector('.fav-toggle');
  favBtn.addEventListener('click', () => {
    const on = store.toggleFavorite(ex.id);
    favBtn.classList.toggle('on', on);
    favBtn.textContent = on ? '⭐' : '☆';
    if (state.favOnly) renderGrid();
  });
  return card;
}

// ── 음소거 ─────────────────────────────────────────────────

function renderMute() {
  $('#mute-btn').textContent = store.isMuted() ? '🔇' : '🔊';
}

// ── 초기화 ─────────────────────────────────────────────────

async function init() {
  state.data = await loadData();
  renderMenu();
  renderChips();
  renderGrid();
  renderRecent();
  renderMute();

  $('#search').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderGrid();
  });
  $('#fav-only').addEventListener('click', () => {
    state.favOnly = !state.favOnly;
    renderChips(); renderGrid();
  });
  $('#fav-roulette').addEventListener('click', async () => {
    const favs = store.getFavorites();
    const pool = state.data.exercises.filter((e) => favs.includes(e.id));
    if (!pool.length) { alert('먼저 ⭐를 눌러 즐겨찾기를 담아 주세요!'); return; }
    const roulette = await import('./roulette.js');
    roulette.openRoulette(pool);
  });
  $('#mute-btn').addEventListener('click', () => {
    store.setMuted(!store.isMuted());
    renderMute();
  });

  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

init();
