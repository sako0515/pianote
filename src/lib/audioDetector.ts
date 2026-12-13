export type PianoAudioDetectorCallbacks = {
  onStateChange: (isPlaying: boolean) => void;
  onVolumeChange?: (rms: number) => void;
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

    if (this.isPlaying) {
      this.isPlaying = false;
      this.callbacks?.onStateChange(false);
    }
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
    const { analyser, buffer, callbacks } = this;
    if (!analyser || !buffer || !callbacks) return;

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
