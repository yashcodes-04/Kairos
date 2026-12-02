import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isEmailJsConfigured,
  isValidEmailAddress,
  resetRejectionEmailTracking,
  sendRejectionEmail,
} from '../src/services/emailService.js';

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

const VALID_CONFIG = {
  serviceId: 'service_kairos_test',
  templateId: 'template_rejection_test',
  publicKey: 'public_key_test_123',
};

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
  resetRejectionEmailTracking();
});

test('rejects an application and sends rejection email with student name, email, and company_name', async () => {
  const api = await getApi();
  await api.applyForJob(1, 21); // Ananya Sharma (ananya@example.com) on Spy Tech job

  const recruiterApps = await api.getRecruiterApplications(1);
  const ananyaApp = recruiterApps.find((item) => item.job_id === 1 && item.student_id === 21);
  assert.ok(ananyaApp);
  assert.equal(ananyaApp.company_name, 'Spy Tech');

  const statusRes = await api.updateApplicationStatus(ananyaApp.application_id, 1, 'Rejected');
  assert.equal(statusRes.student.name, 'Ananya Sharma');
  assert.equal(statusRes.student.email, 'ananya@example.com');
  assert.equal(statusRes.companyName, 'Spy Tech');

  const updatedApps = await api.getRecruiterApplications(1);
  const rejectedApp = updatedApps.find((item) => item.application_id === ananyaApp.application_id);
  assert.equal(rejectedApp.status, 'Rejected');

  const sentCalls = [];
  const mockSender = async (serviceId, templateId, params, options) => {
    sentCalls.push({ serviceId, templateId, params, options });
    return { status: 200, text: 'OK' };
  };

  const emailRes = await sendRejectionEmail(
    {
      applicationId: ananyaApp.application_id,
      name: statusRes.student.name,
      studentEmail: statusRes.student.email,
      companyName: statusRes.companyName,
      replyTo: statusRes.replyTo,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  assert.equal(emailRes.recipient, 'ananya@example.com');
  assert.equal(emailRes.companyName, 'Spy Tech');
  assert.equal(sentCalls.length, 1);
  assert.equal(sentCalls[0].serviceId, VALID_CONFIG.serviceId);
  assert.equal(sentCalls[0].templateId, VALID_CONFIG.templateId);
  assert.deepEqual(sentCalls[0].params, {
    name: 'Ananya Sharma',
    student_email: 'ananya@example.com',
    company_name: 'Spy Tech',
  });
  assert.deepEqual(sentCalls[0].options, { publicKey: VALID_CONFIG.publicKey });
});

test('dynamically changes sender company_name across applications from two different companies', async () => {
  const api = await getApi();

  // Company 1: Spy Tech (existing recruiter id 1, job id 1)
  await api.applyForJob(1, 21);
  const spyTechApps = await api.getRecruiterApplications(1);
  const spyTechApp = spyTechApps.find((item) => item.job_id === 1 && item.student_id === 21);

  // Company 2: Bright Cafe (second registered recruiter + job posting)
  const secondRecruiter = await api.register({
    name: 'Asha Verma',
    email: 'asha@brightcafe.example',
    password: 'Password@123',
    role: 'Recruiter',
    company: 'Bright Cafe',
    jobTitle: 'Founder',
    industry: 'Food & hospitality',
  });
  const secondJob = await api.postJob({
    recruiterId: secondRecruiter.id,
    title: 'Weekend Barista',
    type: 'On-site',
    location: 'Patiala',
    hours: '10-15 hours',
    pay: '180',
    vacancies: 2,
    description: 'Prepare coffee and assist guests.',
  });
  await api.applyForJob(secondJob.id, 23); // Meera Kapoor
  const brightCafeApps = await api.getRecruiterApplications(secondRecruiter.id);
  const brightCafeApp = brightCafeApps.find((item) => item.job_id === secondJob.id && item.student_id === 23);
  assert.equal(brightCafeApp.company_name, 'Bright Cafe');

  const sentCalls = [];
  const mockSender = async (_serviceId, _templateId, params) => {
    sentCalls.push({
      fromNamePreview: `${params.company_name} via Kairos`,
      subjectPreview: `Application Update – ${params.company_name}`,
      params,
    });
    return { status: 200, text: 'OK' };
  };

  const res1 = await api.updateApplicationStatus(spyTechApp.application_id, 1, 'Rejected');
  await sendRejectionEmail(
    {
      applicationId: spyTechApp.application_id,
      name: res1.student.name,
      studentEmail: res1.student.email,
      companyName: res1.companyName,
      replyTo: res1.replyTo,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  const res2 = await api.updateApplicationStatus(brightCafeApp.application_id, secondRecruiter.id, 'Rejected');
  await sendRejectionEmail(
    {
      applicationId: brightCafeApp.application_id,
      name: res2.student.name,
      studentEmail: res2.student.email,
      companyName: res2.companyName,
      replyTo: res2.replyTo,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  assert.equal(sentCalls.length, 2);
  assert.equal(sentCalls[0].fromNamePreview, 'Spy Tech via Kairos');
  assert.equal(sentCalls[0].subjectPreview, 'Application Update – Spy Tech');
  assert.equal(sentCalls[0].params.student_email, 'ananya@example.com');

  assert.equal(sentCalls[1].fromNamePreview, 'Bright Cafe via Kairos');
  assert.equal(sentCalls[1].subjectPreview, 'Application Update – Bright Cafe');
  assert.equal(sentCalls[1].params.student_email, 'meera@example.com');
});

test('includes reply_to only when a verified and authorized HR email or platform fallback is present', async () => {
  const sentCalls = [];
  const mockSender = async (_serviceId, _templateId, params) => {
    sentCalls.push(params);
    return { status: 200, text: 'OK' };
  };

  await sendRejectionEmail(
    {
      applicationId: 7001,
      name: 'Ananya Sharma',
      studentEmail: 'ananya@example.com',
      companyName: 'Spy Tech',
      replyTo: 'hr@spytech.com',
    },
    { config: VALID_CONFIG, sender: mockSender }
  );
  assert.equal(sentCalls[0].reply_to, 'hr@spytech.com');

  await sendRejectionEmail(
    {
      applicationId: 7002,
      name: 'Meera Kapoor',
      studentEmail: 'meera@example.com',
      companyName: 'Bright Cafe',
      replyTo: '',
    },
    { config: VALID_CONFIG, sender: mockSender }
  );
  assert.equal('reply_to' in sentCalls[1], false);
});

test('blocks unauthorized recruiter from rejecting another recruiter application', async () => {
  const api = await getApi();
  await api.applyForJob(1, 21);
  const recruiterApps = await api.getRecruiterApplications(1);
  const ananyaApp = recruiterApps.find((item) => item.job_id === 1 && item.student_id === 21);

  await assert.rejects(
    () => api.updateApplicationStatus(ananyaApp.application_id, 99999, 'Rejected'),
    /Unauthorized/
  );
  await assert.rejects(
    () => api.updateApplicationStatus(ananyaApp.application_id, null, 'Rejected'),
    /Authorization required/
  );
});

test('prevents duplicate rejection updates and duplicate rejection emails', async () => {
  const api = await getApi();
  await api.applyForJob(1, 23); // Meera Kapoor (meera@example.com)
  const recruiterApps = await api.getRecruiterApplications(1);
  const meeraApp = recruiterApps.find((item) => item.job_id === 1 && item.student_id === 23);

  const statusRes = await api.updateApplicationStatus(meeraApp.application_id, 1, 'Rejected');

  await assert.rejects(
    () => api.updateApplicationStatus(meeraApp.application_id, 1, 'Rejected'),
    /final \(Rejected\)/
  );

  let sendCount = 0;
  const mockSender = async () => {
    sendCount += 1;
    return { status: 200, text: 'OK' };
  };

  await sendRejectionEmail(
    {
      applicationId: meeraApp.application_id,
      name: statusRes.student.name,
      studentEmail: statusRes.student.email,
      companyName: statusRes.companyName,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  await assert.rejects(
    () =>
      sendRejectionEmail(
        {
          applicationId: meeraApp.application_id,
          name: statusRes.student.name,
          studentEmail: statusRes.student.email,
          companyName: statusRes.companyName,
        },
        { config: VALID_CONFIG, sender: mockSender }
      ),
    /already been sent/
  );
  assert.equal(sendCount, 1);
});

test('handles missing/invalid email, missing company name, and EmailJS failures without corrupting Rejected status', async () => {
  const api = await getApi();
  await api.applyForJob(2, 21);
  const recruiterApps = await api.getRecruiterApplications(1);
  const app = recruiterApps.find((item) => item.job_id === 2 && item.student_id === 21);

  await api.updateApplicationStatus(app.application_id, 1, 'Rejected');

  assert.equal(isValidEmailAddress('invalid-email'), false);
  assert.equal(isEmailJsConfigured({ serviceId: 'your_emailjs_service_id', templateId: 't', publicKey: 'p' }), false);

  let called = false;
  await assert.rejects(
    () =>
      sendRejectionEmail(
        { applicationId: app.application_id, name: 'Ananya', studentEmail: '', companyName: 'Spy Tech' },
        {
          config: VALID_CONFIG,
          sender: async () => {
            called = true;
          },
        }
      ),
    /missing or invalid/
  );
  assert.equal(called, false);

  await assert.rejects(
    () =>
      sendRejectionEmail(
        { applicationId: app.application_id, name: 'Ananya', studentEmail: 'ananya@example.com', companyName: '' },
        {
          config: VALID_CONFIG,
          sender: async () => {
            called = true;
          },
        }
      ),
    /company name is missing/
  );
  assert.equal(called, false);

  await assert.rejects(
    () =>
      sendRejectionEmail(
        {
          applicationId: app.application_id,
          name: 'Ananya Sharma',
          studentEmail: 'ananya@example.com',
          companyName: 'Spy Tech',
        },
        {
          config: VALID_CONFIG,
          sender: async () => {
            throw { status: 500, text: 'EmailJS service unavailable' };
          },
        }
      ),
    /EmailJS service unavailable/
  );

  // Confirm application status remained Rejected despite EmailJS failure
  const appsAfterFailure = await api.getRecruiterApplications(1);
  const persisted = appsAfterFailure.find((item) => item.application_id === app.application_id);
  assert.equal(persisted.status, 'Rejected');
});
