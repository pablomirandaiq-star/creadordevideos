import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { generateRecipeWithAi } from "@/lib/ai-provider";
import { getUserSettings, saveRecipe, saveWorkspace } from "@/lib/user-store";
import { LIMITS } from "@/lib/limits";

const bodySchema = z.object({
  idea: z.string().min(3).max(LIMITS.ideaMaxChars),
  systemPrompt: z.string().min(1).max(LIMITS.systemPromptMaxChars),
});

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const json = await request.json();
    const parsed = bodySchema.parse(json);
    // Only trusted settings from the viewer's saved workspace (never from the body).
    const settings = await getUserSettings(viewer);

    const recipe = await generateRecipeWithAi({
      settings,
      idea: parsed.idea,
      systemPrompt: parsed.systemPrompt,
    });

    const normalized = {
      ...recipe,
      audioSrc: recipe.audioSrc || "audio/ejemplo-voz.mp3",
      durationInSeconds: Math.min(
        Math.max(recipe.durationInSeconds, 1),
        LIMITS.recipeMaxSeconds,
      ),
      ingredients: recipe.ingredients.slice(0, LIMITS.recipeMaxIngredients),
      steps: recipe.steps.slice(0, LIMITS.recipeMaxSteps),
      captions: (recipe.captions ?? []).slice(0, LIMITS.recipeMaxCaptions),
    };

    const saved = await saveRecipe(viewer, normalized, { makeActive: true });
    await saveWorkspace(viewer, {
      systemPrompt: parsed.systemPrompt,
      ideaDraft: parsed.idea,
    });

    return NextResponse.json(
      {
        recipe: normalized,
        recipeId: saved.id,
      },
      { headers: privateHeaders },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al generar la receta";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
