import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { deletePreset, listPresets, upsertPreset } from "@/lib/user-store";

const presetSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  content: z.string().min(1),
});

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const presets = await listPresets(viewer);
  return NextResponse.json({ presets }, { headers: privateHeaders });
}

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const body = presetSchema.parse(await request.json());
    const preset = await upsertPreset(viewer, {
      id: body.id || crypto.randomUUID(),
      name: body.name,
      content: body.content,
    });
    return NextResponse.json({ preset }, { headers: privateHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo guardar el preset";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Falta id" }, { status: 400 });
  }
  await deletePreset(viewer, id);
  return NextResponse.json({ ok: true }, { headers: privateHeaders });
}
