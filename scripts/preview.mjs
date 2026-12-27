// Bundle the local preview without module requests, so it opens over file://.
import { build } from "vite";
import { readFile, writeFile, readdir } from "node:fs/promises";
const result = await build({
  configFile: false,
  base: "./",
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: (path) => path.includes("/game/art/") ? true : undefined,
    rolldownOptions: {
      input: "src/main.tsx",
      output: { codeSplitting: false },
    },
  },
});
const output = result.output;
const js = output.find((f) => f.type === "chunk").code;
let css = output.find((f) => f.fileName.endsWith(".css")).source;
const gameArt = (await readdir("public")).filter((name) =>
  /^ii-[a-z]+\.webp$/.test(name),
);
for (const asset of ["sakura.webp", "pearl.webp", ...gameArt]) {
  const encoded = (await readFile("public/" + asset)).toString("base64");
  css = css.replaceAll("../" + asset, "data:image/webp;base64," + encoded);
}
const sqlLicense = await readFile("public/sql.js-LICENSE.txt", "utf8");
const html = (await readFile("index.html", "utf8"))
  .replace("</head>", "<!-- sql.js\n" + sqlLicense + "-->\n</head>")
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
