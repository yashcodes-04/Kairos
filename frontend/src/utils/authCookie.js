export const COOKIE_NAME = 'kairos_user';
export const COOKIE_DAYS = 7;

const TEST_COOKIE_NAME = '__kairos_cookie_test__';

function getDocument() {
  return typeof globalThis.document !== 'undefined' ? globalThis.document : null;
}

function getLocalStorage() {
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

export function getCookie(name) {
  const doc = getDocument();
  if (!doc) return null;

  try {
    const cookieString = doc.cookie || '';
    const prefix = `${name}=`;
    const match = cookieString
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix));

    if (!match) return null;
    return decodeURIComponent(match.slice(prefix.length));
  } catch (err) {
    console.error('Error reading cookie:', err);
    return null;
  }
}

export function setCookie(name, value, days = COOKIE_DAYS) {
  const doc = getDocument();
  if (!doc) return false;

  try {
    const maxAge = Math.max(0, Math.floor(days * 86400));
    const expires = new Date(Date.now() + days * 86400000).toUTCString();
    doc.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; max-age=${maxAge}; path=/; SameSite=Lax`;
    return getCookie(name) !== null;
  } catch (err) {
    console.error('Error setting cookie:', err);
    return false;
  }
}

export function deleteCookie(name) {
  const doc = getDocument();
  if (!doc) return;

  try {
    doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/; SameSite=Lax`;
  } catch (err) {
    console.error('Error deleting cookie:', err);
  }
}

export function areCookiesAvailable() {
  const doc = getDocument();
  if (!doc) return false;
  if (typeof globalThis.navigator !== 'undefined' && globalThis.navigator.cookieEnabled === false) {
    return false;
  }
  if (getCookie(COOKIE_NAME) !== null) {
    return true;
  }

  try {
    doc.cookie = `${TEST_COOKIE_NAME}=1; path=/; SameSite=Lax`;
    const works = getCookie(TEST_COOKIE_NAME) === '1';
    deleteCookie(TEST_COOKIE_NAME);
    return works;
  } catch {
    return false;
  }
}

export function loadStoredUser() {
  if (areCookiesAvailable()) {
    const cookieData = getCookie(COOKIE_NAME);
    if (!cookieData) return null;

    try {
      return JSON.parse(cookieData);
    } catch (err) {
      console.error('Error parsing user cookie:', err);
      deleteCookie(COOKIE_NAME);
      return null;
    }
  }

  const storage = getLocalStorage();
  if (!storage) return null;

  try {
    const localData = storage.getItem(COOKIE_NAME);
    return localData ? JSON.parse(localData) : null;
  } catch (err) {
    console.error('Error reading user from localStorage:', err);
    try {
      storage.removeItem(COOKIE_NAME);
    } catch {}
    return null;
  }
}

export function saveStoredUser(userData) {
  const serialized = JSON.stringify(userData);
  const storage = getLocalStorage();

  if (setCookie(COOKIE_NAME, serialized, COOKIE_DAYS)) {
    try {
      storage?.removeItem(COOKIE_NAME);
    } catch {}
    return 'cookie';
  }

  if (storage) {
    try {
      storage.setItem(COOKIE_NAME, serialized);
      return 'localStorage';
    } catch (err) {
      console.error('Error saving user to localStorage:', err);
    }
  }

  return null;
}

export function clearStoredUser() {
  deleteCookie(COOKIE_NAME);
  const storage = getLocalStorage();
  try {
    storage?.removeItem(COOKIE_NAME);
  } catch {}
}
