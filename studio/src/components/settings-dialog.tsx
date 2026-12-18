"use client";

import {
  DEFAULT_AI_SETTINGS,
  PROVIDER_DEFAULT_MODELS,
  type AiClientSettings,
  type AiProvider,
  type TtsProvider,
} from "@/lib/ai-settings";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

type SettingsDialogProps = {
  settings: AiClientSettings;
  onSave: (settings: AiClientSettings) => void;
};

export function SettingsDialog({ settings, onSave }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(settings);

  const openDialog = (next: boolean) => {
    if (next) setDraft(settings);
    setOpen(next);
  };

  const update = <K extends keyof AiClientSettings>(
    key: K,
    value: AiClientSettings[K],
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={openDialog}>
      <DialogTrigger render={<Button variant="outline" />}>
        Settings IA
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configuración de IA</DialogTitle>
          <DialogDescription>
            La configuración se guarda en el servidor, asociada a tu usuario.
            También podés usar variables en `.env.local` / App Secrets como
            fallback.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Proveedor</Label>
            <Select
              value={draft.provider}
              onValueChange={(value) => {
                const provider = value as AiProvider;
                setDraft((prev) => ({
                  ...prev,
                  provider,
                  model: PROVIDER_DEFAULT_MODELS[provider],
                }));
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai">OpenAI</SelectItem>
                <SelectItem value="gemini">Google Gemini</SelectItem>
                <SelectItem value="grok">xAI Grok</SelectItem>
                <SelectItem value="custom-openai-compatible">
                  Custom OpenAI-compatible
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="model">Modelo</Label>
            <Input
              id="model"
              value={draft.model}
              onChange={(e) => update("model", e.target.value)}
              placeholder="gpt-4o"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="apiKey">API Key</Label>
            <Input
              id="apiKey"
              type="password"
              autoComplete="off"
              value={draft.apiKey}
              onChange={(e) => update("apiKey", e.target.value)}
              placeholder="sk-… (opcional si hay env)"
            />
          </div>

          {draft.provider === "custom-openai-compatible" ? (
            <div className="grid gap-2">
              <Label htmlFor="baseURL">Base URL</Label>
              <Input
                id="baseURL"
                value={draft.baseURL ?? ""}
                onChange={(e) => update("baseURL", e.target.value)}
                placeholder="https://api.ejemplo.com/v1"
              />
            </div>
          ) : null}

          <div className="border-t pt-4">
            <p className="mb-3 text-sm font-medium">Voz en off (TTS)</p>
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label>Proveedor TTS</Label>
                <Select
                  value={draft.ttsProvider}
                  onValueChange={(value) =>
                    update("ttsProvider", value as TtsProvider)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Manual (subir audio)</SelectItem>
                    <SelectItem value="openai">OpenAI TTS</SelectItem>
                    <SelectItem value="elevenlabs">ElevenLabs</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {draft.ttsProvider !== "none" ? (
                <>
                  <div className="grid gap-2">
                    <Label htmlFor="ttsApiKey">API Key TTS</Label>
                    <Input
                      id="ttsApiKey"
                      type="password"
                      autoComplete="off"
                      value={draft.ttsApiKey ?? ""}
                      onChange={(e) => update("ttsApiKey", e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="ttsModel">Modelo TTS</Label>
                    <Input
                      id="ttsModel"
                      value={draft.ttsModel ?? ""}
                      onChange={(e) => update("ttsModel", e.target.value)}
                      placeholder={
                        draft.ttsProvider === "elevenlabs"
                          ? "eleven_multilingual_v2"
                          : "tts-1"
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="ttsVoice">Voz / Voice ID</Label>
                    <Input
                      id="ttsVoice"
                      value={draft.ttsVoice ?? ""}
                      onChange={(e) => update("ttsVoice", e.target.value)}
                      placeholder={
                        draft.ttsProvider === "elevenlabs"
                          ? "voice_id"
                          : "nova"
                      }
                    />
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="ghost"
            onClick={() => setDraft(DEFAULT_AI_SETTINGS)}
          >
            Restablecer
          </Button>
          <Button
            onClick={() => {
              onSave(draft);
              setOpen(false);
            }}
          >
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
