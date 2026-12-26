// Copies the Stockfish WASM build (GPL-3, nmrugg/stockfish.js) from node_modules into public/engine,
// together with its licence, so the dev server and the build can serve it as a static Web Worker.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules", "stockfish");
const to = join(root, "public", "engine");
mkdirSync(to, { recursive: true });
for (const file of ["bin/stockfish-19-lite-single.js", "bin/stockfish-19-lite-single.wasm", "Copying.txt"]) {
  copyFileSync(join(from, file), join(to, file.split("/").pop()));
}
console.log("engine copied to public/engine");
