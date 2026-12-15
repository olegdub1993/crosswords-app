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

export async function loadLegacyAnagramCompletion(id: string) {
  return window.localStorage.getItem(`peretyn-anagram-v1-${id}`) === id;
}

function anagramWordKey(levelId: string, wordId: string) {
  return `peretyn-anagram-grid-v1-${levelId}-${wordId}`;
}

export async function loadAnagramWordCompletion(levelId: string, wordId: string) {
  return window.localStorage.getItem(anagramWordKey(levelId, wordId)) === wordId;
}

export function saveAnagramWordCompletion(levelId: string, wordId: string) {
  window.localStorage.setItem(anagramWordKey(levelId, wordId), wordId);
}
