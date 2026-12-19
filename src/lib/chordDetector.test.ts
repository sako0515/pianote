import { describe, expect, it } from "vitest";
import { computeChroma, detectChord } from "./chordDetector";

const SAMPLE_RATE = 48000;
const FFT_SIZE = 4096;
const BIN_HZ = SAMPLE_RATE / FFT_SIZE;
const NOISE_DB = -100;

const midiToFreq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type Peak = { freq: number; db: number };

const makeSpectrum = (peaks: Peak[]): Float32Array => {
  const data = new Float32Array(FFT_SIZE / 2).fill(NOISE_DB);
  for (const { freq, db } of peaks) {
    const bin = Math.round(freq / BIN_HZ);
    data[bin] = Math.max(data[bin], db);
    for (const side of [bin - 1, bin + 1]) {
      data[side] = Math.max(data[side], db - 20);
    }
  }
  return data;
};

const chordSpectrum = (midiNotes: number[], db = -20) =>
  makeSpectrum(midiNotes.map((midi) => ({ freq: midiToFreq(midi), db })));

const detect = (data: Float32Array) => detectChord(data, SAMPLE_RATE, FFT_SIZE);

describe("detectChord", () => {
  it("C（ド・ミ・ソ）を判定できる", () => {
    expect(detect(chordSpectrum([60, 64, 67]))).toBe("C");
  });

  it("Am（ラ・ド・ミ）を判定できる", () => {
    expect(detect(chordSpectrum([57, 60, 64]))).toBe("Am");
  });

  it("G7（ソ・シ・レ・ファ）を判定できる", () => {
    expect(detect(chordSpectrum([55, 59, 62, 65]))).toBe("G7");
  });

  it("Fmaj7（ファ・ラ・ド・ミ）を判定できる", () => {
    expect(detect(chordSpectrum([53, 57, 60, 64]))).toBe("Fmaj7");
  });

  it("転回形（ミ・ソ・ド）でもCと判定できる", () => {
    expect(detect(chordSpectrum([64, 67, 72]))).toBe("C");
  });

  it("倍音が混ざっていてもCと判定できる", () => {
    const peaks = [60, 64, 67].flatMap((midi) => {
      const freq = midiToFreq(midi);
      return [
        { freq, db: -20 },
        { freq: freq * 2, db: -32 },
        { freq: freq * 3, db: -40 },
      ];
    });
    expect(detect(makeSpectrum(peaks))).toBe("C");
  });

  it("12音 x 4種類の48パターンをすべて判定できる", () => {
    const names = [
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
    const templates = [
      { suffix: "", intervals: [0, 4, 7] },
      { suffix: "m", intervals: [0, 3, 7] },
      { suffix: "7", intervals: [0, 4, 7, 10] },
      { suffix: "maj7", intervals: [0, 4, 7, 11] },
    ];
    for (let root = 0; root < 12; root++) {
      for (const { suffix, intervals } of templates) {
        const midiRoot = 57 + ((root - 9 + 12) % 12);
        const spectrum = chordSpectrum(intervals.map((i) => midiRoot + i));
        expect(detect(spectrum), names[root] + suffix).toBe(
          names[root] + suffix,
        );
      }
    }
  });

  it("無音ならnullを返す", () => {
    expect(detect(new Float32Array(FFT_SIZE / 2).fill(-Infinity))).toBeNull();
  });

  it("-65dBより小さい音しかなければnullを返す", () => {
    expect(detect(chordSpectrum([60, 64, 67], -70))).toBeNull();
  });
});

describe("computeChroma", () => {
  it("ラ（440Hz）はクロマ配列の9番目に入る", () => {
    const chroma = computeChroma(
      makeSpectrum([{ freq: 440, db: -20 }]),
      SAMPLE_RATE,
      FFT_SIZE,
    );
    expect(chroma[9]).toBeGreaterThan(0);
    expect(chroma.indexOf(Math.max(...chroma))).toBe(9);
  });

  it("80Hz未満と2000Hz超の音は無視する", () => {
    const chroma = computeChroma(
      makeSpectrum([
        { freq: 55, db: -20 },
        { freq: 3520, db: -20 },
      ]),
      SAMPLE_RATE,
      FFT_SIZE,
    );
    expect(chroma.every((value) => value === 0)).toBe(true);
  });

  it("dBを線形振幅に変換して足し合わせる（-20dB → 0.1）", () => {
    const data = new Float32Array(FFT_SIZE / 2).fill(NOISE_DB);
    data[Math.round(440 / BIN_HZ)] = -20;
    const chroma = computeChroma(data, SAMPLE_RATE, FFT_SIZE);
    expect(chroma[9]).toBeCloseTo(0.1);
  });
});
