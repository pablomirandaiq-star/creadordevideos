import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { recipeSchema } from "@/remotion/schema/recipeSchema";
import { renderRecipeMp4 } from "@/lib/remotion-render";
import { saveRecipe } from "@/lib/user-store";
import {
  acquireRenderLock,
  isSafeAudioSrc,
  LIMITS,
  releaseRenderLock,
} from "@/lib/limits";

const renderBodySchema = recipeSchema
  .extend({
    title: recipeSchema.shape.title.max(120),
    durationInSeconds: recipeSchema.shape.durationInSeconds.max(
      LIMITS.recipeMaxSeconds,
    ),
    voiceoverScript: recipeSchema.shape.voiceoverScript,
    ingredients: recipeSchema.shape.ingredients.max(LIMITS.recipeMaxIngredients),
    steps: recipeSchema.shape.steps.max(LIMITS.recipeMaxSteps),
    captions: recipeSchema.shape.captions,
  })
  .superRefine((recipe, ctx) => {
    if (!isSafeAudioSrc(recipe.audioSrc)) {
      ctx.addIssue({
        code: "custom",
        message: "audioSrc no permitido",
        path: ["audioSrc"],
      });
    }
    if ((recipe.captions?.length ?? 0) > LIMITS.recipeMaxCaptions) {
      ctx.addIssue({
        code: "custom",
        message: "Demasiados captions",
        path: ["captions"],
      });
    }
  });

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  if (!acquireRenderLock(viewer.sub)) {
    return NextResponse.json(
      { error: "Ya hay un render en curso para tu usuario. Esperá a que termine." },
      { status: 429 },
    );
  }

  try {
    const json = await request.json();
    const recipe = renderBodySchema.parse(json.recipe ?? json);
    const jobId = randomUUID().slice(0, 10);

    await saveRecipe(viewer, recipe, {
      id: typeof json.recipeId === "string" ? json.recipeId : undefined,
      makeActive: true,
    });

    const result = await renderRecipeMp4({ recipe, jobId, viewer });

    return NextResponse.json(
      {
        downloadUrl: result.downloadUrl,
        fileName: result.fileName,
        mediaId: result.mediaId,
      },
      { headers: privateHeaders },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al renderizar el video";
    console.error("[render-video]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    releaseRenderLock(viewer.sub);
  }
}
