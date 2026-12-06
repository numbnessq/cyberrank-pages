import { contracts } from "./content.ts";
import { replay, type Campaign } from "./engine.ts";

export const finishes = [
  { id: "cobalt", name: "Кобальтовый терминал", price: 20 },
  { id: "amber", name: "Янтарный терминал", price: 40 },
] as const;
export type Decor = { owned: string[]; active: string };
export function earnings(campaign: Campaign = {}) {
  return contracts.reduce(
    (sum, c) =>
      sum +
      (campaign[c.id] && replay(c, campaign[c.id]).done ? c.level * 20 : 0),
    0,
  );
}
export function balance(campaign: Campaign, decor?: Decor) {
  return (
    earnings(campaign) -
    finishes.reduce(
      (sum, f) => sum + (decor?.owned.includes(f.id) ? f.price : 0),
      0,
    )
  );
}
export function equip(
  campaign: Campaign,
  decor: Decor = { owned: [], active: "" },
  id: string,
): Decor {
  if (id === "" || decor.owned.includes(id)) return { ...decor, active: id };
  const item = finishes.find((f) => f.id === id);
  if (!item || balance(campaign, decor) < item.price)
    throw Error("Недостаточно CyberCredits.");
  return { owned: [...decor.owned, id], active: id };
}
export function validDecor(value: Decor, campaign: Campaign) {
  return (
    value &&
    Array.isArray(value.owned) &&
    value.owned.length === new Set(value.owned).size &&
    value.owned.every((id) => finishes.some((f) => f.id === id)) &&
    (value.active === "" || value.owned.includes(value.active)) &&
    balance(campaign, value) >= 0
  );
}
