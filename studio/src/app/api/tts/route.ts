import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { getUserSettings, storeMedia } from "@/lib/user-store";
import { synthesizeVoiceoverBuffer } from "@/lib/tts";
import { LIMITS } from "@/lib/limits";

const bodySchema = z.object({
  script: z.string().min(1).max(LIMITS.ttsScriptMaxChars),
});

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const json = await request.json();
    const parsed = bodySchema.parse(json);
    const settings = await getUserSettings(viewer);

    const buffer = await synthesizeVoiceoverBuffer({
      settings,
      script: parsed.script,
    });

    if (buffer.byteLength > LIMITS.uploadMaxBytes) {
      return NextResponse.json(
        { error: "El audio TTS supera el tamaño máximo permitido." },
        { status: 400 },
      );
    }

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
