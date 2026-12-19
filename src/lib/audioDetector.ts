import {
  ChordStabilizer,
  detectChord,
  type DetectedChord,
} from "./chordDetector";

export type PianoAudioDetectorCallbacks = {
  onStateChange: (isPlaying: boolean) => void;
  onVolumeChange?: (rms: number) => void;
  onChordChange?: (chord: DetectedChord | null) => void;
};

export type PianoAudioDetectorOptions = {
  threshold?: number;
  silenceTimeout?: number;
};

const DEFAULT_THRESHOLD = 0.03;
const DEFAULT_SILENCE_TIMEOUT_MS = 8000;
const FFT_SIZE = 4096;

export class PianoAudioDetector {
  private threshold: number;
  private readonly silenceTimeout: number;

  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private buffer: Float32Array<ArrayBuffer> | null = null;
  private frequencyBuffer: Float32Array<ArrayBuffer> | null = null;
  private readonly chordStabilizer = new ChordStabilizer();
  private rafId: number | null = null;
  private callbacks: PianoAudioDetectorCallbacks | null = null;

  private isPlaying = false;
  private lastSoundTime = 0;
  private session = 0;

  constructor(options: PianoAudioDetectorOptions = {}) {
    this.threshold = options.threshold ?? DEFAULT_THRESHOLD;
    this.silenceTimeout = options.silenceTimeout ?? DEFAULT_SILENCE_TIMEOUT_MS;
  }

  async start(callbacks: PianoAudioDetectorCallbacks): Promise<void> {
    await this.stop();
    const session = this.session;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    if (session !== this.session) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    audioContext.createMediaStreamSource(stream).connect(analyser);
    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    this.stream = stream;
    this.audioContext = audioContext;
    this.analyser = analyser;
    this.buffer = new Float32Array(analyser.fftSize);
    this.frequencyBuffer = new Float32Array(analyser.frequencyBinCount);
    this.chordStabilizer.reset();
    this.callbacks = callbacks;
    this.isPlaying = false;
    this.lastSoundTime = 0;

    this.rafId = requestAnimationFrame(this.tick);
  }

  async stop(): Promise<void> {
    this.session++;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;

    const audioContext = this.audioContext;
    this.audioContext = null;
    this.analyser = null;
    this.buffer = null;
    this.frequencyBuffer = null;

    if (this.isPlaying) {
      this.isPlaying = false;
      this.callbacks?.onStateChange(false);
    }
    if (this.chordStabilizer.current) {
      this.callbacks?.onChordChange?.(null);
    }
    this.chordStabilizer.reset();
    this.callbacks = null;

    if (audioContext && audioContext.state !== "closed") {
      await audioContext.close();
    }
  }

  setThreshold(value: number): void {
    this.threshold = value;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private readonly tick = (now: DOMHighResTimeStamp): void => {
    const { audioContext, analyser, buffer, frequencyBuffer, callbacks } = this;
    if (
      !audioContext ||
      !analyser ||
      !buffer ||
      !frequencyBuffer ||
      !callbacks
    ) {
      return;
    }

    analyser.getFloatTimeDomainData(buffer);
    const rms = calcRms(buffer);
    callbacks.onVolumeChange?.(rms);

    if (rms >= this.threshold) {
      this.lastSoundTime = now;
      if (!this.isPlaying) {
        this.isPlaying = true;
        callbacks.onStateChange(true);
      }
    } else if (
      this.isPlaying &&
      now - this.lastSoundTime >= this.silenceTimeout
    ) {
      this.isPlaying = false;
      callbacks.onStateChange(false);
    }

    let chord: DetectedChord | null = null;
    if (this.isPlaying) {
      analyser.getFloatFrequencyData(frequencyBuffer);
      chord = detectChord(
        frequencyBuffer,
        audioContext.sampleRate,
        analyser.fftSize,
      );
    }
    if (this.chordStabilizer.push(chord)) {
      callbacks.onChordChange?.(this.chordStabilizer.current);
    }

    this.rafId = requestAnimationFrame(this.tick);
  };
}

function calcRms(samples: Float32Array): number {
  let sum = 0;
  for (const s of samples) {
    sum += s * s;
  }
  return Math.sqrt(sum / samples.length);
}
