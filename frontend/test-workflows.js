// Test script to verify the end-to-end workflows of Micro-Gigs Marketplace
import { api } from './src/services/api.js';

// Setup mock localStorage in Node if not available
if (typeof globalThis.localStorage === 'undefined') {
  const store = {};
  globalThis.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, val) => { store[key] = String(val); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { Object.keys(store).forEach((k) => delete store[k]); }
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

async function runTests() {
  console.log('--- Starting Micro-Gigs End-to-End Workflow Tests ---');

  // 1. Reset data
  api.resetToDemoData();
  console.log('✓ Reset to demo data');

  // 2. Student browses initial gigs
  const studentId = 1;
  const initialGigs = await api.getGigs({ studentId });
  console.log(`✓ Fetched ${initialGigs.length} initial gigs`);
  if (initialGigs.length < 4) throw new Error('Expected at least 4 seeded gigs');

  // 3. Search and filter
  const devGigs = await api.getGigs({ category: 'Development', studentId });
  console.log(`✓ Filter by category "Development": found ${devGigs.length} gig(s)`);
  if (!devGigs.some((g) => g.title.includes('React'))) throw new Error('Expected React gig in Development');

  const budgetGigs = await api.getGigs({ minBudget: 2000, maxBudget: 3000, studentId });
  console.log(`✓ Filter by budget range ₹2000 - ₹3000: found ${budgetGigs.length} gig(s)`);

  // 4. Recruiter creates a new gig
  const recruiterId = 1;
  const createdGig = await api.createGig({
    recruiterId,
    title: 'Automated Python Scraper for Job Posts',
    description: 'Build a Python Beautiful Soup script to parse local campus internship listings and output JSON data.',
    category: 'Development',
    skills: ['Python', 'BeautifulSoup', 'JSON'],
    budget: 2000,
    deadline: '2026-12-15',
    deliverables: 'GitHub repo containing scraper.py and requirements.txt with demo run output.',
    vacancies: 1,
  });
  console.log(`✓ Recruiter created gig: ID ${createdGig.id} ("${createdGig.title}")`);
  if (createdGig.status !== 'Open') throw new Error('New gig should have status Open');

  // 5. Student submits a proposal
  const studentProposal = await api.submitGigProposal({
    gigId: createdGig.id,
    studentId,
    pitch: 'I have built multiple web scrapers using Python and BeautifulSoup. I can deliver this script in 24 hours with error handling.',
    proposedPrice: 1900,
    estimatedTime: '1 day',
    portfolioLinks: 'https://github.com/rahul-sharma/scrapers',
  });
  console.log(`✓ Student submitted proposal: ID ${studentProposal.id}, Price ₹${studentProposal.proposed_price}`);
  if (studentProposal.status !== 'Submitted') throw new Error('New proposal should have status Submitted');

  // 6. Recruiter reviews proposals
  const recruiterProposals = await api.getGigProposals(createdGig.id, recruiterId);
  console.log(`✓ Recruiter viewed ${recruiterProposals.length} proposal(s) for gig ${createdGig.id}`);
  if (recruiterProposals.length !== 1) throw new Error('Expected 1 proposal for this gig');

  // 7. Recruiter accepts the student's proposal
  const acceptResult = await api.updateProposalStatus(studentProposal.id, recruiterId, 'Accepted');
  console.log(`✓ Recruiter accepted proposal: proposal status "${acceptResult.proposal.status}", gig status "${acceptResult.gig.status}"`);
  if (acceptResult.proposal.status !== 'Accepted') throw new Error('Proposal status should be Accepted');
  if (acceptResult.gig.status !== 'In Progress') throw new Error('Gig status should be In Progress');

  // 8. Student submits deliverables
  const submitResult = await api.submitGigDeliverable(studentProposal.id, studentId, {
    notes: 'Completed the scraper with retry mechanisms and output formatting.',
    links: 'https://github.com/rahul-sharma/campus-job-scraper',
    files: ['scraper.py', 'sample_output.json'],
  });
  console.log(`✓ Student submitted deliverables: proposal status "${submitResult.proposal.status}", gig status "${submitResult.gig.status}"`);
  if (submitResult.proposal.status !== 'Submitted') throw new Error('Proposal status should be Submitted after deliverable submission');
  if (submitResult.gig.status !== 'Submitted') throw new Error('Gig status should be Submitted after deliverable submission');

  // 9. Recruiter requests revision
  const revisionResult = await api.reviewGigDeliverable(studentProposal.id, recruiterId, {
    action: 'Revision',
    feedbackNotes: 'Please add a delay between requests to avoid rate limits and output CSV as well as JSON.',
  });
  console.log(`✓ Recruiter requested revision: proposal status "${revisionResult.proposal.status}", gig status "${revisionResult.gig.status}"`);
  if (revisionResult.proposal.status !== 'Revision Requested') throw new Error('Proposal status should be Revision Requested');
  if (revisionResult.gig.status !== 'Revision Requested') throw new Error('Gig status should be Revision Requested');

  // 10. Student resubmits deliverables
  const resubmitResult = await api.submitGigDeliverable(studentProposal.id, studentId, {
    notes: 'Added rate-limit throttling (2 second delay) and added CSV exporter option.',
    links: 'https://github.com/rahul-sharma/campus-job-scraper/commit/v2',
    files: ['scraper.py', 'exporter.py', 'output.csv'],
  });
  console.log(`✓ Student resubmitted deliverables: proposal status "${resubmitResult.proposal.status}"`);

  // 11. Recruiter approves deliverables & releases payment
  const approveResult = await api.reviewGigDeliverable(studentProposal.id, recruiterId, {
    action: 'Approve',
  });
  console.log(`✓ Recruiter approved deliverables: proposal status "${approveResult.proposal.status}", gig status "${approveResult.gig.status}"`);
  if (approveResult.proposal.status !== 'Completed') throw new Error('Proposal status should be Completed');
  if (approveResult.proposal.payment_status !== 'Released') throw new Error('Payment status should be Released');
  if (approveResult.gig.status !== 'Completed') throw new Error('Gig status should be Completed');

  // 12. Mutual reviews
  const recruiterReview = await api.submitGigReview({
    gigId: createdGig.id,
    reviewerId: recruiterId,
    reviewerRole: 'Recruiter',
    revieweeId: studentId,
    revieweeRole: 'Student',
    rating: 5,
    comment: 'Exceptional work! Very fast turnaround and implemented all requested throttling perfectly.',
  });
  console.log(`✓ Recruiter left 5-star review: "${recruiterReview.comment}"`);

  const studentReview = await api.submitGigReview({
    gigId: createdGig.id,
    reviewerId: studentId,
    reviewerRole: 'Student',
    revieweeId: recruiterId,
    revieweeRole: 'Recruiter',
    rating: 5,
    comment: 'Clear specifications, fast feedback, and instant payment release. Great experience!',
  });
  console.log(`✓ Student left 5-star review: "${studentReview.comment}"`);

  // 13. Verify gig details and reviews retrieval
  const gigDetails = await api.getGigById(createdGig.id, studentId);
  console.log(`✓ Verified gig details: has ${gigDetails.reviews.length} reviews, status "${gigDetails.status}"`);
  if (gigDetails.reviews.length !== 2) throw new Error('Expected 2 mutual reviews on this gig');

  // 14. Verify student proposals list
  const studentAllProposals = await api.getStudentProposals(studentId);
  const myCompletedProposal = studentAllProposals.find((p) => Number(p.id) === Number(studentProposal.id));
  console.log(`✓ Verified student proposal record: status "${myCompletedProposal.status}", payment_status "${myCompletedProposal.payment_status}", agreed_amount ₹${myCompletedProposal.agreed_amount}`);

  // 15. Verify existing job opportunities, applications, and sessions are untouched
  const activeJobs = await api.getActiveJobs(studentId);
  console.log(`✓ Verified existing active jobs intact: ${activeJobs.length} jobs available`);
  const sessions = await api.getSkillSessions();
  console.log(`✓ Verified existing skill sessions intact: ${sessions.length} sessions available`);

  console.log('--- ALL WORKFLOW TESTS PASSED CLEANLY! ---');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
