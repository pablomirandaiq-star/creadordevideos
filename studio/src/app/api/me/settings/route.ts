import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { getUserSettings, saveUserSettings } from "@/lib/user-store";
import type { AiClientSettings } from "@/lib/ai-settings";

const settingsSchema = z.object({
  provider: z.enum([
    "openai",
    "gemini",
    "grok",
    "custom-openai-compatible",
  ]),
  model: z.string().min(1),
  apiKey: z.string(),
  baseURL: z.string().optional(),
  ttsProvider: z.enum(["none", "openai", "elevenlabs"]),
  ttsApiKey: z.string().optional(),
  ttsModel: z.string().optional(),
  ttsVoice: z.string().optional(),
});

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const settings = await getUserSettings(viewer);
  return NextResponse.json({ settings }, { headers: privateHeaders });
}

export async function PUT(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const body = settingsSchema.parse(await request.json());
    await saveUserSettings(viewer, body as AiClientSettings);
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo guardar settings";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
