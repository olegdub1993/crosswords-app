export const storageNames = {
  progress: 'progress-v1',
  profile: 'profile-v1',
  anagram: (id: string) => `anagram-v1-${id}`,
  anagramWord: (levelId: string, wordId: string) => `anagram-grid-v1-${levelId}-${wordId}`,
};

export const storageKey = (name: string) => `krosvordyk-${name}`;
