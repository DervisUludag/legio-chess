// Copies the Stockfish WASM build (GPL-3, nmrugg/stockfish.js) from node_modules into public/engine,
// together with its licence and source, so the dev server and the build can serve it as a static Web Worker.
import { copyFileSync, cpSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "stockfish");
const to = join(root, "public", "engine");
mkdirSync(to, { recursive: true });
for (const file of ["bin/stockfish-19-lite-single.js", "bin/stockfish-19-lite-single.wasm", "Copying.txt"]) {
  copyFileSync(join(from, file), join(to, file.split("/").pop()));
}
// GPL-3 §6: the engine's complete corresponding source, served next to it at /engine/source/
// (tracked in vendor/stockfish-source: the stockfish.js tarball at the 19.0.2 publish commit, licence, index.html).
cpSync(join(root, "vendor", "stockfish-source"), join(to, "source"), { recursive: true });
console.log("engine + its source copied to public/engine");
