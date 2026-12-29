import { storageKey, storageNames } from './storage-keys';

function readValue(name: string) {
  return window.localStorage.getItem(storageKey(name));
}

function saveValue(name: string, value: string) {
  window.localStorage.setItem(storageKey(name), value);
}

export async function loadProgress() {
  return readValue(storageNames.progress);
}

export function saveProgress(value: string) {
  saveValue(storageNames.progress, value);
}

export async function loadPlayerProfile() {
  return readValue(storageNames.profile);
}

export function savePlayerProfile(value: string) {
  saveValue(storageNames.profile, value);
}

export async function loadLegacyAnagramCompletion(id: string) {
  return readValue(storageNames.anagram(id)) === id;
}

export async function loadAnagramWordCompletion(levelId: string, wordId: string) {
  return readValue(storageNames.anagramWord(levelId, wordId)) === wordId;
}
