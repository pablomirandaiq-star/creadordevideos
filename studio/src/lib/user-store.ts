import { randomUUID } from "node:crypto";
import { sql } from "./db";
import type { AiClientSettings } from "./ai-settings";
import { DEFAULT_AI_SETTINGS, type PromptPreset } from "./ai-settings";
import type { Recipe } from "@/remotion/schema/recipeSchema";
import type { ViewerContext } from "./auth";

type SettingsRow = { settings: AiClientSettings };
type PresetRow = {
  id: string;
  name: string;
  content: string;
};
type RecipeRow = {
  id: string;
  title: string;
  recipe: Recipe;
  is_active: boolean;
  updated_at: string;
};
type WorkspaceRow = {
  system_prompt: string;
  idea_draft: string;
};
type MediaRow = {
  id: string;
  kind: string;
  filename: string;
  content_type: string;
  data: Buffer | Uint8Array | string;
};

export async function getUserSettings(
  viewer: ViewerContext,
): Promise<AiClientSettings> {
  const rows = await sql<SettingsRow>(
    `select settings from recipe_studio.user_settings
     where user_sub = $1 and app_stage = $2`,
    [viewer.sub, viewer.stage],
  );
  if (!rows[0]) return DEFAULT_AI_SETTINGS;
  return { ...DEFAULT_AI_SETTINGS, ...rows[0].settings };
}

export async function saveUserSettings(
  viewer: ViewerContext,
  settings: AiClientSettings,
): Promise<void> {
  await sql(
    `insert into recipe_studio.user_settings (user_sub, app_stage, settings, updated_at)
     values ($1, $2, $3::jsonb, now())
     on conflict (user_sub, app_stage)
     do update set settings = excluded.settings, updated_at = now()`,
    [viewer.sub, viewer.stage, JSON.stringify(settings)],
  );
}

export async function listPresets(
  viewer: ViewerContext,
): Promise<PromptPreset[]> {
  const rows = await sql<PresetRow>(
    `select id, name, content from recipe_studio.prompt_presets
     where user_sub = $1 and app_stage = $2
     order by created_at asc`,
    [viewer.sub, viewer.stage],
  );
  return rows;
}

export async function upsertPreset(
  viewer: ViewerContext,
  preset: PromptPreset,
): Promise<PromptPreset> {
  const id = preset.id || randomUUID();
  await sql(
    `insert into recipe_studio.prompt_presets (id, user_sub, app_stage, name, content)
     values ($1, $2, $3, $4, $5)
     on conflict (id) do update
     set name = excluded.name, content = excluded.content
     where recipe_studio.prompt_presets.user_sub = $2
       and recipe_studio.prompt_presets.app_stage = $3`,
    [id, viewer.sub, viewer.stage, preset.name, preset.content],
  );
  return { ...preset, id };
}

export async function deletePreset(
  viewer: ViewerContext,
  id: string,
): Promise<void> {
  await sql(
    `delete from recipe_studio.prompt_presets
     where id = $1 and user_sub = $2 and app_stage = $3`,
    [id, viewer.sub, viewer.stage],
  );
}

export async function getWorkspace(viewer: ViewerContext): Promise<{
  systemPrompt: string;
  ideaDraft: string;
}> {
  const rows = await sql<WorkspaceRow>(
    `select system_prompt, idea_draft from recipe_studio.workspace_meta
     where user_sub = $1 and app_stage = $2`,
    [viewer.sub, viewer.stage],
  );
  return {
    systemPrompt: rows[0]?.system_prompt ?? "",
    ideaDraft: rows[0]?.idea_draft ?? "",
  };
}

export async function saveWorkspace(
  viewer: ViewerContext,
  data: { systemPrompt: string; ideaDraft: string },
): Promise<void> {
  await sql(
    `insert into recipe_studio.workspace_meta
       (user_sub, app_stage, system_prompt, idea_draft, updated_at)
     values ($1, $2, $3, $4, now())
     on conflict (user_sub, app_stage)
     do update set system_prompt = excluded.system_prompt,
                   idea_draft = excluded.idea_draft,
                   updated_at = now()`,
    [viewer.sub, viewer.stage, data.systemPrompt, data.ideaDraft],
  );
}

export async function listRecipes(viewer: ViewerContext) {
  return sql<RecipeRow>(
    `select id, title, recipe, is_active, updated_at::text
     from recipe_studio.recipes
     where user_sub = $1 and app_stage = $2
     order by updated_at desc`,
    [viewer.sub, viewer.stage],
  );
}

export async function getActiveRecipe(viewer: ViewerContext) {
  const rows = await sql<RecipeRow>(
    `select id, title, recipe, is_active, updated_at::text
     from recipe_studio.recipes
     where user_sub = $1 and app_stage = $2 and is_active = true
     limit 1`,
    [viewer.sub, viewer.stage],
  );
  return rows[0] ?? null;
}

export async function saveRecipe(
  viewer: ViewerContext,
  recipe: Recipe,
  options?: { id?: string; makeActive?: boolean },
) {
  const id = options?.id || randomUUID();
  const makeActive = options?.makeActive ?? true;

  if (makeActive) {
    await sql(
      `update recipe_studio.recipes set is_active = false
       where user_sub = $1 and app_stage = $2`,
      [viewer.sub, viewer.stage],
    );
  }

  await sql(
    `insert into recipe_studio.recipes
       (id, user_sub, app_stage, title, recipe, is_active, updated_at)
     values ($1, $2, $3, $4, $5::jsonb, $6, now())
     on conflict (id) do update
     set title = excluded.title,
         recipe = excluded.recipe,
         is_active = excluded.is_active,
         updated_at = now()
     where recipe_studio.recipes.user_sub = $2
       and recipe_studio.recipes.app_stage = $3`,
    [
      id,
      viewer.sub,
      viewer.stage,
      recipe.title,
      JSON.stringify(recipe),
      makeActive,
    ],
  );

  return { id, recipe };
}

export async function storeMedia(args: {
  viewer: ViewerContext;
  kind: "audio" | "video";
  filename: string;
  contentType: string;
  data: Buffer;
}) {
  const id = randomUUID().replace(/-/g, "").slice(0, 16);
  await sql(
    `insert into recipe_studio.media_assets
       (id, user_sub, app_stage, kind, filename, content_type, data)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      args.viewer.sub,
      args.viewer.stage,
      args.kind,
      args.filename,
      args.contentType,
      args.data,
    ],
  );
  return {
    id,
    audioSrc: `media:${id}`,
    url: `/api/media/${id}`,
  };
}

export async function getMedia(
  viewer: ViewerContext,
  id: string,
): Promise<MediaRow | null> {
  const rows = await sql<MediaRow>(
    `select id, kind, filename, content_type, data
     from recipe_studio.media_assets
     where id = $1 and user_sub = $2 and app_stage = $3`,
    [id, viewer.sub, viewer.stage],
  );
  return rows[0] ?? null;
}

export function mediaIdFromSrc(audioSrc: string): string | null {
  if (audioSrc.startsWith("media:")) return audioSrc.slice("media:".length);
  if (audioSrc.startsWith("/api/media/")) {
    return audioSrc.slice("/api/media/".length).split("?")[0] || null;
  }
  return null;
}

export function toBuffer(data: Buffer | Uint8Array | string): Buffer {
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof Uint8Array) return Buffer.from(data);
  if (typeof data === "string") {
    if (data.startsWith("\\x")) return Buffer.from(data.slice(2), "hex");
    return Buffer.from(data, "base64");
  }
  return Buffer.from([]);
}
