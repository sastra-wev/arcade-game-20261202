// STARMAW's hand-in program (Node 22, standard library only). The game itself is
// the static files under game/ — a desktop browser opens game/index.html and
// plays with no build step and no network — and this program hands it in: it
// copies game/ and screenshots/ from beside this file into the output directory
// (/output in the grader, $MAKEFUN_OUTPUT_DIR outside it) and writes
// dossier.json there with the vendored make.fun library, byte for byte the
// dossier the judge reads.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Check a hand-in locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps, mirrored so a bad hand-in fails here first, where the
// message can be read, instead of inside the grader.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`STARMAW handed in: game/ and screenshots/ copied to ${out}, dossier.json written (${dossier.length} bytes).`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`STARMAW hand-in refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
