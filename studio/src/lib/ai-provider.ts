import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createXai } from "@ai-sdk/xai";
import { generateText, Output, type LanguageModel } from "ai";
import type { AiClientSettings } from "./ai-settings";
import { aiRecipeSchema, type AiRecipe } from "@/remotion/schema/recipeSchema";

function resolveApiKey(settings: AiClientSettings): string {
  if (settings.apiKey?.trim()) {
    return settings.apiKey.trim();
  }

  switch (settings.provider) {
    case "openai":
      return process.env.OPENAI_API_KEY?.trim() ?? "";
    case "gemini":
      return process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ?? "";
    case "grok":
      return process.env.XAI_API_KEY?.trim() ?? "";
    case "custom-openai-compatible":
      return process.env.CUSTOM_OPENAI_API_KEY?.trim() ?? "";
    default:
      return "";
  }
}

export function createLanguageModel(settings: AiClientSettings): LanguageModel {
  const apiKey = resolveApiKey(settings);
  if (!apiKey) {
    throw new Error(
      "Falta API key. Configurala en Settings o en las variables de entorno del servidor.",
    );
  }

  const modelId = settings.model.trim() || "gpt-4o";

  switch (settings.provider) {
    case "openai": {
      const openai = createOpenAI({ apiKey });
      return openai(modelId);
    }
    case "gemini": {
      const google = createGoogleGenerativeAI({ apiKey });
      return google(modelId);
    }
    case "grok": {
      const xai = createXai({ apiKey });
      return xai(modelId);
    }
    case "custom-openai-compatible": {
      const baseURL =
        settings.baseURL?.trim() ||
        process.env.CUSTOM_OPENAI_BASE_URL?.trim() ||
        undefined;
      if (!baseURL) {
        throw new Error(
          "Para custom-openai-compatible necesitás un baseURL (Settings o CUSTOM_OPENAI_BASE_URL).",
        );
      }
      const openai = createOpenAI({ apiKey, baseURL });
      return openai(modelId);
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
