create table public.reviews (
  id bigint generated always as identity primary key,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  review text not null check (char_length(btrim(review)) between 10 and 1000),
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

grant select, insert on public.reviews to anon;
grant usage, select on sequence public.reviews_id_seq to anon;

create policy "Anyone can read reviews"
  on public.reviews for select
  to anon
  using (true);

create policy "Anyone can publish a review"
  on public.reviews for insert
  to anon
  with check (true);
