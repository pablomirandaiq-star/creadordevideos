import path from "node:path";
import { mkdir, writeFile, readFile } from "node:fs/promises";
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
import { isSafeAudioSrc, LIMITS } from "./limits";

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
  if (!isSafeAudioSrc(recipe.audioSrc)) {
    throw new Error("audioSrc no permitido.");
  }

  const mediaId = mediaIdFromSrc(recipe.audioSrc);
  if (mediaId) {
    const media = await getMedia(viewer, mediaId);
    if (!media) {
      throw new Error("El audio de la receta no existe para este usuario.");
    }
    if (media.kind !== "audio") {
      throw new Error("El asset indicado no es audio.");
    }

    const ext = path.extname(media.filename) || ".mp3";
    if (![".mp3", ".wav", ".m4a"].includes(ext.toLowerCase())) {
      throw new Error("Formato de audio no permitido.");
    }

    const relative = `uploads/render-${mediaId}${ext}`;
    const absolutePublic = path.join(process.cwd(), "public", relative);
    await mkdir(path.dirname(absolutePublic), { recursive: true });
    const data = toBuffer(media.data);
    if (data.byteLength > LIMITS.uploadMaxBytes) {
      throw new Error("Audio demasiado grande para renderizar.");
    }
    await writeFile(absolutePublic, data);
    await writeFile(path.join(jobDir, `audio${ext}`), data);
    return { ...recipe, audioSrc: relative };
  }

  // Bundled public asset under audio/ or uploads/ only
  const publicPath = path.join(process.cwd(), "public", recipe.audioSrc);
  const resolved = path.resolve(publicPath);
  const publicRoot = path.resolve(path.join(process.cwd(), "public"));
  if (!resolved.startsWith(publicRoot + path.sep)) {
    throw new Error("Ruta de audio inválida.");
  }

  return recipe;
}

export async function renderRecipeMp4(args: {
  recipe: Recipe;
  jobId: string;
  viewer: ViewerContext;
}): Promise<{ downloadUrl: string; fileName: string; mediaId: string }> {
  const { recipe, jobId, viewer } = args;

  if (recipe.durationInSeconds > LIMITS.recipeMaxSeconds) {
    throw new Error(`La duración máxima es ${LIMITS.recipeMaxSeconds}s.`);
  }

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

  const buffer = await readFile(finalPath);
  if (buffer.byteLength > 80 * 1024 * 1024) {
    throw new Error("El video renderizado supera el tamaño máximo.");
  }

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
