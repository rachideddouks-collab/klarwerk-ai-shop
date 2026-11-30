// Kleiner lokaler Vorschau-Server für website/ (nur 127.0.0.1, keine Zusatzpakete)
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "website");
const PORT = 8000;
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8"
};

http.createServer((req, res) => {
  // Online liegt die Seite unter /klarwerk-ai-shop/ (nur die 404-Seite nutzt diese Pfade)
  let p = decodeURIComponent(req.url.split("?")[0]).replace(/^\/klarwerk-ai-shop(?=\/)/, "");
  if (p.endsWith("/")) p += "index.html";
  const file = path.resolve(ROOT, "." + p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) {
      return fs.readFile(path.join(ROOT, "404.html"), (e, seite) => {
        res.writeHead(404, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" });
        res.end(e ? "Nicht gefunden" : seite);
      });
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(data);
  });
}).listen(PORT, "127.0.0.1", () => console.log("Vorschau: http://127.0.0.1:" + PORT));
