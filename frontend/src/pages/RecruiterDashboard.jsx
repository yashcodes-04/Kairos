import React, { lazy, Suspense, useState, useEffect, useMemo, useRef } from 'react';
import Navbar from '../components/Navbar';
import RecruiterSidebar from '../components/RecruiterSidebar';
import JobCardRecruiter from '../components/JobCardRecruiter';
import RecruitedWorkersSection from '../components/RecruitedWorkersSection';
import AboutUsSection from '../components/AboutUsSection';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { isValidEmailAddress, sendAcceptanceEmail, sendRejectionEmail } from '../services/emailService';
import { paginateItems, RECRUITER_JOBS_PER_PAGE } from '../utils/pagination';
import {
  countUnseenWorkers,
  loadSeenWorkerIds,
  markWorkersAsSeen,
} from '../utils/recruitedWorkersSeen';
import { useNotifications } from '../context/NotificationContext';
import { AlertTriangle, PlusCircle, Filter, ArrowRight, RefreshCw, CheckCircle2, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { changeJobStatus, createJob, deleteJob, loadRecruiterJobs } from '../store/jobsSlice';
import { useLocation, useSearchParams } from 'react-router-dom';

const ApplicantsSection = lazy(() => import('../components/ApplicantsSection'));

export default function RecruiterDashboard() {
  const { user, login } = useAuth();
  const dispatch = useDispatch();
  const { addNotification } = useNotifications();
  const routeLocation = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const jobs = useSelector((state) => state.jobs.recruiter);
  const [applications, setApplications] = useState([]);
  const [aboutUs, setAboutUs] = useState(null);
  const [activeOnly, setActiveOnly] = useState(false);
  const [listingsPage, setListingsPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [postingLoading, setPostingLoading] = useState(false);
  const [pendingDecision, setPendingDecision] = useState(null); // { type: 'accept' | 'reject', applicant }
  const [processingDecision, setProcessingDecision] = useState(false);
  const [processingInfo, setProcessingInfo] = useState({ id: null, type: null });
  const decisionInFlightRef = useRef(new Set());
  const [jobMessage, setJobMessage] = useState('');
  const [isJobError, setIsJobError] = useState(false);
  const normalizeTab = (tab) => (
    ['listings', 'applicants', 'workers', 'about'].includes(tab) ? tab : 'listings'
  );
  const aboutSubmitted = aboutUs ? Boolean(aboutUs.submitted) : user?.aboutSubmitted !== false;
  const initialTab = user?.aboutSubmitted === false
    ? 'about'
    : normalizeTab(searchParams.get('tab') || routeLocation.state?.activePage);
  const [activePage, setActivePage] = useState(initialTab);
  const [seenWorkerIds, setSeenWorkerIds] = useState(() => loadSeenWorkerIds(user?.id));

  const selectedJobId = searchParams.get('jobId') || routeLocation.state?.selectedJobId || null;

  useEffect(() => {
    if (aboutUs && !aboutUs.submitted) {
      if (activePage !== 'about') setActivePage('about');
      return;
    }
    const rawPage = searchParams.get('tab') || routeLocation.state?.activePage;
    const pageFromUrl = rawPage ? normalizeTab(rawPage) : null;
    if (pageFromUrl && pageFromUrl !== activePage) {
      setActivePage(pageFromUrl);
    }
  }, [searchParams, routeLocation.state, aboutUs]);

  const handlePageChange = (page) => {
    if (!aboutSubmitted && page !== 'about') {
      setActivePage('about');
      setSearchParams({ tab: 'about' });
      return;
    }
    if ((page === 'workers' || activePage === 'workers') && aboutSubmitted) {
      setSeenWorkerIds((prev) => markWorkersAsSeen(user?.id, recruitedWorkers, prev));
    }
    setActivePage(page);
    setSearchParams(page === 'listings' ? {} : { tab: page });
  };

  const handleSelectJob = (job) => {
    if (!aboutSubmitted) return;
    setActivePage('applicants');
    setSearchParams({ tab: 'applicants', jobId: String(job.id) });
  };

  // Form State
  const [title, setTitle] = useState('');
  const [workType, setWorkType] = useState('');
  const [location, setLocation] = useState('');
  const [hours, setHours] = useState('');
  const [pay, setPay] = useState('');
  const [vacancies, setVacancies] = useState(1);
  const [description, setDescription] = useState('');

  const loadData = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [, appsRes, aboutRes] = await Promise.all([
        dispatch(loadRecruiterJobs(user.id)).unwrap(),
        api.getRecruiterApplications(user.id),
        api.getRecruiterAboutUs(user.id),
      ]);
      const safeApps = Array.isArray(appsRes) ? appsRes : [];
      setApplications(safeApps);
      setAboutUs(aboutRes || null);
      if (aboutRes && !aboutRes.submitted) {
        setActivePage('about');
        setSearchParams({ tab: 'about' });
      } else if (searchParams.get('tab') === 'workers' || activePage === 'workers') {
        const acceptedApps = safeApps.filter((a) => a.status === 'Accepted');
        setSeenWorkerIds((prev) => markWorkersAsSeen(user.id, acceptedApps, prev));
      }
    } catch (err) {
      console.error('Error loading recruiter jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handleAppUpdated = () => {
      if (decisionInFlightRef.current.size > 0) return;
      loadData();
    };
    window.addEventListener('kairos_application_updated', handleAppUpdated);
    window.addEventListener('kairos_jobs_updated', handleAppUpdated);
    window.addEventListener('kairos_profile_updated', handleAppUpdated);
    window.addEventListener('storage', handleAppUpdated);
    return () => {
      window.removeEventListener('kairos_application_updated', handleAppUpdated);
      window.removeEventListener('kairos_jobs_updated', handleAppUpdated);
      window.removeEventListener('kairos_profile_updated', handleAppUpdated);
      window.removeEventListener('storage', handleAppUpdated);
    };
  }, [user?.id]);

  useEffect(() => {
    if (!pendingDecision) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !processingDecision) {
        setPendingDecision(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingDecision, processingDecision]);

  const requestDecision = (type, applicationId) => {
    if (user?.role !== 'Recruiter' || !user?.id) {
      addNotification({
        title: 'Unauthorized action',
        body: `Only authorized recruiters can ${type} applications.`,
        type: 'error',
      });
      return;
    }

    if (processingDecision || decisionInFlightRef.current.has(applicationId)) {
      return;
    }

    const applicant = applications.find((item) => Number(item.application_id) === Number(applicationId));
    if (!applicant) {
      addNotification({
        title: 'Application not found',
        body: 'Could not find this student application record.',
        type: 'error',
      });
      return;
    }

    if (applicant.status === 'Accepted' || applicant.status === 'Rejected') {
      addNotification({
        title: 'Decision already finalized',
        body: `This application has already been ${applicant.status.toLowerCase()}.`,
        type: 'error',
      });
      return;
    }

    if (type === 'accept') {
      const targetJob = jobs.find((j) => Number(j.id) === Number(applicant.job_id));
      if (targetJob && Number(targetJob.vacancies) <= 0) {
        addNotification({
          title: 'All vacancies filled',
          body: `No open vacancies remain for "${applicant.job_title || 'this role'}".`,
          type: 'error',
        });
        return;
      }
    }

    setPendingDecision({ type, applicant });
  };

  const handleAcceptApplicant = (applicationId) => requestDecision('accept', applicationId);
  const handleRejectApplicant = (applicationId) => requestDecision('reject', applicationId);

  const confirmDecision = async () => {
    if (!pendingDecision || processingDecision) return;
    if (user?.role !== 'Recruiter' || !user?.id) return;

    const { type, applicant } = pendingDecision;
    const applicationId = applicant.application_id;
    const nextStatus = type === 'accept' ? 'Accepted' : 'Rejected';
    if (decisionInFlightRef.current.has(applicationId)) return;

    decisionInFlightRef.current.add(applicationId);
    setProcessingDecision(true);
    setProcessingInfo({ id: applicationId, type });

    try {
      let res;
      let emailNotification = null;

      if (nextStatus === 'Accepted') {
        const prepared = await api.prepareApplicationDecision(applicationId, user.id, 'Accepted');
        const preparedName = prepared?.student?.name || applicant.student_name || 'Applicant';
        const preparedEmail = prepared?.student?.email || '';
        const preparedCompany = prepared?.companyName || applicant.company_name || '';
        const preparedReplyTo = prepared?.replyTo || '';

        if (!isValidEmailAddress(preparedEmail)) {
          emailNotification = {
            title: 'Accepted (email not sent)',
            body: `${preparedName}'s application was marked Accepted, but no email was sent because their email address is missing or invalid.`,
            type: 'error',
          };
        } else {
          try {
            await sendAcceptanceEmail({
              applicationId,
              name: preparedName,
              studentEmail: preparedEmail,
              companyName: preparedCompany,
              replyTo: preparedReplyTo,
            });
            emailNotification = {
              title: 'Acceptance email sent',
              body: `Application accepted and email sent to ${preparedEmail} as "${preparedCompany} via Kairos".`,
              type: 'portfolio',
            };
          } catch (emailErr) {
            console.error('Error sending accepted email:', emailErr);
            emailNotification = {
              title: 'Accepted, but email failed',
              body: emailErr.message || `Application marked Accepted, but sending email to ${preparedEmail} failed.`,
              type: 'error',
            };
          }
        }

        res = await api.updateApplicationStatus(applicationId, user.id, 'Accepted');
        if (user?.id) {
          await dispatch(loadRecruiterJobs(user.id)).unwrap();
        }
      } else {
        res = await api.updateApplicationStatus(applicationId, user.id, 'Rejected');
      }

      const studentName = res?.student?.name || applicant.student_name || 'Applicant';
      const studentEmail = res?.student?.email || '';
      const studentId = res?.student?.id || applicant.student_id;
      const jobTitle = res?.jobTitle || applicant.job_title || 'the role';
      const companyName = res?.companyName || applicant.company_name || '';
      const replyTo = res?.replyTo || '';

      if (nextStatus === 'Rejected') {
        if (!isValidEmailAddress(studentEmail)) {
          emailNotification = {
            title: 'Rejected (email not sent)',
            body: `${studentName}'s application was marked Rejected, but no email was sent because their email address is missing or invalid.`,
            type: 'error',
          };
        } else {
          try {
            await sendRejectionEmail({
              applicationId,
              name: studentName,
              studentEmail,
              companyName,
              replyTo,
            });
            emailNotification = {
              title: 'Rejection email sent',
              body: `Application rejected and email sent to ${studentEmail} as "${companyName} via Kairos".`,
              type: 'portfolio',
            };
          } catch (emailErr) {
            console.error('Error sending rejected email:', emailErr);
            emailNotification = {
              title: 'Rejected, but email failed',
              body: emailErr.message || `Application marked Rejected, but sending email to ${studentEmail} failed.`,
              type: 'error',
            };
          }
        }
      }

      addNotification({
        title: nextStatus === 'Accepted' ? 'Application accepted' : 'Application update',
        body:
          nextStatus === 'Accepted'
            ? (companyName
              ? `Your application for ${jobTitle} at ${companyName} was accepted.`
              : `Your application for ${jobTitle} was accepted.`)
            : (companyName
              ? `Your application for ${jobTitle} at ${companyName} was not accepted.`
              : `Your application for ${jobTitle} was not accepted.`),
        type: 'application',
        recipient: { role: 'Student', id: studentId },
      });

      if (nextStatus === 'Accepted' && res?.autoPaused) {
        addNotification({
          title: 'All Vacancies Filled',
          body: `All positions filled for "${jobTitle}". The listing was paused and ${res.autoRejectedApplicants?.length || 0} remaining application(s) were automatically rejected.`,
          type: 'application',
        });
        if (res.autoRejectedApplicants?.length) {
          res.autoRejectedApplicants.forEach((rej) => {
            addNotification({
              title: 'Application update',
              body: `All vacancies for "${jobTitle}" have been filled. Your application has been closed.`,
              type: 'application',
              recipient: { role: 'Student', id: rej.student_id },
            });
          });
        }
      }

      if (emailNotification) {
        addNotification(emailNotification);
      }

      setProcessingDecision(false);
      setProcessingInfo({ id: null, type: null });
      setPendingDecision(null);

      setApplications((prev) =>
        prev.map((a) => {
          if (Number(a.application_id) === Number(applicationId)) {
            return { ...a, status: nextStatus };
          }
          if (
            nextStatus === 'Accepted' &&
            res?.autoPaused &&
            res?.autoRejectedApplicants?.some((rej) => rej.application_id === a.application_id)
          ) {
            return { ...a, status: 'Rejected' };
          }
          return a;
        })
      );
    } catch (err) {
      console.error(`Error updating application (${nextStatus}):`, err);
      addNotification({
        title: `Could not ${type} application`,
        body: err.message || `Failed to ${type} application.`,
        type: 'error',
      });
      loadData();
    } finally {
      decisionInFlightRef.current.delete(applicationId);
      setProcessingDecision(false);
      setProcessingInfo({ id: null, type: null });
      setPendingDecision(null);
    }
  };

  const handleSaveAboutUs = async (payload) => {
    const wasSubmitted = Boolean(aboutUs?.submitted);
    const res = await api.saveRecruiterAboutUs(user.id, payload);
    setAboutUs(res.aboutUs);
    const nextUser = {
      ...user,
      ...(res.user || {}),
      company: res.companyName || user.company,
      aboutSubmitted: true,
    };
    login(nextUser);
    window.dispatchEvent(new CustomEvent('kairos_profile_updated', { detail: nextUser }));
    addNotification({
      title: wasSubmitted ? 'About Us updated' : 'Company profile completed',
      body: wasSubmitted
        ? (res.recruiterSynced
          ? 'Manager details, account settings, and Instagram account have been saved.'
          : 'Manager details and Instagram account have been saved.')
        : 'Your company details are submitted and your recruiter workspace is unlocked.',
      type: 'system',
    });
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    setJobMessage('');
    setIsJobError(false);

    if (!title || !workType || !location || !hours || !pay || !description) {
      setIsJobError(true);
      setJobMessage('Please complete every job field.');
      return;
    }

    setPostingLoading(true);
    try {
      await dispatch(createJob({
        recruiterId: user.id,
        title: title.trim(),
        type: workType,
        location: location.trim(),
        hours,
        pay: pay.trim(),
        vacancies: Number(vacancies) || 1,
        description: description.trim(),
      })).unwrap();

      setJobMessage('Your job is live and ready for students to discover!');
      addNotification({ title: 'Job published', body: `${title.trim()} is now live for students to discover.`, type: 'application' });
      setIsJobError(false);

      setTitle(''); setWorkType(''); setLocation(''); setHours(''); setPay(''); setVacancies(1); setDescription('');
      setListingsPage(1);
      await loadData();
      setActivePage('listings');
    } catch (err) {
      setIsJobError(true);
      setJobMessage(err.message || 'Could not publish your job.');
    } finally {
      setPostingLoading(false);
    }
  };

  const handleToggleStatus = async (jobId, currentStatus) => {
    const targetJob = jobs.find((j) => Number(j.id) === Number(jobId));
    const vac = targetJob?.vacancies !== undefined ? Number(targetJob.vacancies) : 1;
    if (currentStatus === 'Paused' && vac <= 0) {
      alert('Cannot activate this listing because 0 vacancies are left. Vacancies must be greater than 0 to activate.');
      return;
    }
    const newStatus = currentStatus === 'Active' ? 'Paused' : 'Active';
    try {
      await dispatch(changeJobStatus({ jobId, recruiterId: user.id, status: newStatus })).unwrap();
      await dispatch(loadRecruiterJobs(user.id)).unwrap();
    } catch (err) {
      console.error('Error updating status:', err);
      alert(err.message || 'Error updating status');
      loadData();
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job listing?')) return;
    try {
      await dispatch(deleteJob({ jobId, recruiterId: user.id })).unwrap();
      await dispatch(loadRecruiterJobs(user.id)).unwrap();
      setApplications((prev) => prev.filter((a) => Number(a.job_id) !== Number(jobId)));
      if (selectedJobId && Number(selectedJobId) === Number(jobId)) {
        setSearchParams({ tab: 'listings' });
      }
    } catch (err) {
      console.error('Error deleting job:', err);
      loadData();
    }
  };

  const visibleJobs = useMemo(() => {
    return jobs.filter((job) => !activeOnly || job.status === 'Active');
  }, [jobs, activeOnly]);

  const paginatedJobs = useMemo(
    () => paginateItems(visibleJobs, listingsPage, RECRUITER_JOBS_PER_PAGE),
    [visibleJobs, listingsPage]
  );

  const activeCount = useMemo(() => jobs.filter((job) => job.status === 'Active').length, [jobs]);
  const pendingApplicants = useMemo(
    () => applications.filter((a) => a.status !== 'Accepted' && a.status !== 'Rejected').length,
    [applications]
  );
  const selectedJob = useMemo(
    () => (selectedJobId ? jobs.find((j) => Number(j.id) === Number(selectedJobId)) || null : null),
    [jobs, selectedJobId]
  );
  const displayedApplications = useMemo(
    () => (selectedJobId ? applications.filter((a) => Number(a.job_id) === Number(selectedJobId)) : applications),
    [applications, selectedJobId]
  );
  const displayedPendingApplicants = useMemo(
    () => displayedApplications.filter((a) => a.status !== 'Accepted' && a.status !== 'Rejected').length,
    [displayedApplications]
  );
  const recruitedWorkers = useMemo(
    () => applications.filter((a) => a.status === 'Accepted'),
    [applications]
  );

  useEffect(() => {
    if (activePage !== 'workers' || !aboutSubmitted || loading || !user?.id || recruitedWorkers.length === 0) return;
    markWorkersAsSeen(user.id, recruitedWorkers, loadSeenWorkerIds(user.id));
  }, [activePage, aboutSubmitted, loading, recruitedWorkers, user?.id]);

  const unseenWorkersCount = useMemo(
    () => countUnseenWorkers(recruitedWorkers, seenWorkerIds, activePage === 'workers' && aboutSubmitted),
    [recruitedWorkers, seenWorkerIds, activePage, aboutSubmitted]
  );

  // ---------- Page Views ----------

  const showPostForm = paginatedJobs.currentPage === 1;

  const ListingsAndPostView = (
    <main className="recruiter-workspace-main">
      {/* Intro Hero */}
      <section className="dashboard-intro">
        <div>
          <p className="small-heading">RECRUITER WORKSPACE</p>
          <h1>
            Find the students
            <br />
            your team needs.
          </h1>
          <p id="welcomeText">
            <strong>{user?.company || 'Your company'}</strong> can publish flexible opportunities for students ready to contribute.
          </p>
        </div>
        <div className="intro-stat">
          <strong id="jobCount">{activeCount}</strong>
          <span>active jobs</span>
        </div>
      </section>

      {/* Two-column Grid on page 1; full-width job cards on subsequent pages */}
      <section className={`dashboard-grid${showPostForm ? '' : ' dashboard-grid-full'}`}>
        {/* Post Job Card (Page 1 only) */}
        {showPostForm && (
          <section id="post-job" className="job-form-card">
          <div className="section-heading">
            <div>
              <p className="small-heading">NEW OPPORTUNITY</p>
              <h2>Post a part-time job</h2>
            </div>
            <span className="step-tag">Fast Publish</span>
          </div>

          <form id="jobForm" onSubmit={handlePostJob} noValidate>
            <label htmlFor="jobTitle">Job title</label>
            <input
              id="jobTitle"
              placeholder="e.g. Café Team Member, Social Media Assistant"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div className="two-fields">
              <div>
                <label htmlFor="jobType">Work arrangement</label>
                <select id="jobType" value={workType} onChange={(e) => setWorkType(e.target.value)} required>
                  <option value="" disabled>Choose</option>
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
              <div>
                <label htmlFor="jobLocation">Location</label>
                <input
                  id="jobLocation"
                  placeholder="e.g. Connaught Place, South Delhi"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="three-fields">
              <div>
                <label htmlFor="jobHours">Hours per week</label>
                <select id="jobHours" value={hours} onChange={(e) => setHours(e.target.value)} required>
                  <option value="" disabled>Choose</option>
                  <option value="5–10 hours">5–10 hours</option>
                  <option value="10–15 hours">10–15 hours</option>
                  <option value="15–20 hours">15–20 hours</option>
                  <option value="20+ hours">20+ hours</option>
                </select>
              </div>
              <div>
                <label htmlFor="jobPay">Pay rate</label>
                <input
                  id="jobPay"
                  placeholder="e.g. ₹200 / hour"
                  value={pay}
                  onChange={(e) => setPay(e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="jobVacancies">Vacancies</label>
                <input
                  id="jobVacancies"
                  type="number"
                  min="1"
                  max="99"
                  value={vacancies}
                  onChange={(e) => setVacancies(e.target.value)}
                  required
                />
              </div>
            </div>

            <label htmlFor="jobDescription">About the role</label>
            <textarea
              id="jobDescription"
              maxLength={350}
              placeholder="Describe what the student will do, skills valued, and schedule flexibility..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />

            <button className="sign-in-button" type="submit" disabled={postingLoading}>
              {postingLoading ? 'Publishing...' : 'Publish job'}{' '}
              <ArrowRight size={16} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: '6px' }} />
            </button>

            {jobMessage && (
              <p className={`message ${isJobError ? 'error-message' : ''}`} aria-live="polite">
                {jobMessage}
              </p>
            )}
          </form>
          </section>
        )}

        {/* Listings & Applicants Panel */}
        <section id="jobs" className="jobs-panel">
          <div className="section-heading">
            <div>
              <p className="small-heading">YOUR LISTINGS</p>
              <h2>Posted jobs</h2>
            </div>
            <button
              id="showActiveJobs"
              className={`text-action${activeOnly ? ' selected' : ''}`}
              type="button"
              onClick={() => {
                setActiveOnly((prev) => !prev);
                setListingsPage(1);
              }}
            >
              <Filter size={13} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
              {activeOnly ? 'Show all jobs' : 'Active only'}
            </button>
          </div>

          {loading ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--muted)' }}>
              <RefreshCw size={22} className="spin-icon" style={{ marginBottom: '10px' }} />
              <p>Loading your posted jobs and applicants...</p>
            </div>
          ) : visibleJobs.length === 0 ? (
            <div className="empty-jobs">
              <span>
                <PlusCircle size={24} />
              </span>
              <h3>Your first listing starts here</h3>
              <p>Fill in the form to publish a flexible role for students.</p>
            </div>
          ) : (
            <>
              {paginatedJobs.totalPages > 1 && (
                <nav className="jobs-pagination" aria-label="Posted jobs pagination">
                  <span className="jobs-pagination-summary">
                    Showing {paginatedJobs.startItem}–{paginatedJobs.endItem} of {paginatedJobs.totalItems} jobs
                  </span>
                  <div className="jobs-pagination-controls">
                    <button
                      type="button"
                      className="jobs-page-btn"
                      onClick={() => setListingsPage(paginatedJobs.currentPage - 1)}
                      disabled={paginatedJobs.currentPage <= 1}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={14} /> Prev
                    </button>

                    {Array.from({ length: paginatedJobs.totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        className={`jobs-page-num${paginatedJobs.currentPage === pageNum ? ' active' : ''}`}
                        onClick={() => setListingsPage(pageNum)}
                        aria-current={paginatedJobs.currentPage === pageNum ? 'page' : undefined}
                      >
                        {pageNum}
                      </button>
                    ))}

                    <button
                      type="button"
                      className="jobs-page-btn"
                      onClick={() => setListingsPage(paginatedJobs.currentPage + 1)}
                      disabled={paginatedJobs.currentPage >= paginatedJobs.totalPages}
                      aria-label="Next page"
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  </div>
                </nav>
              )}

              <div id="jobsList" className={`jobs-list${showPostForm ? '' : ' jobs-list-expanded'}`}>
                {paginatedJobs.items.map((job) => (
                  <JobCardRecruiter
                    key={job.id}
                    job={job}
                    applications={applications}
                    onToggleStatus={handleToggleStatus}
                    onDeleteJob={handleDeleteJob}
                    onSelectJob={handleSelectJob}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </section>
    </main>
  );

  const ApplicantsView = (
    <Suspense
      fallback={
        <main className="recruiter-workspace-main">
          <section className="jobs-panel recruiter-standalone-card" style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--muted)' }}>
            <RefreshCw size={22} className="spin-icon" style={{ marginBottom: '10px' }} />
            <p>Loading applicants section...</p>
          </section>
        </main>
      }
    >
      <ApplicantsSection
        key={selectedJobId || 'all'}
        applications={displayedApplications}
        jobs={jobs}
        selectedJob={selectedJob}
        selectedJobId={selectedJobId}
        pendingCount={displayedPendingApplicants}
        loading={loading}
        processingInfo={processingInfo}
        onBackToListings={() => handlePageChange('listings')}
        onShowAllApplicants={() => setSearchParams({ tab: 'applicants' })}
        onAcceptApplicant={handleAcceptApplicant}
        onRejectApplicant={handleRejectApplicant}
      />
    </Suspense>
  );

  const aboutView = (
    <AboutUsSection
      aboutUs={aboutUs}
      loading={loading}
      onSaveAboutUs={handleSaveAboutUs}
      onGoToListings={() => handlePageChange('listings')}
    />
  );

  const pageMap = {
    listings: aboutSubmitted ? ListingsAndPostView : aboutView,
    'post-job': aboutSubmitted ? ListingsAndPostView : aboutView,
    jobs: aboutSubmitted ? ListingsAndPostView : aboutView,
    applicants: aboutSubmitted ? ApplicantsView : aboutView,
    workers: aboutSubmitted ? (
      <RecruitedWorkersSection
        workers={recruitedWorkers}
        jobs={jobs}
        loading={loading}
      />
    ) : aboutView,
    about: aboutView,
  };

  return (
    <div className="dashboard-screen recruiter-screen">
      <Navbar
        workspaceLabel="Recruiter workspace"
        workspaceRole="Recruiter"
        activePage={activePage}
        onNavChange={handlePageChange}
        recruiterNavMeta={{
          pendingCount: pendingApplicants,
          workersCount: unseenWorkersCount,
          aboutSubmitted,
        }}
      />

      <div className="recruiter-workspace-layout">
        <RecruiterSidebar
          activePage={activePage}
          onChange={handlePageChange}
          pendingCount={pendingApplicants}
          workersCount={unseenWorkersCount}
          aboutSubmitted={aboutSubmitted}
        />
        {pageMap[activePage] || (aboutSubmitted ? ListingsAndPostView : aboutView)}
      </div>

      {pendingDecision && (
        <div
          className="recruiter-reject-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !processingDecision) {
              setPendingDecision(null);
            }
          }}
        >
          <section
            className="recruiter-reject-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="decisionApplicantTitle"
          >
            <div
              className={`recruiter-reject-modal-icon${pendingDecision.type === 'accept' ? ' accept' : ''}`}
              aria-hidden="true"
            >
              {pendingDecision.type === 'accept' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
            </div>
            <h2 id="decisionApplicantTitle">
              {pendingDecision.type === 'accept' ? 'Accept' : 'Reject'}{' '}
              {pendingDecision.applicant.student_name || 'this applicant'}?
            </h2>
            <p>
              Are you sure you want to {pendingDecision.type} this application for{' '}
              <strong>{pendingDecision.applicant.job_title}</strong>
              {pendingDecision.applicant.company_name ? (
                <>
                  {' '}at <strong>{pendingDecision.applicant.company_name}</strong>
                </>
              ) : null}
              ?
              {isValidEmailAddress(pendingDecision.applicant.student_email)
                ? ` An automated ${pendingDecision.type === 'accept' ? 'acceptance' : 'rejection'} email will be sent to their registered email address.`
                : ' Warning: This student has no valid email address on record, so no email will be sent.'}
            </p>
            <div className="recruiter-reject-modal-meta">
              <strong>{pendingDecision.applicant.student_name || 'Applicant'}</strong>
              <small>
                {isValidEmailAddress(pendingDecision.applicant.student_email)
                  ? `Recipient: ${pendingDecision.applicant.student_email}`
                  : 'Recipient email missing or invalid'}
              </small>
            </div>
            <div className="recruiter-reject-modal-actions">
              <button
                type="button"
                className="recruiter-reject-modal-cancel"
                autoFocus
                onClick={() => setPendingDecision(null)}
                disabled={processingDecision}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`recruiter-reject-modal-confirm${pendingDecision.type === 'accept' ? ' accept' : ''}`}
                onClick={confirmDecision}
                disabled={processingDecision}
              >
                {pendingDecision.type === 'accept' ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                {processingDecision
                  ? `${pendingDecision.type === 'accept' ? 'Accepting' : 'Rejecting'} & sending email...`
                  : pendingDecision.type === 'accept'
                    ? 'Confirm & Accept'
                    : 'Confirm & Reject'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
