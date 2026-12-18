# Creador de videos de recetas (Remotion)

Entorno Remotion para generar Reels/Shorts/TikTok de recetas en **9:16 (1080×1920, 30 fps)** con voz en off, ingredientes animados, pasos y subtítulos sincronizados por JSON.

## Requisitos

- Node.js 20.19+ / 22.13+ / 24+
- Skills instalados (ya incluidos en el repo padre):
  - Remotion: `npx skills add remotion-dev/skills`
  - FFmpeg Cursor: `npx ffmpeg-skill --cursor` y `npx ffmpeg-skill doctor`

## Arranque rápido

```bash
cd video
npm install
npm run dev
```

Abrí Remotion Studio y seleccioná la composición `RecipeVideo`.

## Crear una nueva receta (solo JSON)

1. Copiá `src/data/ejemplo-receta.json` a p. ej. `src/data/mi-receta.json`.
2. Editá:
   - `title`, `durationInSeconds`, `accentColor`, `backgroundColor`
   - `audioSrc`: ruta relativa a `public/` (ej. `audio/mi-voz.mp3`)
   - `ingredients[]`: `name`, `amount`, `startAtSec`, `icon` o `imageSrc`
   - `steps[]`: `number`, `text`, `startAtSec`, `durationSec`
   - `captions[]` (opcional): `text`, `startAtSec`, `endAtSec`
3. Poné el MP3/WAV de voz en off en `public/audio/`.
4. Ajustá `startAtSec` de cada elemento al momento en que la voz lo menciona.

El schema tipado vive en `src/schema/recipeSchema.ts`.

## Reemplazar el audio por TTS / ElevenLabs

El archivo `public/audio/ejemplo-voz.mp3` es un **placeholder** (tono suave) para desarrollo.

Para producción:

1. Generá la narración con ElevenLabs, Google TTS, OpenAI TTS, etc.
2. Exportá a `.mp3` o `.wav` (ideal 44.1/48 kHz).
3. Guardalo en `public/audio/mi-receta-voz.mp3`.
4. En el JSON, seteá `"audioSrc": "audio/mi-receta-voz.mp3"`.
5. Actualizá `durationInSeconds` a la duración real del audio y re-sincronizá los `startAtSec`.

Tips de sync:

- Escuchá el VO y anotá en qué segundo se menciona cada ingrediente/paso.
- Dejá ~0.2–0.4 s de anticipación visual respecto a la mención oral.
- Remotion Studio (`npm run dev`) es el mejor lugar para ajustar tiempos frame a frame.

## Render final (Remotion + FFmpeg)

```bash
cd video
npm run render:recipe
```

Por defecto usa `src/data/ejemplo-receta.json` y escribe `out/recipe-final.mp4`.

Con archivos custom:

```bash
npm run render:recipe -- src/data/mi-receta.json out/mi-receta.mp4
```

El script:

1. Renderiza con Remotion (H.264 + AAC, `yuv420p`).
2. Limpia la voz con `ffmpeg-skill` (`audio.py --voice light`).
3. Normaliza loudness a **-14 LUFS**.
4. Exporta con preset **reels** (H.264/AAC compatible con Instagram/TikTok/Shorts).

## Verificación

```bash
npm run typecheck
# o
npx tsc --noEmit
```

## Estructura

```
video/
  public/audio/          # Voces en off
  src/
    components/          # IngredientCard, StepOverlay, ProgressBar, …
    data/                # Recetas JSON
    schema/              # recipeSchema.ts
    RecipeVideo.tsx      # Composición principal
  scripts/render-recipe.mjs
  out/                   # MP4 finales (gitignored)
```
