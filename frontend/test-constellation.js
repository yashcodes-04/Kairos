// Comprehensive end-to-end verification tests for Skill Constellation & Kairos integrations
import { configureStore } from '@reduxjs/toolkit';
import { api } from './src/services/api.js';
import constellationReducer, {
  loadSkillConstellation,
  addConstellationSkill,
  removeConstellationSkill,
} from './src/store/constellationSlice.js';

const testStore = configureStore({
  reducer: { constellation: constellationReducer },
});

if (typeof globalThis.localStorage === 'undefined') {
  const store = {};
  globalThis.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
  };
}
if (typeof globalThis.window === 'undefined') {
  globalThis.window = {
    dispatchEvent: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  globalThis.Event = class Event {};
  globalThis.CustomEvent = class CustomEvent {};
}

const studentActor = { id: 1, role: 'Student', name: 'Rahul Sharma' };
const otherStudentActor = { id: 21, role: 'Student', name: 'Ananya Sharma' };
const recruiterActor = { id: 1, role: 'Recruiter', name: 'Gurpreet Singh' };

async function expectThrows(fn, label) {
  let threw = false;
  try {
    await fn();
  } catch (err) {
    threw = true;
    console.log(`✓ Correctly rejected (${label}): ${err.message}`);
  }
  if (!threw) {
    throw new Error(`Expected operation to fail: ${label}`);
  }
}

async function runTests() {
  console.log('--- Starting Skill Constellation End-to-End Tests ---');
  api.resetToDemoData();

  // 1. Load initial constellation for Rahul (id: 1)
  const initial = await api.getSkillConstellation(1);
  console.log(`✓ Loaded constellation: ${initial.skills.length} skills, ${initial.relationships.length} relationships, ${initial.recommendations.length} recommendations`);
  if (initial.skills.length < 5) throw new Error('Expected seeded skills for Rahul');
  if (!initial.skills.some((s) => s.status === 'verified')) throw new Error('Expected at least 1 verified skill');
  if (!initial.skills.some((s) => s.status === 'developing')) throw new Error('Expected at least 1 developing skill');
  if (!initial.skills.some((s) => s.status === 'discovered')) throw new Error('Expected at least 1 discovered skill');

  // 2. Verify duplicate skill prevention
  await expectThrows(
    () => api.addStudentSkill({ studentId: 1, actor: studentActor, skillId: 4 }),
    'duplicate master skill'
  );
  await expectThrows(
    () => api.addStudentSkill({ studentId: 1, actor: studentActor, customName: '  react  ', category: 'Development' }),
    'duplicate case-insensitive skill name'
  );

  // 3. Add a master skill (API Integration, id: 7) & a custom skill
  const addedApiSkill = await api.addStudentSkill({
    studentId: 1,
    actor: studentActor,
    skillId: 7,
    status: 'developing',
    selfNote: 'Practicing REST client integrations',
  });
  if (addedApiSkill.name !== 'API Integration') throw new Error('Expected API Integration to be added');
  console.log('✓ Added master skill: API Integration (developing)');

  const addedCustomSkill = await api.addStudentSkill({
    studentId: 1,
    actor: studentActor,
    customName: 'TypeScript',
    category: 'Development',
    status: 'discovered',
  });
  console.log(`✓ Added custom skill: ${addedCustomSkill.name} (${addedCustomSkill.category})`);

  // 4. Verify student cannot self-promote a skill to verified without verified evidence
  await expectThrows(
    () => api.updateStudentSkill({ studentId: 1, skillId: 7, actor: studentActor, status: 'verified' }),
    'self-promoting skill to verified'
  );

  // 5. Update skill focus note
  await api.updateStudentSkill({
    studentId: 1,
    skillId: 7,
    actor: studentActor,
    selfNote: 'Built async fetch wrappers and error boundaries',
  });
  console.log('✓ Updated skill focus note');

  // 6. Check available evidence sources (projects, workshops, jobs)
  const sources = await api.getAvailableEvidenceSources(1);
  console.log(`✓ Available evidence sources: ${sources.projects.length} projects, ${sources.workshops.length} workshops, ${sources.jobs.length} accepted jobs`);
  if (sources.projects.length < 2) throw new Error('Expected Rahul projects as available evidence sources');

  // 7. Attach manual certificate evidence (starts Self-submitted, NOT auto-verified)
  const certEvidence = await api.addSkillEvidence({
    studentId: 1,
    skillId: 7,
    actor: studentActor,
    title: 'REST API Design Fundamentals Certificate',
    evidenceType: 'Certificate',
    description: 'Completed REST endpoints, status codes, and auth headers module.',
    referenceUrl: 'https://example.com/cert/123',
    requestVerification: false,
  });
  if (certEvidence.verification_status !== 'Self-submitted') {
    throw new Error('Manual certificate should start as Self-submitted');
  }
  console.log(`✓ Attached certificate evidence: "${certEvidence.title}" (${certEvidence.verification_status})`);

  // 8. Request verification -> Pending review
  const pendingCert = await api.requestEvidenceVerification({
    evidenceId: certEvidence.id,
    studentId: 1,
    actor: studentActor,
  });
  if (pendingCert.verification_status !== 'Pending review') {
    throw new Error('Expected Pending review after verification request');
  }
  console.log('✓ Requested verification -> Pending review');

  // 9. Enforce role & ownership permissions
  await expectThrows(
    () => api.reviewSkillEvidence({ evidenceId: certEvidence.id, reviewer: studentActor, decision: 'Verified' }),
    'student trying to verify own evidence'
  );
  await expectThrows(
    () => api.addStudentSkill({ studentId: 1, actor: otherStudentActor, skillId: 8 }),
    'other student modifying Rahul constellation'
  );
  await expectThrows(
    () => api.removeSkillEvidence({ evidenceId: certEvidence.id, studentId: 1, actor: otherStudentActor }),
    'other student removing Rahul evidence'
  );

  // 10. Recruiter verifies evidence -> automatically promotes skill to verified!
  const verifiedCert = await api.reviewSkillEvidence({
    evidenceId: certEvidence.id,
    reviewer: recruiterActor,
    decision: 'Verified',
    note: 'Clean REST integration evidence.',
  });
  if (verifiedCert.verification_status !== 'Verified') {
    throw new Error('Expected recruiter review to verify evidence');
  }
  const afterVerify = await api.getSkillConstellation(1);
  const apiSkillAfter = afterVerify.skills.find((s) => Number(s.skill_id) === 7);
  if (apiSkillAfter?.status !== 'verified') {
    throw new Error('Expected API Integration to become verified once evidence is verified');
  }
  console.log('✓ Recruiter verified evidence -> API Integration promoted to verified');

  // 11. Reject unsupported Micro-Gig evidence type & verify Workshop evidence flow
  await expectThrows(
    () => api.addSkillEvidence({
      studentId: 1,
      skillId: 4,
      actor: studentActor,
      title: 'Unsupported Evidence',
      evidenceType: 'Micro-Gig',
      sourceId: 'gig:1002',
    }),
    'linking removed Micro-Gig evidence type'
  );

  const workshopSource = sources.workshops.find((w) => w.source_id === 'booking:102') || sources.workshops[sources.workshops.length - 1];
  const workshopEvidence = await api.addSkillEvidence({
    studentId: 1,
    skillId: 14,
    actor: studentActor,
    title: workshopSource.title,
    evidenceType: workshopSource.evidence_type,
    sourceId: workshopSource.source_id,
    description: workshopSource.description,
    requestVerification: true,
  });
  if (workshopEvidence.verification_status !== 'Pending review') {
    throw new Error('Workshop evidence with verification requested should start Pending review');
  }
  await api.reviewSkillEvidence({
    evidenceId: workshopEvidence.id,
    reviewer: recruiterActor,
    decision: 'Verified',
    note: 'Verified workshop participation.',
  });
  await expectThrows(
    () => api.addSkillEvidence({
      studentId: 1,
      skillId: 14,
      actor: studentActor,
      title: workshopSource.title,
      evidenceType: workshopSource.evidence_type,
      sourceId: workshopSource.source_id,
    }),
    'duplicate activity link on the same skill'
  );
  console.log('✓ Linked Skill Exchange workshop as recruiter-verified Figma evidence and prevented duplicate linking');

  // 12. Verify transparent rule-based Pathways & Portfolio synchronization
  const postEvidenceConstellation = await api.getSkillConstellation(1);
  const fullStackPathway = postEvidenceConstellation.pathways.find((p) => p.id === 'fullstack-dev');
  console.log(`✓ Full-Stack pathway progress: ${fullStackPathway.added_count}/${fullStackPathway.total_steps} added, ${fullStackPathway.verified_count} verified`);

  const portfolio = await api.getStudentPortfolio(1);
  if (!portfolio.skills.includes('TypeScript') || !portfolio.skills.includes('API Integration')) {
    throw new Error('Expected constellation skills to sync with student portfolio');
  }
  console.log('✓ Verified portfolio skills stay synchronized with Skill Constellation');

  // 13. Test Recruiter Rejection flow on Pending review evidence
  const pendingEventFinder = postEvidenceConstellation.skills
    .find((s) => Number(s.skill_id) === 4)
    ?.evidence.find((e) => e.verification_status === 'Pending review');
  if (pendingEventFinder) {
    const rejectedRes = await api.reviewSkillEvidence({
      evidenceId: pendingEventFinder.id,
      reviewer: recruiterActor,
      decision: 'Rejected',
      note: 'Please attach live deployment link.',
    });
    if (rejectedRes.verification_status !== 'Rejected') {
      throw new Error('Expected evidence to be marked Rejected');
    }
    console.log('✓ Recruiter rejected pending evidence with reviewer feedback');
  }

  // 14. Remove custom skill & verify cleanup + localStorage persistence
  await api.removeStudentSkill({ studentId: 1, skillId: addedCustomSkill.skill_id, actor: studentActor });
  const afterRemove = await api.getSkillConstellation(1);
  if (afterRemove.skills.some((s) => s.name === 'TypeScript')) {
    throw new Error('Expected TypeScript to be removed');
  }
  const persistedSkills = JSON.parse(globalThis.localStorage.getItem('kairos_student_skills') || '[]');
  const persistedEvidence = JSON.parse(globalThis.localStorage.getItem('kairos_skill_evidence') || '[]');
  if (!persistedSkills.some((s) => Number(s.student_id) === 1 && Number(s.skill_id) === 7)) {
    throw new Error('Expected API Integration to persist in kairos_student_skills');
  }
  if (!persistedEvidence.some((e) => Number(e.student_id) === 1 && e.verification_status === 'Verified')) {
    throw new Error('Expected verified evidence to persist in kairos_skill_evidence');
  }
  console.log('✓ Verified localStorage persistence and history log:', afterRemove.history.length, 'entries');

  // 15. Verify Redux Toolkit constellationSlice thunks
  await testStore.dispatch(loadSkillConstellation(1)).unwrap();
  let reduxState = testStore.getState().constellation;
  if (reduxState.status !== 'succeeded' || !reduxState.data?.skills?.length) {
    throw new Error('Expected Redux constellation slice to load data cleanly');
  }
  await testStore.dispatch(addConstellationSkill({ studentId: 1, actor: studentActor, skillId: 10, status: 'discovered' })).unwrap();
  reduxState = testStore.getState().constellation;
  if (!reduxState.data.skills.some((s) => Number(s.skill_id) === 10)) {
    throw new Error('Expected SQL skill added via Redux thunk');
  }
  await testStore.dispatch(removeConstellationSkill({ studentId: 1, actor: studentActor, skillId: 10 })).unwrap();
  reduxState = testStore.getState().constellation;
  if (reduxState.data.skills.some((s) => Number(s.skill_id) === 10)) {
    throw new Error('Expected SQL skill removed via Redux thunk');
  }
  console.log('✓ Verified Redux Toolkit constellationSlice thunks (load, add, remove)');

  console.log('--- ALL SKILL CONSTELLATION TESTS PASSED CLEANLY! ---');
}

runTests().catch((err) => {
  console.error('❌ Skill Constellation test failed:', err);
  process.exit(1);
});
