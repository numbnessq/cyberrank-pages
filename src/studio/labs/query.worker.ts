import init from "sql.js/dist/sql-wasm-browser.js";
import binary from "sql.js/dist/sql-wasm-browser.wasm?url&inline";
import { query } from "./sql";

async function load() {
  const wasmBinary = binary.startsWith("data:")
    ? Uint8Array.from(atob(binary.slice(binary.indexOf(",") + 1)), (c) =>
        c.charCodeAt(0),
      )
    : new Uint8Array(await (await fetch(binary)).arrayBuffer());
  return init({ wasmBinary });
}
const engine = load();
self.onmessage = async ({ data }) => {
  try {
    self.postMessage(query(await engine, data.step, data.sql));
  } catch {
    self.postMessage({
      ok: false,
      message: "Не удалось запустить SQLite. Открой комнату ещё раз.",
    });
  }
};
