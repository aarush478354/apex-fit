import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as f from '../src/utils/fitnessCalculations.js';

const log = (...sets) => ({ date: '2026-01-01', sets: sets.map(([weight, reps]) => ({ weight, reps })) });

test('1RM, volume, ratio and edge cases', () => {
  assert.equal(f.calculateEpley1RM(100, 9), 130);
  assert.equal(f.calculateEpley1RM(0, 10), 0);
  assert.equal(f.calculateEpley1RM('', undefined), 0);
  assert.equal(f.calculateSessionVolume([{ weight: 100, reps: 5 }, { weight: 100, reps: 5, done: false }, { weight: 50, reps: 5, warmup: true }]), 500);
  assert.equal(f.calculateSessionVolume(undefined), 0);
  assert.equal(f.calculateRelativeStrength(150, 75), 2);
  assert.equal(f.calculateRelativeStrength(150, 0), null);
});

test('progressive overload rules', () => {
  const run = (...logs) => f.evaluateProgressiveOverload(logs);
  assert.equal(run().action, 'start');
  assert.equal(run(log([60, 12])).shouldProgress, false);
  assert.equal(run(log([60, 12]), log([50, 15], [60, 12])).shouldProgress, true);
  assert.equal(run(log([55, 12]), log([60, 12])).shouldProgress, false);
  assert.equal(run(log([60, 12]), log([60, 7])).action, 'maintain');
  assert.equal(run(log([60, 12]), log([60, 10])).action, 'add-reps');
  assert.equal(run(log([0, 12]), log([0, 13])).shouldProgress, true);
});

test('records', () => {
  assert.equal(f.isPersonalRecord(100, 5, []), false);
  assert.equal(f.isPersonalRecord(105, 5, [log([100, 5])]), true);
  assert.equal(f.isPersonalRecord(100, 5, [log([100, 5])]), false);
});
