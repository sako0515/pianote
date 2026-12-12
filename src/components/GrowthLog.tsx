import type { PracticeLog } from "../lib/practice";
import { sortByNewest } from "../lib/stats";
import Card, { CardHeading } from "./Card";
import HistoryList from "./HistoryList";
import PracticeChart from "./PracticeChart";

const HISTORY_LIMIT = 5;

type GrowthLogProps = {
  logs: PracticeLog[];
  weeklyMinutes: { date: string; minutes: number }[];
  totalMinutes: number;
  today: string;
};

export default function GrowthLog({
  logs,
  weeklyMinutes,
  totalMinutes,
  today,
}: GrowthLogProps) {
  return (
    <Card>
      <div className="mb-8 flex items-start justify-between">
        <CardHeading title="成長の記録" />
        <div className="text-right">
          <p className="text-xs text-muted">これまでの練習</p>
          <p className="mt-1 text-xl text-fg">{totalMinutes}分</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <PracticeChart days={weeklyMinutes} today={today} />
        <HistoryList logs={sortByNewest(logs).slice(0, HISTORY_LIMIT)} />
      </div>
    </Card>
  );
}
