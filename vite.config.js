import { installAlbum } from "./scripts/album-server.js";
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";

async function staticFiles(root, folder = root) {
  const entries = await readdir(folder, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? staticFiles(root, path) : relative(root, path).split(sep).join("/");
  }))).flat();
}

export default {
  base: "./",
  optimizeDeps: { include: ["sql.js/dist/sql-wasm-browser.js"] },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { host: "127.0.0.1" },
  plugins: [{
    name: "cyberrank-album",
    configureServer: installAlbum,
    configurePreviewServer: installAlbum,
  }, {
    name: "cyberrank-offline",
    apply: "build",
    async closeBundle() {
      const root = "dist";
      const files = (await staticFiles(root)).filter((path) =>
        path !== "sw.js" && !path.includes("__pycache__") && !path.endsWith(".pyc")).sort();
      const content = await Promise.all(files.map((file) => readFile(join(root, file))));
      const worker = await readFile(new URL("./src/offline-worker.js", import.meta.url), "utf8");
      const version = createHash("sha256").update(worker).update(JSON.stringify(files));
      for (const bytes of content) version.update(bytes);
      await writeFile(join(root, "sw.js"), worker
        .replace("/* build id */ null", JSON.stringify(version.digest("hex").slice(0, 20)))
        .replace("/* precache */ []", JSON.stringify(files)));
    },
  }],
};
