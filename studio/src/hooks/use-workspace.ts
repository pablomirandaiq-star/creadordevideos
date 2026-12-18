"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_SYSTEM_PROMPT,
  type AiClientSettings,
  type PromptPreset,
} from "@/lib/ai-settings";
import type { Recipe } from "@/remotion/schema/recipeSchema";
import ejemploReceta from "@/remotion/ejemplo-receta.json";

type ViewerInfo = {
  name: string;
  email: string;
  stage: string;
  simulated: boolean;
};

type RecipeSummary = {
  id: string;
  title: string;
  isActive: boolean;
  updatedAt: string;
};

export function useWorkspace() {
  const [hydrated, setHydrated] = useState(false);
  const [viewer, setViewer] = useState<ViewerInfo | null>(null);
  const [settings, setSettings] = useState<AiClientSettings>(DEFAULT_AI_SETTINGS);
  const [presets, setPresets] = useState<PromptPreset[]>([]);
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [idea, setIdea] = useState(
    "Pasta al ajo y aceite para un reel de 40 segundos",
  );
  const [recipe, setRecipe] = useState<Recipe>(ejemploReceta as Recipe);
  const [recipeId, setRecipeId] = useState<string | null>(null);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/me", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("No se pudo cargar el workspace del usuario");
    }
    const data = await res.json();
    setViewer(data.viewer);
    setSettings({ ...DEFAULT_AI_SETTINGS, ...data.settings });
    setPresets(data.presets ?? []);
    setSystemPrompt(data.systemPrompt || DEFAULT_SYSTEM_PROMPT);
    if (data.idea) setIdea(data.idea);
    if (data.recipe) setRecipe(data.recipe);
    setRecipeId(data.recipeId ?? null);
    setRecipes(data.recipes ?? []);
  }, []);

  useEffect(() => {
    refresh()
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : "Error de carga");
      })
      .finally(() => setHydrated(true));
  }, [refresh]);

  const saveSettings = async (next: AiClientSettings) => {
    setSettings(next);
    await fetch("/api/me/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
  };

  const savePresets = async (next: PromptPreset[]) => {
    setPresets(next);
  };

  const addPreset = async (preset: PromptPreset) => {
    const res = await fetch("/api/me/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(preset),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "No se pudo guardar preset");
    setPresets((prev) => {
      const without = prev.filter((p) => p.id !== data.preset.id);
      return [...without, data.preset];
    });
    return data.preset as PromptPreset;
  };

  const persistRecipe = useCallback(
    async (next: Recipe, id?: string | null) => {
      const res = await fetch("/api/me/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: id ?? recipeId ?? undefined,
          recipe: next,
          makeActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar la receta");
      setRecipeId(data.id);
      return data.id as string;
    },
    [recipeId],
  );

  const updateRecipe = (next: Recipe) => {
    setRecipe(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persistRecipe(next).catch(() => undefined);
    }, 700);
  };

  const persistWorkspace = useCallback(
    async (nextIdea: string, nextPrompt: string) => {
      await fetch("/api/me/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideaDraft: nextIdea,
          systemPrompt: nextPrompt,
        }),
      });
    },
    [],
  );

  const updateIdea = (value: string) => {
    setIdea(value);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persistWorkspace(value, systemPrompt).catch(() => undefined);
    }, 700);
  };

  const updateSystemPrompt = (value: string) => {
    setSystemPrompt(value);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persistWorkspace(idea, value).catch(() => undefined);
    }, 700);
  };

  return {
    hydrated,
    loadError,
    viewer,
    settings,
    saveSettings,
    presets,
    savePresets,
    addPreset,
    systemPrompt,
    setSystemPrompt: updateSystemPrompt,
    idea,
    setIdea: updateIdea,
    recipe,
    setRecipe: updateRecipe,
    recipeId,
    setRecipeId,
    recipes,
    persistRecipe,
    refresh,
  };
}
