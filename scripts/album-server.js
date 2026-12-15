import { samples, rules, readCard, checkRule } from "../src/contracts/album.ts";

// No external service, files, user input or shared mutable access policy.
export function installAlbum(server) {
  server.middlewares.use("/__album", (req, res) => {
    const host = req.headers.host;
    if (
      req.method !== "POST" ||
      !/^127\.0\.0\.1:\d+$/.test(host) ||
      req.headers.origin !== "http://" + host ||
      req.socket.remoteAddress !== "127.0.0.1"
    ) {
      res.writeHead(403).end();
      return;
    }
    const sample = samples.find((s) => req.url === "/read/" + s);
    const rule = Object.keys(rules).find((r) => req.url === "/check/" + r);
    if (!sample && !rule) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(sample ? readCard(sample) : checkRule(rule)));
  });
}
