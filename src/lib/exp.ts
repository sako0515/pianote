const EXP_PER_LEVEL = 100;

export const calcLevelInfo = (totalExp: number) => {
  const currentExp = totalExp % EXP_PER_LEVEL;
  return {
    level: Math.floor(totalExp / EXP_PER_LEVEL) + 1,
    totalExp,
    currentExp,
    remainingExp: EXP_PER_LEVEL - currentExp,
    progress: (currentExp / EXP_PER_LEVEL) * 100,
  };
};

export type LevelInfo = ReturnType<typeof calcLevelInfo>;

export const sumMinutes = (logs: { practice: number }[]): number =>
  logs.reduce((total, log) => total + log.practice, 0);
