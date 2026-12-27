// Local time in whole minutes after 10:00, in ascending order for each device.
export type Incident = { device: string; minutes: number[]; needed: boolean };
export const shifts: Incident[][] = [
  [
    { device: "Север", minutes: [1], needed: false },
    { device: "Юг", minutes: [2, 3], needed: true },
    { device: "Склад", minutes: [4, 6, 9], needed: true },
  ],
  [
    { device: "Север", minutes: [0, 12], needed: false },
    { device: "Юг", minutes: [2, 5], needed: true },
    { device: "Склад", minutes: [1], needed: false },
    { device: "Зал", minutes: [0, 4], needed: true },
  ],
  [
    { device: "Север", minutes: [1, 6], needed: false },
    { device: "Юг", minutes: [1, 2], needed: false },
    { device: "Склад", minutes: [0, 2, 4], needed: true },
    { device: "Зал", minutes: [2, 7, 9], needed: false },
    { device: "Архив", minutes: [0, 8, 9, 10], needed: true },
  ],
];
export function evaluate(cases: Incident[], threshold: number, window: number) {
  const rows = cases.map((c) => {
    const hit = c.minutes.find(
      (m, i) =>
        i >= threshold - 1 && m - c.minutes[i - threshold + 1] <= window,
    );
    return { ...c, hit, fired: hit !== undefined };
  });
  return {
    rows,
    falseAlarms: rows.filter((r) => r.fired && !r.needed).length,
    missed: rows.filter((r) => !r.fired && r.needed).length,
  };
}
