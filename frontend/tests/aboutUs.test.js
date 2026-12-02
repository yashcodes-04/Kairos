import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

let apiPromise;
async function getApi() {
  globalThis.localStorage = new MemoryStorage();
  globalThis.window = {
    dispatchEvent: () => {},
  };
  apiPromise ||= import('../src/services/api.js');
  const { api } = await apiPromise;
  api.resetToDemoData();
  return api;
}

afterEach(() => {
  globalThis.localStorage = new MemoryStorage();
});

test('demo recruiter login opens with About Us already submitted', async () => {
  const api = await getApi();
  const user = await api.login({
    email: 'gurpreet@tech.example',
    password: 'password123',
    role: 'Recruiter',
    company: 'Spy Tech',
  });
  assert.equal(user.aboutSubmitted, true);

  const aboutUs = await api.getRecruiterAboutUs(user.id);
  assert.equal(aboutUs.submitted, true);
  assert.equal(aboutUs.companyName, 'Spy Tech');
  assert.equal(aboutUs.managers.length, 1);
});

test('makes Instagram optional & editable, enforces single manager, and locks company email after submit', async () => {
  const api = await getApi();
  const registered = await api.register({
    name: 'Asha Verma',
    email: 'asha@brightcafe.example',
    password: 'Password@123',
    role: 'Recruiter',
    company: 'Bright Cafe',
    jobTitle: 'Founder',
    industry: 'Food & hospitality',
  });
  assert.equal(registered.aboutSubmitted, false);

  const initialAbout = await api.getRecruiterAboutUs(registered.id);
  assert.equal(initialAbout.submitted, false);
  assert.equal(initialAbout.companyName, 'Bright Cafe');

  // Rejects missing compulsory address
  await assert.rejects(
    () =>
      api.saveRecruiterAboutUs(registered.id, {
        companyName: 'Bright Cafe',
        companyAddress: '',
        instagramHandle: '',
        companyEmail: 'hello@brightcafe.example',
        about: 'Cozy campus cafe.',
        managers: [{ name: 'Asha Verma', email: 'asha@brightcafe.example' }],
      }),
    /All compulsory company details must be filled/
  );

  // Rejects multiple managers
  await assert.rejects(
    () =>
      api.saveRecruiterAboutUs(registered.id, {
        companyName: 'Bright Cafe',
        companyAddress: '14 Market Road, Patiala',
        instagramHandle: '',
        companyEmail: 'hello@brightcafe.example',
        about: 'Cozy campus cafe.',
        managers: [
          { name: 'Asha Verma', email: 'asha@brightcafe.example' },
          { name: 'Kabir Gill', email: 'kabir@brightcafe.example' },
        ],
      }),
    /Exactly one manager/
  );

  // Succeeds with Instagram left blank (optional) and 1 manager
  const saved = await api.saveRecruiterAboutUs(registered.id, {
    companyName: 'Bright Cafe Roasters',
    companyAddress: '14 Market Road, Patiala',
    instagramHandle: '',
    companyEmail: 'hello@brightcafe.example',
    about: 'Student-friendly cafe offering flexible weekend barista roles.',
    managers: [{ name: 'Asha Verma', email: 'asha@brightcafe.example' }],
  });

  assert.equal(saved.aboutUs.submitted, true);
  assert.equal(saved.aboutUs.companyName, 'Bright Cafe Roasters');
  assert.equal(saved.aboutUs.instagramHandle, '');
  assert.equal(saved.aboutUs.companyEmail, 'hello@brightcafe.example');

  // Attempt to modify locked fields (including companyEmail) + update manager & optional Instagram
  const updated = await api.saveRecruiterAboutUs(registered.id, {
    companyName: 'Tampered Name',
    companyAddress: 'Tampered Address',
    instagramHandle: '@brightcaferoasters',
    companyEmail: 'tampered@brightcafe.example',
    about: 'Tampered bio',
    managers: [{ name: 'Asha V.', email: 'asha.verma@brightcafe.example' }],
  });

  assert.equal(updated.aboutUs.companyName, 'Bright Cafe Roasters');
  assert.equal(updated.aboutUs.companyAddress, '14 Market Road, Patiala');
  assert.equal(updated.aboutUs.companyEmail, 'hello@brightcafe.example');
  assert.equal(updated.aboutUs.about, 'Student-friendly cafe offering flexible weekend barista roles.');
  assert.equal(updated.aboutUs.instagramHandle, '@brightcaferoasters');
  assert.equal(updated.aboutUs.managers.length, 1);
  assert.equal(updated.aboutUs.managers[0].name, 'Asha V.');
  assert.equal(updated.aboutUs.managers[0].email, 'asha.verma@brightcafe.example');
});
