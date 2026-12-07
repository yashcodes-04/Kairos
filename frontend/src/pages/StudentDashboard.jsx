import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import JobCardStudent from '../components/JobCardStudent';
import StudentSidebar from '../components/StudentSidebar';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { loadActiveJobs } from '../store/jobsSlice';
import {
  Search,
  Bookmark,
  RefreshCw,
  FileText,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  filterAndSortJobs,
  getUniqueLocations,
} from '../utils/jobFilters';

import SkillExchangePage from './SkillExchangePage';
import MySessionsPage from './MySessionsPage';
import BookedSessionsPage from './BookedSessionsPage';
import MyApplicationsPage from './MyApplicationsPage';
import SessionEarningsPage from './SessionEarningsPage';
import MicroGigsMarketplace from './MicroGigsMarketplace';
import MyGigsStudentPage from './MyGigsStudentPage';
import SkillConstellationPage from './SkillConstellationPage';

const WORK_TYPE_OPTIONS = [
  { value: 'all', label: 'All types' },
  { value: 'Remote', label: 'Remote' },
  { value: 'Hybrid', label: 'Hybrid' },
  { value: 'On-site', label: 'On-site' },
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const jobs = useSelector((state) => state.jobs.active);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [studentApplications, setStudentApplications] = useState([]);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'applied' | 'saved'
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 250);
  const [workTypeFilter, setWorkTypeFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [minPay, setMinPay] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftWorkType, setDraftWorkType] = useState('all');
  const [draftLocation, setDraftLocation] = useState('all');
  const [draftMinPay, setDraftMinPay] = useState('');
  const filtersPopoverRef = useRef(null);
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

  useEffect(() => {
    if (!filtersOpen) return;

    const handleOutsideClick = (event) => {
      if (filtersPopoverRef.current && !filtersPopoverRef.current.contains(event.target)) {
        setFiltersOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setFiltersOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [filtersOpen]);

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

  const appliedDropdownFilterCount =
    (workTypeFilter !== 'all' ? 1 : 0) +
    (locationFilter !== 'all' ? 1 : 0) +
    (minPay.trim() !== '' ? 1 : 0);

  const toggleFiltersPopover = () => {
    if (!filtersOpen) {
      setDraftWorkType(workTypeFilter);
      setDraftLocation(locationFilter);
      setDraftMinPay(minPay);
    }
    setFiltersOpen((prev) => !prev);
  };

  const handleApplyPopoverFilters = (event) => {
    event.preventDefault();
    setWorkTypeFilter(draftWorkType);
    setLocationFilter(draftLocation);
    setMinPay(draftMinPay);
    setFiltersOpen(false);
  };

  const handleClearPopoverFilters = () => {
    setDraftWorkType('all');
    setDraftLocation('all');
    setDraftMinPay('');
    setWorkTypeFilter('all');
    setLocationFilter('all');
    setMinPay('');
    setFiltersOpen(false);
  };

  const activeFiltersList = useMemo(() => {
    const items = [];
    if (searchTerm.trim()) {
      items.push({
        key: 'search',
        label: `Search: "${searchTerm.trim()}"`,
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
        applied: 'Applied',
        saved: 'Saved',
      };
      items.push({
        key: 'tab',
        label: `Tab: ${tabNames[filterTab] || filterTab}`,
        onClear: () => setFilterTab('all'),
      });
    }
    return items;
  }, [searchTerm, workTypeFilter, locationFilter, minPay, filterTab]);

  const hasActiveFilters = activeFiltersList.length > 0;

  const handleClearFilters = () => {
    setSearchTerm('');
    setWorkTypeFilter('all');
    setLocationFilter('all');
    setMinPay('');
    setDraftWorkType('all');
    setDraftLocation('all');
    setDraftMinPay('');
    setFilterTab('all');
  };

  const filteredJobs = useMemo(
    () =>
      filterAndSortJobs(liveJobs, {
        searchTerm: debouncedSearchTerm,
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
      debouncedSearchTerm,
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
        {activePage === 'gigs' ? <MicroGigsMarketplace user={user} onNavigate={handlePageChange} /> : activePage === 'my-gigs' ? <MyGigsStudentPage user={user} onNavigate={handlePageChange} /> : activePage === 'constellation' ? <SkillConstellationPage user={user} /> : activePage === 'skills' ? <SkillExchangePage firstName={firstName} user={user} /> : activePage === 'booked-sessions' ? <BookedSessionsPage user={user} onNavigate={handlePageChange} /> : activePage === 'my-sessions' ? <MySessionsPage user={user} /> : activePage === 'earnings' ? <SessionEarningsPage user={user} /> : activePage === 'applications' ? <MyApplicationsPage user={user} onNavigate={handlePageChange} /> : <main className="dashboard-main student-dashboard-main">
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
        <section id="live-jobs" className="student-jobs-section">
          <div className="student-section-bar">
            <div>
              <p className="small-heading">LIVE OPPORTUNITIES</p>
              <h2>
                {filterTab === 'applied'
                  ? 'Your Applied Roles'
                  : filterTab === 'saved'
                  ? 'Your Saved Jobs'
                  : 'Jobs available now'}
              </h2>
            </div>

            <div className="job-tools">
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

              <div className="job-controls-row">
                <label className="search-box" htmlFor="jobSearch">
                  <Search size={15} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                  <input
                    id="jobSearch"
                    type="search"
                    placeholder="Search jobs, companies, or keywords"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </label>

                <div className="filters-popover-wrap" ref={filtersPopoverRef}>
                  <button
                    type="button"
                    className={`filters-popover-trigger ${filtersOpen || appliedDropdownFilterCount > 0 ? 'active' : ''}`}
                    onClick={toggleFiltersPopover}
                    aria-expanded={filtersOpen}
                    aria-haspopup="dialog"
                  >
                    <SlidersHorizontal size={14} />
                    <span>Filters</span>
                    {appliedDropdownFilterCount > 0 && (
                      <b className="filters-trigger-count">{appliedDropdownFilterCount}</b>
                    )}
                  </button>

                  {filtersOpen && (
                    <form
                      className="filters-popover-menu"
                      role="dialog"
                      aria-label="Job filters"
                      onSubmit={handleApplyPopoverFilters}
                    >
                      <div className="filters-popover-header">
                        <strong>Filter opportunities</strong>
                        <button
                          type="button"
                          className="filters-popover-close"
                          onClick={() => setFiltersOpen(false)}
                          aria-label="Close filters"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="filters-popover-field">
                        <span className="filters-popover-label">Work type</span>
                        <div className="filters-worktype-pills" role="radiogroup" aria-label="Work type">
                          {WORK_TYPE_OPTIONS.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              role="radio"
                              aria-checked={draftWorkType === option.value}
                              className={`filters-worktype-pill ${draftWorkType === option.value ? 'active' : ''}`}
                              onClick={() => setDraftWorkType(option.value)}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="filters-popover-field" htmlFor="locationFilter">
                        <span className="filters-popover-label">Location</span>
                        <select
                          id="locationFilter"
                          value={draftLocation}
                          onChange={(e) => setDraftLocation(e.target.value)}
                        >
                          <option value="all">All locations</option>
                          {availableLocations.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="filters-popover-field" htmlFor="minPayFilter">
                        <span className="filters-popover-label">Minimum pay (₹/hr)</span>
                        <input
                          id="minPayFilter"
                          type="number"
                          min="0"
                          step="10"
                          placeholder="e.g. 200"
                          value={draftMinPay}
                          onChange={(e) => setDraftMinPay(e.target.value)}
                        />
                      </label>

                      <div className="filters-popover-actions">
                        <button
                          type="button"
                          className="filters-clear-btn"
                          onClick={handleClearPopoverFilters}
                        >
                          Clear
                        </button>
                        <button type="submit" className="filters-apply-btn">
                          Apply
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                <label className="jobs-sort-inline" htmlFor="jobSortSelect">
                  <span>Sort</span>
                  <select
                    id="jobSortSelect"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Newest first</option>
                    <option value="pay-desc">Highest pay</option>
                    <option value="pay-asc">Lowest pay</option>
                    <option value="company">Company (A–Z)</option>
                  </select>
                </label>
              </div>
            </div>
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
                  : filterTab === 'applied'
                  ? 'You have not applied to any roles yet'
                  : filterTab === 'saved'
                  ? 'No saved jobs yet'
                  : 'New opportunities are on their way'}
              </h3>
              <p>
                {activeFiltersList.length > 0
                  ? 'Try adjusting your search, work type, location, or minimum pay.'
                  : filterTab === 'applied'
                  ? 'Browse live jobs and click "Apply now" on a job page to start sending applications.'
                  : filterTab === 'saved'
                  ? 'Click "Save" on any job to keep track of roles you like.'
                  : 'Check back soon — recruiters can publish jobs here anytime.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="filters-empty-reset-btn"
                  onClick={handleClearFilters}
                >
                  <RotateCcw size={14} /> Clear filters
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
