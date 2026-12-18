# Recipe Video Studio

App web para generar videos verticales de recetas (**9:16 · 1080×1920 · 30 fps**) con:

- Panel **Settings** multi-provider (OpenAI, Gemini, Grok, custom OpenAI-compatible)
- Studio de 3 paneles (inputs → editor → preview/export)
- Preview en vivo con `@remotion/player`
- TTS opcional (OpenAI / ElevenLabs) o upload de audio
- Render MP4 vía Remotion + postproducción FFmpeg (`yuv420p` H.264/AAC)

## Correr localmente

```bash
cd studio
npm install
cp .env.example .env.local   # opcional: keys de servidor
npm run dev
```

Abrí `http://127.0.0.1:3460`.

1. Andá a **Settings IA** y pegá tu API key (se guarda en `localStorage`).
2. Escribí una idea de receta + reglas en el panel izquierdo.
3. **Generar guion y escenas con IA**.
4. Ajustá tiempos en el editor / JSON.
5. Subí audio o generá TTS.
6. **Renderizar MP4** y descargá el archivo.

### Requisitos

- Node 20.19+ / 22.13+ / 24+
- Skill FFmpeg local: `npx ffmpeg-skill --cursor` (para el post del render)
- Chrome Headless de Remotion (se descarga solo la primera vez)

### Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Next.js en `127.0.0.1:3460` |
| `npm run build` | Build de producción |
| `npm run typecheck` | `tsc --noEmit` |
| `npm start` | Servir build |

El pipeline Remotion CLI (sin UI) sigue en `../video` (`npm run render:recipe`).
