import { useEffect, useRef, useState } from "react";
import { Mic, Pause } from "lucide-react";
import { PianoAudioDetector } from "../lib/audioDetector";
import {
  buildChordMemo,
  NOTE_NAMES,
  type DetectedChord,
} from "../lib/chordDetector";
import type { LevelInfo } from "../lib/exp";

export type MeasureResult = { minutes: number; memo: string };

type PianoAreaProps = LevelInfo & {
  onFinish: (result: MeasureResult) => void;
};

const HISTORY_LIMIT = 8;
const DEFAULT_THRESHOLD = 0.03;
const THRESHOLD_MIN = 0.005;
const THRESHOLD_MAX = 0.1;
const THRESHOLD_STEP = 0.005;
const METER_MAX = 0.12;

const formatTime = (seconds: number): string => {
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
};

const micErrorMessage = (error: unknown): string => {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return "マイクの使用が許可されていません。ブラウザの設定から許可してください。";
    }
    if (error.name === "NotFoundError") {
      return "マイクが見つかりません。接続を確認してください。";
    }
  }
  return "マイクを開始できませんでした。";
};

const percent = (value: number) => `${Math.min(value / METER_MAX, 1) * 100}%`;

export default function PianoArea({
  level,
  totalExp,
  remainingExp,
  progress,
  onFinish,
}: PianoAreaProps) {
  const detectorRef = useRef<PianoAudioDetector | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [volume, setVolume] = useState(0);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [error, setError] = useState<string | null>(null);
  const [chord, setChord] = useState<DetectedChord | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [chordCounts, setChordCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    return () => {
      void detectorRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (!isListening || !isPlaying) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isListening, isPlaying]);

  const handleChordChange = (next: DetectedChord | null) => {
    setChord(next);
    if (!next) return;
    setChordCounts((counts) => ({
      ...counts,
      [next.name]: (counts[next.name] ?? 0) + 1,
    }));
    setHistory((names) =>
      names.at(-1) === next.name
        ? names
        : [...names, next.name].slice(-HISTORY_LIMIT),
    );
  };

  const startListening = async () => {
    setError(null);
    setIsListening(true);
    detectorRef.current ??= new PianoAudioDetector({ threshold });
    try {
      await detectorRef.current.start({
        onStateChange: setIsPlaying,
        onVolumeChange: setVolume,
        onChordChange: handleChordChange,
      });
    } catch (e) {
      setIsListening(false);
      setError(micErrorMessage(e));
    }
  };

  const stopListening = async () => {
    setIsListening(false);
    await detectorRef.current?.stop();
    setVolume(0);
  };

  const finish = async () => {
    const result = {
      minutes: Math.max(1, Math.round(elapsedSeconds / 60)),
      memo: buildChordMemo(chordCounts),
    };
    await stopListening();
    setElapsedSeconds(0);
    setHistory([]);
    setChordCounts({});
    onFinish(result);
  };

  const changeThreshold = (value: number) => {
    setThreshold(value);
    detectorRef.current?.setThreshold(value);
  };

  const status = !isListening
    ? "マイク停止中"
    : isPlaying
      ? "演奏中"
      : "音を待っています";

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-brand px-6 py-4 text-white">
        <h2 className="text-lg font-medium">マイピアノ</h2>
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium">Lv. {level}</span>
          <div
            className="h-1 w-20 overflow-hidden rounded-full bg-white/25"
            role="progressbar"
            aria-label="次のレベルまで"
            aria-valuenow={Math.floor(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs whitespace-nowrap text-white/70">
            {totalExp} EXP · 次まで {remainingExp}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col items-center justify-center rounded-lg bg-subtle px-6 py-10 text-center">
          <p className="flex items-center gap-2 text-xs text-muted">
            <span
              className={`size-2 rounded-full ${isPlaying ? "bg-accent" : isListening ? "bg-muted" : "bg-line"}`}
            />
            {status}
          </p>
          <p className="mt-4 text-7xl font-medium tracking-tight text-fg md:text-8xl">
            {chord?.name ?? "—"}
          </p>
          <p className="mt-3 h-5 text-sm tracking-wide text-muted">
            {chord?.notes.map((n) => NOTE_NAMES[n]).join(" · ")}
          </p>

          <ul
            aria-label="最近のコード"
            className="mt-8 flex min-h-7 flex-wrap justify-center gap-2"
          >
            {history.length === 0 && (
              <li className="text-xs text-muted">
                検出したコードがここに並びます
              </li>
            )}
            {history.map((name, i) => (
              <li
                key={i}
                className={`rounded-full border px-3 py-1 text-xs ${
                  i === history.length - 1
                    ? "border-accent/40 bg-accent-soft text-accent"
                    : "border-line text-muted"
                }`}
              >
                {name}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-6">
          <div>
            <p className="text-xs text-muted">練習時間（自動計測）</p>
            <p className="mt-1 text-4xl text-fg tabular-nums">
              {formatTime(elapsedSeconds)}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-accent py-3 text-sm font-medium text-page duration-200 hover:opacity-90 active:translate-y-0.5"
            >
              {isListening ? (
                <>
                  <Pause className="size-4" />
                  一時停止
                </>
              ) : (
                <>
                  <Mic className="size-4" />
                  {elapsedSeconds > 0 ? "再開する" : "マイクを開始"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={finish}
              disabled={elapsedSeconds === 0}
              className="flex-1 cursor-pointer rounded-lg border border-line py-3 text-sm font-medium text-fg duration-200 enabled:hover:bg-subtle enabled:active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              終了して記録
            </button>
          </div>

          {error && (
            <p role="alert" className="text-xs text-accent">
              {error}
            </p>
          )}

          <div className="mt-auto">
            <div className="flex justify-between text-xs text-muted">
              <span>音量</span>
              <span className="tabular-nums">
                しきい値 {threshold.toFixed(3)}
              </span>
            </div>
            <div className="relative mt-2 h-1.5 rounded-full bg-line">
              <div
                className={`h-full rounded-full ${volume >= threshold ? "bg-accent" : "bg-muted"}`}
                style={{ width: percent(volume) }}
              />
              <div
                className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-fg"
                style={{ left: percent(threshold) }}
                aria-hidden
              />
            </div>
            <input
              type="range"
              aria-label="しきい値"
              min={THRESHOLD_MIN}
              max={THRESHOLD_MAX}
              step={THRESHOLD_STEP}
              value={threshold}
              onChange={(e) => changeThreshold(Number(e.target.value))}
              className="mt-4 w-full cursor-pointer accent-accent"
            />
            <div className="flex justify-between text-[11px] text-muted">
              <span>小さな音も拾う</span>
              <span>大きな音だけ拾う</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
