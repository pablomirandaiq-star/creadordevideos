import { createOpenAI } from "@ai-sdk/openai";
import { generateSpeech } from "ai";
import type { AiClientSettings } from "./ai-settings";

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

  const apiKey = resolveTtsKey(settings);
  if (!apiKey) {
    throw new Error("Falta API key de TTS.");
  }

  if (settings.ttsProvider === "openai") {
    const openai = createOpenAI({ apiKey });
    const speech = await generateSpeech({
      model: openai.speech(settings.ttsModel?.trim() || "tts-1"),
      text: script,
      voice: settings.ttsVoice?.trim() || "nova",
    });
    return Buffer.from(speech.audio.uint8Array);
  }

  if (settings.ttsProvider === "elevenlabs") {
    const voiceId = settings.ttsVoice?.trim() || "JBFqnCBsd6RMbwVWx9Mk";
    const modelId = settings.ttsModel?.trim() || "eleven_multilingual_v2";
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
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
