import { File, Paths } from 'expo-file-system';

import { storageKey, storageNames } from './storage-keys';

function documentFiles(key: string) {
  return {
    file: new File(Paths.document, key + '.json'),
    pending: new File(Paths.document, key + '.pending'),
  };
}

async function loadDocument(name: string) {
  const { file, pending } = documentFiles(storageKey(name));
  if (file.exists) return file.text();
  return pending.exists ? pending.text() : null;
}

function saveDocument(name: string, value: string) {
  const { file, pending } = documentFiles(storageKey(name));
  pending.create({ overwrite: true });
  pending.writeSync(value);
  pending.moveSync(file, { overwrite: true });
}

export const loadProgress = () => loadDocument(storageNames.progress);
export const saveProgress = (value: string) => saveDocument(storageNames.progress, value);
export const loadPlayerProfile = () => loadDocument(storageNames.profile);
export const savePlayerProfile = (value: string) => saveDocument(storageNames.profile, value);

export async function loadLegacyAnagramCompletion(id: string) {
  return await loadDocument(storageNames.anagram(id)) === JSON.stringify(id);
}

export async function loadAnagramWordCompletion(levelId: string, wordId: string) {
  return await loadDocument(storageNames.anagramWord(levelId, wordId)) === JSON.stringify(wordId);
}
