const STORAGE_KEY_PREFIX = 'kairos_recently_viewed_jobs_';
const MAX_RECENT_JOBS = 5;

export const RECENTLY_VIEWED_UPDATED_EVENT = 'kairos_recently_viewed_updated';

function getStorageKey(userId) {
  if (userId === null || userId === undefined || userId === '') {
    return null;
  }
  return `${STORAGE_KEY_PREFIX}${String(userId)}`;
}

export function getRecentlyViewedJobs(userId) {
  const key = getStorageKey(userId);
  if (!key || typeof localStorage === 'undefined') {
    return [];
  }

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && item.id !== undefined && item.id !== null && item.title)
      .slice(0, MAX_RECENT_JOBS);
  } catch {
    return [];
  }
}

export function recordRecentlyViewedJob(userId, job) {
  const key = getStorageKey(userId);
  if (!key || !job || job.id === undefined || job.id === null || typeof localStorage === 'undefined') {
    return [];
  }

  const entry = {
    id: Number(job.id),
    title: job.title || 'Job Opportunity',
    company: job.company || 'Kairos Employer',
    type: job.type || '',
    location: job.location || '',
    hours: job.hours || '',
    pay: job.pay || '',
    viewedAt: new Date().toISOString(),
  };

  const existing = getRecentlyViewedJobs(userId);
  const deduped = existing.filter((item) => Number(item.id) !== entry.id);
  const updated = [entry, ...deduped].slice(0, MAX_RECENT_JOBS);

  try {
    localStorage.setItem(key, JSON.stringify(updated));
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event(RECENTLY_VIEWED_UPDATED_EVENT));
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }

  return updated;
}
