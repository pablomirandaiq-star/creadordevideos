import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { generateRecipeWithAi } from "@/lib/ai-provider";
import { getUserSettings, saveRecipe, saveWorkspace } from "@/lib/user-store";
import type { AiClientSettings } from "@/lib/ai-settings";

const bodySchema = z.object({
  idea: z.string().min(3),
  systemPrompt: z.string().min(1),
  settings: z
    .object({
      provider: z.enum([
        "openai",
        "gemini",
        "grok",
        "custom-openai-compatible",
      ]),
      model: z.string().min(1),
      apiKey: z.string().optional().default(""),
      baseURL: z.string().optional(),
      ttsProvider: z.enum(["none", "openai", "elevenlabs"]).optional(),
      ttsApiKey: z.string().optional(),
      ttsModel: z.string().optional(),
      ttsVoice: z.string().optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const json = await request.json();
    const parsed = bodySchema.parse(json);
    const savedSettings = await getUserSettings(viewer);
    const settings = {
      ...savedSettings,
      ...(parsed.settings as Partial<AiClientSettings> | undefined),
    } as AiClientSettings;

    const recipe = await generateRecipeWithAi({
      settings,
      idea: parsed.idea,
      systemPrompt: parsed.systemPrompt,
    });

    const normalized = {
      ...recipe,
      audioSrc: recipe.audioSrc || "audio/ejemplo-voz.mp3",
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
