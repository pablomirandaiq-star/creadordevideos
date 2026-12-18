import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { Recipe } from "@/remotion/schema/recipeSchema";
import { postProcessRecipeVideo } from "./ffmpeg-post";
import type { ViewerContext } from "./auth";
import {
  getMedia,
  mediaIdFromSrc,
  storeMedia,
  toBuffer,
} from "./user-store";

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

async function materializeAudio(
  viewer: ViewerContext,
  recipe: Recipe,
  jobDir: string,
): Promise<Recipe> {
  const mediaId = mediaIdFromSrc(recipe.audioSrc);
  if (!mediaId) return recipe;

  const media = await getMedia(viewer, mediaId);
  if (!media) {
    throw new Error("El audio de la receta no existe para este usuario.");
  }

  const ext = path.extname(media.filename) || ".mp3";
  const relative = `uploads/render-${mediaId}${ext}`;
  const absolutePublic = path.join(process.cwd(), "public", relative);
  await mkdir(path.dirname(absolutePublic), { recursive: true });
  await writeFile(absolutePublic, toBuffer(media.data));

  // Also keep a copy under jobDir for cleanup-friendly workflows.
  await writeFile(path.join(jobDir, `audio${ext}`), toBuffer(media.data));

  return { ...recipe, audioSrc: relative };
}

export async function renderRecipeMp4(args: {
  recipe: Recipe;
  jobId: string;
  viewer: ViewerContext;
}): Promise<{ downloadUrl: string; fileName: string; mediaId: string }> {
  const { recipe, jobId, viewer } = args;
  const jobDir = path.join(tmpdir(), `recipe-render-${jobId}`);
  await mkdir(jobDir, { recursive: true });

  const rawPath = path.join(jobDir, "raw.mp4");
  const finalPath = path.join(jobDir, "final.mp4");

  const recipeForRender = await materializeAudio(viewer, recipe, jobDir);
  const serveUrl = await getServeUrl();
  const inputProps = recipeForRender;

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

  const { readFile } = await import("node:fs/promises");
  const buffer = await readFile(finalPath);
  const stored = await storeMedia({
    viewer,
    kind: "video",
    filename: `${jobId}.mp4`,
    contentType: "video/mp4",
    data: buffer,
  });

  return {
    downloadUrl: stored.url,
    fileName: `${jobId}.mp4`,
    mediaId: stored.id,
  };
}
