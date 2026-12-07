// @vitest-environment node
import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  COOKIE_NAME,
  areCookiesAvailable,
  clearStoredUser,
  deleteCookie,
  getCookie,
  loadStoredUser,
  saveStoredUser,
  setCookie,
} from '../src/utils/authCookie.js';

function createCookieJar() {
  const jar = new Map();
  const writes = [];

  return {
    writes,
    jar,
    document: {
      get cookie() {
        return Array.from(jar.entries())
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');
      },
      set cookie(raw) {
        writes.push(raw);
        const [pair, ...attrs] = raw.split(';').map((s) => s.trim());
        const eqIdx = pair.indexOf('=');
        if (eqIdx === -1) return;
        const name = pair.slice(0, eqIdx);
        const value = pair.slice(eqIdx + 1);

        const maxAgeAttr = attrs.find((a) => a.toLowerCase().startsWith('max-age='));
        const expiresAttr = attrs.find((a) => a.toLowerCase().startsWith('expires='));
        const maxAge = maxAgeAttr ? Number(maxAgeAttr.split('=')[1]) : null;
        const expiresMs = expiresAttr ? Date.parse(expiresAttr.slice('expires='.length)) : null;

        if ((maxAge !== null && maxAge <= 0) || (expiresMs !== null && expiresMs <= Date.now())) {
          jar.delete(name);
        } else {
          jar.set(name, value);
        }
      },
    },
  };
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

function withMockBrowser({ cookieEnabled = true, rejectCookieWrites = false } = {}, fn) {
  const prevDocument = globalThis.document;
  const prevLocalStorage = globalThis.localStorage;
  const prevNavigator = globalThis.navigator;

  const { document: mockDoc, jar, writes } = createCookieJar();
  const wrappedDoc = rejectCookieWrites
    ? {
        get cookie() {
          return '';
        },
        set cookie(_raw) {},
      }
    : mockDoc;

  const storage = createMemoryStorage();

  globalThis.document = wrappedDoc;
  globalThis.localStorage = storage;
  Object.defineProperty(globalThis, 'navigator', {
    value: { cookieEnabled },
    configurable: true,
  });

  try {
    return fn({ jar, writes, storage, document: wrappedDoc });
  } finally {
    if (prevDocument === undefined) delete globalThis.document;
    else globalThis.document = prevDocument;

    if (prevLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevLocalStorage;

    if (prevNavigator === undefined) delete globalThis.navigator;
    else {
      Object.defineProperty(globalThis, 'navigator', {
        value: prevNavigator,
        configurable: true,
      });
    }
  }
}

test('setCookie sets expires and max-age and getCookie preserves "=" and tight semicolons', () => {
  withMockBrowser({}, ({ document, writes }) => {
    const ok = setCookie(COOKIE_NAME, 'token=abc==&x=1', 7);
    assert.equal(ok, true);
    assert.match(writes[0], /max-age=604800/);
    assert.match(writes[0], /expires=/);
    assert.match(writes[0], /SameSite=Lax/);

    // Simulate tight `;` without space and other cookies ahead
    const tightDoc = {
      get cookie() {
        return `other=1;${COOKIE_NAME}=${encodeURIComponent('a=b=c')};tail=2`;
      },
    };
    globalThis.document = tightDoc;
    assert.equal(getCookie(COOKIE_NAME), 'a=b=c');
    globalThis.document = document;
  });
});

test('deleting cookie logs user out without resurrecting stale localStorage', () => {
  withMockBrowser({}, ({ jar, storage }) => {
    const account = { email: 'maya@example.com', role: 'Recruiter', name: 'Maya' };
    storage.setItem(COOKIE_NAME, JSON.stringify({ email: 'old@example.com', role: 'Student' }));

    const target = saveStoredUser(account);
    assert.equal(target, 'cookie');
    assert.equal(storage.getItem(COOKIE_NAME), null);
    assert.deepEqual(loadStoredUser(), account);

    // Simulate user deleting cookie in DevTools or cookie expiring
    jar.delete(COOKIE_NAME);
    assert.equal(loadStoredUser(), null);
  });
});

test('corrupted cookie value is cleared and returns null', () => {
  withMockBrowser({}, ({ jar }) => {
    jar.set(COOKIE_NAME, encodeURIComponent('{bad-json'));
    assert.equal(loadStoredUser(), null);
    assert.equal(jar.has(COOKIE_NAME), false);
  });
});

test('falls back to localStorage only when cookies are unavailable', () => {
  withMockBrowser({ cookieEnabled: false, rejectCookieWrites: true }, ({ storage }) => {
    assert.equal(areCookiesAvailable(), false);
    const account = { email: 'student@example.com', role: 'Student', name: 'Student' };
    assert.equal(saveStoredUser(account), 'localStorage');
    assert.deepEqual(loadStoredUser(), account);

    clearStoredUser();
    assert.equal(storage.getItem(COOKIE_NAME), null);
    assert.equal(loadStoredUser(), null);
  });
});

test('deleteCookie writes expired GMT timestamp and max-age=0', () => {
  withMockBrowser({}, ({ jar, writes }) => {
    setCookie(COOKIE_NAME, '{"name":"Aarav"}');
    assert.equal(jar.has(COOKIE_NAME), true);

    deleteCookie(COOKIE_NAME);
    const lastWrite = writes.at(-1);
    assert.match(lastWrite, /expires=Thu, 01 Jan 1970 00:00:00 GMT/);
    assert.match(lastWrite, /max-age=0/);
    assert.equal(jar.has(COOKIE_NAME), false);
  });
});
