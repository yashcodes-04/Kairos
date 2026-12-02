import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortJobs,
  formatPostedDate,
  getUniqueLocations,
  parsePayAmount,
} from '../src/utils/jobFilters.js';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

afterEach(() => {
  globalThis.localStorage = new MemoryStorage();
});

const sampleJobs = [
  {
    id: 1,
    title: 'Frontend Developer',
    company: 'Spy Tech',
    type: 'Hybrid',
    location: 'Village Jansla, near Chitkara University',
    pay: '250',
    description: 'Build accessible React UI components using modern tools.',
    created_at: '2026-11-25T10:00:00.000Z',
  },
  {
    id: 2,
    title: 'Database Manager',
    company: 'Alpha Data',
    type: 'Remote',
    location: 'Remote / India',
    pay: '₹220 / hour',
    description: 'Optimize SQL queries and resolve data bugs.',
    created_at: '2026-11-30T10:00:00.000Z',
  },
  {
    id: 3,
    title: 'Campus Barista',
    company: 'Dr Tea Cafe',
    type: 'On-site',
    location: 'Village Jansla, near Chitkara University',
    pay: '180',
    description: 'Serve students and manage counter orders.',
    created_at: '2026-11-28T10:00:00.000Z',
  },
];

test('parses numeric and formatted salary strings safely', () => {
  assert.equal(parsePayAmount('250'), 250);
  assert.equal(parsePayAmount('₹220 / hour'), 220);
  assert.equal(parsePayAmount('Rs 1,500/hr'), 1500);
  assert.equal(parsePayAmount(''), null);
});

test('extracts unique sorted locations from jobs', () => {
  const locations = getUniqueLocations(sampleJobs);
  assert.deepEqual(locations, [
    'Remote / India',
    'Village Jansla, near Chitkara University',
  ]);
});

test('filters by keyword, job type, location, and minimum salary together', () => {
  const byTypeAndLocation = filterAndSortJobs(sampleJobs, {
    workTypeFilter: 'Hybrid',
    locationFilter: 'Village Jansla, near Chitkara University',
    minPay: '240',
  });
  assert.deepEqual(byTypeAndLocation.map((j) => j.id), [1]);

  const byDescriptionKeyword = filterAndSortJobs(sampleJobs, {
    searchTerm: 'SQL',
  });
  assert.deepEqual(byDescriptionKeyword.map((j) => j.id), [2]);
});

test('sorts by newest created_at, highest salary, lowest salary, and company name', () => {
  const newest = filterAndSortJobs(sampleJobs, { sortBy: 'newest' });
  assert.deepEqual(newest.map((j) => j.id), [2, 3, 1]);

  const highestPay = filterAndSortJobs(sampleJobs, { sortBy: 'pay-desc' });
  assert.deepEqual(highestPay.map((j) => j.id), [1, 2, 3]);

  const lowestPay = filterAndSortJobs(sampleJobs, { sortBy: 'pay-asc' });
  assert.deepEqual(lowestPay.map((j) => j.id), [3, 2, 1]);

  const byCompany = filterAndSortJobs(sampleJobs, { sortBy: 'company' });
  assert.deepEqual(byCompany.map((j) => j.company), ['Alpha Data', 'Dr Tea Cafe', 'Spy Tech']);
});

test('supports status tabs and recruiter/industry keyword search', () => {
  const enrichedJobs = sampleJobs.map((job, idx) => ({
    ...job,
    industry: idx === 0 ? 'EdTech' : 'Hospitality',
    recruiter_name: idx === 1 ? 'Priya Nair' : 'Gurpreet Singh',
  }));

  const savedOnly = filterAndSortJobs(enrichedJobs, {
    filterTab: 'saved',
    savedJobIds: [2, 3],
    workTypeFilter: 'On-site',
  });
  assert.deepEqual(savedOnly.map((j) => j.id), [3]);

  const byIndustry = filterAndSortJobs(enrichedJobs, { searchTerm: 'edtech' });
  assert.deepEqual(byIndustry.map((j) => j.id), [1]);

  const byRecruiter = filterAndSortJobs(enrichedJobs, { searchTerm: 'priya' });
  assert.deepEqual(byRecruiter.map((j) => j.id), [2]);
});

test('formats posted dates safely for valid and missing timestamps', () => {
  assert.equal(formatPostedDate(null), 'Posted recently');
  assert.equal(formatPostedDate('not-a-date'), 'Posted recently');
  assert.equal(formatPostedDate(new Date().toISOString()), 'Posted today');
});

test('saves and removes saved jobs via api.saveJob and api.removeSavedJob', async () => {
  globalThis.localStorage = new MemoryStorage();
  const { api } = await import('../src/services/api.js');
  api.resetToDemoData();

  assert.deepEqual(await api.getSavedJobIds(1), []);
  await api.saveJob(1, 2);
  assert.deepEqual(await api.getSavedJobIds(1), [2]);

  await api.removeSavedJob(1, 2);
  assert.deepEqual(await api.getSavedJobIds(1), []);
});
