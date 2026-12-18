# Creador de videos de recetas

Proyecto para generar videos verticales de recetas (Reels / Shorts / TikTok) con **Remotion** + postproducción **FFmpeg**.

Todo el código de video vive en la carpeta [`video/`](./video/).

```bash
cd video
npm install
npm run dev          # Remotion Studio
npm run render:recipe
```

Guía completa: [`video/README.md`](./video/README.md).

Skills de agente instalados en `.agents/skills/` (Remotion) y el skill local de FFmpeg (`npx ffmpeg-skill --cursor`).
