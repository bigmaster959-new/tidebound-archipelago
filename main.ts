// Tidebound Archipelago — hand-in packer.
// Sailing the entry from this repository into the grader's harbour:
// the playable tree, the four harbour postcards, and one dossier
// describing both. Deterministic by construction: sorted walks,
// byte-for-byte copies, no clock, no randomness, no cwd reliance.

import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root is wherever this file itself lives, so the
// packer behaves identically from any working directory.
const anchorage = dirname(fileURLToPath(import.meta.url));

// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output;
// inside it, the platform's fixed harbour is used.
const harbour = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Gate caps for best-open-world-game-20261224-0000, named once here
// so the dossier builder and the copy step agree on the limits.
const tideboundCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
};

// Copy one tree across, entry by entry in sorted order. Sorting is
// what keeps two runs byte-identical even when the filesystem
// hands directory entries back in a different sequence.
function ferryTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let ferried = 0;
  const entries = readdirSync(fromDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const source = join(fromDir, entry.name);
    const target = join(toDir, entry.name);
    if (entry.isDirectory()) {
      ferried += ferryTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
      ferried += 1;
    }
    // Anything that is neither file nor directory (a symlink, a
    // socket) is left ashore: the gate accepts plain trees only.
  }
  return ferried;
}

// Build the dossier first, before copying anything: if the game
// tree or the screenshots break a cap, the packer fails loudly
// with nothing half-written into the harbour.
const dossierBytes = buildDossier(anchorage, tideboundCaps);

mkdirSync(harbour, { recursive: true });
const gameFiles = ferryTree(join(anchorage, 'game'), join(harbour, 'game'));
const shotFiles = ferryTree(
  join(anchorage, 'screenshots'),
  join(harbour, 'screenshots'),
);
writeFileSync(join(harbour, 'dossier.json'), dossierBytes);

console.log(
  `tidebound: ${gameFiles} game file(s), ${shotFiles} screenshot(s), ` +
    `dossier ${dossierBytes.length} byte(s) -> ${harbour}`,
);
