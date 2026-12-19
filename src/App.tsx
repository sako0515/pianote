import { useState } from "react";
import GrowthLog from "./components/GrowthLog";
import Header from "./components/Header";
import PianoArea, { type MeasureResult } from "./components/PianoArea";
import PracticeFormModal from "./components/PracticeFormModal";
import TodaySession from "./components/TodaySession";
import { lastNDays, toDateString } from "./lib/date";
import { calcLevelInfo, sumMinutes } from "./lib/exp";
import { dailyMinutes } from "./lib/stats";
import { usePracticeLogs } from "./lib/usePracticeLogs";

export default function App() {
  const { logs, addLog, removeLog } = usePracticeLogs();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<MeasureResult | null>(null);
  const [formKey, setFormKey] = useState(0);

  const openForm = (initial: MeasureResult | null) => {
    if (initial || formInitial) {
      setFormInitial(initial);
      setFormKey((key) => key + 1);
    }
    setIsFormOpen(true);
  };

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
        <PianoArea {...calcLevelInfo(totalMinutes)} onFinish={openForm} />
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[2fr_3fr]">
          <TodaySession
            logs={todayLogs}
            totalMinutes={sumMinutes(todayLogs)}
            onAdd={() => openForm(null)}
            onDelete={deleteLog}
          />
          <GrowthLog
            logs={logs}
            weeklyMinutes={dailyMinutes(logs, lastNDays(7, today))}
            totalMinutes={totalMinutes}
            today={today}
          />
        </div>
      </div>
      <PracticeFormModal
        key={formKey}
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={addLog}
        initialPractice={formInitial?.minutes}
        initialMemo={formInitial?.memo}
      />
    </main>
  );
}
