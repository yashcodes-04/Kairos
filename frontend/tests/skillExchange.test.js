import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSessionForm } from '../src/services/sessionValidation.js';

const validSession = {
  title: 'React component basics',
  topic: 'Development',
  level: 'Beginner',
  time: 'Saturday · 2:00 PM',
  durationHours: '1',
  durationMinutes: '30',
  seats: '5',
  fee: '149',
  description: 'Build a component and understand its main React patterns.',
};

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

let apiPromise;
async function getApi() {
  globalThis.localStorage = new MemoryStorage();
  apiPromise ||= import('../src/services/api.js');
  const { api } = await apiPromise;
  api.resetToDemoData();
  return api;
}

afterEach(() => {
  globalThis.localStorage = new MemoryStorage();
});

test('accepts a valid paid session and duration in hours and minutes', () => {
  assert.deepEqual(validateSessionForm(validSession), {});
});

test('rejects fee and duration values outside allowed ranges', () => {
  const errors = validateSessionForm({ ...validSession, fee: '300', durationHours: '0', durationMinutes: '0' });
  assert.match(errors.fee, /₹9 to ₹299/);
  assert.match(errors.duration, /up to 12 hours/);
});

test('creates a session with normalized fee and duration details', async () => {
  const api = await getApi();
  const created = await api.createSkillSession({
    ...validSession,
    studentId: 21,
    teacher: 'Ananya Sharma',
    duration: '1 hours 30 minutes',
    fee: 149,
  });
  assert.equal(created.fee, 149);
  assert.equal(created.duration, '1 hours 30 minutes');
});

test('persists paid booking, then cancellation refund in session history', async () => {
  const api = await getApi();
  await api.bookSkillSession(22, 101, { paymentId: 'pay_test_123', amountPaid: 99 });

  const [activeBooking] = await api.getBookedSkillSessions(22);
  assert.equal(activeBooking.id, 101);
  assert.equal(activeBooking.paymentId, 'pay_test_123');
  assert.equal(activeBooking.amountPaid, 99);

  const result = await api.cancelSkillSessionBooking(22, 101);
  assert.match(result.refund.refund_id, /^rfnd_/);
  assert.equal(result.refund.amount, 99);
  assert.equal(result.refund.status, 'Processing');

  assert.deepEqual(await api.getBookedSkillSessions(22), []);
  const [historyEntry] = await api.getBookedSkillSessions(22, { includeCancelled: true });
  assert.equal(historyEntry.bookingStatus, 'Cancelled');
  assert.equal(historyEntry.refund.refund_id, result.refund.refund_id);
});
