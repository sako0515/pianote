import { expect, it } from "vitest";
import { dailyMinutes, sortByNewest } from "./stats";

it("dailyMinutesは日付ごとに合計し、記録のない日は0になる", () => {
  const logs = [
    { date: "2026-10-13", practice: 20 },
    { date: "2026-10-14", practice: 30 },
    { date: "2026-10-14", practice: 20 },
  ];
  expect(
    dailyMinutes(logs, ["2026-10-12", "2026-10-13", "2026-10-14"]),
  ).toEqual([
    { date: "2026-10-12", minutes: 0 },
    { date: "2026-10-13", minutes: 20 },
    { date: "2026-10-14", minutes: 50 },
  ]);
});

it("sortByNewestは新しい日付順で、同じ日は後から追加したものが上になる", () => {
  const logs = [
    { id: "a", date: "2026-10-13" },
    { id: "b", date: "2026-10-14" },
    { id: "c", date: "2026-10-13" },
  ];
  expect(sortByNewest(logs).map((log) => log.id)).toEqual(["b", "c", "a"]);
});

