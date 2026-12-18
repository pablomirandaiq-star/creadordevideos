import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { assertSameOrigin } from "@/lib/csrf";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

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

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    const fileName = `upload-${randomUUID().slice(0, 8)}${ext}`;
    const absolutePath = path.join(uploadsDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(absolutePath, buffer);

    const relativePath = `uploads/${fileName}`;
    return NextResponse.json({
      audioSrc: relativePath,
      url: `/${relativePath}`,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al subir audio";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
