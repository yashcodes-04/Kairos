import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { getRecentlyViewedJobs, recordRecentlyViewedJob } from '../src/utils/recentlyViewedJobs.js';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

beforeEach(() => {
  globalThis.localStorage = new MemoryStorage();
});

afterEach(() => {
  globalThis.localStorage = new MemoryStorage();
});

test('keeps only the 5 most recently viewed unique jobs in order', () => {
  globalThis.localStorage = new MemoryStorage();

  for (let i = 1; i <= 7; i += 1) {
    recordRecentlyViewedJob(1, { id: i, title: `Job ${i}`, company: `Company ${i}` });
  }

  let history = getRecentlyViewedJobs(1);
  assert.deepEqual(history.map((item) => item.id), [7, 6, 5, 4, 3]);

  // Re-opening job 5 moves it to the top without creating a duplicate
  recordRecentlyViewedJob(1, { id: 5, title: 'Job 5', company: 'Company 5' });
  history = getRecentlyViewedJobs(1);
  assert.deepEqual(history.map((item) => item.id), [5, 7, 6, 4, 3]);
});

test('keeps recently viewed histories separate per user ID', () => {
  globalThis.localStorage = new MemoryStorage();

  recordRecentlyViewedJob(1, { id: 10, title: 'Frontend Developer', company: 'Spy Tech' });
  recordRecentlyViewedJob(21, { id: 20, title: 'UI Designer', company: 'Design Co' });

  const rahulHistory = getRecentlyViewedJobs(1);
  const ananyaHistory = getRecentlyViewedJobs(21);
  const emptyHistory = getRecentlyViewedJobs(99);

  assert.deepEqual(rahulHistory.map((item) => item.id), [10]);
  assert.deepEqual(ananyaHistory.map((item) => item.id), [20]);
  assert.deepEqual(emptyHistory, []);
});

test('stores location and hours while remaining compatible with older stored entries', () => {
  globalThis.localStorage = new MemoryStorage();

  // Simulate an older entry saved without location or hours
  globalThis.localStorage.setItem(
    'kairos_recently_viewed_jobs_1',
    JSON.stringify([
      { id: 99, title: 'Legacy Role', company: 'Old Co', type: 'Remote', pay: '200', viewedAt: '2026-12-01T10:00:00.000Z' },
    ])
  );

  recordRecentlyViewedJob(1, {
    id: 1,
    title: 'Frontend Developer',
    company: 'Spy Tech',
    type: 'Hybrid',
    location: 'Village Jansla, near Chitkara University',
    hours: '15-20 hours',
    pay: '250',
  });

  const history = getRecentlyViewedJobs(1);
  assert.equal(history.length, 2);
  assert.equal(history[0].location, 'Village Jansla, near Chitkara University');
  assert.equal(history[0].hours, '15-20 hours');
  assert.equal(history[1].title, 'Legacy Role');
  assert.equal(history[1].location, undefined);
});

test('handles malformed localStorage data gracefully', () => {
  globalThis.localStorage = new MemoryStorage();
  globalThis.localStorage.setItem('kairos_recently_viewed_jobs_1', '{bad-json');

  assert.deepEqual(getRecentlyViewedJobs(1), []);
});
