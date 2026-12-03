import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RefreshCw, Users, XCircle } from 'lucide-react';

const APPLICANTS_BATCH_SIZE = 5;

export default function ApplicantsSection({
  applications,
  jobs,
  selectedJob,
  selectedJobId,
  pendingCount,
  loading,
  processingInfo,
  onBackToListings,
  onShowAllApplicants,
  onAcceptApplicant,
  onRejectApplicant,
}) {
  const [visibleCount, setVisibleCount] = useState(APPLICANTS_BATCH_SIZE);
  const sentinelRef = useRef(null);

  const visibleApplications = useMemo(
    () => applications.slice(0, visibleCount),
    [applications, visibleCount]
  );

  const hasMore = visibleApplications.length < applications.length;
  const remainingCount = Math.max(0, applications.length - visibleApplications.length);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + APPLICANTS_BATCH_SIZE, applications.length));
        }
      },
      { rootMargin: '120px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, applications.length]);

  return (
    <main className="recruiter-workspace-main">
      {selectedJobId && (
        <div className="applicants-filter-bar">
          <button
            type="button"
            className="applicants-back-btn"
            onClick={onBackToListings}
          >
            <ArrowLeft size={14} /> Back to My listings
          </button>
          <button
            type="button"
            className="applicants-show-all-btn"
            onClick={onShowAllApplicants}
          >
            Show all applicants
          </button>
        </div>
      )}

      <section className="recruiter-page-hero">
        <div>
          <p className="small-heading">{selectedJobId ? 'JOB APPLICANTS' : 'CANDIDATE PIPELINE'}</p>
          <h1>{selectedJob ? selectedJob.title : 'Applicants'}</h1>
          <p>
            {selectedJob
              ? `Showing ${applications.length} ${applications.length === 1 ? 'applicant' : 'applicants'} for ${selectedJob.title} (${selectedJob.type} · ${selectedJob.location}).`
              : 'Review students who applied to your roles and accept the best fits.'}
          </p>
        </div>
        <div className="recruiter-hero-stat">
          <strong>{pendingCount}</strong>
          <span>pending review</span>
        </div>
      </section>

      <section className="jobs-panel recruiter-standalone-card" style={{ padding: '24px' }}>
        {loading ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--muted)' }}>
            <RefreshCw size={22} className="spin-icon" style={{ marginBottom: '10px' }} />
            <p>Loading applicants...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="empty-jobs">
            <span><Users size={24} /></span>
            <h3>{selectedJob ? `No applicants for ${selectedJob.title} yet` : 'No applicants yet'}</h3>
            <p>
              {selectedJob
                ? 'Once students apply to this job listing, they will appear here.'
                : 'Once students apply to your jobs, they will appear here.'}
            </p>
          </div>
        ) : (
          <>
            <div className="recruiter-applicants-list">
              {visibleApplications.map((app) => {
                const targetJob = jobs.find((j) => Number(j.id) === Number(app.job_id));
                const isNoVacancies = targetJob && Number(targetJob.vacancies) <= 0;
                const isAccepting = processingInfo.type === 'accept' && processingInfo.id === app.application_id;
                const isRejecting = processingInfo.type === 'reject' && processingInfo.id === app.application_id;

                return (
                  <div key={app.application_id} className="recruiter-applicant-row">
                    <div className="recruiter-applicant-avatar">
                      {(app.student_name || 'S')[0].toUpperCase()}
                    </div>
                    <div className="recruiter-applicant-info">
                      <strong>{app.student_name || 'Unknown student'}</strong>
                      <span>{app.job_title}</span>
                      <small>{app.student_college || app.student_email || ''}</small>
                    </div>
                    <div className="recruiter-applicant-actions">
                      <Link
                        to={`/students/${app.student_id}`}
                        state={{
                          from: selectedJobId ? `/recruiter?tab=applicants&jobId=${selectedJobId}` : '/recruiter?tab=applicants',
                          fromName: selectedJob ? `${selectedJob.title} applicants` : 'Applicants',
                          activePage: 'applicants',
                          selectedJobId,
                        }}
                        className="view-applicant-portfolio"
                      >
                        View portfolio
                      </Link>
                      <span className={`application-status-badge ${(app.status || 'applied').toLowerCase()}`}>
                        {app.status || 'Applied'}
                      </span>
                      {app.status !== 'Accepted' && app.status !== 'Rejected' && (
                        <>
                          <button
                            type="button"
                            className="recruiter-accept-btn"
                            onClick={() => onAcceptApplicant(app.application_id)}
                            disabled={isNoVacancies || isAccepting || isRejecting}
                            style={isNoVacancies || isAccepting ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
                            title={isNoVacancies ? 'All vacancies filled' : 'Accept applicant'}
                          >
                            <CheckCircle2 size={13} /> {isAccepting ? 'Accepting...' : 'Accept'}
                          </button>
                          <button
                            type="button"
                            className="recruiter-reject-btn"
                            onClick={() => onRejectApplicant(app.application_id)}
                            disabled={processingInfo.id === app.application_id}
                            style={processingInfo.id === app.application_id ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
                            title="Reject applicant"
                          >
                            <XCircle size={13} /> {isRejecting ? 'Rejecting...' : 'Reject'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {hasMore && (
              <div ref={sentinelRef} className="applicants-lazy-footer">
                <span className="applicants-lazy-status">
                  Showing {visibleApplications.length} of {applications.length} applicants
                </span>
                <button
                  type="button"
                  className="applicants-load-more-btn"
                  onClick={() => setVisibleCount((prev) => Math.min(prev + APPLICANTS_BATCH_SIZE, applications.length))}
                >
                  Load more ({remainingCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
