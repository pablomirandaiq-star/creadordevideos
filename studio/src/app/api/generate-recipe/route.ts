import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { generateRecipeWithAi } from "@/lib/ai-provider";
import type { AiClientSettings } from "@/lib/ai-settings";

const bodySchema = z.object({
  idea: z.string().min(3),
  systemPrompt: z.string().min(1),
  settings: z.object({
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
  }),
});

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  try {
    const json = await request.json();
    const parsed = bodySchema.parse(json);
    const settings = parsed.settings as AiClientSettings;

    const recipe = await generateRecipeWithAi({
      settings,
      idea: parsed.idea,
      systemPrompt: parsed.systemPrompt,
    });

    return NextResponse.json({
      recipe: {
        ...recipe,
        audioSrc: recipe.audioSrc || "audio/ejemplo-voz.mp3",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al generar la receta";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
