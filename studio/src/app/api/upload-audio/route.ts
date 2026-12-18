import { NextResponse } from "next/server";
import path from "node:path";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { storeMedia } from "@/lib/user-store";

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

    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await storeMedia({
      viewer,
      kind: "audio",
      filename: file.name,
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
