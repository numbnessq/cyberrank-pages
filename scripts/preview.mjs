// Bundle the local preview without module requests, so it opens over file://.
import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
const result = await build({
  configFile: false,
  base: "./",
  build: {
    write: false,
    cssCodeSplit: false,
    rolldownOptions: {
      input: "src/main.tsx",
      output: { codeSplitting: false },
    },
  },
});
const output = result.output;
const js = output.find((f) => f.type === "chunk").code;
let css = output.find((f) => f.fileName.endsWith(".css")).source;
for (const asset of ["sakura.webp", "pearl.webp"]) {
  const encoded = (await readFile("public/" + asset)).toString("base64");
  css = css.replaceAll("../" + asset, "data:image/webp;base64," + encoded);
}
const html = (await readFile("index.html", "utf8"))
  .replace(/<link rel="manifest".*?>/, "")
  .replace(
    /<script.*?<\/script>/,
    () =>
      "<style>" +
      css +
      '</style><script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
await writeFile("dist/CyberRank.html", html);
