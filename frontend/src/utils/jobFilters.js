export function parsePayAmount(payValue) {
  if (typeof payValue === 'number') {
    return Number.isFinite(payValue) ? payValue : null;
  }
  if (typeof payValue !== 'string') return null;
  const cleaned = payValue.replace(/,/g, '');
  const match = cleaned.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const amount = Number(match[0]);
  return Number.isFinite(amount) ? amount : null;
}

export function normalizeWorkType(value) {
  return String(value || 'On-site')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '');
}

export function parseJobTimestamp(createdAt) {
  if (!createdAt) return null;
  const parsed = Date.parse(createdAt);
  return Number.isNaN(parsed) ? null : parsed;
}

export function formatPostedDate(createdAt) {
  const timestamp = parseJobTimestamp(createdAt);
  if (timestamp === null) return 'Posted recently';

  const diffDays = Math.floor((Date.now() - timestamp) / 86400000);
  if (diffDays <= 0) return 'Posted today';
  if (diffDays === 1) return 'Posted 1d ago';
  if (diffDays < 30) return `Posted ${diffDays}d ago`;
  return `Posted ${new Date(timestamp).toLocaleDateString()}`;
}

export function getUniqueLocations(jobs = []) {
  const seen = new Map();
  jobs.forEach((job) => {
    const loc = typeof job?.location === 'string' ? job.location.trim() : '';
    if (!loc) return;
    const key = loc.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, loc);
    }
  });
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

export function filterAndSortJobs(
  jobs = [],
  {
    searchTerm = '',
    workTypeFilter = 'all',
    locationFilter = 'all',
    minPay = '',
    sortBy = 'newest',
    filterTab = 'all',
    acceptedJobIds = [],
    rejectedJobIds = [],
    appliedJobIds = [],
    savedJobIds = [],
  } = {}
) {
  const term = String(searchTerm || '').trim().toLowerCase();
  const minPayText = String(minPay ?? '').trim();
  const minPayValue = minPayText === '' ? null : Number(minPayText);
  const hasMinPay = minPayValue !== null && !Number.isNaN(minPayValue) && minPayValue >= 0;
  const normalizedLocationFilter = String(locationFilter || 'all').trim().toLowerCase();

  const matchingJobs = jobs.filter((job) => {
    const searchable = [
      job.title,
      job.company,
      job.location,
      job.type,
      job.description,
      job.industry,
      job.recruiter_name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const matchesSearch = !term || searchable.includes(term);

    let matchesTab = true;
    if (filterTab === 'accepted') {
      matchesTab = acceptedJobIds.includes(job.id);
    } else if (filterTab === 'rejected') {
      matchesTab = rejectedJobIds.includes(job.id);
    } else if (filterTab === 'applied') {
      matchesTab = appliedJobIds.includes(job.id);
    } else if (filterTab === 'saved') {
      matchesTab = savedJobIds.includes(job.id);
    }

    const matchesWorkType =
      workTypeFilter === 'all' ||
      normalizeWorkType(job.type) === normalizeWorkType(workTypeFilter);

    const jobLocation = typeof job?.location === 'string' ? job.location.trim().toLowerCase() : '';
    const matchesLocation =
      normalizedLocationFilter === 'all' || jobLocation === normalizedLocationFilter;

    const jobPay = parsePayAmount(job.pay);
    const matchesMinPay = !hasMinPay || (jobPay !== null && jobPay >= minPayValue);

    return matchesSearch && matchesTab && matchesWorkType && matchesLocation && matchesMinPay;
  });

  return [...matchingJobs].sort((a, b) => {
    if (sortBy === 'pay-desc' || sortBy === 'pay-asc') {
      const payA = parsePayAmount(a.pay);
      const payB = parsePayAmount(b.pay);
      if (payA === null && payB === null) return 0;
      if (payA === null) return 1;
      if (payB === null) return -1;
      return sortBy === 'pay-desc' ? payB - payA : payA - payB;
    }

    if (sortBy === 'company') {
      return (a.company || '').localeCompare(b.company || '', undefined, { sensitivity: 'base' });
    }

    if (sortBy === 'newest') {
      const timeA = parseJobTimestamp(a.created_at);
      const timeB = parseJobTimestamp(b.created_at);
      if (timeA === null && timeB === null) return 0;
      if (timeA === null) return 1;
      if (timeB === null) return -1;
      return timeB - timeA;
    }

    return 0;
  });
}
