const key = 'peretyn-progress-v1';

export async function loadProgress() {
  return window.localStorage.getItem(key);
}

export function saveProgress(value: string) {
  window.localStorage.setItem(key, value);
}
