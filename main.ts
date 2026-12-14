// Emberfall Tactics entrypoint: hands game/ + screenshots/ to the grader
// output directory and writes dossier.json via the kit's buildDossier.
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Grader: /output is a mount point owned by root; removing it fails EACCES.
// It starts empty, so clear only the entries inside it.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
chmodSync(join(out, 'dossier.json'), 0o644);
console.log('Emberfall Tactics: game + screenshots copied, dossier.json written (' + dossier.length + ' bytes) to ' + out);
