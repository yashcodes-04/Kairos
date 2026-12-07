// In-Memory Mock Service for Kairos (State-driven for React evaluations)
import { isStrongPassword, PASSWORD_REQUIREMENT_MESSAGE } from './passwordRules.js';
import { clearPortfolioStorage, getPortfolioRecord, savePortfolioRecord } from '../utils/portfolioDb.js';
import {
  SKILL_CATEGORIES,
  EVIDENCE_TYPES,
  INITIAL_MASTER_SKILLS,
  INITIAL_SKILL_RELATIONSHIPS,
  PATHWAY_DEFINITIONS,
  INITIAL_STUDENT_SKILLS,
  INITIAL_SKILL_EVIDENCE,
  INITIAL_SKILL_HISTORY,
} from './constellationData.js';

const INITIAL_STUDENTS = [
  { id: 1, full_name: 'Rahul Sharma', email: 'rahul@example.com', password: 'password123', college: 'Chitkara University, Punjab Campus', course: 'BCA', availability: 'Weekdays', bio: 'Frontend-focused BCA student who enjoys turning ideas into useful, accessible interfaces. Currently building experience through part-time roles and peer learning.', skills: ['React', 'JavaScript', 'CSS', 'Figma', 'Git'], resume_label: 'Rahul_Sharma_Resume.pdf', projects: [{ title: 'Campus event finder', stack: 'React · REST API', description: 'A responsive student event discovery app with search and category filters.', repoUrl: 'https://github.com/', liveUrl: '' }, { title: 'Cafe ordering interface', stack: 'HTML · CSS · JavaScript', description: 'A mobile-first ordering flow designed for quick counter pickups.', repoUrl: '', liveUrl: '' }] },
  { id: 21, full_name: 'Ananya Sharma', email: 'ananya@example.com', password: 'password123', college: 'Chitkara University, Punjab Campus', course: 'B.Des', availability: 'Weekends', bio: 'Design student exploring thoughtful product interfaces and visual systems.', skills: ['Figma', 'UI design', 'Canva'], resume_label: 'Ananya_Sharma_Resume.pdf', projects: [{ title: 'Study planner', stack: 'Figma · UX research', description: 'A simple planning concept for students balancing classes and projects.', repoUrl: '', liveUrl: '' }] },
  { id: 22, full_name: 'Rohan Mehta', email: 'rohan@example.com', password: 'password123', college: 'Chitkara University, Punjab Campus', course: 'B.Tech CSE', availability: 'Weekends', bio: 'Computer science student interested in clear explanations and strong JavaScript foundations.', skills: ['JavaScript', 'React', 'Problem solving'], resume_label: 'Rohan_Mehta_Resume.pdf', projects: [{ title: 'Interview pattern notes', stack: 'JavaScript · Markdown', description: 'A collection of practical coding patterns for student interviews.', repoUrl: '', liveUrl: '' }] },
  { id: 23, full_name: 'Meera Kapoor', email: 'meera@example.com', password: 'password123', college: 'Chitkara University, Punjab Campus', course: 'BBA', availability: 'Weekdays', bio: 'Business student building a practical personal brand through campus projects and community work.', skills: ['Content strategy', 'Canva', 'Communication'], resume_label: 'Meera_Kapoor_Resume.pdf', projects: [{ title: 'Campus creator guide', stack: 'Canva · Content', description: 'A starter guide for students presenting their skills online.', repoUrl: '', liveUrl: '' }] },
];

const INITIAL_RECRUITERS = [
  {
    recruiter_id: 1,
    full_name: 'Gurpreet Singh',
    email: 'gurpreet@tech.example',
    password: 'password123',
    company_name: 'Spy Tech',
    job_title: 'Manager',
    industry: 'Tech',
    aboutUs: {
      companyName: 'Spy Tech',
      managers: [{ name: 'Gurpreet Singh', email: 'gurpreet@tech.example' }],
      companyAddress: 'SCO 42, Sector 17, Chandigarh, 160017',
      instagramHandle: '@spytech.official',
      companyEmail: 'careers@spytech.example',
      about: 'Spy Tech builds modern web and database products with student developers through flexible hybrid internships and part-time roles.',
      submitted: true,
      submittedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
    },
  },
];

const INITIAL_JOBS = [
  { id: 1, recruiter_id: 1, title: 'Frontend Developer', work_type: 'Hybrid', location: 'Village Jansla, near Chitkara University', hours: '15-20 hours', pay: '250', vacancies: 1, description: 'Helps to develop Frontend Using AI tools, must have good Design knowledge.', status: 'Active', created_at: new Date(Date.now() - 6 * 86400000).toISOString() },
  { id: 2, recruiter_id: 1, title: 'Database Manager', work_type: 'Hybrid', location: 'Village Jansla, near Chitkara University', hours: '6-10 hours', pay: '220', vacancies: 1, description: 'Helps in database bugs finding and must know about database queries and optimisations.', status: 'Active', created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
];

const INITIAL_SKILL_SESSIONS = [
  { id: 101, student_id: 1, title: 'React hooks, made practical', teacher: 'Rahul Sharma', topic: 'Development', level: 'Intermediate', time: 'Wednesday · 5:00 PM', duration: '60 min', seats: 3, fee: 99, color: 'teal', description: 'Build a small counter and learn when to use useState, useEffect, and custom hooks.', meetingLink: '' },
  { id: 102, student_id: 21, title: 'Figma for first portfolios', teacher: 'Ananya Sharma', topic: 'Design', level: 'Beginner', time: 'Saturday · 11:00 AM', duration: '75 min', seats: 4, fee: 99, color: 'gold', description: 'Learn a simple workflow to design your first portfolio screen with Figma.', meetingLink: '' },
  { id: 103, student_id: 22, title: 'JavaScript interview patterns', teacher: 'Rohan Mehta', topic: 'Development', level: 'Intermediate', time: 'Sunday · 4:00 PM', duration: '60 min', seats: 2, fee: 199, color: 'blue', description: 'Practice common array, string, and object questions with a calm problem-solving approach.', meetingLink: '' },
  { id: 104, student_id: 23, title: 'Build your personal brand', teacher: 'Meera Kapoor', topic: 'Career', level: 'All levels', time: 'Monday · 6:30 PM', duration: '45 min', seats: 7, fee: 199, color: 'coral', description: 'Turn your projects and interests into a profile that recruiters can understand quickly.', meetingLink: '' },
];

const DEFAULT_SESSION_FEE = 99;
const MIN_SESSION_FEE = 9;
const MAX_SESSION_FEE = 299;
const normalizeSessionFee = (fee) => {
  const value = Number(fee);
  return Number.isInteger(value) && value >= MIN_SESSION_FEE && value <= MAX_SESSION_FEE ? value : DEFAULT_SESSION_FEE;
};

const INITIAL_APPLICATIONS = [
  { id: 401, job_id: 1, student_id: 1, status: 'Applied', created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 402, job_id: 1, student_id: 22, status: 'Accepted', created_at: new Date(Date.now() - 2 * 86400000).toISOString() },
];

const INITIAL_SESSION_BOOKINGS = [
  { id: 501, student_id: 21, session_id: 101 },
  { id: 502, student_id: 1, session_id: 102 },
];

const INITIAL_GIGS = [
  {
    id: 1001,
    recruiter_id: 1,
    company_name: 'Spy Tech',
    recruiter_name: 'Gurpreet Singh',
    recruiter_email: 'gurpreet@tech.example',
    title: 'Figma UI Redesign for Student Portal',
    description: 'We need a clean, modern Figma redesign of our student portal dashboard overview. Create 3 responsive frames (Desktop, Tablet, Mobile) with Auto-Layout, consistent typography, and accessible color contrast tokens.',
    category: 'Design',
    skills: ['Figma', 'UI/UX', 'Mobile Design'],
    budget: 2500,
    deadline: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    deliverables: 'Shareable Figma link with edit/view access, organized frames, design tokens, and components style sheet.',
    vacancies: 1,
    status: 'Open',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    id: 1002,
    recruiter_id: 1,
    company_name: 'Spy Tech',
    recruiter_name: 'Gurpreet Singh',
    recruiter_email: 'gurpreet@tech.example',
    title: 'Interactive React Data Filter Component',
    description: 'Build an accessible, modular React multi-filter component with tag pills, search debouncing, and reset functionality. Should integrate cleanly with standard props and have responsive CSS.',
    category: 'Development',
    skills: ['React', 'JavaScript', 'CSS'],
    budget: 3500,
    deadline: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0],
    deliverables: 'GitHub repository or CodeSandbox URL with reusable component code, sample mock data integration, and README usage guide.',
    vacancies: 1,
    status: 'Open',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 1003,
    recruiter_id: 1,
    company_name: 'Spy Tech',
    recruiter_name: 'Gurpreet Singh',
    recruiter_email: 'gurpreet@tech.example',
    title: 'Campus Hackathon Promo Reel',
    description: 'Edit a 45-second high-energy vertical video for social media channels using provided raw speaker clips, b-roll footage, animated titles, and upbeat royalty-free music.',
    category: 'Video & Media',
    skills: ['Video Editing', 'Premiere Pro', 'CapCut'],
    budget: 1800,
    deadline: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    deliverables: '1080x1920 MP4 file under 60MB with synced captions and clean audio transitions.',
    vacancies: 2,
    status: 'Open',
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
  {
    id: 1004,
    recruiter_id: 1,
    company_name: 'Spy Tech',
    recruiter_name: 'Gurpreet Singh',
    recruiter_email: 'gurpreet@tech.example',
    title: 'Technical Guide: Modern React 19 State Patterns',
    description: 'Write an engaging, clear 1200-word developer guide explaining React 19 Actions and useActionState with practical examples that college students can learn from quickly.',
    category: 'Writing',
    skills: ['Technical Writing', 'React', 'Documentation'],
    budget: 1500,
    deadline: new Date(Date.now() + 12 * 86400000).toISOString().split('T')[0],
    deliverables: 'Markdown file or Google Doc link with code snippets, formatted headings, and a 2-line summary.',
    vacancies: 1,
    status: 'Open',
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
];

const INITIAL_PROPOSALS = [
  {
    id: 2001,
    gig_id: 1002,
    gig_title: 'Interactive React Data Filter Component',
    student_id: 1,
    student_name: 'Rahul Sharma',
    student_email: 'rahul@example.com',
    student_college: 'Chitkara University, Punjab Campus',
    student_course: 'BCA',
    pitch: 'I have developed modular React interfaces for campus projects with clean hook architecture and responsive CSS. I can build this accessible filter component with test examples within 2 days.',
    proposed_price: 3200,
    estimated_time: '2 days',
    portfolio_links: 'https://github.com/rahul-sharma/campus-event-finder',
    status: 'Submitted',
    agreed_amount: 3200,
    payment_status: 'Agreed',
    payment_reference: 'PAY-GIG-2001-A1',
    deliverables: null,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

const INITIAL_GIG_REVIEWS = [
  {
    id: 3001,
    gig_id: 1001,
    reviewer_id: 1,
    reviewer_name: 'Gurpreet Singh',
    reviewer_role: 'Recruiter',
    reviewee_id: 21,
    reviewee_role: 'Student',
    rating: 5,
    comment: 'Outstanding attention to detail on the Figma design system. Delivered well before the deadline!',
    created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
  },
];

const loadStoredGigs = () => {
  try {
    const raw = localStorage.getItem('kairos_micro_gigs');
    if (raw) return JSON.parse(raw);
  } catch { }
  return [...INITIAL_GIGS];
};

const saveStoredGigs = (items) => {
  try {
    localStorage.setItem('kairos_micro_gigs', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_gigs_updated'));
  } catch { }
};

const loadStoredProposals = () => {
  try {
    const raw = localStorage.getItem('kairos_gig_proposals');
    if (raw) return JSON.parse(raw);
  } catch { }
  return [...INITIAL_PROPOSALS];
};

const saveStoredProposals = (items) => {
  try {
    localStorage.setItem('kairos_gig_proposals', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_proposals_updated'));
    window.dispatchEvent(new Event('kairos_gigs_updated'));
  } catch { }
};

const loadStoredReviews = () => {
  try {
    const raw = localStorage.getItem('kairos_gig_reviews');
    if (raw) return JSON.parse(raw);
  } catch { }
  return [...INITIAL_GIG_REVIEWS];
};

const saveStoredReviews = (items) => {
  try {
    localStorage.setItem('kairos_gig_reviews', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_reviews_updated'));
  } catch { }
};

const isHiredProposal = (p) =>
  Boolean(p) && (
    p.status === 'Accepted' ||
    p.status === 'In Progress' ||
    p.status === 'Revision Requested' ||
    p.status === 'Completed' ||
    (p.status === 'Submitted' && Boolean(p.deliverables))
  );

const loadStoredMasterSkills = () => {
  try {
    const raw = localStorage.getItem('kairos_master_skills');
    if (raw) return JSON.parse(raw);
  } catch { }
  return INITIAL_MASTER_SKILLS.map((s) => ({ ...s }));
};

const saveStoredMasterSkills = (items) => {
  try {
    localStorage.setItem('kairos_master_skills', JSON.stringify(items));
  } catch { }
};

const loadStoredSkillRelationships = () => {
  try {
    const raw = localStorage.getItem('kairos_skill_relationships');
    if (raw) return JSON.parse(raw);
  } catch { }
  return INITIAL_SKILL_RELATIONSHIPS.map((r) => ({ ...r }));
};

const saveStoredSkillRelationships = (items) => {
  try {
    localStorage.setItem('kairos_skill_relationships', JSON.stringify(items));
  } catch { }
};

const loadStoredStudentSkills = () => {
  try {
    const raw = localStorage.getItem('kairos_student_skills');
    if (raw) return JSON.parse(raw);
  } catch { }
  return INITIAL_STUDENT_SKILLS.map((s) => ({ ...s }));
};

const saveStoredStudentSkills = (items) => {
  try {
    localStorage.setItem('kairos_student_skills', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_constellation_updated'));
  } catch { }
};

const loadStoredSkillEvidence = () => {
  try {
    const raw = localStorage.getItem('kairos_skill_evidence');
    if (raw) return JSON.parse(raw);
  } catch { }
  return INITIAL_SKILL_EVIDENCE.map((e) => ({ ...e }));
};

const saveStoredSkillEvidence = (items) => {
  try {
    localStorage.setItem('kairos_skill_evidence', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_constellation_updated'));
  } catch { }
};

const loadStoredSkillHistory = () => {
  try {
    const raw = localStorage.getItem('kairos_skill_history');
    if (raw) return JSON.parse(raw);
  } catch { }
  return INITIAL_SKILL_HISTORY.map((h) => ({ ...h }));
};

const saveStoredSkillHistory = (items) => {
  try {
    localStorage.setItem('kairos_skill_history', JSON.stringify(items));
  } catch { }
};

const normalizeSkillName = (name) => (name || '').trim().toLowerCase().replace(/\s+/g, ' ');

const recomputeStudentSkillStatus = (studentSkill, evidenceList) => {
  const skillEvidence = evidenceList.filter(
    (e) => Number(e.student_id) === Number(studentSkill.student_id) && Number(e.skill_id) === Number(studentSkill.skill_id)
  );
  const hasVerified = skillEvidence.some((e) => e.verification_status === 'Verified');
  if (hasVerified) return 'verified';
  const hasActiveEvidence = skillEvidence.some(
    (e) => e.verification_status === 'Pending review' || e.verification_status === 'Self-submitted'
  );
  if (studentSkill.status === 'verified' && !hasVerified) {
    return hasActiveEvidence ? 'developing' : 'discovered';
  }
  if (hasActiveEvidence && studentSkill.status === 'discovered') {
    return 'developing';
  }
  return studentSkill.status || 'discovered';
};

const appendSkillHistory = (historyList, { studentId, skillId, skillName, eventType, summary }) => {
  const entry = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    student_id: Number(studentId),
    skill_id: Number(skillId),
    skill_name: skillName,
    event_type: eventType,
    summary,
    created_at: new Date().toISOString(),
  };
  const updated = [entry, ...historyList].slice(0, 100);
  saveStoredSkillHistory(updated);
  return updated;
};

const syncStudentPortfolioSkillsList = (studentId, currentMasterSkills, currentStudentSkills) => {
  const allStudents = loadStoredStudents();
  const target = allStudents.find((s) => Number(s.id) === Number(studentId));
  if (!target) return;
  const masterMap = new Map(currentMasterSkills.map((m) => [Number(m.id), m.name]));
  const ownedNames = currentStudentSkills
    .filter((ss) => Number(ss.student_id) === Number(studentId))
    .map((ss) => masterMap.get(Number(ss.skill_id)))
    .filter(Boolean);
  target.skills = ownedNames;
  saveStoredStudents(allStudents);
  students = allStudents;
};

const computeCustomSkillCoordinates = (category, existingSkills) => {
  const categoryCenters = {
    Development: { x: 260, y: 260 },
    Design: { x: 720, y: 175 },
    Communication: { x: 760, y: 410 },
    Collaboration: { x: 640, y: 505 },
    'Data & Analytics': { x: 205, y: 515 },
  };
  const center = categoryCenters[category] || { x: 480, y: 310 };
  const sameCategoryCount = existingSkills.filter((s) => s.category === category).length;
  const angle = (sameCategoryCount * 1.15) % (Math.PI * 2);
  const radius = 55 + ((sameCategoryCount % 3) * 32);
  return {
    x: Math.max(70, Math.min(930, Math.round(center.x + Math.cos(angle) * radius))),
    y: Math.max(65, Math.min(565, Math.round(center.y + Math.sin(angle) * radius))),
  };
};

const loadStoredApplications = () => {
  try {
    const raw = localStorage.getItem('kairos_applications');
    let apps = raw ? JSON.parse(raw) : [...INITIAL_APPLICATIONS];
    const jobsRaw = localStorage.getItem('kairos_jobs');
    const jobsList = jobsRaw ? JSON.parse(jobsRaw) : INITIAL_JOBS;
    let modified = false;
    apps = apps.map((app) => {
      const job = jobsList.find((j) => Number(j.id) === Number(app.job_id));
      const vac = job?.vacancies !== undefined ? Number(job.vacancies) : 1;
      if (job && vac <= 0 && app.status !== 'Accepted' && app.status !== 'Rejected') {
        app.status = 'Rejected';
        app.auto_rejected = true;
        app.rejected_reason = 'All vacancies filled';
        modified = true;
      }
      return app;
    });
    if (modified) {
      localStorage.setItem('kairos_applications', JSON.stringify(apps));
    }
    return apps;
  } catch { }
  return [...INITIAL_APPLICATIONS];
};

const saveStoredApplications = (apps) => {
  try {
    localStorage.setItem('kairos_applications', JSON.stringify(apps));
    window.dispatchEvent(new Event('kairos_application_updated'));
  } catch { }
};

const loadStoredJobs = () => {
  try {
    const raw = localStorage.getItem('kairos_jobs');
    let items = raw ? JSON.parse(raw) : [...INITIAL_JOBS];
    let modified = false;
    items = items.map((j) => {
      const vac = j.vacancies !== undefined ? Number(j.vacancies) : 1;
      if (vac <= 0 && j.status !== 'Paused') {
        j.status = 'Paused';
        modified = true;
      }
      return j;
    });
    if (modified) {
      localStorage.setItem('kairos_jobs', JSON.stringify(items));
    }
    return items;
  } catch { }
  return [...INITIAL_JOBS];
};

const saveStoredJobs = (items) => {
  try {
    localStorage.setItem('kairos_jobs', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_jobs_updated'));
    window.dispatchEvent(new Event('kairos_application_updated'));
  } catch { }
};

const loadStoredSessions = () => {
  try {
    const raw = localStorage.getItem('kairos_skill_sessions');
    if (raw) {
      const storedSessions = JSON.parse(raw);
      const sessionsWithFees = storedSessions.map((session) => ({
        ...session,
        fee: normalizeSessionFee(session.fee),
      }));
      if (sessionsWithFees.some((session, index) => Number(session.fee) !== Number(storedSessions[index].fee))) {
        localStorage.setItem('kairos_skill_sessions', JSON.stringify(sessionsWithFees));
      }
      return sessionsWithFees;
    }
  } catch { }
  return [...INITIAL_SKILL_SESSIONS];
};

const saveStoredSessions = (items) => {
  try {
    localStorage.setItem('kairos_skill_sessions', JSON.stringify(items));
    window.dispatchEvent(new Event('kairos_sessions_updated'));
  } catch { }
};

const loadStoredBookings = () => {
  try {
    const raw = localStorage.getItem('kairos_session_bookings');
    if (raw) return JSON.parse(raw);
  } catch { }
  return [...INITIAL_SESSION_BOOKINGS];
};

const saveStoredBookings = (bookings) => {
  try {
    localStorage.setItem('kairos_session_bookings', JSON.stringify(bookings));
    window.dispatchEvent(new Event('kairos_sessions_updated'));
  } catch { }
};

const createMockRefundId = () => {
  const token = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return `rfnd_${token}`;
};

const loadStoredStudents = () => {
  try {
    const raw = localStorage.getItem('kairos_students');
    if (raw) return JSON.parse(raw);
  } catch { }
  return [...INITIAL_STUDENTS];
};

const saveStoredStudents = (items) => {
  try {
    localStorage.setItem('kairos_students', JSON.stringify(items));
  } catch { }
};

const loadStoredRecruiters = () => {
  try {
    const raw = localStorage.getItem('kairos_recruiters');
    if (raw) return JSON.parse(raw);
  } catch { }
  return [...INITIAL_RECRUITERS];
};

const saveStoredRecruiters = (items) => {
  try {
    localStorage.setItem('kairos_recruiters', JSON.stringify(items));
  } catch { }
};

const isRecruiterManager = (jobTitle) => /\bmanager\b/i.test(String(jobTitle || '').trim());

const createDefaultAboutUs = (recruiter) => {
  if (Number(recruiter.recruiter_id) === 1) {
    return {
      ...INITIAL_RECRUITERS[0].aboutUs,
      managers: INITIAL_RECRUITERS[0].aboutUs.managers.map((m) => ({ ...m })),
    };
  }
  const managerEntry = isRecruiterManager(recruiter.job_title)
    ? [{ name: String(recruiter.full_name || '').trim(), email: String(recruiter.email || '').trim().toLowerCase() }]
    : [{ name: '', email: '' }];
  return {
    companyName: recruiter.company_name || '',
    managers: managerEntry,
    companyAddress: '',
    instagramHandle: '',
    companyEmail: '',
    about: '',
    submitted: false,
  };
};

const validateApplicationDecision = (applicationId, recruiterId, newStatus) => {
  if (!recruiterId) {
    throw new Error('Authorization required: only an authorized recruiter can update application status.');
  }
  if (newStatus !== 'Accepted' && newStatus !== 'Rejected') {
    throw new Error('Invalid application status.');
  }

  applications = loadStoredApplications();
  jobs = loadStoredJobs();
  students = loadStoredStudents();
  recruiters = loadStoredRecruiters();

  const authorizedRecruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(recruiterId));
  if (!authorizedRecruiter) {
    throw new Error('Unauthorized: recruiter account not found.');
  }

  const app = applications.find((a) => Number(a.id) === Number(applicationId));
  if (!app) throw new Error('Application not found.');

  const job = jobs.find((j) => Number(j.id) === Number(app.job_id));
  if (!job) throw new Error('Job listing not found.');
  if (Number(job.recruiter_id) !== Number(recruiterId)) {
    throw new Error('Unauthorized: you do not own the job listing for this application.');
  }

  if (app.status === 'Accepted' || app.status === 'Rejected') {
    throw new Error(`Application decision is final (${app.status}) and cannot be changed.`);
  }

  if (newStatus === 'Accepted') {
    const currentVacancies = job.vacancies !== undefined ? Number(job.vacancies) : 1;
    if (currentVacancies <= 0) {
      throw new Error('All vacancies for this role have already been filled.');
    }
  }

  const studentRecord = students.find((s) => Number(s.id) === Number(app.student_id)) || {};
  const studentName = String(studentRecord.full_name || app.student_name || 'Applicant').trim();
  const studentEmail = String(studentRecord.email || app.student_email || '').trim();
  const companyName = String(
    job.company || authorizedRecruiter.aboutUs?.companyName || authorizedRecruiter.company_name || ''
  ).trim();
  const hrEmail = String(authorizedRecruiter.aboutUs?.companyEmail || '').trim();
  const hasVerifiedAuthorizedHrEmail = Boolean(
    authorizedRecruiter.aboutUs?.submitted &&
    authorizedRecruiter.aboutUs?.companyEmailVerified === true &&
    authorizedRecruiter.aboutUs?.replyToAuthorized === true &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hrEmail)
  );
  const replyTo = hasVerifiedAuthorizedHrEmail ? hrEmail : '';

  return {
    app,
    job,
    jobTitle: job.title || 'Job Listing',
    companyName,
    replyTo,
    student: {
      id: studentRecord.id || app.student_id,
      name: studentName,
      email: studentEmail,
    },
  };
};

// In-Memory Store
let students = loadStoredStudents();
let recruiters = loadStoredRecruiters();
let jobs = loadStoredJobs();
let applications = loadStoredApplications();
let savedJobs = [];
let skillSessions = loadStoredSessions();
let sessionBookings = loadStoredBookings();
let microGigs = loadStoredGigs();
let gigProposals = loadStoredProposals();
let gigReviews = loadStoredReviews();
let masterSkills = loadStoredMasterSkills();
let skillRelationships = loadStoredSkillRelationships();
let studentSkills = loadStoredStudentSkills();
let skillEvidence = loadStoredSkillEvidence();
let skillHistory = loadStoredSkillHistory();

const asyncWrap = (fn) =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(fn());
      } catch (err) {
        reject(err);
      }
    }, 40);
  });

const mockApi = {
  // Auth
  login: async ({ email, password, role, company = '' }) =>
    asyncWrap(() => {
      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!password || !password.trim()) throw new Error('Invalid email or password.');
      if (role === 'Student') {
        students = loadStoredStudents();
        const student = students.find((s) => s.email.toLowerCase() === normalizedEmail);
        if (!student || student.password !== password) throw new Error('Invalid email or password.');
        return { id: student.id, name: student.full_name, email: student.email, role: 'Student', company: '' };
      } else {
        recruiters = loadStoredRecruiters();
        const recruiter = recruiters.find((r) => r.email.toLowerCase() === normalizedEmail);
        if (!recruiter || recruiter.password !== password || recruiter.company_name.trim().toLowerCase() !== company.trim().toLowerCase()) {
          throw new Error('Invalid email, password, or company name.');
        }
        const aboutSubmitted = recruiter.aboutUs ? Boolean(recruiter.aboutUs.submitted) : Number(recruiter.recruiter_id) === 1;
        return {
          id: recruiter.recruiter_id,
          name: recruiter.full_name,
          email: recruiter.email,
          role: 'Recruiter',
          company: recruiter.company_name,
          aboutSubmitted,
        };
      }
    }),

  register: async (userData) =>
    asyncWrap(() => {
      const { name, email, password, role, college, course, availability, company, jobTitle, industry } = userData;
      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!isStrongPassword(password)) throw new Error(PASSWORD_REQUIREMENT_MESSAGE);
      if (role === 'Student') {
        students = loadStoredStudents();
        if (students.some((s) => s.email.toLowerCase() === normalizedEmail)) throw new Error('Email already registered.');
        const newStudent = { id: Date.now(), full_name: name.trim(), email: normalizedEmail, password, college: college?.trim() || '', course: course?.trim() || '', availability: availability || '' };
        students.push(newStudent);
        saveStoredStudents(students);
        return { id: newStudent.id, name: newStudent.full_name, email: newStudent.email, role: 'Student', company: '' };
      } else {
        recruiters = loadStoredRecruiters();
        if (recruiters.some((r) => r.email.toLowerCase() === normalizedEmail)) throw new Error('Email already registered.');
        const newRecruiter = {
          recruiter_id: Date.now(),
          full_name: name.trim(),
          email: normalizedEmail,
          password,
          company_name: company?.trim() || '',
          job_title: jobTitle?.trim() || '',
          industry: industry || '',
          aboutUs: {
            companyName: company?.trim() || '',
            managers: isRecruiterManager(jobTitle)
              ? [{ name: name.trim(), email: normalizedEmail }]
              : [{ name: '', email: '' }],
            companyAddress: '',
            instagramHandle: '',
            companyEmail: '',
            about: '',
            submitted: false,
          },
        };
        recruiters.push(newRecruiter);
        saveStoredRecruiters(recruiters);
        return {
          id: newRecruiter.recruiter_id,
          name: newRecruiter.full_name,
          email: newRecruiter.email,
          role: 'Recruiter',
          company: newRecruiter.company_name,
          aboutSubmitted: false,
        };
      }
    }),

  changePassword: async ({ email, role = 'Student', newPassword, confirmPassword }) =>
    asyncWrap(() => {
      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!newPassword || newPassword !== confirmPassword) throw new Error('Passwords do not match.');
      if (!isStrongPassword(newPassword)) throw new Error(PASSWORD_REQUIREMENT_MESSAGE);
      const isStudent = role === 'Student';
      const list = isStudent ? loadStoredStudents() : loadStoredRecruiters();
      const user = list.find((u) => u.email.toLowerCase() === normalizedEmail);
      if (!user) throw new Error('Account not found with this email.');
      user.password = newPassword;
      if (isStudent) {
        students = list;
        saveStoredStudents(list);
      } else {
        recruiters = list;
        saveStoredRecruiters(list);
      }
      return { success: true, message: 'Password reset successfully.' };
    }),

  // Profile
  getProfile: async (userId, role) =>
    asyncWrap(() => {
      if (role === 'Student') {
        students = loadStoredStudents();
        const s = students.find((item) => Number(item.id) === Number(userId));
        if (!s) throw new Error('Student not found.');
        return { name: s.full_name, email: s.email, college: s.college, course: s.course, availability: s.availability };
      } else {
        recruiters = loadStoredRecruiters();
        const r = recruiters.find((item) => Number(item.recruiter_id) === Number(userId));
        if (!r) throw new Error('Recruiter not found.');
        return {
          name: r.full_name,
          email: r.email,
          company: r.company_name,
          jobTitle: r.job_title,
          industry: r.industry,
          aboutSubmitted: Boolean(r.aboutUs?.submitted),
        };
      }
    }),

  getRecruiterAboutUs: async (recruiterId) =>
    asyncWrap(() => {
      recruiters = loadStoredRecruiters();
      const r = recruiters.find((item) => Number(item.recruiter_id) === Number(recruiterId));
      if (!r) throw new Error('Recruiter not found.');
      if (!r.aboutUs && Number(r.recruiter_id) === 1) {
        r.aboutUs = createDefaultAboutUs(r);
        saveStoredRecruiters(recruiters);
      }
      const aboutUs = r.aboutUs || createDefaultAboutUs(r);
      return {
        companyName: aboutUs.companyName || r.company_name || '',
        managers: Array.isArray(aboutUs.managers) && aboutUs.managers.length
          ? [{ name: aboutUs.managers[0]?.name || '', email: aboutUs.managers[0]?.email || '' }]
          : [{ name: '', email: '' }],
        companyAddress: aboutUs.companyAddress || '',
        instagramHandle: aboutUs.instagramHandle || '',
        companyEmail: aboutUs.companyEmail || '',
        about: aboutUs.about || '',
        submitted: Boolean(aboutUs.submitted),
        submittedAt: aboutUs.submittedAt || null,
        updatedAt: aboutUs.updatedAt || null,
      };
    }),

  saveRecruiterAboutUs: async (recruiterId, payload) =>
    asyncWrap(() => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      recruiters = loadStoredRecruiters();
      const r = recruiters.find((item) => Number(item.recruiter_id) === Number(recruiterId));
      if (!r) throw new Error('Recruiter not found.');
      if (!r.aboutUs) {
        r.aboutUs = createDefaultAboutUs(r);
      }

      const alreadySubmitted = Boolean(r.aboutUs?.submitted);
      const rawManagers = Array.isArray(payload?.managers) ? payload.managers : [];
      const cleanedManagers = rawManagers.map((m) => ({
        name: String(m?.name || '').trim(),
        email: String(m?.email || '').trim().toLowerCase(),
      }));

      if (cleanedManagers.length !== 1) {
        throw new Error('Exactly one manager must be configured.');
      }
      if (!cleanedManagers[0].name) {
        throw new Error('Please enter the manager name.');
      }
      if (!emailRegex.test(cleanedManagers[0].email)) {
        throw new Error('Please enter a valid manager email ID.');
      }

      const recruiterIsManager = isRecruiterManager(r.job_title);
      if (
        recruiterIsManager &&
        recruiters.some((item) => Number(item.recruiter_id) !== Number(recruiterId) && item.email.toLowerCase() === cleanedManagers[0].email)
      ) {
        throw new Error('Another recruiter account is already using this email.');
      }

      const instagramHandle = String(payload?.instagramHandle || '').trim();

      if (alreadySubmitted) {
        // Only the single manager (name & email ID) and optional Instagram account can be edited once submitted.
        r.aboutUs = {
          ...r.aboutUs,
          managers: cleanedManagers,
          instagramHandle,
          submitted: true,
          updatedAt: new Date().toISOString(),
        };
      } else {
        const companyName = String(payload?.companyName || '').trim();
        const companyAddress = String(payload?.companyAddress || '').trim();
        const companyEmail = String(payload?.companyEmail || '').trim().toLowerCase();
        const about = String(payload?.about || '').trim();

        if (!companyName || !companyAddress || !about) {
          throw new Error('All compulsory company details must be filled.');
        }
        if (!emailRegex.test(companyEmail)) {
          throw new Error('Please enter a valid official company email address.');
        }

        r.company_name = companyName;
        r.aboutUs = {
          companyName,
          managers: cleanedManagers,
          companyAddress,
          instagramHandle,
          companyEmail,
          about,
          submitted: true,
          submittedAt: new Date().toISOString(),
        };
      }

      if (recruiterIsManager) {
        r.full_name = cleanedManagers[0].name;
        r.email = cleanedManagers[0].email;
      }

      saveStoredRecruiters(recruiters);
      return {
        aboutUs: {
          ...r.aboutUs,
          managers: r.aboutUs.managers.map((m) => ({ ...m })),
        },
        companyName: r.company_name,
        recruiterSynced: recruiterIsManager,
        user: {
          id: r.recruiter_id,
          name: r.full_name,
          email: r.email,
          role: 'Recruiter',
          company: r.company_name,
          aboutSubmitted: Boolean(r.aboutUs?.submitted),
        },
      };
    }),

  getStudentPortfolio: async (studentId) =>
    asyncWrap(async () => {
      students = loadStoredStudents();
      let student = students.find((item) => Number(item.id) === Number(studentId));
      if (!student) {
        applications = loadStoredApplications();
        const app = applications.find((a) => Number(a.student_id) === Number(studentId));
        if (app) {
          student = {
            id: studentId,
            full_name: app.student_name || 'Student Applicant',
            email: app.student_email || '',
            college: app.college || '',
            course: app.course || '',
          };
        } else {
          sessionBookings = loadStoredBookings();
          const booking = sessionBookings.find((b) => Number(b.student_id) === Number(studentId));
          if (booking) {
            student = {
              id: studentId,
              full_name: booking.name || 'Student Attendee',
              email: '',
              college: booking.college || '',
              course: booking.course || '',
            };
          } else {
            skillSessions = loadStoredSessions();
            const sess = skillSessions.find((s) => Number(s.student_id) === Number(studentId));
            if (sess) {
              student = {
                id: studentId,
                full_name: sess.teacher || 'Student Host',
                email: '',
                college: '',
                course: '',
              };
            }
          }
        }
      }
      if (!student) {
        student = {
          id: studentId,
          full_name: 'Student',
          email: '',
          college: '',
          course: '',
        };
      }
      const storedPortfolio = await getPortfolioRecord(student.id).catch(() => null);
      return {
        id: student.id,
        name: student.full_name || 'Student',
        email: student.email || '',
        college: student.college || '',
        course: student.course || '',
        availability: student.availability || '',
        bio: storedPortfolio?.bio ?? (student.bio || ''),
        skills: Array.isArray(storedPortfolio?.skills) ? storedPortfolio.skills : (Array.isArray(student.skills) ? student.skills : []),
        resumeLabel: storedPortfolio?.resumeLabel ?? (student.resume_label || ''),
        projects: Array.isArray(storedPortfolio?.projects) ? storedPortfolio.projects : (Array.isArray(student.projects) ? student.projects : []),
        resumeFile: storedPortfolio?.resumeFile || null,
        profileImage: storedPortfolio?.profileImage || null,
      };
    }),

  updateStudentPortfolio: async (studentId, portfolio) =>
    asyncWrap(async () => {
      students = loadStoredStudents();
      const student = students.find((item) => Number(item.id) === Number(studentId));
      if (!student) throw new Error('Student profile not found.');

      // Deduplicate portfolio skills cleanly
      const seen = new Set();
      const uniqueSkills = [];
      (Array.isArray(portfolio.skills) ? portfolio.skills : []).forEach((rawSkill) => {
        const trimmed = (rawSkill || '').trim();
        const key = normalizeSkillName(trimmed);
        if (trimmed && !seen.has(key)) {
          seen.add(key);
          uniqueSkills.push(trimmed);
        }
      });

      const cleanBio = portfolio.bio.trim();
      const cleanResumeLabel = portfolio.resumeLabel.trim();
      student.bio = cleanBio;
      student.skills = uniqueSkills;
      student.resume_label = cleanResumeLabel;
      student.projects = portfolio.projects;
      saveStoredStudents(students);
      await savePortfolioRecord(student.id, {
        bio: cleanBio,
        skills: uniqueSkills,
        resumeLabel: cleanResumeLabel,
        projects: portfolio.projects,
        ...(portfolio.profileImage !== undefined ? { profileImage: portfolio.profileImage } : {}),
      });

      // Sync portfolio skills into Skill Constellation without losing existing evidence/statuses
      masterSkills = loadStoredMasterSkills();
      studentSkills = loadStoredStudentSkills();
      const nowIso = new Date().toISOString();

      uniqueSkills.forEach((skillName) => {
        const norm = normalizeSkillName(skillName);
        let master = masterSkills.find((m) => normalizeSkillName(m.name) === norm);
        if (!master) {
          const coords = computeCustomSkillCoordinates('Development', masterSkills);
          master = {
            id: Date.now() + Math.floor(Math.random() * 1000),
            name: skillName,
            category: 'Development',
            description: 'Custom skill added via student portfolio.',
            x: coords.x,
            y: coords.y,
          };
          masterSkills.push(master);
          saveStoredMasterSkills(masterSkills);
        }
        const exists = studentSkills.some(
          (ss) => Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(master.id)
        );
        if (!exists) {
          studentSkills.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            student_id: Number(studentId),
            skill_id: master.id,
            status: 'discovered',
            self_note: '',
            added_at: nowIso,
            updated_at: nowIso,
          });
        }
      });
      saveStoredStudentSkills(studentSkills);

      return { success: true };
    }),

  uploadStudentResume: async (studentId, file) =>
    asyncWrap(async () => {
      if (!file) throw new Error('Choose a resume file first.');
      if (file.size > 5 * 1024 * 1024) throw new Error('Resume must be 5 MB or smaller.');
      students = loadStoredStudents();
      const student = students.find((item) => Number(item.id) === Number(studentId));
      if (!student) throw new Error('Student profile not found.');
      student.resume_label = file.name;
      saveStoredStudents(students);
      await savePortfolioRecord(student.id, {
        resumeFile: file,
        resumeLabel: file.name,
      });
      return { name: file.name };
    }),

  updateProfile: async ({ userId, role, profile }) =>
    asyncWrap(() => {
      if (role === 'Student') {
        students = loadStoredStudents();
        const s = students.find((item) => Number(item.id) === Number(userId));
        if (!s) throw new Error('Student not found.');
        Object.assign(s, { full_name: profile.name, email: profile.email, college: profile.college, course: profile.course, availability: profile.availability });
        saveStoredStudents(students);
        return { id: s.id, name: s.full_name, email: s.email, role: 'Student', company: '' };
      } else {
        recruiters = loadStoredRecruiters();
        const r = recruiters.find((item) => Number(item.recruiter_id) === Number(userId));
        if (!r) throw new Error('Recruiter not found.');
        const nextName = String(profile.name ?? r.full_name ?? '').trim();
        const nextEmail = String(profile.email ?? r.email ?? '').trim().toLowerCase();
        const nextJobTitle = String(profile.jobTitle !== undefined ? profile.jobTitle : (r.job_title || '')).trim();
        if (recruiters.some((item) => Number(item.recruiter_id) !== Number(userId) && item.email.toLowerCase() === nextEmail)) {
          throw new Error('Another recruiter account is already using this email.');
        }
        if (!r.aboutUs) {
          r.aboutUs = createDefaultAboutUs(r);
        }
        const lockedCompany = r.aboutUs?.submitted ? r.aboutUs.companyName : String(profile.company ?? r.company_name ?? '').trim();
        Object.assign(r, {
          full_name: nextName,
          email: nextEmail,
          company_name: lockedCompany,
          job_title: nextJobTitle,
          industry: profile.industry ?? r.industry,
        });
        if (!r.aboutUs.submitted) {
          r.aboutUs.companyName = lockedCompany;
        }
        if (isRecruiterManager(r.job_title)) {
          r.aboutUs = {
            ...r.aboutUs,
            managers: [{ name: nextName, email: nextEmail }],
            ...(r.aboutUs.submitted ? { updatedAt: new Date().toISOString() } : {}),
          };
        }
        saveStoredRecruiters(recruiters);
        return { id: r.recruiter_id, name: r.full_name, email: r.email, role: 'Recruiter', company: r.company_name, aboutSubmitted: Boolean(r.aboutUs?.submitted) };
      }
    }),

  // Student Actions
  getJobById: async (jobId) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      recruiters = loadStoredRecruiters();
      const job = jobs.find((j) => Number(j.id) === Number(jobId));
      if (!job) return null;
      const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(job.recruiter_id)) || {};
      const vacancies = job.vacancies !== undefined ? Number(job.vacancies) : 1;
      return {
        id: job.id,
        recruiter_id: job.recruiter_id,
        title: job.title,
        company: recruiter.company_name || job.company || 'Dr Tea Cafe',
        recruiter_name: recruiter.full_name || job.recruiter_name || 'Hiring Team',
        recruiter_email: recruiter.email || job.recruiter_email || '',
        recruiter_role: recruiter.job_title || job.recruiter_role || 'Recruiter',
        industry: recruiter.industry || job.industry || 'Food & hospitality',
        type: job.work_type,
        location: job.location,
        hours: job.hours,
        pay: job.pay,
        vacancies,
        description: job.description,
        status: vacancies <= 0 ? 'Paused' : job.status,
        created_at: job.created_at || null,
        posted: 'recently',
      };
    }),

  getActiveJobs: async (studentId) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      applications = loadStoredApplications();
      recruiters = loadStoredRecruiters();
      const studentDecisionJobIds = studentId
        ? new Set(
          applications
            .filter(
              (a) =>
                Number(a.student_id) === Number(studentId) &&
                (a.status === 'Accepted' || a.status === 'Rejected')
            )
            .map((a) => Number(a.job_id))
        )
        : new Set();
      return jobs
        .filter((j) => {
          const vac = j.vacancies !== undefined ? Number(j.vacancies) : 1;
          const isLive = j.status === 'Active' && vac > 0;
          return isLive || studentDecisionJobIds.has(Number(j.id));
        })
        .map((job) => {
          const recruiter = recruiters.find((r) => r.recruiter_id === job.recruiter_id) || {};
          const vacancies = job.vacancies !== undefined ? Number(job.vacancies) : 1;
          return {
            id: job.id,
            recruiter_id: job.recruiter_id,
            title: job.title,
            company: recruiter.company_name || job.company || 'Dr Tea Cafe',
            recruiter_name: recruiter.full_name || job.recruiter_name || 'Hiring Team',
            recruiter_email: recruiter.email || '',
            recruiter_role: recruiter.job_title || 'Recruiter',
            industry: recruiter.industry || 'Food & hospitality',
            type: job.work_type,
            location: job.location,
            hours: job.hours,
            pay: job.pay,
            vacancies,
            description: job.description,
            status: vacancies <= 0 ? 'Paused' : job.status,
            created_at: job.created_at || null,
            posted: 'recently',
          };
        });
    }),

  getRecruiterCompanyProfile: async (recruiterId) =>
    asyncWrap(() => {
      recruiters = loadStoredRecruiters();
      jobs = loadStoredJobs();
      let recruiter = recruiters.find((item) => Number(item.recruiter_id) === Number(recruiterId));
      if (!recruiter) {
        const relatedJob = jobs.find((job) => Number(job.recruiter_id) === Number(recruiterId));
        if (relatedJob) {
          recruiter = {
            recruiter_id: Number(recruiterId),
            company_name: relatedJob.company || '',
            full_name: relatedJob.recruiter_name || '',
            job_title: relatedJob.recruiter_role || '',
            email: relatedJob.recruiter_email || '',
            industry: relatedJob.industry || '',
          };
        }
      }
      if (!recruiter) {
        recruiter = {
          recruiter_id: Number(recruiterId),
          company_name: '',
          full_name: '',
          job_title: '',
          email: '',
          industry: '',
        };
      }
      const activeRoles = jobs
        .filter((job) => {
          const vac = job.vacancies !== undefined ? Number(job.vacancies) : 1;
          return Number(job.recruiter_id) === Number(recruiterId) && job.status === 'Active' && vac > 0;
        })
        .map((job) => ({ id: job.id, title: job.title, type: job.work_type, location: job.location, hours: job.hours, pay: job.pay }));
      return {
        id: recruiter.recruiter_id,
        company: recruiter.company_name || '',
        industry: recruiter.industry || '',
        contactName: recruiter.full_name || '',
        contactRole: recruiter.job_title || '',
        email: recruiter.email || '',
        activeRoles,
      };
    }),

  getSavedJobIds: async (studentId) =>
    asyncWrap(() => savedJobs.filter((s) => Number(s.student_id) === Number(studentId)).map((s) => Number(s.job_id))),

  saveJob: async (studentId, jobId) =>
    asyncWrap(() => {
      if (!savedJobs.some((s) => Number(s.student_id) === Number(studentId) && Number(s.job_id) === Number(jobId))) {
        savedJobs.push({ student_id: Number(studentId), job_id: Number(jobId) });
      }
      return { message: 'Job saved.' };
    }),

  removeSavedJob: async (studentId, jobId) =>
    asyncWrap(() => {
      savedJobs = savedJobs.filter((s) => !(Number(s.student_id) === Number(studentId) && Number(s.job_id) === Number(jobId)));
      return { message: 'Saved job removed.' };
    }),

  applyForJob: async (jobId, studentId) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      const job = jobs.find((j) => Number(j.id) === Number(jobId));
      if (!job) throw new Error('Job listing not found.');

      const vacancies = job.vacancies !== undefined ? Number(job.vacancies) : 1;
      if (job.status === 'Paused' || vacancies <= 0) {
        throw new Error('This job listing is currently paused and not accepting new applications.');
      }

      applications = loadStoredApplications();
      students = loadStoredStudents();
      const student = students.find((s) => Number(s.id) === Number(studentId));
      const existing = applications.find((a) => Number(a.job_id) === Number(jobId) && Number(a.student_id) === Number(studentId));
      if (!existing) {
        applications.push({
          id: Date.now(),
          job_id: Number(jobId),
          student_id: Number(studentId),
          student_name: student?.full_name || 'Student',
          student_email: student?.email || '',
          college: student?.college || '',
          course: student?.course || '',
          status: 'Applied',
          created_at: new Date().toISOString()
        });
      } else {
        if (existing.status === 'Accepted' || existing.status === 'Rejected') {
          throw new Error(`Your application for this job has already been ${existing.status.toLowerCase()}.`);
        }
        existing.status = 'Applied';
        existing.created_at = new Date().toISOString();
        if (student) {
          existing.student_name = student.full_name;
          existing.student_email = student.email;
          existing.college = student.college;
          existing.course = student.course;
        }
      }
      saveStoredApplications(applications);
      return { message: 'Applied successfully.' };
    }),

  withdrawApplication: async (jobId, studentId) =>
    asyncWrap(() => {
      applications = loadStoredApplications();
      jobs = loadStoredJobs();

      const appIndex = applications.findIndex(
        (a) => Number(a.job_id) === Number(jobId) && Number(a.student_id) === Number(studentId)
      );
      if (appIndex === -1) {
        return { message: 'Application not found or already withdrawn.' };
      }

      const existingApp = applications[appIndex];
      if (existingApp.status === 'Accepted') {
        throw new Error('Application cannot be withdrawn once you have been selected.');
      }

      applications.splice(appIndex, 1);
      saveStoredApplications(applications);

      return {
        message: 'Application withdrawn.',
        wasAccepted: false,
        jobReactivated: false,
      };
    }),

  getStudentApplications: async (studentId) =>
    asyncWrap(() => {
      applications = loadStoredApplications();
      jobs = loadStoredJobs();
      recruiters = loadStoredRecruiters();
      return applications
        .filter((a) => Number(a.student_id) === Number(studentId))
        .map((app) => {
          const job = jobs.find((j) => Number(j.id) === Number(app.job_id)) || {};
          const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(job.recruiter_id)) || {};
          return {
            application_id: app.id,
            job_id: app.job_id,
            job_title: job.title || 'Job Listing',
            job_status: job.status || 'Active',
            vacancies: job.vacancies !== undefined ? Number(job.vacancies) : 1,
            work_type: job.work_type || 'On-site',
            location: job.location || '',
            pay: job.pay || '',
            hours: job.hours || '',
            status: app.status || 'Applied',
            recruiter_name: recruiter.full_name || 'Hiring Manager',
            company_name: recruiter.company_name || 'Verified Company',
            recruiter_email: recruiter.email || '',
          };
        })
        .filter((app) => {
          // Don't show paused applications to students
          const isPaused = app.job_status === 'Paused' || app.vacancies <= 0;
          if (isPaused && app.status !== 'Accepted' && app.status !== 'Rejected') {
            return false;
          }
          return true;
        });
    }),

  // Recruiter Actions
  getRecruiterJobs: async (recruiterId) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      return jobs
        .filter((j) => Number(j.recruiter_id) === Number(recruiterId))
        .map((job) => ({
          id: job.id,
          title: job.title,
          type: job.work_type,
          location: job.location,
          hours: job.hours,
          pay: job.pay,
          vacancies: job.vacancies !== undefined ? Number(job.vacancies) : 1,
          description: job.description,
          status: job.status,
          posted: 'recently',
        }));
    }),

  getRecruiterApplications: async (recruiterId) =>
    asyncWrap(() => {
      applications = loadStoredApplications();
      jobs = loadStoredJobs();
      students = loadStoredStudents();
      recruiters = loadStoredRecruiters();
      const recruiterJobIds = new Set(jobs.filter((j) => Number(j.recruiter_id) === Number(recruiterId)).map((j) => Number(j.id)));
      return applications
        .filter((a) => recruiterJobIds.has(Number(a.job_id)))
        .map((app) => {
          const student = students.find((s) => Number(s.id) === Number(app.student_id)) || {};
          const job = jobs.find((j) => Number(j.id) === Number(app.job_id)) || {};
          const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(job.recruiter_id)) || {};
          const companyName = String(job.company || recruiter.aboutUs?.companyName || recruiter.company_name || '').trim();
          return {
            application_id: app.id,
            job_id: app.job_id,
            job_title: job.title || 'Job Listing',
            company_name: companyName,
            job_type: job.work_type || '',
            job_location: job.location || '',
            status: app.status || 'Applied',
            student_id: student.id || app.student_id,
            student_name: student.full_name || app.student_name || 'Student Applicant',
            student_email: student.email || app.student_email || '',
            college: student.college || app.college || '',
            student_college: student.college || app.college || '',
            course: student.course || app.course || '',
            availability: student.availability || 'Flexible',
          };
        });
    }),

  prepareApplicationDecision: async (applicationId, recruiterId, newStatus) =>
    asyncWrap(() => {
      const { jobTitle, companyName, replyTo, student } = validateApplicationDecision(
        applicationId,
        recruiterId,
        newStatus
      );
      return { jobTitle, companyName, replyTo, student };
    }),

  updateApplicationStatus: async (applicationId, recruiterId, newStatus) =>
    asyncWrap(() => {
      const { app, job, jobTitle, companyName, replyTo, student } = validateApplicationDecision(
        applicationId,
        recruiterId,
        newStatus
      );

      // When someone's job application is accepted: reduce open positions by 1 and auto-pause if no positions left
      let autoPaused = false;
      let remainingVacancies = 0;
      const autoRejectedApplicants = [];
      if (newStatus === 'Accepted') {
        const currentVacancies = job.vacancies !== undefined ? Number(job.vacancies) : 1;
        job.vacancies = Math.max(0, currentVacancies - 1);
        remainingVacancies = job.vacancies;
        if (job.vacancies === 0) {
          job.status = 'Paused';
          autoPaused = true;

          // Auto-reject all other pending applications for this job
          applications.forEach((otherApp) => {
            if (
              Number(otherApp.job_id) === Number(job.id) &&
              Number(otherApp.id) !== Number(app.id) &&
              otherApp.status !== 'Accepted' &&
              otherApp.status !== 'Rejected'
            ) {
              otherApp.status = 'Rejected';
              otherApp.auto_rejected = true;
              otherApp.rejected_reason = 'All vacancies filled';
              autoRejectedApplicants.push({
                application_id: otherApp.id,
                student_id: otherApp.student_id,
                student_name: otherApp.student_name,
                job_id: job.id,
                job_title: job.title,
              });
            }
          });
        }
        saveStoredJobs(jobs);
      }

      app.status = newStatus;
      app.updated_at = new Date().toISOString();
      saveStoredApplications(applications);

      return {
        message: `Application ${newStatus.toLowerCase()} successfully.`,
        autoPaused,
        vacancies: remainingVacancies,
        autoRejectedApplicants,
        jobTitle,
        companyName,
        replyTo,
        student,
      };
    }),

  postJob: async (jobData) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      recruiters = loadStoredRecruiters();
      const { recruiterId, title, type, location, hours, pay, vacancies, description } = jobData;
      const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(recruiterId));
      const companyName = String(recruiter?.aboutUs?.companyName || recruiter?.company_name || '').trim();
      const parsedVacancies = vacancies !== undefined ? Math.max(0, Number(vacancies)) : 1;
      const newJob = {
        id: Date.now(),
        recruiter_id: Number(recruiterId),
        company: companyName,
        title: title.trim(),
        work_type: type,
        location: location.trim(),
        hours,
        pay: pay.trim(),
        vacancies: parsedVacancies,
        description: description.trim(),
        status: parsedVacancies === 0 ? 'Paused' : 'Active',
        created_at: new Date().toISOString(),
      };
      jobs.unshift(newJob);
      saveStoredJobs(jobs);
      return { id: newJob.id };
    }),

  updateJobStatus: async (jobId, _recruiterId, status) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      const job = jobs.find((j) => Number(j.id) === Number(jobId));
      if (!job) throw new Error('Job not found.');
      const vac = job.vacancies !== undefined ? Number(job.vacancies) : 1;
      if (status === 'Active' && vac <= 0) {
        throw new Error('Cannot activate listing with 0 vacancies. Vacancies must be greater than 0.');
      }
      job.status = status;
      saveStoredJobs(jobs);
      return { message: 'Job updated.' };
    }),

  deleteJob: async (jobId) =>
    asyncWrap(() => {
      jobs = loadStoredJobs();
      jobs = jobs.filter((j) => Number(j.id) !== Number(jobId));
      saveStoredJobs(jobs);
      applications = loadStoredApplications();
      applications = applications.filter((a) => Number(a.job_id) !== Number(jobId));
      saveStoredApplications(applications);
      savedJobs = savedJobs.filter((s) => Number(s.job_id) !== Number(jobId));
      return { message: 'Job removed.' };
    }),

  // Skill Exchange Actions
  getSkillSessions: async () =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      return skillSessions.map((session) => ({ ...session }));
    }),

  getStudentSkillSessions: async (studentId) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      return skillSessions.filter((session) => Number(session.student_id) === Number(studentId)).map((session) => ({ ...session }));
    }),

  createSkillSession: async ({ studentId, teacher, title, topic, level, time, duration, seats, fee = DEFAULT_SESSION_FEE, description, meetingLink = '' }) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      const newSession = {
        id: Date.now(), student_id: Number(studentId), teacher: teacher.trim(), title: title.trim(), topic, level,
        time: time.trim(), duration: duration.trim(), seats: Number(seats), fee: normalizeSessionFee(fee), description: description.trim(), color: 'teal',
        meetingLink: (meetingLink || '').trim(),
      };
      skillSessions.unshift(newSession);
      saveStoredSessions(skillSessions);
      return { ...newSession };
    }),

  updateSkillSession: async (sessionId, studentId, updates) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      const session = skillSessions.find((item) => Number(item.id) === Number(sessionId));
      if (!session || Number(session.student_id) !== Number(studentId)) throw new Error('Session not found or you do not have permission to edit it.');
      Object.assign(session, {
        ...updates,
        title: updates.title !== undefined ? updates.title.trim() : session.title,
        time: updates.time !== undefined ? updates.time.trim() : session.time,
        duration: updates.duration !== undefined ? updates.duration.trim() : session.duration,
        description: updates.description !== undefined ? updates.description.trim() : session.description,
        seats: updates.seats !== undefined ? Number(updates.seats) : session.seats,
        fee: updates.fee !== undefined ? normalizeSessionFee(updates.fee) : normalizeSessionFee(session.fee),
        meetingLink: updates.meetingLink !== undefined ? (updates.meetingLink || '').trim() : (session.meetingLink || ''),
      });
      saveStoredSessions(skillSessions);
      return { ...session };
    }),

  setSkillSessionMeetingLink: async (sessionId, studentId, meetingLink) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      const session = skillSessions.find((item) => Number(item.id) === Number(sessionId));
      if (!session || Number(session.student_id) !== Number(studentId)) {
        throw new Error('Session not found or you do not have permission to provide a link for it.');
      }
      session.meetingLink = (meetingLink || '').trim();
      saveStoredSessions(skillSessions);
      return { ...session };
    }),

  deleteSkillSession: async (sessionId, studentId) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      const session = skillSessions.find((item) => Number(item.id) === Number(sessionId));
      if (!session || Number(session.student_id) !== Number(studentId)) throw new Error('Session not found or you do not have permission to delete it.');
      skillSessions = skillSessions.filter((item) => Number(item.id) !== Number(sessionId));
      saveStoredSessions(skillSessions);
      return { message: 'Session deleted.' };
    }),

  getBookedSkillSessions: async (studentId, { includeCancelled = false } = {}) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      sessionBookings = loadStoredBookings();
      const bookings = sessionBookings.filter((booking) => Number(booking.student_id) === Number(studentId) && (includeCancelled || booking.status !== 'Cancelled'));
      return bookings
        .map((booking) => {
          const session = skillSessions.find((item) => Number(item.id) === Number(booking.session_id)) || booking.sessionSnapshot;
          if (!session) return null;
          return {
            ...session,
            bookingId: booking.id,
            bookingStatus: booking.status || 'Booked',
            paymentId: booking.paymentId || '',
            amountPaid: Number(booking.amountPaid) || Number(session.fee) || 0,
            refund: booking.refund || null,
          };
        })
        .filter(Boolean);
    }),

  getSkillSessionBookings: async (sessionId, teacherId) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      sessionBookings = loadStoredBookings();
      const session = skillSessions.find((item) => Number(item.id) === Number(sessionId));
      if (!session || Number(session.student_id) !== Number(teacherId)) throw new Error('Session not found or you do not have permission to view attendees.');
      return sessionBookings
        .filter((booking) => Number(booking.session_id) === Number(sessionId) && booking.status !== 'Cancelled')
        .map((booking) => {
          const student = students.find((item) => Number(item.id) === Number(booking.student_id));
          return { bookingId: booking.id, studentId: booking.student_id, name: student?.full_name || 'Student', college: student?.college || '', course: student?.course || '' };
        });
    }),

  getStudentSessionEarnings: async (teacherId) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      sessionBookings = loadStoredBookings();
      const ownedSessions = new Map(skillSessions.filter((session) => Number(session.student_id) === Number(teacherId)).map((session) => [Number(session.id), session]));
      return sessionBookings
        .filter((booking) => {
          const session = ownedSessions.get(Number(booking.session_id)) || booking.sessionSnapshot;
          return Number(booking.amountPaid) > 0 && Number(session?.student_id) === Number(teacherId);
        })
        .map((booking) => {
          const session = ownedSessions.get(Number(booking.session_id)) || booking.sessionSnapshot;
          return {
            bookingId: booking.id,
            sessionId: booking.session_id,
            sessionTitle: session.title,
            sessionTime: session.time,
            amountPaid: Number(booking.amountPaid),
            paymentId: booking.paymentId || '',
            status: booking.status || 'Booked',
            bookedAt: booking.createdAt || null,
            refund: booking.refund || null,
          };
        })
        .sort((a, b) => new Date(b.bookedAt || 0) - new Date(a.bookedAt || 0));
    }),

  bookSkillSession: async (studentId, sessionId, payment = {}) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      sessionBookings = loadStoredBookings();
      const session = skillSessions.find((item) => Number(item.id) === Number(sessionId));
      if (!session) throw new Error('This session is no longer available.');
      if (Number(session.student_id) === Number(studentId)) throw new Error('You cannot book your own session.');
      const hasActiveBooking = sessionBookings.some(
        (booking) => Number(booking.student_id) === Number(studentId)
          && Number(booking.session_id) === Number(sessionId)
          && booking.status !== 'Cancelled'
      );
      if (hasActiveBooking) throw new Error('This session is already booked.');
      if (Number(session.seats) <= 0) throw new Error('No seats left for this session.');
      const fee = Number(session.fee) || 0;
      if (fee > 0 && (!payment.paymentId || Number(payment.amountPaid) !== fee)) throw new Error('A completed payment is required for this session.');
      session.seats = Math.max(0, Number(session.seats) - 1);
      sessionBookings.push({ id: Date.now(), student_id: Number(studentId), session_id: Number(sessionId), status: 'Booked', createdAt: new Date().toISOString(), ...(fee > 0 ? { paymentId: payment.paymentId, amountPaid: fee } : {}) });
      saveStoredSessions(skillSessions);
      saveStoredBookings(sessionBookings);
      return { message: 'Session booked.', seats: session.seats };
    }),

  cancelSkillSessionBooking: async (studentId, sessionId) =>
    asyncWrap(() => {
      skillSessions = loadStoredSessions();
      sessionBookings = loadStoredBookings();
      const session = skillSessions.find((item) => Number(item.id) === Number(sessionId));
      if (session && session.meetingLink && session.meetingLink.trim()) {
        throw new Error('This session cannot be cancelled because the meeting link has already been provided.');
      }
      const booking = sessionBookings.find((item) => Number(item.student_id) === Number(studentId) && Number(item.session_id) === Number(sessionId) && item.status !== 'Cancelled');
      const hadBooking = Boolean(booking);
      if (hadBooking && session) {
        session.seats = Number(session.seats) + 1;
        saveStoredSessions(skillSessions);
      }
      const amountPaid = Number(booking?.amountPaid) || Number(session?.fee) || 0;
      if (booking && amountPaid > 0) {
        booking.status = 'Cancelled';
        booking.sessionSnapshot = { ...session };
        booking.refund = {
          amount: amountPaid,
          refund_id: createMockRefundId(),
          timestamp: new Date().toISOString(),
          status: 'Processing',
          expectedArrival: '2-3 working days',
        };
      } else {
        sessionBookings = sessionBookings.filter((item) => item !== booking);
      }
      saveStoredBookings(sessionBookings);
      return { message: 'Booking cancelled.', refund: booking?.refund || null };
    }),

  // Micro-Gigs Marketplace Actions
  getGigs: async ({ search = '', category = 'All', skill = '', minBudget, maxBudget, status = 'All', studentId } = {}) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      recruiters = loadStoredRecruiters();
      gigProposals = loadStoredProposals();

      let results = [...microGigs];

      if (category && category !== 'All') {
        results = results.filter((g) => g.category.toLowerCase() === category.toLowerCase());
      }

      if (status && status !== 'All') {
        results = results.filter((g) => g.status.toLowerCase() === status.toLowerCase());
      }

      if (skill && skill.trim()) {
        const sLower = skill.trim().toLowerCase();
        results = results.filter((g) => Array.isArray(g.skills) && g.skills.some((sk) => sk.toLowerCase().includes(sLower)));
      }

      if (minBudget !== undefined && minBudget !== null && minBudget !== '') {
        results = results.filter((g) => Number(g.budget) >= Number(minBudget));
      }

      if (maxBudget !== undefined && maxBudget !== null && maxBudget !== '') {
        results = results.filter((g) => Number(g.budget) <= Number(maxBudget));
      }

      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        results = results.filter((g) =>
          `${g.title} ${g.description} ${g.category} ${(g.skills || []).join(' ')} ${g.company_name || ''} ${g.deliverables || ''}`
            .toLowerCase()
            .includes(q)
        );
      }

      return results.map((gig) => {
        const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(gig.recruiter_id)) || {};
        const gigProps = gigProposals.filter((p) => Number(p.gig_id) === Number(gig.id));
        const hasApplied = studentId ? gigProps.some((p) => Number(p.student_id) === Number(studentId)) : false;
        const myProposal = studentId ? gigProps.find((p) => Number(p.student_id) === Number(studentId)) : null;

        return {
          ...gig,
          company_name: recruiter.company_name || gig.company_name || 'Verified Company',
          recruiter_name: recruiter.full_name || gig.recruiter_name || 'Recruiter',
          recruiter_email: recruiter.email || gig.recruiter_email || '',
          proposal_count: gigProps.length,
          accepted_count: gigProps.filter(isHiredProposal).length,
          has_applied: hasApplied,
          my_proposal: myProposal,
        };
      });
    }),

  getGigById: async (gigId, studentId) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      recruiters = loadStoredRecruiters();
      gigProposals = loadStoredProposals();
      gigReviews = loadStoredReviews();

      const gig = microGigs.find((g) => Number(g.id) === Number(gigId));
      if (!gig) return null;

      const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(gig.recruiter_id)) || {};
      const gigProps = gigProposals.filter((p) => Number(p.gig_id) === Number(gig.id));
      const myProposal = studentId ? gigProps.find((p) => Number(p.student_id) === Number(studentId)) : null;
      const reviews = gigReviews.filter((r) => Number(r.gig_id) === Number(gig.id));

      return {
        ...gig,
        company_name: recruiter.company_name || gig.company_name || 'Verified Company',
        recruiter_name: recruiter.full_name || gig.recruiter_name || 'Recruiter',
        recruiter_email: recruiter.email || gig.recruiter_email || '',
        proposal_count: gigProps.length,
        accepted_count: gigProps.filter(isHiredProposal).length,
        my_proposal: myProposal,
        reviews,
      };
    }),

  createGig: async (gigData) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      recruiters = loadStoredRecruiters();
      const { recruiterId, title, description, category, skills, budget, deadline, deliverables, vacancies } = gigData;

      if (!title || !description || !category || !budget || !deadline || !deliverables) {
        throw new Error('Please fill in all required fields.');
      }

      const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(recruiterId)) || {};
      const parsedVacancies = vacancies ? Math.max(1, Number(vacancies)) : 1;
      const parsedBudget = Math.max(100, Number(budget));

      const newGig = {
        id: Date.now(),
        recruiter_id: Number(recruiterId),
        company_name: recruiter.company_name || 'Company',
        recruiter_name: recruiter.full_name || 'Hiring Lead',
        recruiter_email: recruiter.email || '',
        title: title.trim(),
        description: description.trim(),
        category: category.trim(),
        skills: Array.isArray(skills)
          ? skills.map((s) => s.trim()).filter(Boolean)
          : typeof skills === 'string'
            ? skills.split(',').map((s) => s.trim()).filter(Boolean)
            : [],
        budget: parsedBudget,
        deadline: deadline.trim(),
        deliverables: deliverables.trim(),
        vacancies: parsedVacancies,
        status: 'Open',
        created_at: new Date().toISOString(),
      };

      microGigs.unshift(newGig);
      saveStoredGigs(microGigs);
      return { ...newGig };
    }),

  updateGigStatus: async (gigId, recruiterId, status) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      const gig = microGigs.find((g) => Number(g.id) === Number(gigId));
      if (!gig || Number(gig.recruiter_id) !== Number(recruiterId)) {
        throw new Error('Gig not found or permission denied.');
      }
      gig.status = status;
      saveStoredGigs(microGigs);
      return { ...gig };
    }),

  deleteGig: async (gigId, recruiterId) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      const gig = microGigs.find((g) => Number(g.id) === Number(gigId));
      if (!gig || Number(gig.recruiter_id) !== Number(recruiterId)) {
        throw new Error('Gig not found or permission denied.');
      }
      microGigs = microGigs.filter((g) => Number(g.id) !== Number(gigId));
      saveStoredGigs(microGigs);

      gigProposals = loadStoredProposals();
      gigProposals = gigProposals.filter((p) => Number(p.gig_id) !== Number(gigId));
      saveStoredProposals(gigProposals);

      return { message: 'Gig deleted.' };
    }),

  getRecruiterGigs: async (recruiterId) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      gigProposals = loadStoredProposals();
      recruiters = loadStoredRecruiters();

      const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(recruiterId)) || {};

      return microGigs
        .filter((g) => Number(g.recruiter_id) === Number(recruiterId))
        .map((gig) => {
          const props = gigProposals.filter((p) => Number(p.gig_id) === Number(gig.id));
          return {
            ...gig,
            company_name: recruiter.company_name || gig.company_name || 'Verified Company',
            proposal_count: props.length,
            accepted_count: props.filter(isHiredProposal).length,
            pending_proposals: props.filter((p) => p.status === 'Submitted' && !p.deliverables).length,
            proposals: props,
          };
        });
    }),

  submitGigProposal: async ({ gigId, studentId, pitch, proposedPrice, estimatedTime, portfolioLinks }) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      gigProposals = loadStoredProposals();
      students = loadStoredStudents();

      const gig = microGigs.find((g) => Number(g.id) === Number(gigId));
      if (!gig) throw new Error('Gig not found.');
      if (gig.status === 'Cancelled' || gig.status === 'Completed') {
        throw new Error('This gig is no longer accepting proposals.');
      }

      const student = students.find((s) => Number(s.id) === Number(studentId));
      if (!student) throw new Error('Student profile not found.');

      const existing = gigProposals.find(
        (p) => Number(p.gig_id) === Number(gigId) && Number(p.student_id) === Number(studentId)
      );
      if (existing && existing.status !== 'Withdrawn' && existing.status !== 'Rejected') {
        throw new Error('You have already submitted a proposal for this gig.');
      }

      if (!pitch || !pitch.trim()) throw new Error('Please include your pitch or cover note.');
      if (!proposedPrice || Number(proposedPrice) <= 0) throw new Error('Please propose a valid price.');
      if (!estimatedTime || !estimatedTime.trim()) throw new Error('Please provide estimated completion time.');

      const newProposal = {
        id: Date.now(),
        gig_id: Number(gigId),
        gig_title: gig.title,
        student_id: Number(studentId),
        student_name: student.full_name || 'Student',
        student_email: student.email || '',
        student_college: student.college || '',
        student_course: student.course || '',
        pitch: pitch.trim(),
        proposed_price: Number(proposedPrice),
        estimated_time: estimatedTime.trim(),
        portfolio_links: (portfolioLinks || '').trim(),
        status: 'Submitted',
        agreed_amount: Number(proposedPrice),
        payment_status: 'Agreed',
        payment_reference: `PAY-GIG-${Date.now().toString(36).toUpperCase()}`,
        deliverables: null,
        created_at: new Date().toISOString(),
      };

      if (existing) {
        Object.assign(existing, newProposal);
      } else {
        gigProposals.unshift(newProposal);
      }
      saveStoredProposals(gigProposals);
      return { ...newProposal };
    }),

  getGigProposals: async (gigId, recruiterId) =>
    asyncWrap(() => {
      microGigs = loadStoredGigs();
      gigProposals = loadStoredProposals();
      students = loadStoredStudents();

      const gig = microGigs.find((g) => Number(g.id) === Number(gigId));
      if (!gig || Number(gig.recruiter_id) !== Number(recruiterId)) {
        throw new Error('Gig not found or permission denied.');
      }

      return gigProposals
        .filter((p) => Number(p.gig_id) === Number(gigId))
        .map((p) => {
          const student = students.find((s) => Number(s.id) === Number(p.student_id)) || {};
          return {
            ...p,
            student_bio: student.bio || '',
            student_skills: student.skills || [],
          };
        });
    }),

  getStudentProposals: async (studentId) =>
    asyncWrap(() => {
      gigProposals = loadStoredProposals();
      microGigs = loadStoredGigs();
      recruiters = loadStoredRecruiters();

      return gigProposals
        .filter((p) => Number(p.student_id) === Number(studentId))
        .map((p) => {
          const gig = microGigs.find((g) => Number(g.id) === Number(p.gig_id)) || {};
          const recruiter = recruiters.find((r) => Number(r.recruiter_id) === Number(gig.recruiter_id)) || {};
          return {
            ...p,
            gig: {
              ...gig,
              company_name: recruiter.company_name || gig.company_name || 'Verified Company',
              recruiter_name: recruiter.full_name || gig.recruiter_name || 'Recruiter',
            },
          };
        });
    }),

  updateProposalStatus: async (proposalId, recruiterId, newStatus) =>
    asyncWrap(() => {
      gigProposals = loadStoredProposals();
      microGigs = loadStoredGigs();

      const proposal = gigProposals.find((p) => Number(p.id) === Number(proposalId));
      if (!proposal) throw new Error('Proposal not found.');

      const gig = microGigs.find((g) => Number(g.id) === Number(proposal.gig_id));
      if (!gig || Number(gig.recruiter_id) !== Number(recruiterId)) {
        throw new Error('Permission denied.');
      }

      if (proposal.status === 'Completed' || proposal.status === 'Cancelled') {
        throw new Error(`Proposal is already ${proposal.status.toLowerCase()}.`);
      }

      if (newStatus === 'Accepted') {
        const otherAcceptedCount = gigProposals.filter(
          (p) => Number(p.gig_id) === Number(gig.id) && Number(p.id) !== Number(proposal.id) && isHiredProposal(p)
        ).length;

        const maxVacancies = gig.vacancies !== undefined ? Number(gig.vacancies) : 1;
        if (otherAcceptedCount >= maxVacancies) {
          throw new Error('All vacancies for this gig have already been filled.');
        }

        proposal.status = 'Accepted';
        proposal.agreed_amount = proposal.proposed_price || gig.budget;
        proposal.payment_status = 'Agreed';

        gig.status = 'In Progress';
        saveStoredGigs(microGigs);
      } else if (newStatus === 'Rejected') {
        proposal.status = 'Rejected';
      }

      saveStoredProposals(gigProposals);
      return { proposal, gig };
    }),

  submitGigDeliverable: async (proposalId, studentId, { notes, links, files = [] }) =>
    asyncWrap(() => {
      gigProposals = loadStoredProposals();
      microGigs = loadStoredGigs();

      const proposal = gigProposals.find((p) => Number(p.id) === Number(proposalId));
      if (!proposal || Number(proposal.student_id) !== Number(studentId)) {
        throw new Error('Proposal not found or permission denied.');
      }

      if (proposal.status !== 'Accepted' && proposal.status !== 'Revision Requested' && proposal.status !== 'In Progress') {
        throw new Error('Deliverables can only be submitted for active accepted gigs.');
      }

      if ((!links || !links.trim()) && (!notes || !notes.trim()) && (!files || files.length === 0)) {
        throw new Error('Please provide your deliverable link, file, or description.');
      }

      const existingRevisions = proposal.deliverables?.revisions || [];
      const previousSubmissions = proposal.deliverables?.history || [];

      if (proposal.deliverables) {
        previousSubmissions.push({
          notes: proposal.deliverables.notes,
          links: proposal.deliverables.links,
          files: proposal.deliverables.files,
          submitted_at: proposal.deliverables.submitted_at,
        });
      }

      proposal.deliverables = {
        notes: (notes || '').trim(),
        links: (links || '').trim(),
        files: Array.isArray(files) ? files : [],
        submitted_at: new Date().toISOString(),
        revisions: existingRevisions,
        history: previousSubmissions,
      };

      proposal.status = 'Submitted';

      const gig = microGigs.find((g) => Number(g.id) === Number(proposal.gig_id));
      if (gig) {
        gig.status = 'Submitted';
        saveStoredGigs(microGigs);
      }

      saveStoredProposals(gigProposals);
      return { proposal, gig };
    }),

  reviewGigDeliverable: async (proposalId, recruiterId, { action, feedbackNotes }) =>
    asyncWrap(() => {
      gigProposals = loadStoredProposals();
      microGigs = loadStoredGigs();

      const proposal = gigProposals.find((p) => Number(p.id) === Number(proposalId));
      if (!proposal) throw new Error('Proposal not found.');

      const gig = microGigs.find((g) => Number(g.id) === Number(proposal.gig_id));
      if (!gig || Number(gig.recruiter_id) !== Number(recruiterId)) {
        throw new Error('Permission denied.');
      }

      if (action === 'Revision') {
        if (!feedbackNotes || !feedbackNotes.trim()) {
          throw new Error('Please provide specific feedback for the revision request.');
        }
        if (!proposal.deliverables) {
          proposal.deliverables = { revisions: [] };
        }
        if (!proposal.deliverables.revisions) {
          proposal.deliverables.revisions = [];
        }
        proposal.deliverables.revisions.push({
          feedback: feedbackNotes.trim(),
          requested_at: new Date().toISOString(),
        });
        proposal.status = 'Revision Requested';
        gig.status = 'Revision Requested';
      } else if (action === 'Approve') {
        proposal.status = 'Completed';
        proposal.payment_status = 'Released';
        proposal.payment_released_at = new Date().toISOString();
        gig.status = 'Completed';
      } else {
        throw new Error('Invalid review action.');
      }

      saveStoredGigs(microGigs);
      saveStoredProposals(gigProposals);
      return { proposal, gig };
    }),

  releaseGigPayment: async (proposalId, recruiterId) =>
    asyncWrap(() => {
      gigProposals = loadStoredProposals();
      microGigs = loadStoredGigs();

      const proposal = gigProposals.find((p) => Number(p.id) === Number(proposalId));
      if (!proposal) throw new Error('Proposal not found.');

      const gig = microGigs.find((g) => Number(g.id) === Number(proposal.gig_id));
      if (!gig || Number(gig.recruiter_id) !== Number(recruiterId)) {
        throw new Error('Permission denied.');
      }

      proposal.payment_status = 'Released';
      proposal.payment_released_at = new Date().toISOString();
      saveStoredProposals(gigProposals);
      return { proposal, message: 'Agreed payment marked as released.' };
    }),

  submitGigReview: async ({ gigId, reviewerId, reviewerRole, revieweeId, revieweeRole, rating, comment }) =>
    asyncWrap(() => {
      gigReviews = loadStoredReviews();
      const parsedRating = Number(rating);
      if (!parsedRating || parsedRating < 1 || parsedRating > 5) {
        throw new Error('Rating must be between 1 and 5 stars.');
      }
      if (!comment || !comment.trim()) {
        throw new Error('Please write a short review.');
      }

      const existing = gigReviews.find(
        (r) => Number(r.gig_id) === Number(gigId) && Number(r.reviewer_id) === Number(reviewerId) && r.reviewer_role === reviewerRole
      );
      if (existing) {
        existing.rating = parsedRating;
        existing.comment = comment.trim();
        existing.updated_at = new Date().toISOString();
        saveStoredReviews(gigReviews);
        return { ...existing };
      }

      students = loadStoredStudents();
      recruiters = loadStoredRecruiters();

      let reviewerName = 'User';
      if (reviewerRole === 'Student') {
        const s = students.find((st) => Number(st.id) === Number(reviewerId));
        reviewerName = s?.full_name || 'Student';
      } else {
        const r = recruiters.find((rc) => Number(rc.recruiter_id) === Number(reviewerId));
        reviewerName = r?.full_name || 'Recruiter';
      }

      const newReview = {
        id: Date.now(),
        gig_id: Number(gigId),
        reviewer_id: Number(reviewerId),
        reviewer_name: reviewerName,
        reviewer_role: reviewerRole,
        reviewee_id: Number(revieweeId),
        reviewee_role: revieweeRole,
        rating: parsedRating,
        comment: comment.trim(),
        created_at: new Date().toISOString(),
      };

      gigReviews.unshift(newReview);
      saveStoredReviews(gigReviews);
      return { ...newReview };
    }),

  getGigReviews: async (gigId) =>
    asyncWrap(() => {
      gigReviews = loadStoredReviews();
      return gigReviews.filter((r) => Number(r.gig_id) === Number(gigId));
    }),

  withdrawGigProposal: async (proposalId, studentId) =>
    asyncWrap(() => {
      gigProposals = loadStoredProposals();
      const proposal = gigProposals.find((p) => Number(p.id) === Number(proposalId));
      if (!proposal || Number(proposal.student_id) !== Number(studentId)) {
        throw new Error('Proposal not found or permission denied.');
      }
      if (proposal.status === 'Accepted' || proposal.status === 'Completed') {
        throw new Error('Cannot withdraw a proposal that has been accepted or completed.');
      }
      proposal.status = 'Withdrawn';
      saveStoredProposals(gigProposals);
      return { message: 'Proposal withdrawn successfully.' };
    }),

  // Skill Constellation Actions
  getSkillConstellation: async (studentId) =>
    asyncWrap(() => {
      masterSkills = loadStoredMasterSkills();
      skillRelationships = loadStoredSkillRelationships();
      studentSkills = loadStoredStudentSkills();
      skillEvidence = loadStoredSkillEvidence();
      skillHistory = loadStoredSkillHistory();
      students = loadStoredStudents();

      const student = students.find((s) => Number(s.id) === Number(studentId));
      const myStudentSkills = studentSkills.filter((ss) => Number(ss.student_id) === Number(studentId));
      const myEvidence = skillEvidence.filter((e) => Number(e.student_id) === Number(studentId));
      const myHistory = skillHistory
        .filter((h) => Number(h.student_id) === Number(studentId))
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      const masterById = new Map(masterSkills.map((m) => [Number(m.id), m]));
      const ownedSkillIds = new Set(myStudentSkills.map((ss) => Number(ss.skill_id)));

      const skills = myStudentSkills
        .map((ss) => {
          const master = masterById.get(Number(ss.skill_id));
          if (!master) return null;
          const evidence = myEvidence
            .filter((e) => Number(e.skill_id) === Number(ss.skill_id))
            .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
          const computedStatus = recomputeStudentSkillStatus(ss, myEvidence);
          const verifiedCount = evidence.filter((e) => e.verification_status === 'Verified').length;
          const pendingCount = evidence.filter((e) => e.verification_status === 'Pending review').length;

          const relatedEdges = skillRelationships.filter(
            (rel) => Number(rel.from_skill_id) === Number(master.id) || Number(rel.to_skill_id) === Number(master.id)
          );
          const relatedSkills = relatedEdges
            .map((rel) => {
              const isOutgoing = Number(rel.from_skill_id) === Number(master.id);
              const targetId = isOutgoing ? Number(rel.to_skill_id) : Number(rel.from_skill_id);
              const targetMaster = masterById.get(targetId);
              if (!targetMaster) return null;
              return {
                id: targetMaster.id,
                name: targetMaster.name,
                category: targetMaster.category,
                direction: isOutgoing ? 'leads_to' : 'builds_on',
                relationship_type: rel.relationship_type,
                label: rel.label,
                is_owned: ownedSkillIds.has(targetId),
              };
            })
            .filter(Boolean);

          return {
            student_skill_id: ss.id,
            skill_id: master.id,
            name: master.name,
            category: master.category,
            description: master.description,
            x: master.x,
            y: master.y,
            status: computedStatus,
            self_note: ss.self_note || '',
            added_at: ss.added_at,
            updated_at: ss.updated_at,
            evidence,
            verified_count: verifiedCount,
            pending_count: pendingCount,
            related_skills: relatedSkills,
          };
        })
        .filter(Boolean);

      // Build transparent rule-based "Explore Next" recommendations from predefined relationships
      const recommendationMap = new Map();
      skills.forEach((owned) => {
        skillRelationships.forEach((rel) => {
          if (Number(rel.from_skill_id) === Number(owned.skill_id)) {
            const targetId = Number(rel.to_skill_id);
            if (!ownedSkillIds.has(targetId)) {
              const targetMaster = masterById.get(targetId);
              if (!targetMaster) return;
              const existing = recommendationMap.get(targetId);
              const reason = `Unlocked from ${owned.name} (${rel.label})`;
              if (!existing) {
                recommendationMap.set(targetId, {
                  skill_id: targetMaster.id,
                  name: targetMaster.name,
                  category: targetMaster.category,
                  description: targetMaster.description,
                  relationship_type: rel.relationship_type,
                  reasons: [reason],
                  matching_owned_skills: [owned.name],
                });
              } else if (!existing.matching_owned_skills.includes(owned.name)) {
                existing.reasons.push(reason);
                existing.matching_owned_skills.push(owned.name);
              }
            }
          }
        });
      });

      const recommendations = Array.from(recommendationMap.values())
        .sort((a, b) => b.matching_owned_skills.length - a.matching_owned_skills.length)
        .slice(0, 6);

      // Compute transparent pathway progress
      const ownedNamesSet = new Set(skills.map((s) => normalizeSkillName(s.name)));
      const verifiedNamesSet = new Set(
        skills.filter((s) => s.status === 'verified').map((s) => normalizeSkillName(s.name))
      );

      const pathways = PATHWAY_DEFINITIONS.map((pathway) => {
        const steps = pathway.skillNames.map((name) => {
          const master = masterSkills.find((m) => normalizeSkillName(m.name) === normalizeSkillName(name));
          const ownedSkill = skills.find((s) => normalizeSkillName(s.name) === normalizeSkillName(name));
          return {
            skill_id: master?.id || null,
            name,
            owned: ownedNamesSet.has(normalizeSkillName(name)),
            verified: verifiedNamesSet.has(normalizeSkillName(name)),
            status: ownedSkill?.status || 'unadded',
          };
        });
        const addedCount = steps.filter((s) => s.owned).length;
        const verifiedCount = steps.filter((s) => s.verified).length;
        return {
          ...pathway,
          steps,
          total_steps: steps.length,
          added_count: addedCount,
          verified_count: verifiedCount,
        };
      });

      const stats = {
        totalSkills: skills.length,
        verifiedSkills: skills.filter((s) => s.status === 'verified').length,
        developingSkills: skills.filter((s) => s.status === 'developing').length,
        discoveredSkills: skills.filter((s) => s.status === 'discovered').length,
        totalEvidence: myEvidence.length,
        verifiedEvidence: myEvidence.filter((e) => e.verification_status === 'Verified').length,
        pendingVerificationEvidence: myEvidence.filter((e) => e.verification_status === 'Pending review').length,
      };

      return {
        student: student
          ? { id: student.id, name: student.full_name, course: student.course, college: student.college }
          : { id: Number(studentId), name: 'Student' },
        categories: SKILL_CATEGORIES,
        evidenceTypes: EVIDENCE_TYPES,
        masterSkills,
        relationships: skillRelationships,
        skills,
        recommendations,
        pathways,
        recentEvidence: [...myEvidence].sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at)).slice(0, 8),
        history: myHistory.slice(0, 15),
        stats,
      };
    }),

  getAvailableEvidenceSources: async (studentId) =>
    asyncWrap(() => {
      students = loadStoredStudents();
      microGigs = loadStoredGigs();
      gigProposals = loadStoredProposals();
      skillSessions = loadStoredSessions();
      sessionBookings = loadStoredBookings();
      applications = loadStoredApplications();
      jobs = loadStoredJobs();

      const student = students.find((s) => Number(s.id) === Number(studentId));
      const projectSources = (Array.isArray(student?.projects) ? student.projects : []).map((proj) => ({
        source_id: `project:${proj.title}`,
        evidence_type: 'Project',
        title: proj.title,
        description: `${proj.stack ? `[${proj.stack}] ` : ''}${proj.description || ''}`.trim(),
        reference_url: proj.repoUrl || proj.liveUrl || '',
        auto_verified: false,
        badge: 'Portfolio project · Starts Self-submitted',
      }));

      const completedGigSources = gigProposals
        .filter((p) => Number(p.student_id) === Number(studentId) && p.status === 'Completed')
        .map((p) => {
          const gig = microGigs.find((g) => Number(g.id) === Number(p.gig_id)) || {};
          return {
            source_id: `gig:${p.gig_id}`,
            evidence_type: 'Micro-Gig',
            title: `Completed Micro-Gig: ${gig.title || p.gig_title}`,
            description: `Approved deliverables for ${gig.company_name || 'Verified Employer'}. ${p.deliverables?.notes || ''}`.trim(),
            reference_url: p.deliverables?.links || '',
            auto_verified: true,
            reviewer_name: gig.recruiter_name || 'Recruiter',
            badge: 'Recruiter-approved Micro-Gig · Verified',
          };
        });

      const hostedWorkshopSources = skillSessions
        .filter((s) => Number(s.student_id) === Number(studentId))
        .map((s) => ({
          source_id: `session:${s.id}`,
          evidence_type: 'Workshop',
          title: `Hosted Workshop: ${s.title}`,
          description: `${s.topic} (${s.level}) — ${s.description}`.trim(),
          reference_url: s.meetingLink || '',
          auto_verified: false,
          badge: 'Hosted Skill Exchange · Starts Self-submitted',
        }));

      const attendedWorkshopSources = sessionBookings
        .filter((b) => Number(b.student_id) === Number(studentId) && b.status !== 'Cancelled')
        .map((b) => {
          const sess = skillSessions.find((s) => Number(s.id) === Number(b.session_id)) || b.sessionSnapshot;
          if (!sess || Number(sess.student_id) === Number(studentId)) return null;
          return {
            source_id: `booking:${b.session_id}`,
            evidence_type: 'Workshop',
            title: `Attended Workshop: ${sess.title}`,
            description: `Completed peer session with ${sess.teacher} (${sess.topic}).`.trim(),
            reference_url: sess.meetingLink || '',
            auto_verified: false,
            badge: 'Attended Skill Exchange · Starts Self-submitted',
          };
        })
        .filter(Boolean);

      const acceptedJobSources = applications
        .filter((a) => Number(a.student_id) === Number(studentId) && a.status === 'Accepted')
        .map((a) => {
          const job = jobs.find((j) => Number(j.id) === Number(a.job_id)) || {};
          return {
            source_id: `job:${a.job_id}`,
            evidence_type: 'Job Activity',
            title: `Accepted Role: ${job.title || 'Part-time Role'}`,
            description: `${job.work_type || ''} role${job.location ? ` at ${job.location}` : ''}.`.trim(),
            reference_url: '',
            auto_verified: false,
            badge: 'Accepted Job · Starts Self-submitted',
          };
        });

      return {
        projects: projectSources,
        microGigs: completedGigSources,
        workshops: [...hostedWorkshopSources, ...attendedWorkshopSources],
        jobs: acceptedJobSources,
      };
    }),

  addStudentSkill: async ({ studentId, actor, skillId, customName, category, status = 'discovered', selfNote = '' }) =>
    asyncWrap(() => {
      if (!actor || actor.role !== 'Student' || Number(actor.id) !== Number(studentId)) {
        throw new Error('Only the owning student can add skills to their constellation.');
      }
      masterSkills = loadStoredMasterSkills();
      studentSkills = loadStoredStudentSkills();
      skillHistory = loadStoredSkillHistory();

      const validCategories = SKILL_CATEGORIES.map((c) => c.id);
      let targetMaster = skillId ? masterSkills.find((m) => Number(m.id) === Number(skillId)) : null;

      if (!targetMaster) {
        const trimmedName = (customName || '').trim();
        if (!trimmedName) throw new Error('Select a skill or enter a skill name.');
        const normalized = normalizeSkillName(trimmedName);
        targetMaster = masterSkills.find((m) => normalizeSkillName(m.name) === normalized);
        if (!targetMaster) {
          const chosenCat = validCategories.includes(category) ? category : 'Development';
          const coords = computeCustomSkillCoordinates(chosenCat, masterSkills);
          targetMaster = {
            id: Date.now() + Math.floor(Math.random() * 1000),
            name: trimmedName,
            category: chosenCat,
            description: `Student-added skill in ${chosenCat}.`,
            x: coords.x,
            y: coords.y,
          };
          masterSkills.push(targetMaster);
          saveStoredMasterSkills(masterSkills);
        }
      }

      const duplicate = studentSkills.some(
        (ss) => Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(targetMaster.id)
      );
      if (duplicate) {
        throw new Error(`"${targetMaster.name}" is already in your Skill Constellation.`);
      }

      const safeStatus = status === 'developing' ? 'developing' : 'discovered';
      const nowIso = new Date().toISOString();
      const newRecord = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        student_id: Number(studentId),
        skill_id: Number(targetMaster.id),
        status: safeStatus,
        self_note: (selfNote || '').trim(),
        added_at: nowIso,
        updated_at: nowIso,
      };
      studentSkills.push(newRecord);
      saveStoredStudentSkills(studentSkills);
      syncStudentPortfolioSkillsList(studentId, masterSkills, studentSkills);
      appendSkillHistory(skillHistory, {
        studentId,
        skillId: targetMaster.id,
        skillName: targetMaster.name,
        eventType: 'skill_added',
        summary: `Added ${targetMaster.name} (${targetMaster.category}) as ${safeStatus}.`,
      });

      return { ...newRecord, name: targetMaster.name, category: targetMaster.category };
    }),

  updateStudentSkill: async ({ studentId, skillId, actor, status, selfNote, category }) =>
    asyncWrap(() => {
      if (!actor || actor.role !== 'Student' || Number(actor.id) !== Number(studentId)) {
        throw new Error('Only the owning student can update their skill details.');
      }
      masterSkills = loadStoredMasterSkills();
      studentSkills = loadStoredStudentSkills();
      skillEvidence = loadStoredSkillEvidence();
      skillHistory = loadStoredSkillHistory();

      const record = studentSkills.find(
        (ss) => Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(skillId)
      );
      if (!record) throw new Error('Skill not found in your constellation.');

      const master = masterSkills.find((m) => Number(m.id) === Number(skillId));
      const myEvidence = skillEvidence.filter(
        (e) => Number(e.student_id) === Number(studentId) && Number(e.skill_id) === Number(skillId)
      );
      const hasVerified = myEvidence.some((e) => e.verification_status === 'Verified');

      if (status !== undefined) {
        if (status === 'verified' && !hasVerified) {
          throw new Error('A skill becomes verified only when at least one supporting evidence record is verified.');
        }
        if (hasVerified) {
          record.status = 'verified';
        } else if (status === 'discovered' || status === 'developing') {
          record.status = status;
        }
      }

      if (selfNote !== undefined) {
        record.self_note = (selfNote || '').trim();
      }

      if (category !== undefined && master && Number(master.id) > 100) {
        const validCategories = SKILL_CATEGORIES.map((c) => c.id);
        if (validCategories.includes(category)) {
          master.category = category;
          saveStoredMasterSkills(masterSkills);
        }
      }

      record.updated_at = new Date().toISOString();
      saveStoredStudentSkills(studentSkills);

      appendSkillHistory(skillHistory, {
        studentId,
        skillId,
        skillName: master?.name || 'Skill',
        eventType: 'skill_updated',
        summary: `Updated ${master?.name || 'skill'} (${record.status}).`,
      });

      return { ...record };
    }),

  removeStudentSkill: async ({ studentId, skillId, actor }) =>
    asyncWrap(() => {
      if (!actor || actor.role !== 'Student' || Number(actor.id) !== Number(studentId)) {
        throw new Error('Only the owning student can remove skills from their constellation.');
      }
      masterSkills = loadStoredMasterSkills();
      studentSkills = loadStoredStudentSkills();
      skillEvidence = loadStoredSkillEvidence();
      skillHistory = loadStoredSkillHistory();

      const exists = studentSkills.some(
        (ss) => Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(skillId)
      );
      if (!exists) throw new Error('Skill not found in your constellation.');

      const master = masterSkills.find((m) => Number(m.id) === Number(skillId));
      studentSkills = studentSkills.filter(
        (ss) => !(Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(skillId))
      );
      skillEvidence = skillEvidence.filter(
        (e) => !(Number(e.student_id) === Number(studentId) && Number(e.skill_id) === Number(skillId))
      );

      saveStoredStudentSkills(studentSkills);
      saveStoredSkillEvidence(skillEvidence);
      syncStudentPortfolioSkillsList(studentId, masterSkills, studentSkills);
      appendSkillHistory(skillHistory, {
        studentId,
        skillId,
        skillName: master?.name || 'Skill',
        eventType: 'skill_removed',
        summary: `Removed ${master?.name || 'skill'} from personal constellation.`,
      });

      return { message: 'Skill removed.' };
    }),

  addSkillEvidence: async ({
    studentId,
    skillId,
    actor,
    title,
    evidenceType,
    sourceId = '',
    description = '',
    referenceUrl = '',
    requestVerification = false,
  }) =>
    asyncWrap(() => {
      if (!actor || actor.role !== 'Student' || Number(actor.id) !== Number(studentId)) {
        throw new Error('Only the owning student can submit skill evidence.');
      }
      if (!title || !title.trim()) throw new Error('Evidence title is required.');
      if (!EVIDENCE_TYPES.includes(evidenceType)) throw new Error('Please choose a valid evidence type.');

      masterSkills = loadStoredMasterSkills();
      studentSkills = loadStoredStudentSkills();
      skillEvidence = loadStoredSkillEvidence();
      skillHistory = loadStoredSkillHistory();
      gigProposals = loadStoredProposals();
      microGigs = loadStoredGigs();

      const studentSkill = studentSkills.find(
        (ss) => Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(skillId)
      );
      if (!studentSkill) throw new Error('Add this skill to your constellation before attaching evidence.');

      if (sourceId) {
        const duplicateLink = skillEvidence.some(
          (e) => Number(e.student_id) === Number(studentId)
            && Number(e.skill_id) === Number(skillId)
            && e.source_id === sourceId
        );
        if (duplicateLink) {
          throw new Error('This activity is already linked as evidence for this skill.');
        }
      }

      let verificationStatus = requestVerification ? 'Pending review' : 'Self-submitted';
      let reviewerId = null;
      let reviewerName = '';
      let reviewerRole = '';
      let reviewerNote = '';
      let reviewedAt = null;

      // Only recruiter-approved Completed Micro-Gigs qualify as pre-verified gig evidence
      if (evidenceType === 'Micro-Gig' && sourceId && sourceId.startsWith('gig:')) {
        const gigIdNum = Number(sourceId.replace('gig:', ''));
        const completedProposal = gigProposals.find(
          (p) => Number(p.gig_id) === gigIdNum && Number(p.student_id) === Number(studentId) && p.status === 'Completed'
        );
        if (!completedProposal) {
          throw new Error('Only completed and recruiter-approved Micro-Gigs can be linked as verified gig evidence.');
        }
        const gig = microGigs.find((g) => Number(g.id) === gigIdNum);
        verificationStatus = 'Verified';
        reviewerId = gig?.recruiter_id || null;
        reviewerName = gig?.recruiter_name || 'Recruiter';
        reviewerRole = 'Recruiter';
        reviewerNote = 'Verified via approved Micro-Gig deliverable.';
        reviewedAt = new Date().toISOString();
      }

      const nowIso = new Date().toISOString();
      const newEvidence = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        student_id: Number(studentId),
        skill_id: Number(skillId),
        title: title.trim(),
        evidence_type: evidenceType,
        source_id: sourceId || '',
        description: (description || '').trim(),
        reference_url: (referenceUrl || '').trim(),
        submitted_at: nowIso,
        verification_status: verificationStatus,
        reviewer_id: reviewerId,
        reviewer_name: reviewerName,
        reviewer_role: reviewerRole,
        reviewer_note: reviewerNote,
        reviewed_at: reviewedAt,
      };

      skillEvidence.unshift(newEvidence);
      studentSkill.status = recomputeStudentSkillStatus(studentSkill, skillEvidence);
      studentSkill.updated_at = nowIso;

      saveStoredSkillEvidence(skillEvidence);
      saveStoredStudentSkills(studentSkills);

      const master = masterSkills.find((m) => Number(m.id) === Number(skillId));
      appendSkillHistory(skillHistory, {
        studentId,
        skillId,
        skillName: master?.name || 'Skill',
        eventType: verificationStatus === 'Verified' ? 'evidence_verified' : 'evidence_added',
        summary: `Added ${evidenceType} evidence "${newEvidence.title}" (${verificationStatus}) for ${master?.name || 'skill'}.`,
      });

      return newEvidence;
    }),

  requestEvidenceVerification: async ({ evidenceId, studentId, actor }) =>
    asyncWrap(() => {
      if (!actor || actor.role !== 'Student' || Number(actor.id) !== Number(studentId)) {
        throw new Error('Only the owning student can request verification.');
      }
      skillEvidence = loadStoredSkillEvidence();
      masterSkills = loadStoredMasterSkills();
      skillHistory = loadStoredSkillHistory();

      const item = skillEvidence.find((e) => Number(e.id) === Number(evidenceId));
      if (!item || Number(item.student_id) !== Number(studentId)) {
        throw new Error('Evidence record not found or permission denied.');
      }
      if (item.verification_status === 'Verified') {
        throw new Error('This evidence is already verified.');
      }
      item.verification_status = 'Pending review';
      item.reviewer_note = '';
      saveStoredSkillEvidence(skillEvidence);

      const master = masterSkills.find((m) => Number(m.id) === Number(item.skill_id));
      appendSkillHistory(skillHistory, {
        studentId,
        skillId: item.skill_id,
        skillName: master?.name || 'Skill',
        eventType: 'verification_requested',
        summary: `Requested verification for "${item.title}" (${master?.name || 'skill'}).`,
      });

      return { ...item };
    }),

  removeSkillEvidence: async ({ evidenceId, studentId, actor }) =>
    asyncWrap(() => {
      if (!actor || actor.role !== 'Student' || Number(actor.id) !== Number(studentId)) {
        throw new Error('Only the owning student can remove their evidence.');
      }
      skillEvidence = loadStoredSkillEvidence();
      studentSkills = loadStoredStudentSkills();

      const item = skillEvidence.find((e) => Number(e.id) === Number(evidenceId));
      if (!item || Number(item.student_id) !== Number(studentId)) {
        throw new Error('Evidence record not found or permission denied.');
      }

      skillEvidence = skillEvidence.filter((e) => Number(e.id) !== Number(evidenceId));
      const parentSkill = studentSkills.find(
        (ss) => Number(ss.student_id) === Number(studentId) && Number(ss.skill_id) === Number(item.skill_id)
      );
      if (parentSkill) {
        parentSkill.status = recomputeStudentSkillStatus(parentSkill, skillEvidence);
        parentSkill.updated_at = new Date().toISOString();
      }

      saveStoredSkillEvidence(skillEvidence);
      saveStoredStudentSkills(studentSkills);
      return { message: 'Evidence removed.' };
    }),

  reviewSkillEvidence: async ({ evidenceId, reviewer, decision, note = '' }) =>
    asyncWrap(() => {
      if (!reviewer || reviewer.role !== 'Recruiter') {
        throw new Error('Only an authorized recruiter can verify or reject skill evidence.');
      }
      if (decision !== 'Verified' && decision !== 'Rejected') {
        throw new Error('Decision must be Verified or Rejected.');
      }

      skillEvidence = loadStoredSkillEvidence();
      studentSkills = loadStoredStudentSkills();
      masterSkills = loadStoredMasterSkills();
      skillHistory = loadStoredSkillHistory();

      const item = skillEvidence.find((e) => Number(e.id) === Number(evidenceId));
      if (!item) throw new Error('Evidence record not found.');

      item.verification_status = decision;
      item.reviewer_id = Number(reviewer.id);
      item.reviewer_name = reviewer.name || 'Recruiter';
      item.reviewer_role = reviewer.role;
      item.reviewer_note = (note || '').trim();
      item.reviewed_at = new Date().toISOString();

      const parentSkill = studentSkills.find(
        (ss) => Number(ss.student_id) === Number(item.student_id) && Number(ss.skill_id) === Number(item.skill_id)
      );
      if (parentSkill) {
        parentSkill.status = recomputeStudentSkillStatus(parentSkill, skillEvidence);
        parentSkill.updated_at = new Date().toISOString();
      }

      saveStoredSkillEvidence(skillEvidence);
      saveStoredStudentSkills(studentSkills);

      const master = masterSkills.find((m) => Number(m.id) === Number(item.skill_id));
      appendSkillHistory(skillHistory, {
        studentId: item.student_id,
        skillId: item.skill_id,
        skillName: master?.name || 'Skill',
        eventType: decision === 'Verified' ? 'evidence_verified' : 'evidence_rejected',
        summary: `${decision} evidence "${item.title}" for ${master?.name || 'skill'} by ${item.reviewer_name}.`,
      });

      return { ...item };
    }),

  resetToDemoData: () => {
    students = [...INITIAL_STUDENTS];
    recruiters = [...INITIAL_RECRUITERS];
    jobs = [...INITIAL_JOBS];
    applications = [];
    savedJobs = [];
    skillSessions = [...INITIAL_SKILL_SESSIONS];
    sessionBookings = [...INITIAL_SESSION_BOOKINGS];
    microGigs = [...INITIAL_GIGS];
    gigProposals = [...INITIAL_PROPOSALS];
    gigReviews = [...INITIAL_GIG_REVIEWS];
    masterSkills = INITIAL_MASTER_SKILLS.map((s) => ({ ...s }));
    skillRelationships = INITIAL_SKILL_RELATIONSHIPS.map((r) => ({ ...r }));
    studentSkills = INITIAL_STUDENT_SKILLS.map((s) => ({ ...s }));
    skillEvidence = INITIAL_SKILL_EVIDENCE.map((e) => ({ ...e }));
    skillHistory = INITIAL_SKILL_HISTORY.map((h) => ({ ...h }));
    saveStoredStudents(students);
    saveStoredJobs(jobs);
    saveStoredApplications(applications);
    saveStoredSessions(skillSessions);
    saveStoredBookings(sessionBookings);
    clearPortfolioStorage().catch(() => {});
    saveStoredGigs(microGigs);
    saveStoredProposals(gigProposals);
    saveStoredReviews(gigReviews);
    saveStoredMasterSkills(masterSkills);
    saveStoredSkillRelationships(skillRelationships);
    saveStoredStudentSkills(studentSkills);
    saveStoredSkillEvidence(skillEvidence);
    saveStoredSkillHistory(skillHistory);
  },
};

export const api = mockApi;
