const GITHUB_API_BASE = 'https://api.github.com';
const UNGH_API_BASE = 'https://ungh.cc';
const CACHE_TTL_MS = 5 * 60 * 1000;
const githubCache = new Map();

/**
 * Normalizes a raw handle or GitHub profile URL into a plain username.
 */
export function normalizeGithubUsername(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';
  const withoutProtocol = trimmed
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^@+/, '');
  return withoutProtocol.split('/')[0].trim();
}

async function fetchFromUnghFallback(encoded, signal) {
  const [userRes, reposRes] = await Promise.all([
    fetch(`${UNGH_API_BASE}/users/${encoded}`, { signal }),
    fetch(`${UNGH_API_BASE}/users/${encoded}/repos`, { signal }),
  ]);

  if (userRes.status === 404) {
    throw new Error('GitHub user not found. Check the username and try again.');
  }
  if (!userRes.ok) {
    throw new Error('GitHub API rate limit reached. Please wait a moment and retry.');
  }

  const userPayload = await userRes.json();
  const user = userPayload?.user;
  if (!user?.username) {
    throw new Error('GitHub user not found. Check the username and try again.');
  }

  const reposPayload = reposRes.ok ? await reposRes.json() : { repos: [] };
  const rawRepos = Array.isArray(reposPayload?.repos) ? reposPayload.repos : [];

  return {
    profile: {
      login: user.username,
      name: user.name || user.username,
      bio: '',
      avatarUrl: user.avatar || '',
      publicRepos: rawRepos.length,
      followers: 0,
      htmlUrl: `https://github.com/${encodeURIComponent(user.username)}`,
    },
    repos: rawRepos.slice(0, 6).map((repo) => ({
      id: repo.id,
      name: repo.name || 'Untitled repository',
      description: repo.description || 'Repository imported from GitHub.',
      language: repo.language || 'Code',
      stars: Number(repo.stars) || 0,
      htmlUrl: `https://github.com/${encodeURIComponent(user.username)}/${encodeURIComponent(repo.name)}`,
      homepage: '',
    })),
  };
}

/**
 * Fetches a public GitHub profile and its latest repositories using native fetch().
 */
export async function fetchGithubProfile(rawUsername, { signal } = {}) {
  const username = normalizeGithubUsername(rawUsername);
  if (!username) {
    throw new Error('Enter a GitHub username first.');
  }

  const cacheKey = username.toLowerCase();
  const cached = githubCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const headers = { Accept: 'application/json' };
  const encoded = encodeURIComponent(username);

  let userRes;
  try {
    userRes = await fetch(`${GITHUB_API_BASE}/users/${encoded}`, { headers, signal });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new Error('Could not reach GitHub. Check your connection and try again.');
  }

  if (userRes.status === 404) {
    throw new Error('GitHub user not found. Check the username and try again.');
  }

  if (userRes.status === 403 || userRes.status === 429) {
    const fallbackData = await fetchFromUnghFallback(encoded, signal);
    githubCache.set(cacheKey, { ts: Date.now(), data: fallbackData });
    return fallbackData;
  }

  if (!userRes.ok) {
    throw new Error(`Could not load GitHub profile (${userRes.status}).`);
  }

  const userJson = await userRes.json();
  let reposJson = [];
  try {
    const reposRes = await fetch(`${GITHUB_API_BASE}/users/${encoded}/repos?sort=updated&per_page=6`, { headers, signal });
    if (reposRes.ok) {
      reposJson = await reposRes.json();
    }
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
  }

  const data = {
    profile: {
      login: userJson.login || username,
      name: userJson.name || userJson.login || username,
      bio: userJson.bio || '',
      avatarUrl: userJson.avatar_url || '',
      publicRepos: Number(userJson.public_repos) || 0,
      followers: Number(userJson.followers) || 0,
      htmlUrl: userJson.html_url || `https://github.com/${encoded}`,
    },
    repos: Array.isArray(reposJson)
      ? reposJson
          .filter((repo) => !repo.fork)
          .slice(0, 6)
          .map((repo) => ({
            id: repo.id,
            name: repo.name || 'Untitled repository',
            description: repo.description || 'Repository imported from GitHub.',
            language: repo.language || 'Code',
            stars: Number(repo.stargazers_count) || 0,
            htmlUrl: repo.html_url || '',
            homepage: repo.homepage || '',
          }))
      : [],
  };

  githubCache.set(cacheKey, { ts: Date.now(), data });
  return data;
}

export function clearGithubProfileCache() {
  githubCache.clear();
}
