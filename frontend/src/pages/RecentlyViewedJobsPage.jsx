import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, BriefcaseBusiness, Clock3, History, MapPin } from 'lucide-react';
import Navbar from '../components/Navbar';
import StudentSidebar from '../components/StudentSidebar';
import { useAuth } from '../context/AuthContext';
import {
  getRecentlyViewedJobs,
  RECENTLY_VIEWED_UPDATED_EVENT,
} from '../utils/recentlyViewedJobs';

function formatViewedTime(viewedAt) {
  if (!viewedAt) return 'Viewed recently';
  const parsed = Date.parse(viewedAt);
  if (Number.isNaN(parsed)) return 'Viewed recently';

  const diffMinutes = Math.floor((Date.now() - parsed) / 60000);
  if (diffMinutes < 1) return 'Viewed just now';
  if (diffMinutes < 60) return `Viewed ${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `Viewed ${diffHours}h ago`;

  return `Viewed ${new Date(parsed).toLocaleDateString()}`;
}

function formatPayLabel(pay) {
  if (!pay) return '';
  const text = String(pay).trim();
  if (!text) return '';
  if (text.startsWith('₹') || text.startsWith('Rs')) {
    return text.includes('hour') || text.includes('/hr') ? text : `${text} / hour`;
  }
  return `₹${text} / hour`;
}

export default function RecentlyViewedJobsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recentVersion, setRecentVersion] = useState(0);

  useEffect(() => {
    const handleSync = () => setRecentVersion((version) => version + 1);
    window.addEventListener(RECENTLY_VIEWED_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(RECENTLY_VIEWED_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const recentlyViewedJobs = useMemo(
    () => (recentVersion >= 0 ? getRecentlyViewedJobs(user?.id) : []),
    [user?.id, recentVersion]
  );

  const handleNavChange = (page) => {
    if (page === 'recently-viewed') return;
    if (page === 'settings') {
      navigate('/settings', { state: { from: '/recently-viewed', fromName: 'Recently viewed jobs' } });
      return;
    }
    navigate(page === 'jobs' ? '/student' : `/student?tab=${page}`);
  };

  return (
    <div className="dashboard-screen student-screen">
      <Navbar
        workspaceLabel="Recently viewed jobs"
        activePage="recently-viewed"
        onNavChange={handleNavChange}
      />

      <div className="student-workspace-layout">
        <StudentSidebar activePage="recently-viewed" onChange={handleNavChange} />

        <main className="student-workspace-content recently-viewed-page">
          <Link to="/student" className="back-to-jobs">
            <ArrowLeft size={16} /> Back to job opportunities
          </Link>

          <section className="recently-viewed-hero">
            <div>
              <p className="small-heading">RECENT ACTIVITY</p>
              <h1>Recently viewed jobs</h1>
              <p>Pick up right where you left off. Your last 5 opened roles are saved here.</p>
            </div>
            <div className="application-hero-stat">
              <History size={19} />
              <strong>{recentlyViewedJobs.length}</strong>
              <span>of 5 saved</span>
            </div>
          </section>

          <section className="recently-viewed-panel">
            <div className="recently-viewed-panel-heading">
              <div>
                <p className="small-heading">BROWSING HISTORY</p>
                <h2>Jobs you checked out</h2>
              </div>
              <span className="recent-jobs-count">
                {recentlyViewedJobs.length} / 5 stored
              </span>
            </div>

            {recentlyViewedJobs.length === 0 ? (
              <div className="recently-viewed-empty">
                <span>
                  <History size={25} />
                </span>
                <h3>No recently viewed jobs yet</h3>
                <p>
                  When you open a job listing to inspect its details, it will appear here so you can easily revisit it later.
                </p>
                <Link to="/student" className="session-save-button" style={{ textDecoration: 'none' }}>
                  Browse job opportunities
                </Link>
              </div>
            ) : (
              <div className="student-jobs-grid recently-viewed-grid">
                {recentlyViewedJobs.map((job) => {
                  const initials = (job.company || 'KE')
                    .split(' ')
                    .filter(Boolean)
                    .map((word) => word[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const payLabel = formatPayLabel(job.pay);

                  return (
                    <article className="student-job-card compact-job-card recent-job-card" key={job.id}>
                      <div className="job-card-top">
                        <span className="status active">Recently viewed</span>
                        <span className="recent-viewed-time">{formatViewedTime(job.viewedAt)}</span>
                      </div>

                      <div className="compact-job-heading">
                        <span className="company-mark">{initials}</span>
                        <div>
                          <h3>{job.title}</h3>
                          <p className="company-line">
                            {job.company || 'Kairos Employer'} <BadgeCheck size={14} aria-label="Verified employer" />
                          </p>
                        </div>
                      </div>

                      <div className="job-facts">
                        {job.type && (
                          <span>
                            <BriefcaseBusiness size={11} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
                            {job.type}
                          </span>
                        )}
                        {job.location && (
                          <span>
                            <MapPin size={11} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
                            {job.location}
                          </span>
                        )}
                        {job.hours && (
                          <span>
                            <Clock3 size={11} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
                            {job.hours}
                          </span>
                        )}
                        {payLabel && <span>{payLabel}</span>}
                      </div>

                      <div className="job-card-actions">
                        <Link
                          to={`/jobs/${job.id}`}
                          state={{ from: '/recently-viewed', fromName: 'Recently viewed jobs' }}
                          className="job-details-link"
                        >
                          View details <span>→</span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
