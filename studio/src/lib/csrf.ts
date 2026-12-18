import { NextResponse } from "next/server";

/**
 * Refuse cross-site state-changing requests.
 * When Sec-Fetch-Site is present: only same-origin / none.
 * When missing: refuse if Origin is missing or "null".
 */
export function assertSameOrigin(request: Request): NextResponse | null {
  const site = request.headers.get("sec-fetch-site");
  if (site) {
    if (site !== "same-origin" && site !== "none") {
      return NextResponse.json(
        { error: "Cross-site request blocked" },
        { status: 403 },
      );
    }
    return null;
  }

  const origin = request.headers.get("origin");
  if (!origin || origin === "null") {
    return NextResponse.json(
      { error: "Cross-site request blocked" },
      { status: 403 },
    );
  }
  return null;
}
