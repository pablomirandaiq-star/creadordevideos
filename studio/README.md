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

1. Andá a **Settings IA** y pegá tu API key (se guarda **por usuario** en Postgres).
2. Escribí una idea de receta + reglas en el panel izquierdo (también se persisten).
3. **Generar guion y escenas con IA** — la receta queda guardada en tu workspace.
4. Ajustá tiempos en el editor / JSON (autosave).
5. Subí audio o generá TTS (audio en DB, asociado a tu usuario).
6. **Renderizar MP4** — el video final también se guarda y se descarga desde `/api/media/...`.

### Base de datos (Sistema Beneesse)

Las tablas viven en el proyecto Supabase **Sistema Beneesse**, schema `recipe_studio`
(aislado del sistema clínico), con **RLS** activo y sin acceso para `anon`/`authenticated`
(el backend entra con la connection string / service role).

En `.env.local`:

```bash
SUPABASE_DB_URL=postgresql://...  # URI de Database Settings
SUPABASE_URL=https://zlgdwitqykhhcovtsyok.supabase.co
```

Sin `SUPABASE_DB_URL` / `DATABASE_URL` en local, cae a PGlite (`.pglite/`).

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
