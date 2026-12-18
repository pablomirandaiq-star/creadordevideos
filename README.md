# Creador de videos de recetas

Dos superficies en el mismo repo:

| Carpeta | Qué es |
|---|---|
| [`studio/`](./studio/) | **Recipe Video Studio** — app web Next.js (IA multi-provider, editor, Remotion Player, render MP4) |
| [`video/`](./video/) | Pipeline Remotion CLI + script `render:recipe` |

## Arranque rápido (app web)

```bash
cd studio
npm install
cp .env.example .env.local   # opcional
npm run dev
```

Abrí `http://127.0.0.1:3460`, configurá tu API key en **Settings IA** y generá una receta.

Guía detallada: [`studio/README.md`](./studio/README.md).

Skills de agente: `.agents/skills/` (Remotion). FFmpeg: `npx ffmpeg-skill --cursor`.
