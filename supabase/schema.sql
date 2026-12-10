-- Grade My Site — database schema
-- Run once in the Supabase SQL editor on a fresh project.
-- Reconstructed from the columns the app reads and writes (app/api/**, app/upgrade).

create table if not exists public.jobs (
  id                uuid primary key default gen_random_uuid(),
  url               text        not null,
  email             text        not null,
  tier              text        not null check (tier in ('report', 'html')),
  status            text        not null default 'pending_payment'
                    check (status in ('pending_payment', 'pending', 'analysing', 'review', 'sent', 'error')),
  stripe_session_id text,

  -- Stage 1 free scan result carried through checkout
  scan_results      jsonb,
  og_image          text,
  screenshot_url    text,

  -- Stage 2 full analysis (admin can re-run; previous versions archived)
  full_analysis     jsonb,
  analysis_history  jsonb       not null default '[]'::jsonb,

  -- HTML tier / upgrade
  html_output       text,
  brand_data        jsonb,

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists jobs_created_at_idx on public.jobs (created_at desc);
create index if not exists jobs_status_idx     on public.jobs (status);

-- The app only uses the service-role key (server-side), which bypasses RLS.
-- Enabling RLS with no policies blocks the public anon key from reading customer data.
alter table public.jobs enable row level security;
