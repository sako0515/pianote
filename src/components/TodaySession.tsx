import { Plus } from "lucide-react";
import type { PracticeLog } from "../lib/practice";
import Card, { CardHeading } from "./Card";
import SessionItem from "./SessionItem";

type TodaySessionProps = {
  logs: PracticeLog[];
  totalMinutes: number;
  onAdd: () => void;
  onDelete: (id: string) => void;
};

export default function TodaySession({
  logs,
  totalMinutes,
  onAdd,
  onDelete,
}: TodaySessionProps) {
  return (
    <Card>
      <div className="flex items-start justify-between border-b border-line pb-6">
        <CardHeading title="今日の練習ノート" />
        <button
          onClick={onAdd}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-fg duration-200 hover:bg-subtle active:translate-y-0.5"
        >
          <Plus className="size-3.5" />
          記録する
        </button>
      </div>
      {logs.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">
          まだ今日の記録はありません
        </p>
      ) : (
        <ul>
          {logs.map((log, index) => (
            <SessionItem
              key={log.id}
              log={log}
              index={index}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
      <div className="mt-6 flex items-center gap-4 rounded-lg bg-subtle px-5 py-6 md:px-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted">今日の獲得経験値</p>
          <p className="text-xl whitespace-nowrap text-fg">
            +{totalMinutes} EXP
          </p>
        </div>
        <div className="flex shrink-0 flex-col border-l border-line pl-4 sm:flex-row sm:items-baseline sm:gap-2 md:pl-6">
          <span className="text-xs text-muted">合計練習時間</span>
          <span className="text-xl text-fg">{totalMinutes}分</span>
        </div>
      </div>
    </Card>
  );
}
