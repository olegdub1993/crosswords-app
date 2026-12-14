import { File, Paths } from 'expo-file-system';

const progressFile = () => new File(Paths.document, 'peretyn-progress-v1.json');
const pendingFile = () => new File(Paths.document, 'peretyn-progress-v1.pending');

export async function loadProgress() {
  const file = progressFile();
  if (file.exists) return file.text();
  const pending = pendingFile();
  return pending.exists ? pending.text() : null;
}

export function saveProgress(value: string) {
  const pending = pendingFile();
  pending.create({ overwrite: true });
  pending.writeSync(value);
  pending.moveSync(progressFile(), { overwrite: true });
}
