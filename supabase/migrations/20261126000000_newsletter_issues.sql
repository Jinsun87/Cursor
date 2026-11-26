-- Weekly newsletter issues created in Kit by /api/newsletter/send (service role).
-- One row per Sunday, so a re-run of the job never creates a second broadcast.
-- The subscriber list itself lives in Kit, not here.

create table public.newsletter_issues (
  issue_date        date primary key,
  issue_number      integer not null,
  subject           text not null,
  kit_broadcast_id  bigint,
  status            text not null check (status in ('draft', 'scheduled')),
  send_at           timestamptz,
  created_at        timestamptz not null default now()
);

alter table public.newsletter_issues enable row level security;

-- No policies: only the service role reads or writes.

-- Accounts that ticked "newsletter" at sign-up are copied to Kit by the weekly job;
-- this marks when, so each is copied once.
alter table public.profiles add column newsletter_synced_at timestamptz;
