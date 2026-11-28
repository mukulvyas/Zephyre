import { UserProfile } from '../types';
import {
  loadActiveUserProfile,
  saveActiveUserProfile,
  getActiveUsername,
  loadUserChecklist,
  saveUserChecklist,
} from './auth';

const STORAGE_KEY_PROFILE = 'zephyre_user_profile_v1';
const STORAGE_KEY_STREAK = 'zephyre_streak_v1';

export const SEEDED_DEMO_PROFILE: UserProfile = {
  user_name: 'User',
  language: 'en',
  location: {
    name: 'Greater Kailash II, New Delhi',
    state: 'Delhi',
    latitude: 28.5355,
    longitude: 77.241,
  },
  members: [
    {
      id: 'm1',
      name: 'User',
      age: 30,
      relationship: 'Self',
      has_asthma_or_respiratory: false,
      commute_mode: 'metro',
      default_activity: 'moderate',
    },
  ],
  household: {
    has_air_purifier: true,
    purifier_count: 1,
    cooking_fuel: 'lpg',
    has_exhaust_chimney: true,
    window_sealing_quality: 'average',
  },
  isOnboarded: false,
};

export function cleanLocationName(
  rawName: string,
  rawState?: string,
  lat?: number,
  lon?: number
): { locality: string; state: string; latitude?: number; longitude?: number } {
  let name = (rawName || '').trim();
  let state = (rawState || '').trim();
  let latitude = lat;
  let longitude = lon;

  // If coordinates or text match Electronic City (12.81 - 12.89 N, 77.62 - 77.72 E) or Bangalore text
  if (
    (typeof lat === 'number' && typeof lon === 'number' && lat >= 12.81 && lat <= 12.89 && lon >= 77.62 && lon <= 77.72) ||
    /Bangalore Metropolitan|Anekal|Maragondanahalli|Electronic City/i.test(name)
  ) {
    // If coordinates were left at Delhi default (~28.5), re-center to Electronic City Bengaluru
    if (typeof lat === 'number' && Math.abs(lat - 28.5355) < 0.1) {
      latitude = 12.8452;
      longitude = 77.6602;
    }
    return { locality: 'Electronic City, Bengaluru', state: 'Karnataka', latitude, longitude };
  }

  // Clean authority and bureaucratic organizational text
  name = name
    .replace(/Bangalore Metropolitan Region Development Authority/gi, 'Electronic City, Bengaluru')
    .replace(/Metropolitan Region Development Authority/gi, '')
    .replace(/Development Authority/gi, '')
    .replace(/Municipal Corporation/gi, '')
    .replace(/Town Planning Board/gi, '')
    .trim();

  name = name.replace(/[•\s,]+$/g, '').replace(/^[,•\s]+/g, '').trim();

  if (!name) name = 'Bengaluru';

  // Fix Delhi-default coordinates if city is Bengaluru, Mumbai, Pune, etc.
  const isDelhiCoords = typeof lat === 'number' && Math.abs(lat - 28.5355) < 0.1;
  if (isDelhiCoords) {
    if (/bengaluru|bangalore/i.test(name)) {
      latitude = 12.9716;
      longitude = 77.5946;
      state = 'Karnataka';
    } else if (/mumbai|bandra/i.test(name)) {
      latitude = 19.076;
      longitude = 72.8777;
      state = 'Maharashtra';
    } else if (/pune/i.test(name)) {
      latitude = 18.5204;
      longitude = 73.8567;
      state = 'Maharashtra';
    } else if (/hyderabad/i.test(name)) {
      latitude = 17.385;
      longitude = 78.4867;
      state = 'Telangana';
    } else if (/chennai/i.test(name)) {
      latitude = 13.0827;
      longitude = 80.2707;
      state = 'Tamil Nadu';
    } else if (/kolkata/i.test(name)) {
      latitude = 22.5726;
      longitude = 88.3639;
      state = 'West Bengal';
    } else if (/mysur|mysore/i.test(name)) {
      latitude = 12.2958;
      longitude = 76.6394;
      state = 'Karnataka';
    }
  }

  if (!state || state.toLowerCase() === 'india') {
    if (/bengaluru|bangalore|mysur/i.test(name)) state = 'Karnataka';
    else if (/delhi/i.test(name)) state = 'Delhi';
    else if (/mumbai|pune/i.test(name)) state = 'Maharashtra';
    else if (/kolkata/i.test(name)) state = 'West Bengal';
    else if (/hyderabad/i.test(name)) state = 'Telangana';
    else if (/chennai/i.test(name)) state = 'Tamil Nadu';
    else state = 'Karnataka';
  }

  return { locality: name, state, latitude, longitude };
}

export function loadUserProfile(): UserProfile {
  // 1. Try active logged-in user profile from auth database
  const activeProfile = loadActiveUserProfile();
  if (activeProfile) {
    if (activeProfile.location) {
      const cleaned = cleanLocationName(
        activeProfile.location.name,
        activeProfile.location.state,
        activeProfile.location.latitude,
        activeProfile.location.longitude
      );
      activeProfile.location.name = cleaned.locality;
      activeProfile.location.state = cleaned.state;
      if (typeof cleaned.latitude === 'number') activeProfile.location.latitude = cleaned.latitude;
      if (typeof cleaned.longitude === 'number') activeProfile.location.longitude = cleaned.longitude;
      saveActiveUserProfile(activeProfile);
    }
    return activeProfile;
  }

  // 2. Fallback to local profile storage
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.location && Array.isArray(parsed.members)) {
        const cleaned = cleanLocationName(
          parsed.location.name,
          parsed.location.state,
          parsed.location.latitude,
          parsed.location.longitude
        );
        parsed.location.name = cleaned.locality;
        parsed.location.state = cleaned.state;
        if (typeof cleaned.latitude === 'number') parsed.location.latitude = cleaned.latitude;
        if (typeof cleaned.longitude === 'number') parsed.location.longitude = cleaned.longitude;
        localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch {
    // ignore
  }

  return SEEDED_DEMO_PROFILE;
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    // Save to active user account if logged in
    saveActiveUserProfile(profile);
    // Also save to generic key for legacy fallbacks
    localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save profile to localStorage:', e);
  }
}

export function deleteUserProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_PROFILE);
    localStorage.removeItem(STORAGE_KEY_STREAK);
  } catch (e) {
    console.error('Failed to clear local data:', e);
  }
}

export function getTodayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

const STORAGE_KEY_CHECKLIST_PREFIX = 'zephyre_checklist_';

export function loadTodayChecklist(dateStr = getTodayDateString()): Record<string, boolean> {
  const username = getActiveUsername();
  if (username) {
    const userList = loadUserChecklist(username, dateStr);
    if (Object.keys(userList).length > 0) return userList;
  }
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_CHECKLIST_PREFIX}${dateStr}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveTodayChecklist(
  checkedMap: Record<string, boolean>,
  dateStr = getTodayDateString()
): void {
  const username = getActiveUsername();
  if (username) {
    saveUserChecklist(checkedMap, username, dateStr);
  }
  try {
    localStorage.setItem(`${STORAGE_KEY_CHECKLIST_PREFIX}${dateStr}`, JSON.stringify(checkedMap));
  } catch (e) {
    console.error('Failed to save checklist:', e);
  }
}

export function loadStreak(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STREAK);
    return raw ? parseInt(raw, 10) : 5;
  } catch {
    return 5;
  }
}
