create extension if not exists vector;

-- The firm's files. The same for every visitor, and only changed by `npm run load`.
create table files (
  slug text primary key,
  title text not null,
  short text not null,
  kind text not null check (kind in ('project', 'cv', 'certificate', 'proposal', 'manual')),
  dated date not null,
  valid_until date,
  lang text not null check (lang in ('en', 'fr'))
);

-- One paragraph of one page. This is what the search finds.
create table passages (
  id int primary key,
  file text not null references files on delete cascade,
  page int not null,
  heading text not null,
  sentences text[] not null,
  held text[] not null default '{}',      -- lines that give orders to an AI: shown to people, never searched
  words tsvector not null,                -- for search by word
  meaning vector(384) not null            -- for search by meaning
);
create index on passages using gin (words);
-- No index on `meaning`: with under a hundred passages, reading them all is exact and fast.

-- One desk is one visitor's proposal.
create table desks (
  id uuid primary key default gen_random_uuid(),
  lang text not null check (lang in ('en', 'fr')),
  ai_allowed boolean,                     -- empty until a person has read the client's rule about AI
  created_at timestamptz not null default now()
);

create table answers (
  desk_id uuid not null references desks on delete cascade,
  no int not null check (no between 1 and 25),   -- 1 to 20 are the client's, 21 to 25 the visitor's own
  short text not null,
  question text not null check (length(question) between 1 and 400),
  state text not null default 'waiting' check (state in ('waiting', 'draft', 'approved')),
  claims jsonb not null default '[]',
  ask jsonb,
  log jsonb not null default '[]',
  primary key (desk_id, no)
);

-- Saved AI answers: the same question is only asked once. The key is a fingerprint (hash) of the question.
create table ai_answers (
  key text primary key,
  answer jsonb not null,
  created_at timestamptz not null default now()
);
-- How many times we asked the AI each day, for all visitors together.
create table ai_days (
  day date primary key,
  calls int not null
);
