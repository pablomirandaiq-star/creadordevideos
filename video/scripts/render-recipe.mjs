#!/usr/bin/env node
/**
 * Render a recipe JSON with Remotion, then normalize/export with ffmpeg-skill
 * for social-friendly H.264/AAC (yuv420p).
 *
 * Usage:
 *   npm run render:recipe
 *   npm run render:recipe -- src/data/ejemplo-receta.json
 *   npm run render:recipe -- src/data/mi-receta.json out/mi-receta.mp4
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");
const compositionId = "RecipeVideo";

const recipePath = resolve(
  projectRoot,
  process.argv[2] ?? "src/data/ejemplo-receta.json",
);
const finalOutput = resolve(
  projectRoot,
  process.argv[3] ?? "out/recipe-final.mp4",
);

const rawOutput = resolve(projectRoot, "out/recipe-raw.mp4");
const ffmpegSkillDir = join(homedir(), ".cursor/skills/ffmpeg-skill/scripts");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    stdio: "inherit",
    env: process.env,
    ...options,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function findPython() {
  for (const candidate of ["python3", "python"]) {
    const check = spawnSync(candidate, ["--version"], { stdio: "ignore" });
    if (check.status === 0) {
      return candidate;
    }
  }
  throw new Error("No se encontró Python 3 para correr ffmpeg-skill.");
}

if (!existsSync(recipePath)) {
  console.error(`No existe el archivo de receta: ${recipePath}`);
  process.exit(1);
}

const recipe = JSON.parse(readFileSync(recipePath, "utf8"));
if (!recipe.title || !recipe.durationInSeconds || !recipe.audioSrc) {
  console.error(
    "El JSON debe incluir al menos title, durationInSeconds y audioSrc.",
  );
  process.exit(1);
}

mkdirSync(dirname(finalOutput), { recursive: true });
mkdirSync(dirname(rawOutput), { recursive: true });

console.log(`\n1/3 Remotion render → ${rawOutput}`);
run("npx", [
  "remotion",
  "render",
  compositionId,
  rawOutput,
  `--props=${recipePath}`,
  "--codec=h264",
  "--pixel-format=yuv420p",
  "--audio-codec=aac",
]);

const python = findPython();
const exportPy = join(ffmpegSkillDir, "export.py");
const loudnessPy = join(ffmpegSkillDir, "loudness.py");
const audioPy = join(ffmpegSkillDir, "audio.py");

if (!existsSync(exportPy)) {
  console.error(
    `No se encontró ffmpeg-skill en ${ffmpegSkillDir}.\n` +
      "Instalalo con: npx ffmpeg-skill --cursor",
  );
  process.exit(1);
}

const voiceCleaned = resolve(projectRoot, "out/recipe-voice.mp4");
const loudnessNorm = resolve(projectRoot, "out/recipe-loudnorm.mp4");

console.log("\n2/3 Normalización de voz (ffmpeg-skill audio --voice light)");
run(python, [
  audioPy,
  rawOutput,
  "--voice",
  "light",
  "--stereo",
  "-o",
  voiceCleaned,
  "--overwrite",
  "--json-brief",
]);

console.log("\n2b/3 Loudness EBU R128 → -14 LUFS");
run(python, [
  loudnessPy,
  voiceCleaned,
  "-I",
  "-14",
  "--tp",
  "-1",
  "-o",
  loudnessNorm,
  "--overwrite",
  "--json-brief",
]);

console.log("\n3/3 Export redes (H.264/AAC yuv420p, preset reels)");
run(python, [
  exportPy,
  loudnessNorm,
  "--preset",
  "reels",
  "--no-scale",
  "--no-normalize",
  "-o",
  finalOutput,
  "--overwrite",
  "--json-brief",
]);

console.log(`\nListo: ${finalOutput}`);
console.log(`Receta: ${recipe.title} (${recipe.durationInSeconds}s)`);
