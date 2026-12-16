export const vowelGrids = [
  {
    id: 'vowels-garden', title: 'Сад', color: 'mint', rows: 6, cols: 7,
    entries: [
      { answer: 'КВІТКА', row: 0, col: 0, direction: 'across' },
      { answer: 'КУЩ', row: 0, col: 0, direction: 'down' },
      { answer: 'ТРАВА', row: 0, col: 3, direction: 'down' },
      { answer: 'АЙСТРА', row: 0, col: 5, direction: 'down' },
      { answer: 'МАК', row: 5, col: 4, direction: 'across' },
    ],
  },
  {
    id: 'vowels-kitchen', title: 'Кухня', color: 'yellow', rows: 6, cols: 7,
    entries: [
      { answer: 'ТАРІЛКА', row: 1, col: 0, direction: 'across' },
      { answer: 'ЛОЖКА', row: 1, col: 4, direction: 'down' },
      { answer: 'МИСКА', row: 4, col: 1, direction: 'across' },
      { answer: 'КАША', row: 0, col: 6, direction: 'down' },
      { answer: 'ЧАЙ', row: 0, col: 1, direction: 'down' },
    ],
  },
  {
    id: 'vowels-weather', title: 'Погода', color: 'sky', rows: 6, cols: 6,
    entries: [
      { answer: 'ХМАРА', row: 1, col: 0, direction: 'across' },
      { answer: 'ГРАД', row: 0, col: 3, direction: 'down' },
      { answer: 'ДОЩ', row: 3, col: 3, direction: 'across' },
      { answer: 'МОРОЗ', row: 1, col: 1, direction: 'down' },
      { answer: 'ЗЛИВА', row: 5, col: 1, direction: 'across' },
    ],
  },
] as const;
