// random.js 순수 로직 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mulberry32, hashString, dailySet, pickRandom } from '../js/random.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const exercises = JSON.parse(readFileSync(join(root, 'data', 'exercises.json'), 'utf8'));

test('mulberry32는 같은 시드에서 같은 수열을 만든다', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  for (let i = 0; i < 10; i++) assert.equal(a(), b());
});

test('hashString은 결정적이고 문자열별로 다르다', () => {
  assert.equal(hashString('2026-07-21'), hashString('2026-07-21'));
  assert.notEqual(hashString('2026-07-21'), hashString('2026-07-22'));
});

test('dailySet: 같은 날짜면 같은 세트', () => {
  const a = dailySet(exercises, '2026-07-21', false);
  const b = dailySet(exercises, '2026-07-21', false);
  assert.deepEqual(a.map((e) => e.id), b.map((e) => e.id));
});

test('dailySet: 3~4개, 카테고리 중복 없음', () => {
  for (const date of ['2026-07-21', '2026-07-22', '2026-01-01', '2026-12-31']) {
    const set = dailySet(exercises, date, false);
    assert.ok(set.length >= 3 && set.length <= 4, `${date}: ${set.length}개`);
    const cats = set.map((e) => e.category);
    assert.equal(new Set(cats).size, cats.length, `${date}: 카테고리 중복`);
  }
});

test('dailySet: seatOnly면 전부 seat 동작', () => {
  for (const date of ['2026-07-21', '2026-03-02', '2026-11-11']) {
    const set = dailySet(exercises, date, true);
    assert.ok(set.every((e) => e.space === 'seat'), `${date}: seat 아님`);
  }
});

test('dailySet: 날짜가 다르면 대체로 다른 세트', () => {
  const sets = new Set();
  for (let d = 1; d <= 20; d++) {
    const date = `2026-07-${String(d).padStart(2, '0')}`;
    sets.add(dailySet(exercises, date, false).map((e) => e.id).join(','));
  }
  assert.ok(sets.size >= 15, `20일 중 서로 다른 세트 ${sets.size}개`);
});

test('pickRandom: 풀 안에서 하나를 뽑는다', () => {
  const rng = mulberry32(7);
  for (let i = 0; i < 50; i++) {
    const picked = pickRandom(exercises, rng);
    assert.ok(exercises.includes(picked));
  }
});
