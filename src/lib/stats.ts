type DatedLog = { date: string; practice: number };

export const dailyMinutes = (
  logs: DatedLog[],
  dates: string[],
): { date: string; minutes: number }[] =>
  dates.map((date) => ({
    date,
    minutes: logs
      .filter((log) => log.date === date)
      .reduce((total, log) => total + log.practice, 0),
  }));

export const sortByNewest = <T extends { date: string }>(logs: T[]): T[] =>
  logs
    .map((log, index) => ({ log, index }))
    .sort((a, b) => b.log.date.localeCompare(a.log.date) || b.index - a.index)
    .map(({ log }) => log);
