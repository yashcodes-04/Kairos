import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import JobCardStudent from '../components/JobCardStudent';
import StudentSidebar from '../components/StudentSidebar';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { loadActiveJobs } from '../store/jobsSlice';
import {
  Search,
  Sparkles,
  Bookmark,
  RefreshCw,
  FileText,
  XCircle,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  filterAndSortJobs,
  getUniqueLocations,
  normalizeWorkType,
} from '../utils/jobFilters';

import SkillExchangePage from './SkillExchangePage';
import MySessionsPage from './MySessionsPage';
import BookedSessionsPage from './BookedSessionsPage';
import MyApplicationsPage from './MyApplicationsPage';
import SessionEarningsPage from './SessionEarningsPage';

const WORK_TYPE_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'On-site', label: 'On-site' },
];

const MIN_PAY_PRESETS = ['', '150', '200', '250'];

export default function StudentDashboard() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const jobs = useSelector((state) => state.jobs.active);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [studentApplications, setStudentApplications] = useState([]);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'accepted' | 'applied' | 'saved'
  const [searchTerm, setSearchTerm] = useState('');
  const [workTypeFilter, setWorkTypeFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [minPay, setMinPay] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const initialTab = searchParams.get('tab') || searchParams.get('page') || location.state?.activePage || 'jobs';
  const [activePage, setActivePage] = useState(initialTab);

  useEffect(() => {
    const pageFromUrl = searchParams.get('tab') || searchParams.get('page') || location.state?.activePage;
    if (pageFromUrl && pageFromUrl !== activePage) {
      setActivePage(pageFromUrl);
    }
  }, [searchParams, location.state]);

  const handlePageChange = (page) => {
    if (page === 'settings') {
      navigate('/settings');
      return;
    }
    if (page === 'recently-viewed') {
      navigate('/recently-viewed');
      return;
    }
    setActivePage(page);
    setSearchParams(page === 'jobs' ? {} : { tab: page });
  };

  const firstName = user?.name ? user.name.split(' ')[0] : 'Student';

  const loadData = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const [, savedRes, appsRes] = await Promise.all([
        dispatch(loadActiveJobs(user.id)).unwrap(),
        api.getSavedJobIds(user.id),
        api.getStudentApplications(user.id),
      ]);
      setSavedJobIds(Array.isArray(savedRes) ? savedRes : []);
      setStudentApplications(Array.isArray(appsRes) ? appsRes : []);
    } catch (err) {
      console.error('Error loading student jobs:', err);
      setError('Could not load jobs from storage. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Listen for live cross-tab & custom application events
    const handleSync = () => {
      loadData();
    };
    window.addEventListener('kairos_application_updated', handleSync);
    window.addEventListener('kairos_jobs_updated', handleSync);
    window.addEventListener('kairos_message_sent', handleSync);
    window.addEventListener('storage', handleSync);

    return () => {
      window.removeEventListener('kairos_application_updated', handleSync);
      window.removeEventListener('kairos_jobs_updated', handleSync);
      window.removeEventListener('kairos_message_sent', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [user?.id]);

  const appliedJobIds = useMemo(() => {
    return studentApplications.map((a) => Number(a.job_id));
  }, [studentApplications]);

  const acceptedJobIds = useMemo(() => {
    return studentApplications
      .filter((a) => a.status === 'Accepted')
      .map((a) => Number(a.job_id));
  }, [studentApplications]);

  const rejectedJobIds = useMemo(() => {
    return studentApplications
      .filter((a) => a.status === 'Rejected')
      .map((a) => Number(a.job_id));
  }, [studentApplications]);

  const handleToggleApply = async (jobId) => {
    const isApplied = appliedJobIds.includes(jobId);
    try {
      if (isApplied) {
        const currentApp = studentApplications.find((a) => Number(a.job_id) === Number(jobId));
        if (currentApp?.status === 'Accepted') {
          return;
        }
        setStudentApplications((prev) => prev.filter((a) => Number(a.job_id) !== Number(jobId)));
        await api.withdrawApplication(jobId, user.id);
        await loadData();
      } else {
        await api.applyForJob(jobId, user.id);
        await loadData();
      }
    } catch (err) {
      console.error('Failed to update application status:', err);
      loadData();
    }
  };

  const handleToggleSave = async (jobId) => {
    const isSaved = savedJobIds.includes(jobId);
    try {
      if (isSaved) {
        setSavedJobIds((prev) => prev.filter((id) => id !== jobId));
        await api.removeSavedJob(user.id, jobId);
      } else {
        setSavedJobIds((prev) => [...prev, jobId]);
        await api.saveJob(user.id, jobId);
      }
    } catch (err) {
      console.error('Failed to toggle save status:', err);
      loadData();
    }
  };

  const liveJobs = useMemo(() => {
    return jobs.filter((job) => {
      const vac = job.vacancies !== undefined ? Number(job.vacancies) : 1;
      const isPaused = job.status === 'Paused' || vac <= 0;
      const isAccepted = acceptedJobIds.includes(job.id);
      const isRejected = rejectedJobIds.includes(job.id);
      // Don't show paused opportunities to ones who have not applied yet,
      // but do show them to ones who got rejected or selected
      if (isPaused) {
        return isAccepted || isRejected;
      }
      return true;
    });
  }, [jobs, acceptedJobIds, rejectedJobIds]);

  const availableLocations = useMemo(() => getUniqueLocations(liveJobs), [liveJobs]);

  const workTypeCounts = useMemo(() => {
    const counts = { all: liveJobs.length, Remote: 0, Hybrid: 0, 'On-site': 0 };
    liveJobs.forEach((job) => {
      const normalized = normalizeWorkType(job.type);
      if (normalized === 'remote') counts.Remote += 1;
      else if (normalized === 'hybrid') counts.Hybrid += 1;
      else if (normalized === 'onsite') counts['On-site'] += 1;
    });
    return counts;
  }, [liveJobs]);

  const activeFiltersList = useMemo(() => {
    const items = [];
    if (searchTerm.trim()) {
      items.push({
        key: 'search',
        label: `Keyword: "${searchTerm.trim()}"`,
        onClear: () => setSearchTerm(''),
      });
    }
    if (workTypeFilter !== 'all') {
      items.push({
        key: 'workType',
        label: `Work type: ${workTypeFilter}`,
        onClear: () => setWorkTypeFilter('all'),
      });
    }
    if (locationFilter !== 'all') {
      items.push({
        key: 'location',
        label: `Location: ${locationFilter}`,
        onClear: () => setLocationFilter('all'),
      });
    }
    if (minPay.trim() !== '') {
      items.push({
        key: 'minPay',
        label: `Min pay: ₹${minPay.trim()}/hr`,
        onClear: () => setMinPay(''),
      });
    }
    if (filterTab !== 'all') {
      const tabNames = {
        accepted: 'Accepted',
        rejected: 'Rejected',
        applied: 'Applied',
        saved: 'Saved',
      };
      items.push({
        key: 'tab',
        label: `Status: ${tabNames[filterTab] || filterTab}`,
        onClear: () => setFilterTab('all'),
      });
    }
    return items;
  }, [searchTerm, workTypeFilter, locationFilter, minPay, filterTab]);

  const hasActiveFilters = activeFiltersList.length > 0 || sortBy !== 'newest';

  const handleClearFilters = () => {
    setSearchTerm('');
    setWorkTypeFilter('all');
    setLocationFilter('all');
    setMinPay('');
    setSortBy('newest');
    setFilterTab('all');
  };

  const filteredJobs = useMemo(
    () =>
      filterAndSortJobs(liveJobs, {
        searchTerm,
        workTypeFilter,
        locationFilter,
        minPay,
        sortBy,
        filterTab,
        acceptedJobIds,
        rejectedJobIds,
        appliedJobIds,
        savedJobIds,
      }),
    [
      liveJobs,
      searchTerm,
      workTypeFilter,
      locationFilter,
      minPay,
      sortBy,
      filterTab,
      acceptedJobIds,
      rejectedJobIds,
      appliedJobIds,
      savedJobIds,
    ]
  );

  return (
    <div className="dashboard-screen student-screen">
      <Navbar
        workspaceLabel="Student workspace"
        activePage={activePage}
        onNavChange={handlePageChange}
      />

      <div className="student-workspace-layout">
        <StudentSidebar activePage={activePage} onChange={handlePageChange} />
        {activePage === 'skills' ? <SkillExchangePage firstName={firstName} user={user} /> : activePage === 'booked-sessions' ? <BookedSessionsPage user={user} onNavigate={handlePageChange} /> : activePage === 'my-sessions' ? <MySessionsPage user={user} /> : activePage === 'earnings' ? <SessionEarningsPage user={user} /> : activePage === 'applications' ? <MyApplicationsPage user={user} onNavigate={handlePageChange} /> : <main className="dashboard-main student-dashboard-main">
        {/* Hero Section */}
        <section className="student-hero">
          <div>
            <p className="small-heading">OPPORTUNITIES FOR STUDENTS</p>
            <h1>
              Find work that
              <br />
              works for you.
            </h1>
            <p id="studentWelcome">
              Hi <strong>{firstName}</strong>, browse flexible, verified part-time roles from local employers.
            </p>
          </div>

          <div className="live-indicator">
            <span />
            <strong>{jobs.filter((j) => j.status === 'Active' && (j.vacancies === undefined || Number(j.vacancies) > 0)).length}</strong> live jobs
          </div>
        </section>

        {error && (
          <div style={{ marginBottom: '20px', padding: '12px 16px', background: '#fdf2f2', color: '#b43c36', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>{error}</span>
            <button type="button" onClick={loadData} style={{ background: 'none', border: 'none', color: '#b43c36', cursor: 'pointer', fontWeight: 'bold' }}>
              <RefreshCw size={14} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> Retry
            </button>
          </div>
        )}

        {/* Jobs Section */}
        <section id="live-jobs" className="student-jobs-section jobs-board-section">
          <div className="jobs-search-hero">
            <div className="jobs-search-hero-head">
              <div>
                <p className="small-heading">LIVE OPPORTUNITIES</p>
                <h2>
                  {filterTab === 'accepted'
                    ? 'Accepted Applications'
                    : filterTab === 'rejected'
                    ? 'Declined Applications'
                    : filterTab === 'applied'
                    ? 'Your Applied Roles'
                    : filterTab === 'saved'
                    ? 'Your Saved Jobs'
                    : 'Explore job opportunities'}
                </h2>
              </div>
              <span className="jobs-results-badge">
                {filteredJobs.length} {filteredJobs.length === 1 ? 'role' : 'roles'} shown
              </span>
            </div>

            <label className="jobs-top-search-box" htmlFor="jobSearch">
              <Search size={18} style={{ color: 'var(--green)', flexShrink: 0 }} />
              <input
                id="jobSearch"
                type="search"
                placeholder="Search by job title, company, recruiter, industry, or keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="search-clear-icon-btn"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search term"
                >
                  <X size={15} />
                </button>
              )}
            </label>
          </div>

          <div className="jobs-board-layout">
            {/* Left-side Filter Panel */}
            <aside className="jobs-filter-sidebar" aria-label="Job filters">
              <div className="jobs-filter-sidebar-head">
                <div>
                  <SlidersHorizontal size={15} />
                  <h3>Filters</h3>
                  {activeFiltersList.length > 0 && (
                    <span className="filter-count-pill">{activeFiltersList.length}</span>
                  )}
                </div>
                <button
                  type="button"
                  className="sidebar-clear-btn"
                  onClick={handleClearFilters}
                  disabled={!hasActiveFilters}
                >
                  Clear all
                </button>
              </div>

              <div className="filter-group">
                <span className="filter-group-label">Work type</span>
                <div className="filter-radio-list" role="radiogroup" aria-label="Filter by work type">
                  {WORK_TYPE_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={workTypeFilter === option.value}
                      className={`filter-option-btn ${workTypeFilter === option.value ? 'active' : ''}`}
                      onClick={() => setWorkTypeFilter(option.value)}
                    >
                      <span>{option.label}</span>
                      <small>{workTypeCounts[option.value] ?? 0}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label className="filter-group-label" htmlFor="locationFilter">
                  Location
                </label>
                <select
                  id="locationFilter"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                >
                  <option value="all">All locations ({availableLocations.length})</option>
                  {availableLocations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-group-label" htmlFor="minPayFilter">
                  Minimum pay (₹/hr)
                </label>
                <input
                  id="minPayFilter"
                  type="number"
                  min="0"
                  step="10"
                  placeholder="e.g. 200"
                  value={minPay}
                  onChange={(e) => setMinPay(e.target.value)}
                />
                <div className="pay-preset-row">
                  {MIN_PAY_PRESETS.map((preset) => (
                    <button
                      key={preset || 'any'}
                      type="button"
                      className={`pay-preset-chip ${minPay === preset ? 'active' : ''}`}
                      onClick={() => setMinPay(preset)}
                    >
                      {preset ? `₹${preset}+` : 'Any'}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Main Job Results Column */}
            <div className="jobs-results-main">
              <div className="jobs-results-toolbar">
                <div className="tab-pills-group" role="tablist" aria-label="Job status filter">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={filterTab === 'all'}
                    className={`text-action ${filterTab === 'all' ? 'selected' : ''}`}
                    onClick={() => setFilterTab('all')}
                  >
                    All ({liveJobs.length})
                  </button>

                  {acceptedJobIds.length > 0 && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filterTab === 'accepted'}
                      className={`text-action accepted-tab ${filterTab === 'accepted' ? 'selected' : ''}`}
                      onClick={() => setFilterTab('accepted')}
                    >
                      <Sparkles size={12} style={{ marginRight: '3px' }} /> Accepted ({acceptedJobIds.length})
                    </button>
                  )}

                  {rejectedJobIds.length > 0 && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filterTab === 'rejected'}
                      className={`text-action rejected-tab ${filterTab === 'rejected' ? 'selected' : ''}`}
                      onClick={() => setFilterTab('rejected')}
                    >
                      <XCircle size={12} style={{ marginRight: '3px' }} /> Rejected ({rejectedJobIds.length})
                    </button>
                  )}

                  <button
                    type="button"
                    role="tab"
                    aria-selected={filterTab === 'applied'}
                    className={`text-action ${filterTab === 'applied' ? 'selected' : ''}`}
                    onClick={() => setFilterTab('applied')}
                  >
                    <FileText size={12} style={{ marginRight: '3px' }} /> Applied ({appliedJobIds.length})
                  </button>

                  <button
                    id="savedJobsButton"
                    type="button"
                    role="tab"
                    aria-selected={filterTab === 'saved'}
                    className={`text-action ${filterTab === 'saved' ? 'selected' : ''}`}
                    onClick={() => setFilterTab('saved')}
                  >
                    <Bookmark size={12} style={{ marginRight: '3px' }} /> Saved ({savedJobIds.length})
                  </button>
                </div>

                <label className="jobs-sort-control" htmlFor="jobSortSelect">
                  <span>Sort by</span>
                  <select
                    id="jobSortSelect"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="pay-desc">Highest pay first</option>
                    <option value="pay-asc">Lowest pay first</option>
                    <option value="company">Company name (A–Z)</option>
                  </select>
                </label>
              </div>

              {activeFiltersList.length > 0 && (
                <div className="active-filters-bar" aria-label="Active filters">
                  <span className="active-filters-label">Active filters:</span>
                  {activeFiltersList.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      className="active-filter-chip"
                      onClick={chip.onClear}
                      aria-label={`Remove ${chip.label}`}
                    >
                      <span>{chip.label}</span>
                      <X size={12} />
                    </button>
                  ))}
                  <button
                    type="button"
                    className="active-filters-clear-link"
                    onClick={handleClearFilters}
                  >
                    Clear all
                  </button>
                </div>
              )}

              {loading ? (
                <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--muted)' }}>
                  <RefreshCw size={24} className="spin-icon" style={{ marginBottom: '10px' }} />
                  <p>Loading available opportunities...</p>
                </div>
              ) : filteredJobs.length === 0 ? (
                <div className="student-empty">
                  <span>
                    <Search size={22} />
                  </span>
                  <h3>
                    {activeFiltersList.length > 0
                      ? 'No roles match your filters'
                      : filterTab === 'accepted'
                      ? 'No accepted applications yet'
                      : filterTab === 'rejected'
                      ? 'No rejected applications'
                      : filterTab === 'applied'
                      ? 'You have not applied to any roles yet'
                      : filterTab === 'saved'
                      ? 'No saved jobs yet'
                      : 'New opportunities are on their way'}
                  </h3>
                  <p>
                    {activeFiltersList.length > 0
                      ? 'Try broadening your keyword search, work type, location, or minimum salary.'
                      : filterTab === 'accepted'
                      ? 'When recruiters accept your application, you will be notified here and can chat directly.'
                      : filterTab === 'rejected'
                      ? 'If a recruiter does not move forward with an application, it will appear here.'
                      : filterTab === 'applied'
                      ? 'Browse live jobs and click "Apply Now" to start sending applications.'
                      : filterTab === 'saved'
                      ? 'Click "Save" on any job to keep track of roles you like.'
                      : 'Check back soon — recruiters can publish jobs here anytime.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      className="clear-filters-btn empty-reset-btn"
                      onClick={handleClearFilters}
                    >
                      <RotateCcw size={14} /> Clear all filters
                    </button>
                  )}
                </div>
              ) : (
                <div id="studentJobsList" className="student-jobs-grid">
                  {filteredJobs.map((job) => {
                    const app = studentApplications.find((a) => Number(a.job_id) === Number(job.id));
                    return (
                      <JobCardStudent
                        key={job.id}
                        job={job}
                        application={app}
                        isApplied={appliedJobIds.includes(job.id)}
                        isSaved={savedJobIds.includes(job.id)}
                        onToggleApply={handleToggleApply}
                        onToggleSave={handleToggleSave}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Steps / Guidance */}
        <section id="how-it-works" className="student-steps">
          <div>
            <b>1</b>
            <h3>Explore live roles</h3>
            <p>See jobs posted by recruiters as soon as they are active.</p>
          </div>
          <div>
            <b>2</b>
            <h3>Check the fit & Apply</h3>
            <p>Review the hours, location, pay, and number of openings.</p>
          </div>
          <div>
            <b>3</b>
            <h3>Get notified on acceptance</h3>
            <p>Employers accept your application and contact you directly.</p>
          </div>
        </section>
        </main>}
      </div>
    </div>
  );
}
