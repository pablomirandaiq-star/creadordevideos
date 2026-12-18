export const LIMITS = {
  ideaMaxChars: 8_000,
  systemPromptMaxChars: 12_000,
  ttsScriptMaxChars: 4_000,
  uploadMaxBytes: 8 * 1024 * 1024,
  recipeMaxSeconds: 90,
  recipeMaxIngredients: 20,
  recipeMaxSteps: 20,
  recipeMaxCaptions: 40,
  maxConcurrentRendersPerUser: 1,
} as const;

const renderLocks = new Map<string, number>();

export function acquireRenderLock(userSub: string): boolean {
  const current = renderLocks.get(userSub) ?? 0;
  if (current >= LIMITS.maxConcurrentRendersPerUser) return false;
  renderLocks.set(userSub, current + 1);
  return true;
}

export function releaseRenderLock(userSub: string): void {
  const current = renderLocks.get(userSub) ?? 0;
  if (current <= 1) renderLocks.delete(userSub);
  else renderLocks.set(userSub, current - 1);
}

/** Only allow https URLs to public hosts (no localhost / private IPs). */
export function isSafePublicHttpsUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return false;
  }
  // Block obvious private / link-local ranges
  if (/^(10\.|192\.168\.|169\.254\.)/.test(host)) return false;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
  return true;
}

export function isSafeAudioSrc(audioSrc: string): boolean {
  if (!audioSrc || audioSrc.length > 200) return false;
  if (audioSrc.startsWith("media:")) {
    return /^media:[a-zA-Z0-9_-]{8,64}$/.test(audioSrc);
  }
  // Bundled public assets only (no .., no absolute URLs)
  if (audioSrc.includes("..") || audioSrc.includes("\\")) return false;
  if (audioSrc.startsWith("http://") || audioSrc.startsWith("https://")) {
    return false;
  }
  if (audioSrc.startsWith("/") || audioSrc.startsWith("file:")) return false;
  return /^(audio|uploads)\/[a-zA-Z0-9._-]+$/.test(audioSrc);
}

export function isSafeElevenLabsVoiceId(voiceId: string): boolean {
  return /^[a-zA-Z0-9]{10,64}$/.test(voiceId);
}
