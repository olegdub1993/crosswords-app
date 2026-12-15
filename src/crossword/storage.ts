import { File, Paths } from 'expo-file-system';

function documentFiles(name: string) {
  return {
    file: new File(Paths.document, name + '.json'),
    pending: new File(Paths.document, name + '.pending'),
  };
}

async function loadDocument(name: string) {
  const { file, pending } = documentFiles(name);
  if (file.exists) return file.text();
  return pending.exists ? pending.text() : null;
}

function saveDocument(name: string, value: string) {
  const { file, pending } = documentFiles(name);
  pending.create({ overwrite: true });
  pending.writeSync(value);
  pending.moveSync(file, { overwrite: true });
}

const progressName = 'peretyn-progress-v1';
const profileName = 'peretyn-profile-v1';

export const loadProgress = () => loadDocument(progressName);
export const saveProgress = (value: string) => saveDocument(progressName, value);
export const loadPlayerProfile = () => loadDocument(profileName);
export const savePlayerProfile = (value: string) => saveDocument(profileName, value);

export async function loadLegacyAnagramCompletion(id: string) {
  return await loadDocument(`peretyn-anagram-v1-${id}`) === JSON.stringify(id);
}

function anagramWordKey(levelId: string, wordId: string) {
  return `peretyn-anagram-grid-v1-${levelId}-${wordId}`;
}

export async function loadAnagramWordCompletion(levelId: string, wordId: string) {
  return await loadDocument(anagramWordKey(levelId, wordId)) === JSON.stringify(wordId);
}

export function saveAnagramWordCompletion(levelId: string, wordId: string) {
  saveDocument(anagramWordKey(levelId, wordId), JSON.stringify(wordId));
}
