import { NextResponse } from "next/server";
import { privateHeaders, requireViewer } from "@/lib/auth";
import {
  getActiveRecipe,
  getUserSettings,
  getWorkspace,
  listPresets,
  listRecipes,
} from "@/lib/user-store";
import { DEFAULT_SYSTEM_PROMPT } from "@/lib/ai-settings";
import ejemploReceta from "@/remotion/ejemplo-receta.json";
import type { Recipe } from "@/remotion/schema/recipeSchema";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const [settings, presets, workspace, active, recipes] = await Promise.all([
    getUserSettings(viewer),
    listPresets(viewer),
    getWorkspace(viewer),
    getActiveRecipe(viewer),
    listRecipes(viewer),
  ]);

  const recipe = (active?.recipe as Recipe | undefined) ?? (ejemploReceta as Recipe);

  return NextResponse.json(
    {
      viewer: {
        name: viewer.name,
        email: viewer.email,
        stage: viewer.stage,
        simulated: viewer.stage === "local",
      },
      settings,
      presets,
      systemPrompt: workspace.systemPrompt || DEFAULT_SYSTEM_PROMPT,
      idea: workspace.ideaDraft || "",
      recipe,
      recipeId: active?.id ?? null,
      recipes: recipes.map((r) => ({
        id: r.id,
        title: r.title,
        isActive: r.is_active,
        updatedAt: r.updated_at,
      })),
    },
    { headers: privateHeaders },
  );
}
