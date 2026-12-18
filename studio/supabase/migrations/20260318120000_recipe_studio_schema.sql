-- Aislamiento Recipe Video Studio (compatible local PGlite + Supabase Beneesse)
create schema if not exists recipe_studio;

create table if not exists recipe_studio.user_settings (
  user_sub text not null,
  app_stage text not null default 'local',
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_sub, app_stage)
);

create table if not exists recipe_studio.prompt_presets (
  id text primary key,
  user_sub text not null,
  app_stage text not null default 'local',
  name text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists prompt_presets_user_stage_idx
  on recipe_studio.prompt_presets (user_sub, app_stage);

create table if not exists recipe_studio.recipes (
  id text primary key,
  user_sub text not null,
  app_stage text not null default 'local',
  title text not null,
  recipe jsonb not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recipes_user_stage_idx
  on recipe_studio.recipes (user_sub, app_stage);

create table if not exists recipe_studio.media_assets (
  id text primary key,
  user_sub text not null,
  app_stage text not null default 'local',
  kind text not null,
  filename text not null,
  content_type text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_user_stage_idx
  on recipe_studio.media_assets (user_sub, app_stage);

create table if not exists recipe_studio.workspace_meta (
  user_sub text not null,
  app_stage text not null default 'local',
  system_prompt text not null default '',
  idea_draft text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_sub, app_stage)
);
