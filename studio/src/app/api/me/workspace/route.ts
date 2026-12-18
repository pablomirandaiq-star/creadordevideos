import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOrigin } from "@/lib/csrf";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { getWorkspace, saveWorkspace } from "@/lib/user-store";

const bodySchema = z.object({
  systemPrompt: z.string(),
  ideaDraft: z.string(),
});

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const workspace = await getWorkspace(viewer);
  return NextResponse.json({ workspace }, { headers: privateHeaders });
}

export async function PUT(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;

  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  try {
    const body = bodySchema.parse(await request.json());
    await saveWorkspace(viewer, body);
    return NextResponse.json({ ok: true }, { headers: privateHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No se pudo guardar el workspace";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
