import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  countUnseenWorkers,
  loadSeenWorkerIds,
  markWorkersAsSeen,
} from '../src/utils/recruitedWorkersSeen.js';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

afterEach(() => {
  delete globalThis.localStorage;
});

test('shows unseen count initially, clears when viewing workers, and stays 0 until a new hire arrives', () => {
  globalThis.localStorage = new MemoryStorage();
  const recruiterId = 1;
  const initialWorkers = [{ application_id: 402, student_name: 'Rohan Mehta' }];

  let seen = loadSeenWorkerIds(recruiterId);
  assert.equal(countUnseenWorkers(initialWorkers, seen, false), 1);

  // Opening Recruited workers clears badge immediately
  assert.equal(countUnseenWorkers(initialWorkers, seen, true), 0);
  seen = markWorkersAsSeen(recruiterId, initialWorkers, seen);

  // Navigating away keeps badge cleared for already-viewed hires
  assert.equal(countUnseenWorkers(initialWorkers, seen, false), 0);
  assert.deepEqual(loadSeenWorkerIds(recruiterId), [402]);

  // Accepting a new worker increments unseen count back to 1
  const updatedWorkers = [
    ...initialWorkers,
    { application_id: 405, student_name: 'Ananya Sharma' },
  ];
  assert.equal(countUnseenWorkers(updatedWorkers, loadSeenWorkerIds(recruiterId), false), 1);
});
