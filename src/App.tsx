import { useState } from "react";
import GrowthLog from "./components/GrowthLog";
import Header from "./components/Header";
import PianoArea from "./components/PianoArea";
import PracticeFormModal from "./components/PracticeFormModal";
import TodaySession from "./components/TodaySession";
import { lastNDays, toDateString } from "./lib/date";
import { calcLevelInfo, sumMinutes } from "./lib/exp";
import { dailyMinutes } from "./lib/stats";
import { usePracticeLogs } from "./lib/usePracticeLogs";

export default function App() {
  const { logs, addLog, removeLog } = usePracticeLogs();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const deleteLog = (id: string) => {
    if (!confirm("この記録を削除しますか？")) return;
    removeLog(id);
  };

  const today = toDateString();
  const todayLogs = logs.filter((log) => log.date === today);
  const totalMinutes = sumMinutes(logs);

  return (
    <main className="min-h-screen bg-page px-4 py-6 md:px-6 md:py-8 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <Header />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_3fr]">
          <PianoArea {...calcLevelInfo(totalMinutes)} />
          <TodaySession
            logs={todayLogs}
            totalMinutes={sumMinutes(todayLogs)}
            onAdd={() => setIsFormOpen(true)}
            onDelete={deleteLog}
          />
        </div>
        <div className="mt-6">
          <GrowthLog
            logs={logs}
            weeklyMinutes={dailyMinutes(logs, lastNDays(7, today))}
            totalMinutes={totalMinutes}
            today={today}
          />
        </div>
      </div>
      <PracticeFormModal
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={addLog}
      />
    </main>
  );
}
