import {legacyStudy} from "./studio/progress";
import { decode, fresh } from "./model";
import type { Library } from "./library";
let connection: Promise<IDBDatabase> | undefined;
function db() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("cyberrank-workspace", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("library");
      r.onsuccess = () => {
        r.result.onversionchange = () => {
          r.result.close();
          connection = undefined;
        };
        resolve(r.result);
      };
      r.onerror = () => {
        connection = undefined;
        reject(r.error);
      };
    });
  return connection;
}
// Read and update the latest snapshot inside one serialized IndexedDB transaction.
export async function transact(
  change?: (current: Library) => Library,
  recovery?: Library,
): Promise<Library> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction("library", "readwrite"),
      store = tx.objectStore("library"),
      request = store.get("current");
    let result: Library, failure: unknown;
    request.onsuccess = () => {
      try {
        let current: Library | undefined = request.result;
        if (recovery && current)
          throw Error("Хранилище уже инициализировано. Обновите страницу.");
        if (!current && recovery) current = recovery;
        if (!current) {
          const legacy = localStorage.getItem("cyberrank.profile.v1");
          current = { profile: legacy ? decode(legacy) : fresh(), modules: [] };
        }
        if (!current.progressResetId && !current.profile.study) {
          const study = legacyStudy();
          if (Object.keys(study).length) current={...current,profile:{...current.profile,study}};
        }
        result = change ? change(current) : current;
        if (result !== request.result) store.put(result, "current");
      } catch (e) {
        failure = e;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure || tx.error || Error("Запись прервана."));
    tx.onerror = () => reject(tx.error);
  });
}
