import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

function pythonBin(): string {
  for (const candidate of ["python3", "python"]) {
    const check = spawnSync(/*turbopackIgnore: true*/ candidate, ["--version"], {
      stdio: "ignore",
    });
    if (check.status === 0) return candidate;
  }
  throw new Error("Python 3 no disponible para ffmpeg-skill.");
}

function run(python: string, script: string, args: string[]) {
  const result = spawnSync(python, [script, ...args], {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(
      result.stderr || result.stdout || `ffmpeg-skill falló: ${script}`,
    );
  }
  return result.stdout;
}

export function postProcessRecipeVideo(args: {
  inputPath: string;
  outputPath: string;
}): void {
  const scriptsDir = path.join(homedir(), ".cursor/skills/ffmpeg-skill/scripts");
  const audioPy = path.join(scriptsDir, "audio.py");
  const loudnessPy = path.join(scriptsDir, "loudness.py");
  const exportPy = path.join(scriptsDir, "export.py");

  if (!existsSync(exportPy)) {
    throw new Error(
      "ffmpeg-skill no encontrado. Ejecutá: npx ffmpeg-skill --cursor",
    );
  }

  const python = pythonBin();
  const dir = path.dirname(args.outputPath);
  const voicePath = path.join(dir, `voice-${path.basename(args.outputPath)}`);
  const loudPath = path.join(dir, `loud-${path.basename(args.outputPath)}`);

  run(python, audioPy, [
    args.inputPath,
    "--voice",
    "light",
    "--stereo",
    "-o",
    voicePath,
    "--overwrite",
    "--json-brief",
  ]);

  run(python, loudnessPy, [
    voicePath,
    "-I",
    "-14",
    "--tp",
    "-1",
    "-o",
    loudPath,
    "--overwrite",
    "--json-brief",
  ]);

  run(python, exportPy, [
    loudPath,
    "--preset",
    "reels",
    "--no-scale",
    "--no-normalize",
    "-o",
    args.outputPath,
    "--overwrite",
    "--json-brief",
  ]);
}
