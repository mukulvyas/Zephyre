import { UserProfile } from '../types';

export interface UserAccount {
  username: string;
  name: string;
  passwordHash: string; // Stored securely in user's browser localStorage
  profile: UserProfile;
  streak: number;
  createdAt: string;
}

const STORAGE_KEY_USERS = 'zephyre_users_v2';
const STORAGE_KEY_ACTIVE_USER = 'zephyre_active_user_v2';
const STORAGE_KEY_CHECKLIST_PREFIX = 'zephyre_checklist_user_';

export function createDefaultProfileForUser(username: string, displayName = ''): UserProfile {
  const name = displayName.trim() || username;
  return {
    user_name: name,
    language: 'en',
    location: {
      name: 'Greater Kailash II, New Delhi',
      state: 'Delhi',
      latitude: 28.5355,
      longitude: 77.241,
    },
    members: [
      {
        id: `m_${Date.now()}`,
        name: name,
        age: 30,
        relationship: 'Self',
        has_asthma_or_respiratory: false,
        commute_mode: 'metro',
        default_activity: 'moderate',
      },
    ],
    household: {
      has_air_purifier: false,
      purifier_count: 0,
      cooking_fuel: 'lpg',
      has_exhaust_chimney: true,
      window_sealing_quality: 'average',
    },
    isOnboarded: false, // New users start at onboarding to configure location/household
  };
}

function loadUsersDb(): Record<string, UserAccount> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function saveUsersDb(db: Record<string, UserAccount>): void {
  try {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(db));
  } catch (e) {
    console.error('Failed to save users database:', e);
  }
}

export function getActiveUsername(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY_ACTIVE_USER);
  } catch {
    return null;
  }
}

export function getActiveUser(): UserAccount | null {
  const username = getActiveUsername();
  if (!username) return null;
  const db = loadUsersDb();
  return db[username] || null;
}

export function registerUser(
  usernameInput: string,
  passwordInput: string,
  displayNameInput: string
): { success: boolean; error?: string; account?: UserAccount } {
  const username = usernameInput.trim().toLowerCase();
  const password = passwordInput.trim();
  const displayName = displayNameInput.trim();

  if (!username || username.length < 3) {
    return { success: false, error: 'Username must be at least 3 characters long.' };
  }
  if (!password || password.length < 4) {
    return { success: false, error: 'Password must be at least 4 characters long.' };
  }

  const db = loadUsersDb();
  if (db[username]) {
    return { success: false, error: 'An account with this username already exists.' };
  }

  const initialProfile = createDefaultProfileForUser(username, displayName);

  const account: UserAccount = {
    username,
    name: displayName || username,
    passwordHash: btoa(password), // Simple obfuscation for client-side individual storage
    profile: initialProfile,
    streak: 1,
    createdAt: new Date().toISOString(),
  };

  db[username] = account;
  saveUsersDb(db);
  localStorage.setItem(STORAGE_KEY_ACTIVE_USER, username);

  return { success: true, account };
}

export function loginUser(
  usernameInput: string,
  passwordInput: string
): { success: boolean; error?: string; account?: UserAccount } {
  const username = usernameInput.trim().toLowerCase();
  const password = passwordInput.trim();

  const db = loadUsersDb();
  const account = db[username];

  if (!account) {
    return { success: false, error: 'Account not found. Please check your username or create an account.' };
  }

  if (account.passwordHash !== btoa(password)) {
    return { success: false, error: 'Incorrect password. Please try again.' };
  }

  localStorage.setItem(STORAGE_KEY_ACTIVE_USER, username);
  return { success: true, account };
}

export function logoutUser(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_ACTIVE_USER);
  } catch (e) {
    console.error('Failed to log out:', e);
  }
}

export function isGuestUser(): boolean {
  return getActiveUsername() === 'guest';
}

export function loginAsGuest(): UserAccount {
  const db = loadUsersDb();
  let account = db['guest'];
  if (!account) {
    const profile = createDefaultProfileForUser('guest', 'Guest');
    profile.isOnboarded = true; // Guest bypasses setup straight to dashboard
    account = {
      username: 'guest',
      name: 'Guest User',
      passwordHash: '',
      profile,
      streak: 1,
      createdAt: new Date().toISOString(),
    };
    db['guest'] = account;
    saveUsersDb(db);
  }
  localStorage.setItem(STORAGE_KEY_ACTIVE_USER, 'guest');
  return account;
}

export function loadActiveUserProfile(): UserProfile | null {
  const user = getActiveUser();
  return user ? user.profile : null;
}

export function saveActiveUserProfile(profile: UserProfile): void {
  const username = getActiveUsername();
  if (!username) return;
  const db = loadUsersDb();
  if (db[username]) {
    db[username].profile = profile;
    saveUsersDb(db);
  }
}

export function getTodayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function loadUserChecklist(
  username = getActiveUsername() || 'guest',
  dateStr = getTodayDateString()
): Record<string, boolean> {
  try {
    const key = `${STORAGE_KEY_CHECKLIST_PREFIX}${username}_${dateStr}`;
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function saveUserChecklist(
  checkedMap: Record<string, boolean>,
  username = getActiveUsername() || 'guest',
  dateStr = getTodayDateString()
): void {
  try {
    const key = `${STORAGE_KEY_CHECKLIST_PREFIX}${username}_${dateStr}`;
    localStorage.setItem(key, JSON.stringify(checkedMap));
  } catch (e) {
    console.error('Failed to save user checklist:', e);
  }
}
