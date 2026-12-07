// Master Skill Catalog, Predefined Relationships, Pathways, and Seed Data for Skill Constellation

export const SKILL_CATEGORIES = [
  { id: 'Development', label: 'Development', description: 'Programming, frameworks, APIs, and systems' },
  { id: 'Design', label: 'Design', description: 'UI/UX, visual systems, and prototyping' },
  { id: 'Communication', label: 'Communication', description: 'Writing, speaking, and clarity' },
  { id: 'Collaboration', label: 'Collaboration', description: 'Teamwork, leadership, and mentoring' },
  { id: 'Data & Analytics', label: 'Data & Analytics', description: 'Data analysis and structured problem solving' },
];

export const EVIDENCE_TYPES = [
  'Project',
  'Micro-Gig',
  'Workshop',
  'Job Activity',
  'Certificate',
  'External Link',
];

export const VERIFICATION_STATES = [
  'Self-submitted',
  'Pending review',
  'Verified',
  'Rejected',
];

export const INITIAL_MASTER_SKILLS = [
  // Development cluster
  { id: 1, name: 'JavaScript', category: 'Development', description: 'Core language of interactive web applications and frontend logic.', x: 180, y: 145 },
  { id: 2, name: 'HTML', category: 'Development', description: 'Semantic markup and accessible document structure for the web.', x: 85, y: 230 },
  { id: 3, name: 'CSS', category: 'Development', description: 'Layout systems, responsive styling, and visual design tokens.', x: 180, y: 255 },
  { id: 4, name: 'React', category: 'Development', description: 'Component-driven UI development with hooks and state management.', x: 300, y: 135 },
  { id: 5, name: 'Frontend Development', category: 'Development', description: 'Building complete, accessible, responsive client-side web interfaces.', x: 300, y: 255 },
  { id: 6, name: 'Git', category: 'Development', description: 'Version control, branching workflows, and collaborative code reviews.', x: 420, y: 110 },
  { id: 7, name: 'API Integration', category: 'Development', description: 'Connecting frontend apps to REST endpoints, auth, and async data flows.', x: 405, y: 205 },
  { id: 8, name: 'Python', category: 'Development', description: 'Versatile scripting, automation, backend APIs, and data processing.', x: 105, y: 375 },
  { id: 9, name: 'Java', category: 'Development', description: 'Object-oriented backend engineering, JDBC, and enterprise services.', x: 215, y: 420 },
  { id: 10, name: 'SQL', category: 'Development', description: 'Relational queries, joins, indexing, and structured data modeling.', x: 315, y: 380 },
  { id: 11, name: 'Database Management', category: 'Development', description: 'Schema design, query optimization, transactions, and data integrity.', x: 425, y: 365 },
  { id: 12, name: 'Full-Stack Development', category: 'Development', description: 'End-to-end delivery spanning UI, APIs, and relational persistence.', x: 495, y: 265 },

  // Design cluster
  { id: 13, name: 'Graphic Design', category: 'Design', description: 'Visual hierarchy, typography, and brand-consistent layouts.', x: 650, y: 105 },
  { id: 14, name: 'Figma', category: 'Design', description: 'Collaborative interface design, components, and design systems.', x: 775, y: 115 },
  { id: 15, name: 'UI/UX', category: 'Design', description: 'User flows, usability heuristics, and human-centered interfaces.', x: 715, y: 215 },
  { id: 16, name: 'Prototyping', category: 'Design', description: 'Interactive wireframes and clickable flows for rapid validation.', x: 865, y: 210 },
  { id: 17, name: 'Responsive Design', category: 'Design', description: 'Adaptive grids and fluid interfaces across mobile and desktop.', x: 590, y: 215 },

  // Communication cluster
  { id: 18, name: 'Content Strategy', category: 'Communication', description: 'Planning clear messaging tailored to audiences and goals.', x: 645, y: 365 },
  { id: 19, name: 'Technical Writing', category: 'Communication', description: 'Clear documentation, guides, and structured technical explanations.', x: 775, y: 345 },
  { id: 20, name: 'Public Speaking', category: 'Communication', description: 'Confident spoken delivery for demos, workshops, and pitches.', x: 890, y: 390 },
  { id: 21, name: 'Presentation', category: 'Communication', description: 'Structuring visual narratives and communicating outcomes clearly.', x: 775, y: 465 },

  // Collaboration cluster
  { id: 22, name: 'Teamwork', category: 'Collaboration', description: 'Reliable collaboration across shared codebases and group goals.', x: 525, y: 455 },
  { id: 23, name: 'Leadership', category: 'Collaboration', description: 'Coordinating teammates, unblocking work, and owning delivery.', x: 640, y: 525 },
  { id: 24, name: 'Mentoring', category: 'Collaboration', description: 'Helping peers learn concepts through workshops and code reviews.', x: 775, y: 560 },

  // Data & Analytics cluster
  { id: 25, name: 'Problem Solving', category: 'Data & Analytics', description: 'Breaking complex challenges into testable, logical steps.', x: 115, y: 515 },
  { id: 26, name: 'Data Analysis', category: 'Data & Analytics', description: 'Cleaning, querying, and interpreting datasets to surface insights.', x: 280, y: 520 },
];

export const INITIAL_SKILL_RELATIONSHIPS = [
  { id: 1, from_skill_id: 1, to_skill_id: 4, relationship_type: 'prerequisite', label: 'powers React' },
  { id: 2, from_skill_id: 1, to_skill_id: 5, relationship_type: 'foundation', label: 'core web logic' },
  { id: 3, from_skill_id: 2, to_skill_id: 5, relationship_type: 'foundation', label: 'semantic structure' },
  { id: 4, from_skill_id: 3, to_skill_id: 5, relationship_type: 'foundation', label: 'interface styling' },
  { id: 5, from_skill_id: 4, to_skill_id: 5, relationship_type: 'specialization', label: 'modern UI layer' },
  { id: 6, from_skill_id: 4, to_skill_id: 12, relationship_type: 'pathway', label: 'frontend pillar' },
  { id: 7, from_skill_id: 7, to_skill_id: 12, relationship_type: 'pathway', label: 'connects services' },
  { id: 8, from_skill_id: 8, to_skill_id: 7, relationship_type: 'related', label: 'backend APIs' },
  { id: 9, from_skill_id: 9, to_skill_id: 11, relationship_type: 'related', label: 'JDBC persistence' },
  { id: 10, from_skill_id: 10, to_skill_id: 11, relationship_type: 'foundation', label: 'querying & schemas' },
  { id: 11, from_skill_id: 11, to_skill_id: 12, relationship_type: 'pathway', label: 'data layer' },
  { id: 12, from_skill_id: 6, to_skill_id: 22, relationship_type: 'bridge', label: 'team workflows' },
  { id: 13, from_skill_id: 3, to_skill_id: 17, relationship_type: 'foundation', label: 'adaptive layouts' },
  { id: 14, from_skill_id: 17, to_skill_id: 5, relationship_type: 'bridge', label: 'multi-screen UI' },
  { id: 15, from_skill_id: 14, to_skill_id: 15, relationship_type: 'foundation', label: 'design tooling' },
  { id: 16, from_skill_id: 13, to_skill_id: 15, relationship_type: 'related', label: 'visual craft' },
  { id: 17, from_skill_id: 15, to_skill_id: 16, relationship_type: 'specialization', label: 'interactive flows' },
  { id: 18, from_skill_id: 15, to_skill_id: 17, relationship_type: 'bridge', label: 'screen adaptation' },
  { id: 19, from_skill_id: 18, to_skill_id: 19, relationship_type: 'related', label: 'structured clarity' },
  { id: 20, from_skill_id: 19, to_skill_id: 21, relationship_type: 'related', label: 'written to visual' },
  { id: 21, from_skill_id: 20, to_skill_id: 21, relationship_type: 'foundation', label: 'delivery confidence' },
  { id: 22, from_skill_id: 21, to_skill_id: 23, relationship_type: 'bridge', label: 'guiding teams' },
  { id: 23, from_skill_id: 22, to_skill_id: 23, relationship_type: 'pathway', label: 'team leadership' },
  { id: 24, from_skill_id: 23, to_skill_id: 24, relationship_type: 'specialization', label: 'peer coaching' },
  { id: 25, from_skill_id: 10, to_skill_id: 26, relationship_type: 'foundation', label: 'data querying' },
  { id: 26, from_skill_id: 8, to_skill_id: 26, relationship_type: 'related', label: 'data scripting' },
  { id: 27, from_skill_id: 25, to_skill_id: 26, relationship_type: 'foundation', label: 'analytical thinking' },
];

export const PATHWAY_DEFINITIONS = [
  {
    id: 'frontend-dev',
    name: 'Frontend Development',
    description: 'Core web markup, styling, JavaScript, and component frameworks.',
    skillNames: ['HTML', 'CSS', 'JavaScript', 'React', 'Frontend Development'],
  },
  {
    id: 'fullstack-dev',
    name: 'Full-Stack Development',
    description: 'Combine UI engineering, API integration, and relational databases.',
    skillNames: ['JavaScript', 'React', 'API Integration', 'SQL', 'Database Management', 'Full-Stack Development'],
  },
  {
    id: 'product-design',
    name: 'Product & UI Design',
    description: 'Visual foundations, Figma systems, usability, and responsive prototyping.',
    skillNames: ['Graphic Design', 'Figma', 'UI/UX', 'Prototyping', 'Responsive Design'],
  },
  {
    id: 'data-backend',
    name: 'Data & Backend Foundations',
    description: 'Structured problem solving, Python/Java, SQL, and data analysis.',
    skillNames: ['Problem Solving', 'Python', 'SQL', 'Database Management', 'Data Analysis'],
  },
  {
    id: 'leadership-comm',
    name: 'Communication & Leadership',
    description: 'Technical communication, presentations, teamwork, and peer mentoring.',
    skillNames: ['Teamwork', 'Technical Writing', 'Presentation', 'Leadership', 'Mentoring'],
  },
];

const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString();

export const INITIAL_STUDENT_SKILLS = [
  // Rahul Sharma (student_id: 1) — skills aligned with his profile ['React', 'JavaScript', 'CSS', 'Figma', 'Git']
  { id: 7001, student_id: 1, skill_id: 4, status: 'developing', self_note: 'Building modular student web apps and hooks.', added_at: daysAgo(20), updated_at: daysAgo(2) },
  { id: 7002, student_id: 1, skill_id: 1, status: 'verified', self_note: 'ES6+, async flows, DOM and state patterns.', added_at: daysAgo(25), updated_at: daysAgo(4) },
  { id: 7003, student_id: 1, skill_id: 3, status: 'developing', self_note: 'Responsive grid/flex layouts and design tokens.', added_at: daysAgo(18), updated_at: daysAgo(5) },
  { id: 7004, student_id: 1, skill_id: 14, status: 'discovered', self_note: 'Exploring component frames and handoff specs.', added_at: daysAgo(10), updated_at: daysAgo(10) },
  { id: 7005, student_id: 1, skill_id: 6, status: 'discovered', self_note: 'Branching and pull request basics.', added_at: daysAgo(8), updated_at: daysAgo(8) },

  // Ananya Sharma (student_id: 21) — ['Figma', 'UI/UX', 'Graphic Design']
  { id: 7006, student_id: 21, skill_id: 14, status: 'verified', self_note: 'Design systems and portfolio layouts.', added_at: daysAgo(15), updated_at: daysAgo(3) },
  { id: 7007, student_id: 21, skill_id: 15, status: 'developing', self_note: 'UX research and student planner flows.', added_at: daysAgo(14), updated_at: daysAgo(3) },
  { id: 7008, student_id: 21, skill_id: 13, status: 'discovered', self_note: 'Visual hierarchy and typography.', added_at: daysAgo(12), updated_at: daysAgo(12) },

  // Rohan Mehta (student_id: 22) — ['JavaScript', 'React', 'Problem Solving']
  { id: 7009, student_id: 22, skill_id: 1, status: 'developing', self_note: 'Algorithmic and interview patterns.', added_at: daysAgo(14), updated_at: daysAgo(2) },
  { id: 7010, student_id: 22, skill_id: 4, status: 'discovered', self_note: 'Component patterns.', added_at: daysAgo(10), updated_at: daysAgo(10) },
  { id: 7011, student_id: 22, skill_id: 25, status: 'developing', self_note: 'Array, string, and object reasoning.', added_at: daysAgo(11), updated_at: daysAgo(4) },

  // Meera Kapoor (student_id: 23) — ['Content Strategy', 'Graphic Design', 'Presentation']
  { id: 7012, student_id: 23, skill_id: 18, status: 'developing', self_note: 'Campus creator guides and community messaging.', added_at: daysAgo(12), updated_at: daysAgo(3) },
  { id: 7013, student_id: 23, skill_id: 13, status: 'discovered', self_note: 'Visual brand templates.', added_at: daysAgo(9), updated_at: daysAgo(9) },
  { id: 7014, student_id: 23, skill_id: 21, status: 'discovered', self_note: 'Personal branding workshops.', added_at: daysAgo(7), updated_at: daysAgo(7) },
];

export const INITIAL_SKILL_EVIDENCE = [
  {
    id: 8001,
    student_id: 1,
    skill_id: 1,
    title: 'Cafe ordering interface',
    evidence_type: 'Project',
    source_id: 'project:Cafe ordering interface',
    description: 'Mobile-first ordering flow built with vanilla JavaScript, HTML, and CSS.',
    reference_url: '',
    submitted_at: daysAgo(6),
    verification_status: 'Verified',
    reviewer_id: 1,
    reviewer_name: 'Gurpreet Singh',
    reviewer_role: 'Recruiter',
    reviewer_note: 'Verified code quality and clean JavaScript event handling during review.',
    reviewed_at: daysAgo(4),
  },
  {
    id: 8002,
    student_id: 1,
    skill_id: 4,
    title: 'Campus event finder',
    evidence_type: 'Project',
    source_id: 'project:Campus event finder',
    description: 'Responsive student event discovery app built in React with search and category filters.',
    reference_url: 'https://github.com/',
    submitted_at: daysAgo(3),
    verification_status: 'Pending review',
    reviewer_id: null,
    reviewer_name: '',
    reviewer_role: '',
    reviewer_note: '',
    reviewed_at: null,
  },
  {
    id: 8003,
    student_id: 1,
    skill_id: 4,
    title: 'Hosted Workshop: React hooks, made practical',
    evidence_type: 'Workshop',
    source_id: 'session:101',
    description: 'Peer-led 60 min workshop helping students master useState, useEffect, and custom hooks.',
    reference_url: '',
    submitted_at: daysAgo(2),
    verification_status: 'Self-submitted',
    reviewer_id: null,
    reviewer_name: '',
    reviewer_role: '',
    reviewer_note: '',
    reviewed_at: null,
  },
  {
    id: 8004,
    student_id: 1,
    skill_id: 3,
    title: 'Responsive Design Layout Practice',
    evidence_type: 'Certificate',
    source_id: '',
    description: 'Completed CSS Grid & Flexbox layout exercises for mobile and desktop breakpoints.',
    reference_url: '',
    submitted_at: daysAgo(5),
    verification_status: 'Self-submitted',
    reviewer_id: null,
    reviewer_name: '',
    reviewer_role: '',
    reviewer_note: '',
    reviewed_at: null,
  },
  {
    id: 8005,
    student_id: 21,
    skill_id: 14,
    title: 'Figma UI Redesign Micro-Gig Deliverable',
    evidence_type: 'Micro-Gig',
    source_id: 'gig:1001',
    description: 'Approved 3-frame responsive Figma redesign with Auto-Layout and design tokens.',
    reference_url: '',
    submitted_at: daysAgo(8),
    verification_status: 'Verified',
    reviewer_id: 1,
    reviewer_name: 'Gurpreet Singh',
    reviewer_role: 'Recruiter',
    reviewer_note: 'Verified through completed Micro-Gig approval.',
    reviewed_at: daysAgo(3),
  },
];

export const INITIAL_SKILL_HISTORY = [
  { id: 9001, student_id: 1, skill_id: 1, skill_name: 'JavaScript', event_type: 'evidence_verified', summary: 'JavaScript evidence "Cafe ordering interface" verified by Gurpreet Singh.', created_at: daysAgo(4) },
  { id: 9002, student_id: 1, skill_id: 4, skill_name: 'React', event_type: 'verification_requested', summary: 'Submitted "Campus event finder" project for recruiter verification.', created_at: daysAgo(3) },
  { id: 9003, student_id: 1, skill_id: 4, skill_name: 'React', event_type: 'evidence_added', summary: 'Linked Skill Exchange workshop "React hooks, made practical".', created_at: daysAgo(2) },
  { id: 9004, student_id: 1, skill_id: 14, skill_name: 'Figma', event_type: 'skill_added', summary: 'Added Figma (Design) as Discovered.', created_at: daysAgo(10) },
];
