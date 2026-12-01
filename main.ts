// Sunnybrook Garden — the hand-in program for the make.fun gardening bounty.
//
// What this program does, in three small steps:
//   1. Copy the static game (game/) and the screenshots (screenshots/) from
//      beside this file into the output directory (/output, or the directory
//      named by MAKEFUN_OUTPUT_DIR when the grader runs outside its container).
//   2. Ask the vendored make.fun library (vendor/makefun-game.ts) to summarise
//      that output into /output/dossier.json with buildDossier.
//   3. If the dossier refuses the entry, print every refusal it found and
//      exit with a non-zero code instead of writing a bad dossier.
//
// The program is deterministic: it writes no timestamps and no random values,
// so two runs over the same repository produce byte-identical output.
// Node 22, standard library only.
//
// Serve the game locally first with `node serve.ts`, then open
// http://localhost:8080 — or run this file directly:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory tree from the repo into the output directory. */
function copyTree(name) {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) {
    console.error(`main.ts: ${name}/ is missing beside main.ts`);
    process.exitCode = 1;
    return false;
  }
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  return true;
}

/** The scorer's own caps for a game entry (see the kit's reference/gate.json). */
function dossierCaps() {
  return {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
}

mkdirSync(outputDir, { recursive: true });
const gameCopied = copyTree('game');
const shotsCopied = copyTree('screenshots');

if (gameCopied && shotsCopied) {
  try {
    const dossier = buildDossier(outputDir, dossierCaps());
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    console.log('main.ts: wrote dossier.json');
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
