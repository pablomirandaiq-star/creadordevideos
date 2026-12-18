import path from "node:path";
import { mkdir } from "node:fs/promises";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { Recipe } from "@/remotion/schema/recipeSchema";
import { postProcessRecipeVideo } from "./ffmpeg-post";

let cachedServeUrl: string | null = null;

async function getServeUrl(): Promise<string> {
  if (cachedServeUrl) return cachedServeUrl;

  const entryPoint = path.join(process.cwd(), "src/remotion/index.ts");
  cachedServeUrl = await bundle({
    entryPoint,
    webpackOverride: (config) => config,
  });
  return cachedServeUrl;
}

export async function renderRecipeMp4(args: {
  recipe: Recipe;
  jobId: string;
}): Promise<{ downloadUrl: string; fileName: string }> {
  const { recipe, jobId } = args;
  const rendersDir = path.join(process.cwd(), "public", "renders");
  const tmpDir = path.join(process.cwd(), "tmp", "renders");
  await mkdir(rendersDir, { recursive: true });
  await mkdir(tmpDir, { recursive: true });

  const rawPath = path.join(tmpDir, `${jobId}-raw.mp4`);
  const finalName = `${jobId}.mp4`;
  const finalPath = path.join(rendersDir, finalName);

  const serveUrl = await getServeUrl();
  const inputProps = recipe;

  const composition = await selectComposition({
    serveUrl,
    id: "RecipeVideo",
    inputProps,
  });

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: rawPath,
    inputProps,
    pixelFormat: "yuv420p",
    audioCodec: "aac",
    licenseKey: process.env.REMOTION_LICENSE_KEY || "free-license",
    isProduction: false,
  });

  postProcessRecipeVideo({
    inputPath: rawPath,
    outputPath: finalPath,
  });

  return {
    downloadUrl: `/renders/${finalName}`,
    fileName: finalName,
  };
}
