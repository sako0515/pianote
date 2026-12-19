const MIN_FREQ = 80;
const MAX_FREQ = 2000;
const MIN_DB = -65;
const MIN_TOTAL_AMPLITUDE = 0.001;

const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

const CHORD_TEMPLATES: { suffix: string; intervals: number[] }[] = [
  { suffix: "", intervals: [0, 4, 7] },
  { suffix: "m", intervals: [0, 3, 7] },
  { suffix: "7", intervals: [0, 4, 7, 10] },
  { suffix: "maj7", intervals: [0, 4, 7, 11] },
];

const frequencyToPitchClass = (freq: number): number => {
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  return ((midi % 12) + 12) % 12;
};

export const computeChroma = (
  frequencyData: Float32Array,
  sampleRate: number,
  fftSize: number,
): number[] => {
  const chroma = new Array<number>(12).fill(0);
  const binHz = sampleRate / fftSize;
  const first = Math.max(1, Math.ceil(MIN_FREQ / binHz));
  const last = Math.min(frequencyData.length - 1, Math.floor(MAX_FREQ / binHz));

  for (let i = first; i <= last; i++) {
    const db = frequencyData[i];
    if (!(db >= MIN_DB)) continue;
    chroma[frequencyToPitchClass(i * binHz)] += 10 ** (db / 20);
  }

  return chroma;
};

const scoreTemplate = (
  chroma: number[],
  root: number,
  intervals: number[],
): number => {
  const norm = Math.hypot(...chroma);
  const inChord = intervals.reduce(
    (total, interval) => total + chroma[(root + interval) % 12],
    0,
  );
  return inChord / (norm * Math.sqrt(intervals.length));
};

export const detectChord = (
  frequencyData: Float32Array,
  sampleRate: number,
  fftSize: number,
): string | null => {
  const chroma = computeChroma(frequencyData, sampleRate, fftSize);
  const total = chroma.reduce((sum, value) => sum + value, 0);
  if (total < MIN_TOTAL_AMPLITUDE) return null;

  let best: { name: string; score: number } | null = null;
  for (let root = 0; root < 12; root++) {
    for (const { suffix, intervals } of CHORD_TEMPLATES) {
      const score = scoreTemplate(chroma, root, intervals);
      if (!best || score > best.score) {
        best = { name: NOTE_NAMES[root] + suffix, score };
      }
    }
  }
  return best?.name ?? null;
};
