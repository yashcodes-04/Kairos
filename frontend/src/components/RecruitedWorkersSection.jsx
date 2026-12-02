import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, RefreshCw, UserCheck } from 'lucide-react';
import './RecruitedWorkersSection.css';

export default function RecruitedWorkersSection({
  workers,
  jobs = [],
  loading,
}) {
  const enrichedWorkers = useMemo(() => {
    return workers.map((worker) => {
      const matchedJob = jobs.find((j) => Number(j.id) === Number(worker.job_id));
      const workType = worker.job_type || matchedJob?.type || '';
      const location = worker.job_location || matchedJob?.location || '';

      return {
        ...worker,
        workType,
        location,
      };
    });
  }, [workers, jobs]);

  return (
    <main className="recruiter-workspace-main">
      <section className="recruiter-page-hero">
        <div>
          <p className="small-heading">TEAM ROSTER</p>
          <h1>Recruited workers</h1>
          <p>View all hired students across your job listings.</p>
        </div>
        <div className="recruiter-hero-stat">
          <strong>{enrichedWorkers.length}</strong>
          <span>recruited {enrichedWorkers.length === 1 ? 'worker' : 'workers'}</span>
        </div>
      </section>

      <section className="jobs-panel recruiter-standalone-card" style={{ padding: '24px' }}>
        {loading ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--muted)' }}>
            <RefreshCw size={22} className="spin-icon" style={{ marginBottom: '10px' }} />
            <p>Loading recruited workers...</p>
          </div>
        ) : enrichedWorkers.length === 0 ? (
          <div className="empty-jobs">
            <span><UserCheck size={24} /></span>
            <h3>No recruited workers yet</h3>
            <p>Once you accept applicants for your job listings, they will appear here.</p>
          </div>
        ) : (
          <div className="recruiter-workers-list">
            {enrichedWorkers.map((worker) => (
              <article key={worker.application_id} className="recruiter-worker-row">
                <div className="recruiter-worker-avatar">
                  {(worker.student_name || 'S')[0].toUpperCase()}
                </div>

                <div className="recruiter-worker-info">
                  <div className="recruiter-worker-name-row">
                    <strong>{worker.student_name || 'Unknown student'}</strong>
                    <span className="recruiter-worker-badge">
                      <CheckCircle2 size={11} /> Active hire
                    </span>
                  </div>
                  <span className="recruiter-worker-role">
                    {worker.job_title}
                    {worker.workType ? ` · ${worker.workType}` : ''}
                    {worker.location ? ` · ${worker.location}` : ''}
                  </span>
                  <small className="recruiter-worker-meta">
                    {[worker.college || worker.student_college, worker.course, worker.availability]
                      .filter(Boolean)
                      .join(' · ') || worker.student_email}
                  </small>
                </div>

                <div className="recruiter-worker-actions">
                  <Link
                    to={`/students/${worker.student_id}`}
                    state={{ from: '/recruiter?tab=workers', fromName: 'Recruited workers', activePage: 'workers' }}
                    className="view-applicant-portfolio"
                  >
                    View portfolio
                  </Link>
                  {worker.student_email && (
                    <a
                      href={`mailto:${worker.student_email}`}
                      className="contact-student-btn"
                      title="Send Email"
                    >
                      <Mail size={12} style={{ marginRight: '4px' }} />
                      Email
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
