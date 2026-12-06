import React from 'react';
import { ChevronRight, Users, Trash2, Power } from 'lucide-react';

export default function JobCardRecruiter({
  job,
  applications,
  onToggleStatus,
  onDeleteJob,
  onSelectJob,
}) {
  const jobApps = applications.filter((app) => Number(app.job_id) === Number(job.id));
  const vacanciesCount = job.vacancies !== undefined ? Number(job.vacancies) : 1;

  const handleCardKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (onSelectJob) onSelectJob(job);
    }
  };

  return (
    <article
      className="job-card job-card-clickable"
      onClick={() => onSelectJob?.(job)}
      onKeyDown={handleCardKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`View applicants for ${job.title}`}
    >
      <div className="job-card-top">
        <span className={`status ${job.status?.toLowerCase()}`}>
          {job.status}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="job-action"
            onClick={(e) => {
              e.stopPropagation();
              onToggleStatus(job.id, job.status);
            }}
            disabled={job.status === 'Paused' && vacanciesCount === 0}
            title={
              job.status === 'Paused' && vacanciesCount === 0
                ? 'All vacancies filled (Auto-paused)'
                : job.status === 'Active'
                  ? 'Pause listing'
                  : 'Activate listing'
            }
            style={job.status === 'Paused' && vacanciesCount === 0 ? { opacity: 0.5, cursor: 'not-allowed' } : {}}
          >
            <Power size={12} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
            {job.status === 'Active' ? 'Pause' : 'Activate'}
          </button>

          <button
            type="button"
            className="job-action remove-job"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteJob(job.id);
            }}
            title="Delete this listing"
          >
            <Trash2 size={12} style={{ marginRight: '3px', verticalAlign: 'middle' }} />
            Remove
          </button>
        </div>
      </div>

      <h3>{job.title}</h3>
      <p className="job-meta">
        {job.type} · {job.location}
      </p>

      <p className="job-pay">
        {job.pay?.startsWith('₹') || job.pay?.startsWith('Rs') ? job.pay : `₹${job.pay}`}{' '}
        <span>· {job.hours}</span>
      </p>

      <p className="vacancy-note">
        {vacanciesCount === 0
          ? '0 vacancies left (Auto-paused)'
          : `${vacanciesCount} ${vacanciesCount === 1 ? 'vacancy' : 'vacancies'} available`}
      </p>

      <p className="job-description">{job.description}</p>
      <p className="job-posted">Posted {job.posted || 'recently'}</p>

      <div className="applicants-section job-applicants-summary">
        <span className="job-applicants-count">
          <Users size={15} />
          <strong>{jobApps.length}</strong>{' '}
          {jobApps.length === 1 ? 'applicant' : 'applicants'} applied
        </span>
        <span className="job-applicants-cta">
          View applicants <ChevronRight size={14} />
        </span>
      </div>
    </article>
  );
}
