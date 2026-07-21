// 데이터 무결성 검증 — exercises.json / presets.json
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const exercises = JSON.parse(readFileSync(join(root, 'data', 'exercises.json'), 'utf8'));
const presets = JSON.parse(readFileSync(join(root, 'data', 'presets.json'), 'utf8'));

const CATEGORIES = ['neck', 'shoulder', 'hand', 'back', 'leg', 'eye', 'cross', 'energize', 'balance', 'calm'];
const POSTURES = ['sit', 'stand', 'both'];
const SPACES = ['seat', 'chair', 'desk', 'room', 'partner'];
const MOODS = ['calm', 'energize', 'neutral'];

// PRD §7-1 공간 태그 매핑 (동작 번호 → space)
const SPACE_MAP = new Map();
for (const n of [31, 46, 89]) SPACE_MAP.set(n, 'chair');
for (const n of [40, 48, 83]) SPACE_MAP.set(n, 'desk');
for (const n of [37, 38, 39, 45, 47, 50, 66, 69, 71, 72, 73, 74, 75, 76, 77, 78, 79, 81, 82, 84, 85, 86, 87, 88]) SPACE_MAP.set(n, 'room');
SPACE_MAP.set(90, 'partner');

// PRD §9 프리셋 구성
const PRESET_NUMS = {
  sleepy: [71, 73, 44, 76],
  computer: [1, 10, 15, 21, 24],
  eyes: [55, 51, 54, 58],
  focus: [92, 96, 61, 63],
  rainy: [73, 74, 81, 86, 90],
  calm: [91, 93, 94, 100],
};

test('동작이 정확히 100개이고 id/num 중복이 없다', () => {
  assert.equal(exercises.length, 100);
  assert.equal(new Set(exercises.map((e) => e.id)).size, 100);
  assert.equal(new Set(exercises.map((e) => e.num)).size, 100);
  const nums = exercises.map((e) => e.num).sort((a, b) => a - b);
  assert.deepEqual(nums, Array.from({ length: 100 }, (_, i) => i + 1));
});

test('모든 동작이 필수 필드와 스키마를 만족한다', () => {
  for (const e of exercises) {
    const ctx = `동작 #${e.num} (${e.id})`;
    assert.equal(typeof e.id, 'string', ctx);
    assert.ok(e.id.length > 0, ctx);
    assert.ok(Number.isInteger(e.num) && e.num >= 1 && e.num <= 100, ctx);
    assert.equal(typeof e.name, 'string', ctx);
    assert.ok(e.name.length > 0, ctx);
    assert.ok(CATEGORIES.includes(e.category), `${ctx}: category=${e.category}`);
    assert.equal(typeof e.purpose, 'string', ctx);
    assert.ok(e.purpose.length > 0, ctx);
    assert.equal(typeof e.benefit, 'string', ctx);
    assert.ok(e.benefit.length > 0, ctx);
    assert.ok(POSTURES.includes(e.posture), `${ctx}: posture=${e.posture}`);
    assert.ok(SPACES.includes(e.space), `${ctx}: space=${e.space}`);
    assert.ok(MOODS.includes(e.mood), `${ctx}: mood=${e.mood}`);
    assert.ok(typeof e.durationSec === 'number' && e.durationSec > 0, ctx);
    assert.ok(Number.isInteger(e.reps) && e.reps >= 1, ctx);
    assert.ok(typeof e.holdSec === 'number' && e.holdSec >= 0, ctx);
    assert.equal(typeof e.sides, 'boolean', ctx);
    assert.ok(Array.isArray(e.steps) && e.steps.length >= 1 && e.steps.length <= 3, ctx);
    for (const s of e.steps) {
      assert.equal(typeof s, 'string', ctx);
      assert.ok(s.length > 0, ctx);
    }
    assert.equal(typeof e.caution, 'string', ctx);
    assert.ok(e.caution.length > 0, ctx);
    assert.equal(typeof e.icon, 'string', ctx);
    assert.ok(e.icon.length > 0, ctx);
    assert.ok(e.figure && ['pose', 'emoji'].includes(e.figure.type), `${ctx}: figure`);
    if (e.figure.type === 'emoji') {
      assert.ok(['blink', 'breathe', 'arrow-lr', 'arrow-ud', 'zoom'].includes(e.figure.motion), `${ctx}: figure.motion=${e.figure.motion}`);
    }
  }
});

test('공간 태그가 PRD §7-1 매핑과 일치한다', () => {
  for (const e of exercises) {
    const expected = SPACE_MAP.get(e.num) || 'seat';
    assert.equal(e.space, expected, `동작 #${e.num} (${e.name}): space는 ${expected}여야 함`);
  }
});

test('카테고리별로 정확히 10개씩 있다', () => {
  for (const cat of CATEGORIES) {
    const count = exercises.filter((e) => e.category === cat).length;
    assert.equal(count, 10, `${cat}: ${count}개`);
  }
});

test('프리셋 8종이 PRD §9와 일치하고 참조가 유효하다', () => {
  assert.equal(presets.length, 8);
  const ids = presets.map((p) => p.id);
  assert.deepEqual(new Set(ids).size, 8);
  for (const [id, nums] of Object.entries(PRESET_NUMS)) {
    const p = presets.find((x) => x.id === id);
    assert.ok(p, `프리셋 ${id} 없음`);
    assert.deepEqual(p.nums, nums, `프리셋 ${id} 구성`);
    for (const n of p.nums) {
      assert.ok(exercises.some((e) => e.num === n), `프리셋 ${id}: 동작 #${n} 없음`);
    }
    assert.equal(typeof p.name, 'string');
    assert.ok(p.estMin > 0);
  }
  const daily = presets.find((p) => p.id === 'daily');
  assert.equal(daily?.kind, 'daily');
  const roulette = presets.find((p) => p.id === 'roulette');
  assert.equal(roulette?.kind, 'roulette');
});

test('브레인짐(cross) 계열에 과학적 단정 표현이 없다', () => {
  const banned = ['좌우뇌', '두뇌 통합', '뇌 통합', '좌뇌', '우뇌'];
  for (const e of exercises.filter((x) => x.category === 'cross')) {
    const text = [e.purpose, e.benefit, ...e.steps].join(' ');
    for (const b of banned) {
      assert.ok(!text.includes(b), `동작 #${e.num} (${e.name}): 금지 표현 "${b}" 포함`);
    }
  }
});
