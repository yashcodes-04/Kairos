import { afterEach, expect, test, vi } from 'vitest';
import { clearGithubProfileCache, fetchGithubProfile, normalizeGithubUsername } from '../src/services/githubApi.js';

afterEach(() => {
  clearGithubProfileCache();
  vi.restoreAllMocks();
});

test('normalizeGithubUsername strips @ and github.com URL prefixes', () => {
  expect(normalizeGithubUsername('@octocat')).toBe('octocat');
  expect(normalizeGithubUsername('https://github.com/octocat/repos')).toBe('octocat');
  expect(normalizeGithubUsername('  torvalds  ')).toBe('torvalds');
  expect(normalizeGithubUsername('')).toBe('');
});

test('fetchGithubProfile returns normalized profile and non-fork repos on 200', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        login: 'octocat',
        name: 'The Octocat',
        bio: 'GitHub mascot',
        avatar_url: 'https://avatars.githubusercontent.com/u/583231',
        public_repos: 8,
        followers: 1200,
        html_url: 'https://github.com/octocat',
      }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ([
        {
          id: 1,
          name: 'Hello-World',
          description: 'My first repo',
          language: 'JavaScript',
          stargazers_count: 42,
          html_url: 'https://github.com/octocat/Hello-World',
          homepage: 'https://example.com',
          fork: false,
        },
        {
          id: 2,
          name: 'Forked-Repo',
          fork: true,
        },
      ]),
    });
  vi.stubGlobal('fetch', fetchMock);

  const result = await fetchGithubProfile('@octocat');
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(result.profile).toMatchObject({
    login: 'octocat',
    name: 'The Octocat',
    publicRepos: 8,
    followers: 1200,
  });
  expect(result.repos).toHaveLength(1);
  expect(result.repos[0]).toMatchObject({
    name: 'Hello-World',
    language: 'JavaScript',
    stars: 42,
  });
});

test('fetchGithubProfile throws clear error on 404 and falls back or errors on 403', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
  await expect(fetchGithubProfile('missing-user')).rejects.toThrow(/not found/i);

  clearGithubProfileCache();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }));
  await expect(fetchGithubProfile('octocat')).rejects.toThrow(/rate limit/i);
});
