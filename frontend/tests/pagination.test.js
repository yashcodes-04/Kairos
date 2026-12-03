import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paginateItems, RECRUITER_JOBS_PER_PAGE } from '../src/utils/pagination.js';

test('uses 5 job cards per page as default recruiter page size', () => {
  assert.equal(RECRUITER_JOBS_PER_PAGE, 5);
});

test('paginates job listings into pages of 5 cards', () => {
  const jobs = Array.from({ length: 12 }, (_, idx) => ({ id: idx + 1, title: `Job ${idx + 1}` }));

  const page1 = paginateItems(jobs, 1);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.currentPage, 1);
  assert.equal(page1.startItem, 1);
  assert.equal(page1.endItem, 5);
  assert.deepEqual(page1.items.map((j) => j.id), [1, 2, 3, 4, 5]);

  const page2 = paginateItems(jobs, 2);
  assert.equal(page2.currentPage, 2);
  assert.equal(page2.startItem, 6);
  assert.equal(page2.endItem, 10);
  assert.deepEqual(page2.items.map((j) => j.id), [6, 7, 8, 9, 10]);

  const page3 = paginateItems(jobs, 3);
  assert.equal(page3.currentPage, 3);
  assert.equal(page3.startItem, 11);
  assert.equal(page3.endItem, 12);
  assert.deepEqual(page3.items.map((j) => j.id), [11, 12]);
});

test('clamps page number when items shrink or are empty', () => {
  const fiveJobs = Array.from({ length: 5 }, (_, idx) => ({ id: idx + 1 }));
  const clamped = paginateItems(fiveJobs, 2);
  assert.equal(clamped.totalPages, 1);
  assert.equal(clamped.currentPage, 1);
  assert.equal(clamped.items.length, 5);

  const empty = paginateItems([], 3);
  assert.equal(empty.totalPages, 1);
  assert.equal(empty.currentPage, 1);
  assert.equal(empty.startItem, 0);
  assert.equal(empty.endItem, 0);
  assert.deepEqual(empty.items, []);
});
