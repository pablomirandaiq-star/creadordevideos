import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { recipeSchema } from "@/remotion/schema/recipeSchema";
import {
  getActiveRecipe,
  listRecipes,
  saveRecipe,
} from "@/lib/user-store";

const saveSchema = z.object({
  id: z.string().optional(),
  recipe: recipeSchema,
  makeActive: z.boolean().optional(),
});

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const [recipes, active] = await Promise.all([
    listRecipes(viewer),
    getActiveRecipe(viewer),
  ]);

  return NextResponse.json(
    {
      recipes,
      activeRecipe: active,
    },
    { headers: privateHeaders },
  );
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const body = saveSchema.parse(await request.json());
    const saved = await saveRecipe(viewer, body.recipe, {
      id: body.id,
      makeActive: body.makeActive ?? true,
    });
    return NextResponse.json(saved, { headers: privateHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo guardar la receta";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
