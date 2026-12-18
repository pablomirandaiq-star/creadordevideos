import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { assertSameOrigin } from "@/lib/csrf";
import { recipeSchema } from "@/remotion/schema/recipeSchema";
import { renderRecipeMp4 } from "@/lib/remotion-render";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  try {
    const json = await request.json();
    const recipe = recipeSchema.parse(json.recipe ?? json);
    const jobId = randomUUID().slice(0, 10);

    const result = await renderRecipeMp4({ recipe, jobId });

    return NextResponse.json({
      downloadUrl: result.downloadUrl,
      fileName: result.fileName,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al renderizar el video";
    console.error("[render-video]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
