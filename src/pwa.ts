import { localDay, readDailyGuest } from "./dailyModel";
import type { Engagement } from "./engagement";

const reminderKey = "cyberrank.daily-reminder.v1";
const sentKey = "cyberrank.daily-reminder.sent.v1";

export function registerOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const worker = new URL(import.meta.env.BASE_URL + "sw.js", document.baseURI);
  void navigator.serviceWorker.register(worker, { updateViaCache: "none" }).then((registration) => {
    window.addEventListener("online", () => void registration.update().catch(() => undefined));
  }).catch(() => undefined);
}

export function remindersEnabled() {
  try { return localStorage.getItem(reminderKey) === "1"; }
  catch { return false; }
}

export async function setReminders(enabled: boolean) {
  try {
    if (!enabled) { localStorage.removeItem(reminderKey); return false; }
    if (!("Notification" in window) || await Notification.requestPermission() !== "granted") return false;
    localStorage.setItem(reminderKey, "1");
    const now = localDay(new Date());
    localStorage.setItem(sentKey, now);
    return true;
  } catch { return false; }
}

export async function remindAboutDaily(progress?: Engagement) {
  try {
    if (!remindersEnabled() || !("Notification" in window) || Notification.permission !== "granted") return;
    const now = localDay(new Date());
    if ((progress ?? readDailyGuest()).daily?.includes(now) || localStorage.getItem(sentKey) === now) return;
    const registration = await navigator.serviceWorker?.getRegistration();
    if (!registration || localStorage.getItem(sentKey) === now) return;
    localStorage.setItem(sentKey, now);
    await registration.showNotification("Ежедневный вызов CyberRank", {
      body: "Сегодня доступна новая короткая учебная задача.",
      tag: "cyberrank-daily",
      data: new URL("./#daily", registration.scope).href,
    });
  } catch { /* Browsers may disable notifications, even after permission was granted. */ }
}
