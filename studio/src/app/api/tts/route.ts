import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { getUserSettings, storeMedia } from "@/lib/user-store";
import { synthesizeVoiceoverBuffer } from "@/lib/tts";
import type { AiClientSettings } from "@/lib/ai-settings";

const bodySchema = z.object({
  script: z.string().min(1),
  settings: z
    .object({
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
    const saved = await getUserSettings(viewer);
    const settings = (parsed.settings as AiClientSettings | undefined) ?? saved;

    const buffer = await synthesizeVoiceoverBuffer({
      settings,
      script: parsed.script,
    });

    const stored = await storeMedia({
      viewer,
      kind: "audio",
      filename: `tts-${randomUUID().slice(0, 8)}.mp3`,
      contentType: "audio/mpeg",
      data: buffer,
    });

    return NextResponse.json(
      {
        audioSrc: stored.audioSrc,
        url: stored.url,
        id: stored.id,
      },
      { headers: privateHeaders },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al generar TTS";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
