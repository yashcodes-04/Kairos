import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isAcceptanceEmailConfigured,
  resetRejectionEmailTracking,
  sendAcceptanceEmail,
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
  acceptanceTemplateId: 'template_acceptance_test',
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

test('accepts an application and sends acceptance email using separate acceptance template', async () => {
  const api = await getApi();
  await api.applyForJob(1, 21); // Ananya Sharma (ananya@example.com) on Spy Tech job

  const recruiterApps = await api.getRecruiterApplications(1);
  const ananyaApp = recruiterApps.find((item) => item.job_id === 1 && item.student_id === 21);
  assert.ok(ananyaApp);

  const statusRes = await api.updateApplicationStatus(ananyaApp.application_id, 1, 'Accepted');
  assert.equal(statusRes.student.name, 'Ananya Sharma');
  assert.equal(statusRes.student.email, 'ananya@example.com');
  assert.equal(statusRes.companyName, 'Spy Tech');

  const updatedApps = await api.getRecruiterApplications(1);
  const acceptedApp = updatedApps.find((item) => item.application_id === ananyaApp.application_id);
  assert.equal(acceptedApp.status, 'Accepted');

  const sentCalls = [];
  const mockSender = async (serviceId, templateId, params, options) => {
    sentCalls.push({ serviceId, templateId, params, options });
    return { status: 200, text: 'OK' };
  };

  const emailRes = await sendAcceptanceEmail(
    {
      applicationId: ananyaApp.application_id,
      name: statusRes.student.name,
      studentEmail: statusRes.student.email,
      companyName: statusRes.companyName,
      replyTo: statusRes.replyTo,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  assert.equal(emailRes.templateId, VALID_CONFIG.acceptanceTemplateId);
  assert.equal(sentCalls.length, 1);
  assert.equal(sentCalls[0].serviceId, VALID_CONFIG.serviceId);
  assert.equal(sentCalls[0].templateId, VALID_CONFIG.acceptanceTemplateId);
  assert.deepEqual(sentCalls[0].params, {
    name: 'Ananya Sharma',
    student_email: 'ananya@example.com',
    company_name: 'Spy Tech',
  });
  assert.deepEqual(sentCalls[0].options, { publicKey: VALID_CONFIG.publicKey });
});

test('handles acceptance and rejection independently across different students and companies', async () => {
  const api = await getApi();

  // Company 1: Spy Tech -> Accept Ananya Sharma
  await api.applyForJob(1, 21);
  const spyTechApps = await api.getRecruiterApplications(1);
  const spyTechApp = spyTechApps.find((item) => item.job_id === 1 && item.student_id === 21);

  // Company 2: Bright Cafe -> Reject Meera Kapoor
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

  const dispatched = [];
  const mockSender = async (serviceId, templateId, params) => {
    dispatched.push({ serviceId, templateId, params });
    return { status: 200, text: 'OK' };
  };

  const acceptRes = await api.updateApplicationStatus(spyTechApp.application_id, 1, 'Accepted');
  await sendAcceptanceEmail(
    {
      applicationId: spyTechApp.application_id,
      name: acceptRes.student.name,
      studentEmail: acceptRes.student.email,
      companyName: acceptRes.companyName,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  const rejectRes = await api.updateApplicationStatus(brightCafeApp.application_id, secondRecruiter.id, 'Rejected');
  await sendRejectionEmail(
    {
      applicationId: brightCafeApp.application_id,
      name: rejectRes.student.name,
      studentEmail: rejectRes.student.email,
      companyName: rejectRes.companyName,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  assert.equal(dispatched.length, 2);

  // Acceptance email checks
  assert.equal(dispatched[0].serviceId, VALID_CONFIG.serviceId);
  assert.equal(dispatched[0].templateId, VALID_CONFIG.acceptanceTemplateId);
  assert.deepEqual(dispatched[0].params, {
    name: 'Ananya Sharma',
    student_email: 'ananya@example.com',
    company_name: 'Spy Tech',
  });

  // Rejection email checks
  assert.equal(dispatched[1].serviceId, VALID_CONFIG.serviceId);
  assert.equal(dispatched[1].templateId, VALID_CONFIG.templateId);
  assert.deepEqual(dispatched[1].params, {
    name: 'Meera Kapoor',
    student_email: 'meera@example.com',
    company_name: 'Bright Cafe',
  });

  const finalSpyTech = (await api.getRecruiterApplications(1)).find(
    (item) => item.application_id === spyTechApp.application_id
  );
  const finalBrightCafe = (await api.getRecruiterApplications(secondRecruiter.id)).find(
    (item) => item.application_id === brightCafeApp.application_id
  );
  assert.equal(finalSpyTech.status, 'Accepted');
  assert.equal(finalBrightCafe.status, 'Rejected');
});

test('prevents unauthorized acceptance, duplicate acceptance emails, and missing acceptance template ID', async () => {
  const api = await getApi();
  await api.applyForJob(1, 21);
  const recruiterApps = await api.getRecruiterApplications(1);
  const app = recruiterApps.find((item) => item.job_id === 1 && item.student_id === 21);

  await assert.rejects(
    () => api.updateApplicationStatus(app.application_id, 99999, 'Accepted'),
    /Unauthorized/
  );

  const statusRes = await api.updateApplicationStatus(app.application_id, 1, 'Accepted');
  await assert.rejects(
    () => api.updateApplicationStatus(app.application_id, 1, 'Accepted'),
    /final \(Accepted\)/
  );

  assert.equal(
    isAcceptanceEmailConfigured({
      serviceId: 'service_123',
      acceptanceTemplateId: 'your_emailjs_acceptance_template_id',
      publicKey: 'pub_123',
    }),
    false
  );

  await assert.rejects(
    () =>
      sendAcceptanceEmail(
        {
          applicationId: app.application_id,
          name: statusRes.student.name,
          studentEmail: statusRes.student.email,
          companyName: statusRes.companyName,
        },
        {
          config: { ...VALID_CONFIG, acceptanceTemplateId: 'your_emailjs_acceptance_template_id' },
          sender: async () => ({ status: 200, text: 'OK' }),
        }
      ),
    /VITE_EMAILJS_ACCEPTANCE_TEMPLATE_ID/
  );

  let sendCount = 0;
  const mockSender = async () => {
    sendCount += 1;
    return { status: 200, text: 'OK' };
  };

  await sendAcceptanceEmail(
    {
      applicationId: app.application_id,
      name: statusRes.student.name,
      studentEmail: statusRes.student.email,
      companyName: statusRes.companyName,
    },
    { config: VALID_CONFIG, sender: mockSender }
  );

  await assert.rejects(
    () =>
      sendAcceptanceEmail(
        {
          applicationId: app.application_id,
          name: statusRes.student.name,
          studentEmail: statusRes.student.email,
          companyName: statusRes.companyName,
        },
        { config: VALID_CONFIG, sender: mockSender }
      ),
    /already been sent/
  );
  assert.equal(sendCount, 1);

  // Confirm Accepted status remains intact even when email sending throws
  await assert.rejects(
    () =>
      sendAcceptanceEmail(
        {
          applicationId: 999888,
          name: 'Meera Kapoor',
          studentEmail: 'meera@example.com',
          companyName: 'Spy Tech',
        },
        {
          config: VALID_CONFIG,
          sender: async () => {
            throw new Error('Network timeout');
          },
        }
      ),
    /Network timeout/
  );

  const persisted = (await api.getRecruiterApplications(1)).find(
    (item) => item.application_id === app.application_id
  );
  assert.equal(persisted.status, 'Accepted');
});

test('prepareApplicationDecision keeps status Applied until acceptance email finishes sending', async () => {
  const api = await getApi();
  await api.applyForJob(1, 21);

  const recruiterApps = await api.getRecruiterApplications(1);
  const ananyaApp = recruiterApps.find((item) => item.job_id === 1 && item.student_id === 21);
  assert.equal(ananyaApp.status, 'Applied');

  const prepared = await api.prepareApplicationDecision(ananyaApp.application_id, 1, 'Accepted');
  assert.equal(prepared.student.name, 'Ananya Sharma');
  assert.equal(prepared.student.email, 'ananya@example.com');
  assert.equal(prepared.companyName, 'Spy Tech');

  // Status must remain Applied before acceptance email finishes and updateApplicationStatus runs
  const stillApplied = (await api.getRecruiterApplications(1)).find(
    (item) => item.application_id === ananyaApp.application_id
  );
  assert.equal(stillApplied.status, 'Applied');

  let emailCompleted = false;
  await sendAcceptanceEmail(
    {
      applicationId: ananyaApp.application_id,
      name: prepared.student.name,
      studentEmail: prepared.student.email,
      companyName: prepared.companyName,
      replyTo: prepared.replyTo,
    },
    {
      config: VALID_CONFIG,
      sender: async () => {
        const beforeSendDone = (await api.getRecruiterApplications(1)).find(
          (item) => item.application_id === ananyaApp.application_id
        );
        assert.equal(beforeSendDone.status, 'Applied');
        emailCompleted = true;
        return { status: 200, text: 'OK' };
      },
    }
  );

  assert.equal(emailCompleted, true);
  await api.updateApplicationStatus(ananyaApp.application_id, 1, 'Accepted');

  const afterCommit = (await api.getRecruiterApplications(1)).find(
    (item) => item.application_id === ananyaApp.application_id
  );
  assert.equal(afterCommit.status, 'Accepted');
});
