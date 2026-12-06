// MORPH hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — open
// game/index.html in desktop Chrome and it plays offline. This
// program is only the courier: it copies game/ and screenshots/
// into the output directory and asks the vendored make.fun library
// to summarise them into dossier.json, the file the judge reads.
//
// In the grader the output directory is /output. Locally, set
// MAKEFUN_OUTPUT_DIR to stand in for it, e.g.
//   MAKEFUN_OUTPUT_DIR=/tmp/morph-out node main.ts
// and play the game beforehand with `node serve.ts`.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Mirror the two payload folders into the output tree.
mkdirSync(outDir, { recursive: true });
cpSync(join(root, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}

// Caps the gate scorer enforces; buildDossier refuses anything over
// them, so a local run surfaces problems before submission does.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log(`MORPH handed in: dossier.json written to ${join(outDir, "dossier.json")}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
