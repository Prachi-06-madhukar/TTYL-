-- Run this once in the Supabase SQL editor.

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  sender_email text,
  recipient_email text not null,
  prompt text,
  note text,
  media_kind text check (media_kind in ('audio','image','none')) default 'none',
  media_path text,                   -- key in the 'memories' storage bucket
  deliver_at timestamptz not null,
  sent_at timestamptz,
  surprise boolean not null default false
);

create index if not exists memories_due_idx
  on public.memories (deliver_at)
  where sent_at is null;

-- Storage bucket for audio/images.
insert into storage.buckets (id, name, public)
values ('memories', 'memories', true)
on conflict (id) do nothing;

-- Open RLS so the publishable (anon) key can insert/select. Tighten later if you add auth.
alter table public.memories enable row level security;

drop policy if exists memories_insert_anon on public.memories;
create policy memories_insert_anon on public.memories
  for insert to anon, authenticated with check (true);

drop policy if exists memories_select_anon on public.memories;
create policy memories_select_anon on public.memories
  for select to anon, authenticated using (true);

drop policy if exists memories_update_service on public.memories;
create policy memories_update_service on public.memories
  for update to service_role using (true) with check (true);

-- Storage policies: anyone can upload to / read from the 'memories' bucket.
drop policy if exists memories_storage_insert on storage.objects;
create policy memories_storage_insert on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'memories');

drop policy if exists memories_storage_read on storage.objects;
create policy memories_storage_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'memories');
