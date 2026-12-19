import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { practiceInputSchema, type PracticeInput } from "../lib/practice";

type PracticeFormModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: PracticeInput) => void;
  initialPractice?: number;
  initialMemo?: string;
};

const inputClass =
  "mt-1.5 block w-full rounded-lg border border-line bg-subtle px-4 py-3 text-fg outline-none focus:border-accent";

export default function PracticeFormModal({
  open,
  onClose,
  onSubmit,
  initialPractice,
  initialMemo = "",
}: PracticeFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("");
  const [memo, setMemo] = useState(initialMemo);
  const [practice, setPractice] = useState(
    initialPractice === undefined ? "" : String(initialPractice),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const result = practiceInputSchema.safeParse({
    title,
    memo,
    practice: Number(practice),
  });

  const memoError = memo.trim().length > 50;

  const resetForm = () => {
    setTitle("");
    setMemo("");
    setPractice("");
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!result.success) return;
    onSubmit(result.data);
    resetForm();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg bg-surface p-0 backdrop:bg-black/60"
    >
      <form className="flex flex-col gap-5 p-8" onSubmit={handleSubmit}>
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-medium text-fg">練習を記録する</h2>
          <button
            type="button"
            aria-label="閉じる"
            onClick={onClose}
            className="cursor-pointer rounded-full p-2 text-muted hover:bg-subtle hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-muted">曲名</span>
          <input
            autoFocus
            type="text"
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-muted">
            一言コメント（任意）
          </span>
          <input
            type="text"
            placeholder="例：テンポを落として粒をそろえた。"
            className={inputClass}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
          />
          {memoError && (
            <span className="mt-1 block text-xs text-accent">
              コメントは50文字以内にしてください
            </span>
          )}
        </label>

        <label className="block">
          <span className="text-xs font-medium text-muted">練習時間（分）</span>
          <input
            type="text"
            inputMode="numeric"
            className={inputClass}
            value={practice}
            onChange={(e) => setPractice(e.target.value)}
          />
        </label>

        <button
          type="submit"
          disabled={!result.success}
          className="mt-2 cursor-pointer rounded-lg bg-accent py-3 font-medium text-page duration-200 enabled:hover:opacity-90 enabled:active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          記録する
        </button>
      </form>
    </dialog>
  );
}
