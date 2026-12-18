"use client";

import { useEffect, useState } from "react";
import {
  AI_SETTINGS_STORAGE_KEY,
  DEFAULT_AI_SETTINGS,
  PROMPT_PRESETS_STORAGE_KEY,
  type AiClientSettings,
  type PromptPreset,
} from "@/lib/ai-settings";

export function useAiSettings() {
  const [settings, setSettings] = useState<AiClientSettings>(DEFAULT_AI_SETTINGS);
  const [presets, setPresets] = useState<PromptPreset[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(AI_SETTINGS_STORAGE_KEY);
      if (raw) {
        setSettings({ ...DEFAULT_AI_SETTINGS, ...JSON.parse(raw) });
      }
      const presetsRaw = localStorage.getItem(PROMPT_PRESETS_STORAGE_KEY);
      if (presetsRaw) {
        setPresets(JSON.parse(presetsRaw) as PromptPreset[]);
      }
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  const saveSettings = (next: AiClientSettings) => {
    setSettings(next);
    localStorage.setItem(AI_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  };

  const savePresets = (next: PromptPreset[]) => {
    setPresets(next);
    localStorage.setItem(PROMPT_PRESETS_STORAGE_KEY, JSON.stringify(next));
  };

  return { settings, saveSettings, presets, savePresets, hydrated };
}
