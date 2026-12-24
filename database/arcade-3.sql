-- Arcade 3.0: opt-in public player identities and season-linked scores.
-- Run after database/arcade-leaderboard.sql in the Supabase SQL editor.

create table if not exists public.arcade_players (
  player_id uuid primary key,
  player_name varchar(18) not null check (char_length(player_name) between 1 and 18),
  owner_token_hash char(64) not null,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.arcade_scores
  add column if not exists player_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'arcade_scores_player_id_fkey'
      and conrelid = 'public.arcade_scores'::regclass
  ) then
    alter table public.arcade_scores
      add constraint arcade_scores_player_id_fkey
      foreign key (player_id)
      references public.arcade_players(player_id)
      on delete set null;
  end if;
end $$;

create index if not exists arcade_scores_player_created_idx
  on public.arcade_scores (player_id, created_at desc)
  where player_id is not null;

create index if not exists arcade_players_public_idx
  on public.arcade_players (is_public, updated_at desc);

alter table public.arcade_players enable row level security;

-- The API uses the server-only Supabase secret key. Browser clients cannot
-- read the owner token hash or write directly to either table.
revoke all on table public.arcade_players from anon, authenticated;
revoke all on table public.arcade_scores from anon, authenticated;

grant all on table public.arcade_players to service_role;
