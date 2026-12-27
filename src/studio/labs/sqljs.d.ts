declare module "sql.js/dist/sql-wasm-browser.js" {
  const init: (options: {
    wasmBinary: Uint8Array;
  }) => Promise<import("./sql").SQLite>;
  export default init;
}
