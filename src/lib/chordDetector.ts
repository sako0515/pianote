const MIN_FREQ = 80;
const MAX_FREQ = 2000;
const MIN_DB = -65;
const MIN_TOTAL_AMPLITUDE = 0.001;

export const NOTE_NAMES = [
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

export type DetectedChord = { name: string; notes: number[] };

export const detectChord = (
  frequencyData: Float32Array,
  sampleRate: number,
  fftSize: number,
): DetectedChord | null => {
  const chroma = computeChroma(frequencyData, sampleRate, fftSize);
  const total = chroma.reduce((sum, value) => sum + value, 0);
  if (total < MIN_TOTAL_AMPLITUDE) return null;

  let best: { chord: DetectedChord; score: number } | null = null;
  for (let root = 0; root < 12; root++) {
    for (const { suffix, intervals } of CHORD_TEMPLATES) {
      const score = scoreTemplate(chroma, root, intervals);
      if (!best || score > best.score) {
        best = {
          chord: {
            name: NOTE_NAMES[root] + suffix,
            notes: intervals.map((interval) => (root + interval) % 12),
          },
          score,
        };
      }
    }
  }
  return best?.chord ?? null;
};

const DEFAULT_REQUIRED_FRAMES = 5;

export class ChordStabilizer {
  private readonly requiredFrames: number;
  private candidate: DetectedChord | null = null;
  private count = 0;
  private stable: DetectedChord | null = null;

  constructor(requiredFrames = DEFAULT_REQUIRED_FRAMES) {
    this.requiredFrames = requiredFrames;
  }

  get current(): DetectedChord | null {
    return this.stable;
  }

  push(chord: DetectedChord | null): boolean {
    if (chord?.name === this.candidate?.name) {
      this.count++;
    } else {
      this.candidate = chord;
      this.count = 1;
    }

    if (this.count < this.requiredFrames) return false;
    if (this.candidate?.name === this.stable?.name) return false;

    this.stable = this.candidate;
    return true;
  }

  reset(): void {
    this.candidate = null;
    this.count = 0;
    this.stable = null;
  }
}

const MEMO_PREFIX = "よく弾いたコード: ";
const MEMO_MAX_CHORDS = 4;
const MEMO_MAX_LENGTH = 50;

export const buildChordMemo = (counts: Record<string, number>): string => {
  const names = Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, MEMO_MAX_CHORDS)
    .map(([name]) => name);

  while (names.length > 0) {
    const memo = MEMO_PREFIX + names.join(", ");
    if (memo.length <= MEMO_MAX_LENGTH) return memo;
    names.pop();
  }
  return "";
};
