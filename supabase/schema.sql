create extension if not exists pgcrypto;

create table if not exists public.podcast_episodes (
  id uuid primary key default gen_random_uuid(),
  feed_url text not null,
  podcast_title text not null,
  episode_title text not null,
  audio_url text not null,
  duration_sec int,
  published_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.podcast_transcripts (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid not null references public.podcast_episodes(id) on delete cascade,
  speechmatics_job_id text,
  transcript jsonb not null,
  structured jsonb,
  created_at timestamptz default now()
);

create index if not exists podcast_episodes_created_at_idx
  on public.podcast_episodes (created_at desc);

create index if not exists podcast_transcripts_episode_id_idx
  on public.podcast_transcripts (episode_id);

notify pgrst, 'reload schema';
