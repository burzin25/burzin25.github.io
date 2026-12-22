// Real values copied from the ME453 notebook outputs (training logs and per-tile predictions).
// Nothing here is computed in the browser: the page replays what the notebook produced.

export const classes = [
  { id: 'good', label: 'Good', count: 625, note: 'Clean, round structure.', n: 6 },
  { id: 'minor_damaged', label: 'Partially damaged', count: 150, note: 'Deformed or with debris, still recognisable.', n: 6 },
  { id: 'damaged', label: 'Severely damaged', count: 375, note: 'Collapsed or burnt structure.', n: 6 },
  { id: 'uncured', label: 'Uncured', count: 24, note: 'Nothing polymerised. Only substrate.', n: 3 },
] as const;

export type ClassId = (typeof classes)[number]['id'];

// Accuracy per epoch, in percent, from the notebook's training logs.
export const runs = {
  baseline: {
    name: 'Baseline CNN',
    epochs: 10,
    train: [64.9, 83.7, 86.8, 88.8, 93.2, 93.4, 96.4, 95.2, 97.0, 98.7],
    val: [88.0, 91.0, 94.0, 92.7, 93.6, 90.2, 91.5, 92.7, 94.0, 93.6],
  },
  augmented: {
    name: 'Augmentation + dropout',
    epochs: 20,
    train: [64.8, 78.0, 81.3, 80.4, 82.0, 82.9, 84.8, 85.2, 85.2, 84.4, 87.6, 88.4, 88.3, 87.4, 86.4, 87.3, 87.4, 88.7, 88.5, 88.8],
    val: [83.3, 85.0, 88.0, 83.8, 85.5, 87.2, 85.9, 89.3, 90.6, 88.5, 87.2, 90.6, 88.5, 91.5, 90.2, 92.3, 92.3, 85.5, 89.3, 87.2],
  },
} as const;

// Per-tile labels from the augmented model on each of the 15 test plates.
// 25 letters per plate, row by row: g good, m partially damaged, d severely damaged, u uncured.
export const plates: Record<string, string> = {
  "1": "gggmmgggggggmmggggggggggg",
  "10": "ddggmdggggggggggdgggdgggg",
  "11": "dgggggggggggggggggggdgggg",
  "12": "dgggmggggmgggggdggggggggg",
  "13": "mdddmddmmmdgggmmggggdgggg",
  "14": "dgggmgggggmgggggggggdgggg",
  "15": "ddggggggggdmggggggggmmggm",
  "2": "ggggggggggggggmgggggggggg",
  "3": "ggggggggggggggggggggggggg",
  "4": "gggggggggmggggggggggggggg",
  "5": "dgggggggggggggggggggggggg",
  "6": "gggggggggggdggggggggdgggg",
  "7": "ggggggmggdgggggggggggdggg",
  "8": "gggggggggdgggggggggggmggg",
  "9": "mmmdmmmmmmmmmmmdmmmddddmd"
};
