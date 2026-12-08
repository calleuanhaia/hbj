import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACHIEVEMENTS,
  getAchievementSummary,
  TOTAL_ACHIEVEMENT_POINTS,
  UnlockedAchievementMap,
} from './achievements';

test('all achievements have spoiler-free English titles, descriptions, and valid points', () => {
  assert.equal(ACHIEVEMENTS.length, 20);
  const seenIds = new Set<string>();
  for (const item of ACHIEVEMENTS) {
    assert.ok(!seenIds.has(item.id), `Duplicate achievement id: ${item.id}`);
    seenIds.add(item.id);
    assert.ok(item.title.length >= 3);
    assert.ok(item.description.length >= 10);
    assert.ok(item.points > 0);
  }

  const cj = ACHIEVEMENTS.find((a) => a.id === 'cj_secret_code');
  assert.ok(cj);
  assert.equal(cj.description.toLowerCase().includes('kurwa'), false);
  assert.equal(cj.title.toLowerCase().includes('kurwa'), false);
});

test('getAchievementSummary computes counts, points, and completion percentage', () => {
  const empty = getAchievementSummary({});
  assert.equal(empty.unlockedCount, 0);
  assert.equal(empty.totalCount, 20);
  assert.equal(empty.earnedPoints, 0);
  assert.equal(empty.totalPoints, TOTAL_ACHIEVEMENT_POINTS);
  assert.equal(empty.completionPct, 0);

  const map: UnlockedAchievementMap = {
    stand_awakened: { id: 'stand_awakened', unlockedAt: 1000 },
    cj_secret_code: { id: 'cj_secret_code', unlockedAt: 2000 },
  };
  const partial = getAchievementSummary(map);
  assert.equal(partial.unlockedCount, 2);
  assert.equal(partial.earnedPoints, 50);
  assert.equal(partial.completionPct, 10);
});
