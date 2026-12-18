import { NextResponse } from "next/server";
import { privateHeaders, requireViewer } from "@/lib/auth";
import { getMedia, toBuffer } from "@/lib/user-store";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const { id } = await params;
  const media = await getMedia(viewer, id);
  if (!media) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const buffer = toBuffer(media.data);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      ...privateHeaders,
      "content-type": media.content_type,
      "content-disposition": `inline; filename="${media.filename}"`,
      "content-length": String(buffer.byteLength),
    },
  });
}
