export type AiProvider =
  | "openai"
  | "gemini"
  | "grok"
  | "custom-openai-compatible";

export type TtsProvider = "none" | "openai" | "elevenlabs";

export type AiClientSettings = {
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseURL?: string;
  ttsProvider: TtsProvider;
  ttsApiKey?: string;
  ttsModel?: string;
  ttsVoice?: string;
};

export const AI_SETTINGS_STORAGE_KEY = "recipe-video-studio:ai-settings";
export const PROMPT_PRESETS_STORAGE_KEY = "recipe-video-studio:prompt-presets";

export const DEFAULT_AI_SETTINGS: AiClientSettings = {
  provider: "openai",
  model: "gpt-4o",
  apiKey: "",
  baseURL: "",
  ttsProvider: "none",
  ttsApiKey: "",
  ttsModel: "tts-1",
  ttsVoice: "nova",
};

export const PROVIDER_DEFAULT_MODELS: Record<AiProvider, string> = {
  openai: "gpt-4o",
  gemini: "gemini-2.5-flash",
  grok: "grok-2-latest",
  "custom-openai-compatible": "gpt-4o",
};

export type PromptPreset = {
  id: string;
  name: string;
  content: string;
};

export const DEFAULT_SYSTEM_PROMPT = `Sos un guionista de videos cortos de cocina para Reels/TikTok/Shorts.
Devolvé SOLO datos estructurados de una receta vertical (9:16).
Reglas:
- Español rioplatense, tono claro y cercano.
- durationInSeconds entre 30 y 60.
- audioSrc vacío o "audio/ejemplo-voz.mp3" si no hay audio.
- voiceoverScript: narración completa lista para TTS, natural y sincronizable.
- ingredients: 4–7 ítems con startAtSec creciente (tras el intro).
- steps: 3–5 pasos con startAtSec y durationSec coherentes.
- captions: frases cortas alineadas al guion.
- accentColor y backgroundColor en hex (#RRGGBB), contraste legible en móvil.
- No inventes marcas; cantidades realistas.`;
