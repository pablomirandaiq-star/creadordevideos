"use client";

import { useMemo, useState } from "react";
import ejemploReceta from "@/remotion/ejemplo-receta.json";
import type { Recipe } from "@/remotion/schema/recipeSchema";
import { recipeSchema } from "@/remotion/schema/recipeSchema";
import {
  DEFAULT_SYSTEM_PROMPT,
  type PromptPreset,
} from "@/lib/ai-settings";
import { useAiSettings } from "@/hooks/use-ai-settings";
import { SettingsDialog } from "@/components/settings-dialog";
import { RecipePreview } from "@/components/recipe-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

const initialRecipe = ejemploReceta as Recipe;

export function StudioApp() {
  const { settings, saveSettings, presets, savePresets, hydrated } =
    useAiSettings();

  const [idea, setIdea] = useState(
    "Pasta al ajo y aceite para un reel de 40 segundos",
  );
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_SYSTEM_PROMPT);
  const [presetName, setPresetName] = useState("");
  const [recipe, setRecipe] = useState<Recipe>(initialRecipe);
  const [rawJson, setRawJson] = useState(
    JSON.stringify(initialRecipe, null, 2),
  );
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"generate" | "tts" | "render" | "upload" | null>(
    null,
  );
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const syncRecipe = (next: Recipe) => {
    setRecipe(next);
    setRawJson(JSON.stringify(next, null, 2));
  };

  const applyRawJson = () => {
    try {
      const parsed = recipeSchema.parse(JSON.parse(rawJson));
      setRecipe(parsed);
      setError(null);
      setStatus("JSON aplicado al editor.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "JSON inválido");
    }
  };

  const durationLabel = useMemo(
    () => `${recipe.durationInSeconds}s · 1080×1920 · 30fps`,
    [recipe.durationInSeconds],
  );

  const generate = async () => {
    setBusy("generate");
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/generate-recipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, systemPrompt, settings }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al generar");
      syncRecipe(data.recipe as Recipe);
      setStatus("Guion y escenas generados con IA.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar");
    } finally {
      setBusy(null);
    }
  };

  const uploadAudio = async (file: File) => {
    setBusy("upload");
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload-audio", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al subir audio");
      syncRecipe({ ...recipe, audioSrc: data.audioSrc });
      setStatus(`Audio cargado: ${data.audioSrc}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir audio");
    } finally {
      setBusy(null);
    }
  };

  const generateTts = async () => {
    if (!recipe.voiceoverScript?.trim()) {
      setError("El guion de voz en off está vacío.");
      return;
    }
    setBusy("tts");
    setError(null);
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          script: recipe.voiceoverScript,
          settings,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error TTS");
      syncRecipe({ ...recipe, audioSrc: data.audioSrc });
      setStatus(`TTS generado: ${data.audioSrc}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error TTS");
    } finally {
      setBusy(null);
    }
  };

  const renderVideo = async () => {
    setBusy("render");
    setError(null);
    setDownloadUrl(null);
    setStatus("Renderizando… esto puede tardar unos minutos.");
    try {
      const res = await fetch("/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipe }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al renderizar");
      setDownloadUrl(data.downloadUrl);
      setStatus("MP4 listo para descargar.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al renderizar");
      setStatus(null);
    } finally {
      setBusy(null);
    }
  };

  const savePreset = () => {
    const name = presetName.trim() || `Preset ${presets.length + 1}`;
    const next: PromptPreset[] = [
      ...presets,
      { id: crypto.randomUUID(), name, content: systemPrompt },
    ];
    savePresets(next);
    setPresetName("");
    setStatus(`Preset guardado: ${name}`);
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Cargando Studio…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7ed_0%,_#f4f6f8_42%,_#eef1f4_100%)] text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-[#C2410C] uppercase">
              Recipe Video Studio
            </p>
            <h1 className="font-heading text-xl font-semibold tracking-tight md:text-2xl">
              Generá Reels de recetas con IA
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{durationLabel}</Badge>
            <SettingsDialog settings={settings} onSave={saveSettings} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-4 p-4 md:grid-cols-[320px_minmax(0,1fr)_300px] md:p-6 lg:grid-cols-[340px_minmax(0,1fr)_320px]">
        {/* Left: inputs */}
        <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/90 p-4 shadow-sm">
          <div>
            <h2 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              Inputs
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Idea cruda + manuales / reglas para la IA.
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="idea">Idea o receta cruda</Label>
            <Textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              className="min-h-32"
              placeholder="Pegá tu idea, ingredientes o guion suelto…"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="system">Manuales / Reglas / Prompt del sistema</Label>
            <Textarea
              id="system"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              className="min-h-48 font-mono text-xs"
            />
          </div>

          <div className="grid gap-2">
            <Label>Presets de prompt</Label>
            <div className="flex gap-2">
              <Input
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Nombre del preset"
              />
              <Button variant="outline" onClick={savePreset}>
                Guardar
              </Button>
            </div>
            {presets.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {presets.map((preset) => (
                  <Button
                    key={preset.id}
                    size="sm"
                    variant="secondary"
                    onClick={() => setSystemPrompt(preset.content)}
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Todavía no hay presets guardados.
              </p>
            )}
          </div>

          <Button
            className="w-full bg-[#C2410C] text-white hover:bg-[#9A3412]"
            disabled={busy !== null || idea.trim().length < 3}
            onClick={generate}
          >
            {busy === "generate"
              ? "Generando…"
              : "Generar guion y escenas con IA"}
          </Button>
        </section>

        {/* Center: editor */}
        <section className="rounded-2xl border border-border/80 bg-background/90 p-4 shadow-sm">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
                Editor
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ajustá tiempos, colores y guion antes del render.
              </p>
            </div>
          </div>

          <Tabs defaultValue="structured">
            <TabsList>
              <TabsTrigger value="structured">Estructurado</TabsTrigger>
              <TabsTrigger value="json">JSON</TabsTrigger>
            </TabsList>

            <TabsContent value="structured" className="mt-4 space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Título</Label>
                  <Input
                    value={recipe.title}
                    onChange={(e) =>
                      syncRecipe({ ...recipe, title: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Duración (seg)</Label>
                  <Input
                    type="number"
                    min={1}
                    step={0.1}
                    value={recipe.durationInSeconds}
                    onChange={(e) =>
                      syncRecipe({
                        ...recipe,
                        durationInSeconds: Number(e.target.value) || 1,
                      })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Accent</Label>
                  <Input
                    value={recipe.accentColor}
                    onChange={(e) =>
                      syncRecipe({ ...recipe, accentColor: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Background</Label>
                  <Input
                    value={recipe.backgroundColor}
                    onChange={(e) =>
                      syncRecipe({
                        ...recipe,
                        backgroundColor: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Guion de voz en off</Label>
                <Textarea
                  className="min-h-28"
                  value={recipe.voiceoverScript ?? ""}
                  onChange={(e) =>
                    syncRecipe({ ...recipe, voiceoverScript: e.target.value })
                  }
                />
              </div>

              <Separator />

              <div className="space-y-3">
                <h3 className="text-sm font-medium">Ingredientes</h3>
                {recipe.ingredients.map((item, index) => (
                  <div
                    key={`${item.name}-${index}`}
                    className="grid gap-2 rounded-xl border border-border/70 p-3 md:grid-cols-[1fr_1fr_100px]"
                  >
                    <Input
                      value={item.name}
                      onChange={(e) => {
                        const ingredients = [...recipe.ingredients];
                        ingredients[index] = {
                          ...item,
                          name: e.target.value,
                        };
                        syncRecipe({ ...recipe, ingredients });
                      }}
                      placeholder="Nombre"
                    />
                    <Input
                      value={item.amount}
                      onChange={(e) => {
                        const ingredients = [...recipe.ingredients];
                        ingredients[index] = {
                          ...item,
                          amount: e.target.value,
                        };
                        syncRecipe({ ...recipe, ingredients });
                      }}
                      placeholder="Cantidad"
                    />
                    <Input
                      type="number"
                      step={0.1}
                      value={item.startAtSec}
                      onChange={(e) => {
                        const ingredients = [...recipe.ingredients];
                        ingredients[index] = {
                          ...item,
                          startAtSec: Number(e.target.value) || 0,
                        };
                        syncRecipe({ ...recipe, ingredients });
                      }}
                      placeholder="startAtSec"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-medium">Pasos</h3>
                {recipe.steps.map((step, index) => (
                  <div
                    key={step.number}
                    className="grid gap-2 rounded-xl border border-border/70 p-3"
                  >
                    <Textarea
                      value={step.text}
                      onChange={(e) => {
                        const steps = [...recipe.steps];
                        steps[index] = { ...step, text: e.target.value };
                        syncRecipe({ ...recipe, steps });
                      }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        type="number"
                        step={0.1}
                        value={step.startAtSec}
                        onChange={(e) => {
                          const steps = [...recipe.steps];
                          steps[index] = {
                            ...step,
                            startAtSec: Number(e.target.value) || 0,
                          };
                          syncRecipe({ ...recipe, steps });
                        }}
                        placeholder="startAtSec"
                      />
                      <Input
                        type="number"
                        step={0.1}
                        value={step.durationSec}
                        onChange={(e) => {
                          const steps = [...recipe.steps];
                          steps[index] = {
                            ...step,
                            durationSec: Number(e.target.value) || 1,
                          };
                          syncRecipe({ ...recipe, steps });
                        }}
                        placeholder="durationSec"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="json" className="mt-4 space-y-3">
              <Textarea
                className="min-h-[480px] font-mono text-xs"
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
              />
              <Button variant="outline" onClick={applyRawJson}>
                Aplicar JSON
              </Button>
            </TabsContent>
          </Tabs>
        </section>

        {/* Right: preview + export */}
        <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/90 p-4 shadow-sm">
          <div>
            <h2 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              Preview y export
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Player Remotion en vivo + render MP4.
            </p>
          </div>

          <RecipePreview recipe={recipe} />

          <div className="grid gap-2">
            <Label>Audio (`audioSrc`)</Label>
            <Input
              value={recipe.audioSrc}
              onChange={(e) =>
                syncRecipe({ ...recipe, audioSrc: e.target.value })
              }
            />
            <Input
              type="file"
              accept=".mp3,.wav,.m4a,audio/*"
              disabled={busy !== null}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadAudio(file);
              }}
            />
            {settings.ttsProvider !== "none" ? (
              <Button
                variant="outline"
                disabled={busy !== null}
                onClick={generateTts}
              >
                {busy === "tts" ? "Generando TTS…" : "Generar voz con TTS"}
              </Button>
            ) : null}
          </div>

          <Button
            className="w-full"
            disabled={busy !== null}
            onClick={renderVideo}
          >
            {busy === "render" ? "Renderizando…" : "Renderizar MP4"}
          </Button>

          {downloadUrl ? (
            <a
              href={downloadUrl}
              download
              className="inline-flex h-8 items-center justify-center rounded-lg bg-emerald-700 px-3 text-sm font-medium text-white hover:bg-emerald-800"
            >
              Descargar video
            </a>
          ) : null}

          {status ? (
            <p className="text-sm text-emerald-800" role="status">
              {status}
            </p>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <p className="text-xs leading-relaxed text-muted-foreground">
            Proveedor activo: <strong>{settings.provider}</strong> /{" "}
            <strong>{settings.model}</strong>. Las API keys no se escriben en el
            código; se usan desde Settings o `.env.local`.
          </p>
        </section>
      </main>
    </div>
  );
}
