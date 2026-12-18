import { requireIdentity } from "../../cursor/identity";

export type ViewerContext = {
  sub: string;
  name: string;
  email: string;
  stage: string;
};

export async function requireViewer(
  request: Request,
): Promise<ViewerContext | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const stage = identity.simulated
    ? "local"
    : identity.stage === "preview"
      ? "preview"
      : "production";

  return {
    sub: identity.sub,
    name: identity.name || "Usuario",
    email: identity.email || "",
    stage,
  };
}

export const privateHeaders = {
  "cache-control": "private, no-store",
};
