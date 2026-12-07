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

  // Non-manager recruiter (Founder) profile should NOT be overwritten by About Us manager edits
  const founderProfile = await api.getProfile(registered.id, 'Recruiter');
  assert.equal(founderProfile.name, 'Asha Verma');
  assert.equal(founderProfile.email, 'asha@brightcafe.example');
});

test('syncs manager details bidirectionally between About Us and Settings when recruiter is Manager', async () => {
  const api = await getApi();

  // Demo recruiter (id=1) has job_title: 'Manager'
  const demoUser = await api.login({
    email: 'gurpreet@tech.example',
    password: 'password123',
    role: 'Recruiter',
    company: 'Spy Tech',
  });

  // 1. Editing manager in About Us updates recruiter DB + Settings profile + login credentials
  const aboutSaved = await api.saveRecruiterAboutUs(demoUser.id, {
    instagramHandle: '@spytech.official',
    managers: [{ name: 'Gurpreet Kaur', email: 'gurpreet.kaur@tech.example' }],
  });

  assert.equal(aboutSaved.recruiterSynced, true);
  assert.equal(aboutSaved.user.name, 'Gurpreet Kaur');
  assert.equal(aboutSaved.user.email, 'gurpreet.kaur@tech.example');

  const profileAfterAbout = await api.getProfile(demoUser.id, 'Recruiter');
  assert.equal(profileAfterAbout.name, 'Gurpreet Kaur');
  assert.equal(profileAfterAbout.email, 'gurpreet.kaur@tech.example');

  const reloginWithNewEmail = await api.login({
    email: 'gurpreet.kaur@tech.example',
    password: 'password123',
    role: 'Recruiter',
    company: 'Spy Tech',
  });
  assert.equal(reloginWithNewEmail.name, 'Gurpreet Kaur');

  // 2. Editing manager in Settings updates About Us manager info as well
  const updatedFromSettings = await api.updateProfile({
    userId: demoUser.id,
    role: 'Recruiter',
    profile: {
      name: 'Gurpreet S.',
      email: 'gurpreet.s@tech.example',
      company: 'Spy Tech',
      jobTitle: 'Manager',
      industry: 'Technology',
    },
  });
  assert.equal(updatedFromSettings.name, 'Gurpreet S.');
  assert.equal(updatedFromSettings.email, 'gurpreet.s@tech.example');

  const aboutAfterSettings = await api.getRecruiterAboutUs(demoUser.id);
  assert.equal(aboutAfterSettings.managers[0].name, 'Gurpreet S.');
  assert.equal(aboutAfterSettings.managers[0].email, 'gurpreet.s@tech.example');
});

test('does not overwrite separate About Us manager when non-manager updates Settings', async () => {
  const api = await getApi();
  const hrUser = await api.register({
    name: 'Neha Kapoor',
    email: 'neha@studio.example',
    password: 'Password@123',
    role: 'Recruiter',
    company: 'Pixel Studio',
    jobTitle: 'HR Lead',
    industry: 'Technology',
  });

  await api.saveRecruiterAboutUs(hrUser.id, {
    companyName: 'Pixel Studio',
    companyAddress: '22 Sector 17, Chandigarh',
    instagramHandle: '',
    companyEmail: 'careers@studio.example',
    about: 'Product design studio hiring student interns.',
    managers: [{ name: 'Rohan Malhotra', email: 'rohan.mgr@studio.example' }],
  });

  await api.updateProfile({
    userId: hrUser.id,
    role: 'Recruiter',
    profile: {
      name: 'Neha K.',
      email: 'neha.k@studio.example',
      company: 'Pixel Studio',
      jobTitle: 'HR Lead',
      industry: 'Technology',
    },
  });

  const about = await api.getRecruiterAboutUs(hrUser.id);
  assert.equal(about.managers[0].name, 'Rohan Malhotra');
  assert.equal(about.managers[0].email, 'rohan.mgr@studio.example');
});
