create table if not exists public.arcade_scores (
  id bigint generated always as identity primary key,
  game text not null check (game in ('snake', '2048', 'minesweeper', 'flappy', 'tictactoe', 'invaders')),
  player_name varchar(18) not null check (char_length(player_name) between 1 and 18),
  score integer not null check (score > 0),
  created_at timestamptz not null default now(),
  constraint arcade_scores_game_score_limit check (
    (game = 'snake' and score <= 100000) or
    (game = '2048' and score <= 100000) or
    (game = 'minesweeper' and score <= 1200) or
    (game = 'flappy' and score <= 10000) or
    (game = 'tictactoe' and score <= 100) or
    (game = 'invaders' and score <= 10000)
  )
);

create index if not exists arcade_scores_game_score_created_idx
  on public.arcade_scores (game, score desc, created_at asc);

alter table public.arcade_scores enable row level security;

-- Public clients must not read or write this table directly.
-- The Vercel API route accesses it with the server-only service-role key.
revoke all on table public.arcade_scores from anon, authenticated;
