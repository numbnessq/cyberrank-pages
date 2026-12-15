import { albumPassed, changeAlbum, type AlbumAction } from "./album.ts";
import { appendAttempt } from "../activity.ts";
import type { Profile } from "../model.ts";
import { contracts } from "./content.ts";
import { replay, step, type Action } from "./engine.ts";

export function recordAction(
  profile: Profile,
  id: string,
  action: Action,
): Profile {
  const contract = contracts.find((c) => c.id === id);
  if (!contract) throw Error("Контракт не найден.");
  const actions = profile.campaign?.[id] ?? [];
  const before = replay(contract, actions);
  const after = step(contract, before, action);
  if (after === before) return profile;
  if (actions.length >= 1000)
    throw Error(
      "Журнал заполнен. Начните этот контракт заново из досье навыка.",
    );
  const updated = {
    ...profile,
    campaign: { ...profile.campaign, [id]: [...actions, action] },
  };
  if (!before.confirmed && after.confirmed)
    return appendAttempt(
      updated,
      "lab",
      contract.title + " · контроль",
      true,
      after.failures,
    );
  return updated;
}

export function restartOpenContract(profile: Profile, id: string): Profile {
  const c = contracts.find((item) => item.id === id);
  if (!c || !profile.campaign?.[id] || replay(c, profile.campaign[id]).done)
    return profile;
  const campaign = { ...profile.campaign };
  delete campaign[id];
  return { ...profile, campaign };
}

export function recordAlbum(profile: Profile, action: AlbumAction): Profile {
  const album = changeAlbum(profile.album, action);
  if (album === profile.album) return profile;
  const updated = { ...profile, album };
  return albumPassed(album)
    ? appendAttempt(updated, "lab", "Чужой альбом · проверка доступа", true, 0)
    : updated;
}
