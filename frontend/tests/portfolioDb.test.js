import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { clearPortfolioStorage, getPortfolioRecord, savePortfolioRecord } from '../src/utils/portfolioDb.js';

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
  await clearPortfolioStorage();
  return api;
}

afterEach(async () => {
  globalThis.localStorage = new MemoryStorage();
  await clearPortfolioStorage();
});

test('stores and retrieves portfolio record fields and blobs', async () => {
  const imageBlob = new Blob(['fake-image-bytes'], { type: 'image/jpeg' });
  const resumeBlob = new Blob(['fake-pdf-bytes'], { type: 'application/pdf' });

  await savePortfolioRecord(1, {
    bio: 'Building clean React interfaces.',
    skills: ['React', 'CSS'],
    projects: [{ title: 'Kairos', stack: 'React', description: 'Student portal' }],
    resumeLabel: 'resume.pdf',
    resumeFile: resumeBlob,
    profileImage: imageBlob,
  });

  const record = await getPortfolioRecord(1);
  assert.equal(record.studentId, 1);
  assert.equal(record.bio, 'Building clean React interfaces.');
  assert.deepEqual(record.skills, ['React', 'CSS']);
  assert.equal(record.resumeLabel, 'resume.pdf');
  assert.equal(record.resumeFile.size, resumeBlob.size);
  assert.equal(record.profileImage.size, imageBlob.size);
});

test('api.updateStudentPortfolio and api.uploadStudentResume persist bio, skills, resume, and profile picture', async () => {
  const api = await getApi();
  const avatarBlob = new Blob(['avatar'], { type: 'image/jpeg' });
  const resumeFile = new File(['%PDF-1.4'], 'Rahul_Resume.pdf', { type: 'application/pdf' });

  await api.updateStudentPortfolio(1, {
    bio: 'Frontend developer focused on accessible React UIs.',
    skills: ['React', 'JavaScript'],
    resumeLabel: 'Rahul_Resume.pdf',
    projects: [{ title: 'Portfolio', stack: 'React', description: 'Personal site with projects.' }],
    profileImage: avatarBlob,
  });
  await api.uploadStudentResume(1, resumeFile);

  const portfolio = await api.getStudentPortfolio(1);
  assert.equal(portfolio.bio, 'Frontend developer focused on accessible React UIs.');
  assert.deepEqual(portfolio.skills, ['React', 'JavaScript']);
  assert.equal(portfolio.resumeLabel, 'Rahul_Resume.pdf');
  assert.equal(portfolio.resumeFile.name, 'Rahul_Resume.pdf');
  assert.equal(portfolio.profileImage.size, avatarBlob.size);

  // Removing profile picture clears it without erasing resume or bio
  await api.updateStudentPortfolio(1, {
    bio: portfolio.bio,
    skills: portfolio.skills,
    resumeLabel: portfolio.resumeLabel,
    projects: portfolio.projects,
    profileImage: null,
  });

  const updated = await api.getStudentPortfolio(1);
  assert.equal(updated.profileImage, null);
  assert.equal(updated.resumeFile.name, 'Rahul_Resume.pdf');
});
