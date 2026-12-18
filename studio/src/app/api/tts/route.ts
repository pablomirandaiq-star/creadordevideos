import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { synthesizeVoiceover } from "@/lib/tts";
import type { AiClientSettings } from "@/lib/ai-settings";

const bodySchema = z.object({
  script: z.string().min(1),
  settings: z.object({
    provider: z.enum([
      "openai",
      "gemini",
      "grok",
      "custom-openai-compatible",
    ]),
    model: z.string(),
    apiKey: z.string().optional().default(""),
    baseURL: z.string().optional(),
    ttsProvider: z.enum(["none", "openai", "elevenlabs"]),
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
    const jobId = randomUUID().slice(0, 8);

    const result = await synthesizeVoiceover({
      settings: parsed.settings as AiClientSettings,
      script: parsed.script,
      jobId,
    });

    return NextResponse.json({
      audioSrc: result.relativePath,
      url: `/${result.relativePath}`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al generar TTS";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
