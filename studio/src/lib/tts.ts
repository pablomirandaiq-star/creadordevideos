import { createOpenAI } from "@ai-sdk/openai";
import { generateSpeech } from "ai";
import type { AiClientSettings } from "./ai-settings";
import { isSafeElevenLabsVoiceId, LIMITS } from "./limits";

function resolveTtsKey(settings: AiClientSettings): string {
  if (settings.ttsApiKey?.trim()) {
    return settings.ttsApiKey.trim();
  }
  if (settings.ttsProvider === "openai") {
    return (
      process.env.OPENAI_TTS_API_KEY?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      ""
    );
  }
  if (settings.ttsProvider === "elevenlabs") {
    return process.env.ELEVENLABS_API_KEY?.trim() || "";
  }
  return "";
}

export async function synthesizeVoiceoverBuffer(args: {
  settings: AiClientSettings;
  script: string;
}): Promise<Buffer> {
  const { settings, script } = args;
  if (settings.ttsProvider === "none") {
    throw new Error("TTS no está configurado.");
  }
  if (script.length > LIMITS.ttsScriptMaxChars) {
    throw new Error("El guion de TTS es demasiado largo.");
  }

  const apiKey = resolveTtsKey(settings);
  if (!apiKey) {
    throw new Error("Falta API key de TTS.");
  }

  if (settings.ttsProvider === "openai") {
    const openai = createOpenAI({ apiKey });
    const voice = settings.ttsVoice?.trim() || "nova";
    if (!/^[a-zA-Z0-9_-]{2,32}$/.test(voice)) {
      throw new Error("Voz de OpenAI TTS inválida.");
    }
    const speech = await generateSpeech({
      model: openai.speech(settings.ttsModel?.trim() || "tts-1"),
      text: script,
      voice,
    });
    return Buffer.from(speech.audio.uint8Array);
  }

  if (settings.ttsProvider === "elevenlabs") {
    const voiceId = settings.ttsVoice?.trim() || "JBFqnCBsd6RMbwVWx9Mk";
    if (!isSafeElevenLabsVoiceId(voiceId)) {
      throw new Error("Voice ID de ElevenLabs inválido.");
    }
    const modelId = settings.ttsModel?.trim() || "eleven_multilingual_v2";
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(modelId)) {
      throw new Error("Modelo de ElevenLabs inválido.");
    }
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: script,
          model_id: modelId,
        }),
      },
    );

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(`ElevenLabs TTS falló: ${response.status} ${detail}`);
    }

    return Buffer.from(await response.arrayBuffer());
  }

  throw new Error(`Proveedor TTS no soportado: ${settings.ttsProvider}`);
}
