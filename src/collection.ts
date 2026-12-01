export const frames = [
  { name: "Bronze", min: 0, color: "#d99d65" },
  { name: "Silver", min: 20, color: "#becbd4" },
  { name: "Gold", min: 40, color: "#edc65f" },
  { name: "Platinum", min: 55, color: "#b8e5dc" },
  { name: "Diamond", min: 75, color: "#86d6fe" },
  { name: "Legendary", min: 90, color: "#e5a1e6" },
];
export const frameFor = (ovr: number) =>
  frames.filter((f) => f.min <= ovr).at(-1)!;
