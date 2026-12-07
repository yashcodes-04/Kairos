export function getSeenWorkersKey(recruiterId) {
  return `kairos_seen_recruited_workers_${recruiterId}`;
}

export function loadSeenWorkerIds(recruiterId) {
  if (!recruiterId || typeof globalThis.localStorage === 'undefined') return [];
  try {
    const raw = globalThis.localStorage.getItem(getSeenWorkersKey(recruiterId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
  } catch {
    return [];
  }
}

export function saveSeenWorkerIds(recruiterId, ids) {
  if (!recruiterId || typeof globalThis.localStorage === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids.map(Number).filter(Number.isFinite)));
    globalThis.localStorage.setItem(getSeenWorkersKey(recruiterId), JSON.stringify(unique));
  } catch {}
}

export function markWorkersAsSeen(recruiterId, workers, prevIds = []) {
  const nextSet = new Set(prevIds.map(Number).filter(Number.isFinite));
  let changed = false;

  workers.forEach((worker) => {
    const id = Number(worker?.application_id);
    if (Number.isFinite(id) && !nextSet.has(id)) {
      nextSet.add(id);
      changed = true;
    }
  });

  if (!changed) return prevIds;
  const nextIds = Array.from(nextSet);
  saveSeenWorkerIds(recruiterId, nextIds);
  return nextIds;
}

export function countUnseenWorkers(workers, seenIds, isViewingWorkers = false) {
  if (isViewingWorkers || !Array.isArray(workers) || workers.length === 0) {
    return 0;
  }
  const seenSet = new Set((seenIds || []).map(Number).filter(Number.isFinite));
  return workers.filter((worker) => !seenSet.has(Number(worker?.application_id))).length;
}
