import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BriefcaseBusiness, CheckCircle2, Clock3, FileText, MapPin, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../services/api';

const tabs = [
  { id: 'applied', label: 'Applied', icon: FileText },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'accepted', label: 'Accepted', icon: CheckCircle2 },
  { id: 'rejected', label: 'Rejected', icon: XCircle },
];

export default function MyApplicationsPage({ user, onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [activeTab, setActiveTab] = useState('applied');
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [appData, savedIds, allJobs] = await Promise.all([
        api.getStudentApplications(user.id),
        api.getSavedJobIds(user.id),
        api.getActiveJobs(user.id),
      ]);
      setApplications(appData);
      setSavedJobs(allJobs.filter((job) => savedIds.map(Number).includes(Number(job.id))));
    } catch (requestError) {
      setError('Could not load your applications. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const handleSync = () => { load(); };
    window.addEventListener('kairos_application_updated', handleSync);
    window.addEventListener('kairos_jobs_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_application_updated', handleSync);
      window.removeEventListener('kairos_jobs_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [user.id]);

  const handleWithdraw = async (jobId) => {
    try {
      await api.withdrawApplication(jobId, user.id);
      await load();
    } catch (err) {
      alert(err.message || 'Could not withdraw application.');
    }
  };

  const { liveApplications, liveSavedJobs } = useMemo(() => {
    const activeApps = applications.filter(
      (item) => !((item.job_status === 'Paused' || item.vacancies <= 0) && item.status !== 'Accepted' && item.status !== 'Rejected')
    );
    const activeSaved = savedJobs.filter(
      (job) => job.status !== 'Paused' && (job.vacancies === undefined || Number(job.vacancies) > 0)
    );
    return { liveApplications: activeApps, liveSavedJobs: activeSaved };
  }, [applications, savedJobs]);

  const counts = useMemo(() => {
    return {
      applied: liveApplications.filter((item) => item.status === 'Applied').length,
      accepted: liveApplications.filter((item) => item.status === 'Accepted').length,
      rejected: liveApplications.filter((item) => item.status === 'Rejected').length,
      saved: liveSavedJobs.length,
    };
  }, [liveApplications, liveSavedJobs]);

  const analytics = useMemo(() => {
    const total = liveApplications.length;
    const toPercent = (count) => (total > 0 ? Math.round((count / total) * 100) : 0);
    const toExactPercent = (count) => (total > 0 ? (count / total) * 100 : 0);

    return {
      total,
      pending: counts.applied,
      accepted: counts.accepted,
      rejected: counts.rejected,
      pendingPct: toPercent(counts.applied),
      acceptedPct: toPercent(counts.accepted),
      rejectedPct: toPercent(counts.rejected),
      pendingWidth: toExactPercent(counts.applied),
      acceptedWidth: toExactPercent(counts.accepted),
      rejectedWidth: toExactPercent(counts.rejected),
    };
  }, [liveApplications.length, counts]);

  const visibleItems = useMemo(() => {
    const source = activeTab === 'saved'
      ? liveSavedJobs.map((job) => ({ ...job, job_title: job.title, company_name: job.company, work_type: job.type, status: 'Saved' }))
      : liveApplications.filter((item) => item.status.toLowerCase() === activeTab);
    return [...source].sort((left, right) => {
      if (sortBy === 'company') return (left.company_name || left.company || '').localeCompare(right.company_name || right.company || '');
      if (sortBy === 'pay') return Number.parseInt(right.pay, 10) - Number.parseInt(left.pay, 10);
      return Number(right.application_id || right.id) - Number(left.application_id || left.id);
    });
  }, [activeTab, liveApplications, liveSavedJobs, sortBy]);

  return (
    <main className="student-workspace-content applications-page">
      <section className="applications-hero">
        <div>
          <p className="small-heading">YOUR CAREER JOURNEY</p>
          <h1>My applications</h1>
          <p>Track every job you applied to, saved for later, or heard back from.</p>
        </div>
        <div className="application-hero-stat">
          <BriefcaseBusiness size={19} />
          <strong>{analytics.total}</strong>
          <span>applications sent</span>
        </div>
      </section>

      {!loading && !error && (
        <section className="applications-analytics" aria-label="Application analytics">
          <div className="applications-analytics-heading">
            <div>
              <p className="small-heading">APPLICATION ANALYTICS</p>
              <h2>Status overview</h2>
            </div>
            <span className="analytics-total-pill">
              {analytics.total === 0
                ? 'No applications submitted yet'
                : `${analytics.total} total application${analytics.total === 1 ? '' : 's'}`}
            </span>
          </div>

          <div className="analytics-cards-grid">
            <article className="analytics-stat-card total">
              <div className="analytics-stat-top">
                <span>Total applications</span>
                <strong>{analytics.total}</strong>
              </div>
              <div className="analytics-card-bar">
                <div
                  className="analytics-card-fill total"
                  style={{ width: analytics.total > 0 ? '100%' : '0%' }}
                />
              </div>
              <p>{analytics.total > 0 ? '100% of tracked applications' : '0% — no applications yet'}</p>
            </article>

            <article className="analytics-stat-card pending">
              <div className="analytics-stat-top">
                <span>Pending (Applied)</span>
                <strong>{analytics.pending}</strong>
              </div>
              <div className="analytics-card-bar">
                <div
                  className="analytics-card-fill pending"
                  style={{ width: `${analytics.pendingWidth}%` }}
                />
              </div>
              <p>{analytics.pendingPct}% of total</p>
            </article>

            <article className="analytics-stat-card accepted">
              <div className="analytics-stat-top">
                <span>Accepted</span>
                <strong>{analytics.accepted}</strong>
              </div>
              <div className="analytics-card-bar">
                <div
                  className="analytics-card-fill accepted"
                  style={{ width: `${analytics.acceptedWidth}%` }}
                />
              </div>
              <p>{analytics.acceptedPct}% of total</p>
            </article>

            <article className="analytics-stat-card rejected">
              <div className="analytics-stat-top">
                <span>Rejected</span>
                <strong>{analytics.rejected}</strong>
              </div>
              <div className="analytics-card-bar">
                <div
                  className="analytics-card-fill rejected"
                  style={{ width: `${analytics.rejectedWidth}%` }}
                />
              </div>
              <p>{analytics.rejectedPct}% of total</p>
            </article>
          </div>

          <div className="analytics-distribution">
            <div className="analytics-distribution-header">
              <span>Status proportion</span>
              <div className="analytics-legend">
                <span><i className="legend-dot pending" /> Pending {analytics.pendingPct}%</span>
                <span><i className="legend-dot accepted" /> Accepted {analytics.acceptedPct}%</span>
                <span><i className="legend-dot rejected" /> Rejected {analytics.rejectedPct}%</span>
              </div>
            </div>
            <div
              className="analytics-proportion-bar"
              role="img"
              aria-label={`Application proportions: ${analytics.pendingPct}% pending, ${analytics.acceptedPct}% accepted, ${analytics.rejectedPct}% rejected`}
            >
              {analytics.pendingWidth > 0 && (
                <div
                  className="proportion-segment pending"
                  style={{ width: `${analytics.pendingWidth}%` }}
                  title={`Pending (Applied): ${analytics.pending} (${analytics.pendingPct}%)`}
                />
              )}
              {analytics.acceptedWidth > 0 && (
                <div
                  className="proportion-segment accepted"
                  style={{ width: `${analytics.acceptedWidth}%` }}
                  title={`Accepted: ${analytics.accepted} (${analytics.acceptedPct}%)`}
                />
              )}
              {analytics.rejectedWidth > 0 && (
                <div
                  className="proportion-segment rejected"
                  style={{ width: `${analytics.rejectedWidth}%` }}
                  title={`Rejected: ${analytics.rejected} (${analytics.rejectedPct}%)`}
                />
              )}
            </div>
          </div>
        </section>
      )}

      <section className="applications-panel">
        <div className="applications-panel-heading">
          <div>
            <p className="small-heading">APPLICATION TRACKER</p>
            <h2>Keep your next step in view</h2>
          </div>
          <label className="application-sort">
            Sort by{' '}
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="newest">Newest</option>
              <option value="company">Company</option>
              <option value="pay">Highest pay</option>
            </select>
          </label>
        </div>

        <div className="application-tabs" role="tablist" aria-label="Application status">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              className={activeTab === id ? 'active' : ''}
              key={id}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={15} />
              {label}
              <span>{counts[id]}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="applications-error">
            <span>{error}</span>
            <button type="button" onClick={load}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="applications-loading">
            <RefreshCw className="spin-icon" size={24} />
            <p>Loading your activity...</p>
          </div>
        ) : visibleItems.length ? (
          <div className="application-list">
            {visibleItems.map((item) => (
              <article className="application-row" key={item.application_id || item.id}>
                <div className={`application-status-dot ${item.status.toLowerCase()}`} />
                <div className="application-main">
                  <p className="application-company">{item.company_name || item.company || 'Verified employer'}</p>
                  <Link
                    to={`/jobs/${item.job_id || item.id}`}
                    state={{ from: '/student?tab=applications', fromName: 'My applications', activePage: 'applications' }}
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <h3 style={{ cursor: 'pointer' }}>{item.job_title || item.title}</h3>
                  </Link>
                  <div>
                    <span><MapPin size={13} />{item.location || 'Location shared after selection'}</span>
                    <span><Clock3 size={13} />{item.hours || item.work_type || item.type}</span>
                  </div>
                </div>
                <div className="application-pay">
                  <strong>{item.pay ? `₹${item.pay}${activeTab === 'saved' ? '/hr' : '/hr'}` : 'Pay not listed'}</strong>
                  <div style={{ display: 'inline-flex', gap: '8px', alignItems: 'center' }}>
                    <span className={`application-status-badge ${item.status.toLowerCase()}`}>
                      {item.status}
                    </span>
                    {item.status === 'Applied' && (
                      <button
                        type="button"
                        onClick={() => handleWithdraw(item.job_id || item.id)}
                        style={{
                          background: 'none',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          color: '#ef4444',
                          borderRadius: '6px',
                          padding: '4px 10px',
                          fontSize: '11px',
                          cursor: 'pointer',
                          fontWeight: 600,
                        }}
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="applications-empty">
            <span>{activeTab === 'saved' ? <Bookmark size={25} /> : <FileText size={25} />}</span>
            <h3>No {activeTab} jobs yet</h3>
            <p>
              {activeTab === 'saved'
                ? 'Save a job from Job opportunities and it will appear here.'
                : activeTab === 'accepted'
                ? 'Accepted applications will show up here when a recruiter selects you.'
                : activeTab === 'rejected'
                ? 'Any declined applications will be kept here for your records.'
                : 'Browse live roles and apply to start tracking your progress.'}
            </p>
            <button type="button" className="session-save-button" onClick={() => onNavigate('jobs')}>
              Browse opportunities
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
