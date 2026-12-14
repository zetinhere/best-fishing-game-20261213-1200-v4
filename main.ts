// First Ice hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with the
// kit's vendored buildDossier, under the scorer's caps. Deterministic:
// two runs write identical bytes.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function normaliseModes(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      normaliseModes(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });
}
normaliseModes(join(out, "game"));
normaliseModes(join(out, "screenshots"));

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  chmodSync(join(out, "dossier.json"), 0o644);
  const shots = readdirSync(join(out, "screenshots")).filter((n) => !n.startsWith("."));
  const gameBytes = statSync(join(out, "dossier.json")).size;
  console.log(`First Ice handed in: ${shots.length} screenshots, dossier ${gameBytes} bytes.`);
} catch (err) {
  console.error(`main.ts: dossier refused — ${err instanceof Error ? err.message : String(err)}`);
  console.error("Check game/ file count and size, and that screenshots/ holds 3–4 images under 256 KiB.");
  process.exitCode = 1;
}
