import { NextResponse } from "next/server";
import path from "node:path";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { storeMedia } from "@/lib/user-store";
import { LIMITS } from "@/lib/limits";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (![".mp3", ".wav", ".m4a"].includes(ext)) {
      return NextResponse.json(
        { error: "Solo se permiten .mp3, .wav o .m4a" },
        { status: 400 },
      );
    }

    if (file.size <= 0 || file.size > LIMITS.uploadMaxBytes) {
      return NextResponse.json(
        {
          error: `El archivo debe pesar entre 1 byte y ${Math.floor(LIMITS.uploadMaxBytes / (1024 * 1024))} MB`,
        },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength > LIMITS.uploadMaxBytes) {
      return NextResponse.json(
        { error: "Archivo demasiado grande" },
        { status: 400 },
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const stored = await storeMedia({
      viewer,
      kind: "audio",
      filename: safeName || `audio${ext}`,
      contentType: file.type || "audio/mpeg",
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
      error instanceof Error ? error.message : "Error al subir audio";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
