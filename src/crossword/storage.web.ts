const key = 'peretyn-progress-v1';

export async function loadProgress() {
  return window.localStorage.getItem(key);
}

export function saveProgress(value: string) {
  window.localStorage.setItem(key, value);
}

const profileKey = 'peretyn-profile-v1';

export async function loadPlayerProfile() {
  return window.localStorage.getItem(profileKey);
}

export function savePlayerProfile(value: string) {
  window.localStorage.setItem(profileKey, value);
}
