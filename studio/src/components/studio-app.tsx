"use client";

import { useMemo, useState } from "react";
import type { Recipe } from "@/remotion/schema/recipeSchema";
import { recipeSchema } from "@/remotion/schema/recipeSchema";
import { useWorkspace } from "@/hooks/use-workspace";
import { SettingsDialog } from "@/components/settings-dialog";
import { RecipePreview } from "@/components/recipe-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";

export function StudioApp() {
  const {
    hydrated,
    loadError,
    viewer,
    settings,
    saveSettings,
    presets,
    addPreset,
    systemPrompt,
    setSystemPrompt,
    idea,
    setIdea,
    recipe,
    setRecipe,
    recipeId,
    setRecipeId,
    recipes,
    refresh,
  } = useWorkspace();

  const [presetName, setPresetName] = useState("");
  const [rawJson, setRawJson] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<
    "generate" | "tts" | "render" | "upload" | null
  >(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const syncRecipe = (next: Recipe) => {
    setRecipe(next);
    setRawJson(JSON.stringify(next, null, 2));
  };

  const applyRawJson = () => {
    try {
      const parsed = recipeSchema.parse(JSON.parse(rawJson || "{}"));
      syncRecipe(parsed);
      setError(null);
      setStatus("JSON aplicado y guardado en tu workspace.");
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
      setRecipeId(data.recipeId ?? null);
      await refresh();
      setStatus("Guion generado y guardado en tu cuenta.");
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
      setStatus(`Audio guardado en tu workspace: ${data.audioSrc}`);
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
      setStatus(`TTS guardado: ${data.audioSrc}`);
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
    setStatus("Renderizando y guardando el MP4 en tu workspace…");
    try {
      const res = await fetch("/api/render-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipe, recipeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error al renderizar");
      setDownloadUrl(data.downloadUrl);
      setStatus("MP4 listo. Quedó guardado en tu cuenta.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al renderizar");
      setStatus(null);
    } finally {
      setBusy(null);
    }
  };

  const savePreset = async () => {
    try {
      const name = presetName.trim() || `Preset ${presets.length + 1}`;
      await addPreset({
        id: crypto.randomUUID(),
        name,
        content: systemPrompt,
      });
      setPresetName("");
      setStatus(`Preset guardado en el servidor: ${name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar preset");
    }
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Cargando tu workspace…
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-3">
          <h1 className="text-xl font-semibold">No se pudo cargar el workspace</h1>
          <p className="text-sm text-muted-foreground">{loadError}</p>
          <Button onClick={() => void refresh()}>Reintentar</Button>
        </div>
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
          <div className="flex flex-wrap items-center justify-end gap-2">
            {viewer ? (
              <Badge variant="secondary">
                {viewer.name}
                {viewer.simulated ? " · viewer simulado" : ""}
              </Badge>
            ) : null}
            <Badge variant="outline">{durationLabel}</Badge>
            <SettingsDialog settings={settings} onSave={saveSettings} />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1600px] gap-4 p-4 md:grid-cols-[320px_minmax(0,1fr)_300px] md:p-6 lg:grid-cols-[340px_minmax(0,1fr)_320px]">
        <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/90 p-4 shadow-sm">
          <div>
            <h2 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              Inputs
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Se guardan por usuario en el servidor (Postgres).
            </p>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="idea">Idea o receta cruda</Label>
            <Textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              className="min-h-32"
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
              <Button variant="outline" onClick={() => void savePreset()}>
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

          {recipes.length > 0 ? (
            <div className="grid gap-2">
              <Label>Recetas guardadas</Label>
              <div className="flex flex-wrap gap-2">
                {recipes.map((item) => (
                  <Badge
                    key={item.id}
                    variant={item.isActive ? "default" : "outline"}
                  >
                    {item.title}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          <Button
            className="w-full bg-[#C2410C] text-white hover:bg-[#9A3412]"
            disabled={busy !== null || idea.trim().length < 3}
            onClick={() => void generate()}
          >
            {busy === "generate"
              ? "Generando…"
              : "Generar guion y escenas con IA"}
          </Button>
        </section>

        <section className="rounded-2xl border border-border/80 bg-background/90 p-4 shadow-sm">
          <div className="mb-4">
            <h2 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              Editor
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Los cambios se autosavean en tu workspace.
            </p>
          </div>

          <Tabs
            defaultValue="structured"
            onValueChange={(value) => {
              if (value === "json") {
                setRawJson(JSON.stringify(recipe, null, 2));
              }
            }}
          >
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
                        ingredients[index] = { ...item, name: e.target.value };
                        syncRecipe({ ...recipe, ingredients });
                      }}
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
                      />
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="json" className="mt-4 space-y-3">
              <Textarea
                className="min-h-[480px] font-mono text-xs"
                value={rawJson || JSON.stringify(recipe, null, 2)}
                onChange={(e) => setRawJson(e.target.value)}
              />
              <Button variant="outline" onClick={applyRawJson}>
                Aplicar y guardar JSON
              </Button>
            </TabsContent>
          </Tabs>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/90 p-4 shadow-sm">
          <div>
            <h2 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">
              Preview y export
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Audio y MP4 también quedan asociados a tu usuario.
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
                onClick={() => void generateTts()}
              >
                {busy === "tts" ? "Generando TTS…" : "Generar voz con TTS"}
              </Button>
            ) : null}
          </div>

          <Button
            className="w-full"
            disabled={busy !== null}
            onClick={() => void renderVideo()}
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
        </section>
      </main>
    </div>
  );
}
