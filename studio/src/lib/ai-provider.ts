import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import { generateText, Output, type LanguageModel } from "ai";
import type { AiClientSettings } from "./ai-settings";
import { aiRecipeSchema, type AiRecipe } from "@/remotion/schema/recipeSchema";
import { isSafePublicHttpsUrl } from "./limits";

/**
 * Resolve API key without ever pairing a server env key with a caller-controlled baseURL.
 */
function resolveApiKey(settings: AiClientSettings): string {
  if (settings.apiKey?.trim()) {
    return settings.apiKey.trim();
  }

  // Custom endpoints never fall back to the server key unless the baseURL
  // also comes exclusively from the server environment (handled below).
  if (settings.provider === "custom-openai-compatible") {
    return "";
  }

  switch (settings.provider) {
    case "openai":
      return process.env.OPENAI_API_KEY?.trim() ?? "";
    case "gemini":
      return process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ?? "";
    case "grok":
      return process.env.XAI_API_KEY?.trim() ?? "";
    default:
      return "";
  }
}

export function createLanguageModel(settings: AiClientSettings): LanguageModel {
  const modelId = settings.model.trim() || "gpt-4o";

  switch (settings.provider) {
    case "openai": {
      const apiKey = resolveApiKey(settings);
      if (!apiKey) {
        throw new Error(
          "Falta API key de OpenAI. Guardala en Settings o configurá OPENAI_API_KEY.",
        );
      }
      return createOpenAI({ apiKey })(modelId);
    }
    case "gemini": {
      const apiKey = resolveApiKey(settings);
      if (!apiKey) {
        throw new Error(
          "Falta API key de Gemini. Guardala en Settings o configurá GOOGLE_GENERATIVE_AI_API_KEY.",
        );
      }
      return createGoogleGenerativeAI({ apiKey })(modelId);
    }
    case "grok": {
      const apiKey = resolveApiKey(settings);
      if (!apiKey) {
        throw new Error(
          "Falta API key de Grok. Guardala en Settings o configurá XAI_API_KEY.",
        );
      }
      return createXai({ apiKey })(modelId);
    }
    case "custom-openai-compatible": {
      const userKey = settings.apiKey?.trim() ?? "";
      const envKey = process.env.CUSTOM_OPENAI_API_KEY?.trim() ?? "";
      const envBase = process.env.CUSTOM_OPENAI_BASE_URL?.trim() ?? "";
      const userBase = settings.baseURL?.trim() ?? "";

      // Path A: caller-owned key + caller baseURL (validated https public)
      if (userKey) {
        if (!userBase || !isSafePublicHttpsUrl(userBase)) {
          throw new Error(
            "Custom OpenAI-compatible requiere un baseURL https público válido junto a tu API key.",
          );
        }
        return createOpenAI({ apiKey: userKey, baseURL: userBase })(modelId);
      }

      // Path B: server key only with server-configured baseURL (never user baseURL)
      if (envKey && envBase && isSafePublicHttpsUrl(envBase)) {
        return createOpenAI({ apiKey: envKey, baseURL: envBase })(modelId);
      }

      throw new Error(
        "Custom OpenAI-compatible: guardá tu API key + baseURL en Settings, o configurá CUSTOM_OPENAI_API_KEY y CUSTOM_OPENAI_BASE_URL juntos en el servidor.",
      );
    }
    default:
      throw new Error(`Proveedor no soportado: ${settings.provider}`);
  }
}

export async function generateRecipeWithAi(args: {
  settings: AiClientSettings;
  idea: string;
  systemPrompt: string;
}): Promise<AiRecipe> {
  const model = createLanguageModel(args.settings);

  const result = await generateText({
    model,
    output: Output.object({ schema: aiRecipeSchema }),
    system: args.systemPrompt,
    prompt: `Generá el JSON de la receta a partir de esta idea o texto crudo:\n\n${args.idea}`,
  });

  if (!result.output) {
    throw new Error("La IA no devolvió un objeto de receta válido.");
  }

  return result.output;
}
