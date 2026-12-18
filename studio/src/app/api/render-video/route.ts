import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { recipeSchema } from "@/remotion/schema/recipeSchema";
import { renderRecipeMp4 } from "@/lib/remotion-render";
import { saveRecipe } from "@/lib/user-store";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const json = await request.json();
    const recipe = recipeSchema.parse(json.recipe ?? json);
    const jobId = randomUUID().slice(0, 10);

    // Persist the recipe the user is rendering.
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
  }
}
