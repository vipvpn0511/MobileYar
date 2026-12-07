-- MobileYar multi-tenant foundation
-- Apply only to a NEW Supabase project after reviewing this migration.
-- Existing phone-local data is not read, changed, or uploaded by this migration.

create extension if not exists pgcrypto;

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_members (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner','admin','technician','reception','accountant','viewer')),
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create table if not exists public.shop_settings (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  logo_path text,
  contact_phone text not null default '',
  address text not null default '',
  primary_color text not null default '#168cff' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#19d8ff' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  receipt_title text not null default 'رسید پذیرش تعمیرات',
  thank_you_text text not null default 'از اعتماد شما سپاسگزاریم',
  intake_terms text not null default '',
  warranty_terms text not null default '',
  invoice_prefix text not null default 'MY',
  invoice_next bigint not null default 1 check (invoice_next > 0),
  invoice_padding smallint not null default 6 check (invoice_padding between 1 and 12),
  timezone text not null default 'Asia/Tehran',
  updated_at timestamptz not null default now()
);

-- Cloud mirror table. payload stores the versioned app record after an explicit,
-- validated sync adapter is implemented. Do not write raw browser storage here.
create table if not exists public.repair_records (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  local_id text not null,
  invoice_no text,
  customer_name text not null,
  customer_phone text not null default '',
  device text not null default '',
  model text not null default '',
  issue text not null default '',
  status text not null default 'new',
  accepted_at timestamptz,
  delivered_at timestamptz,
  payload_version integer not null default 1 check (payload_version > 0),
  payload jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (shop_id, local_id),
  unique (shop_id, invoice_no)
);

create index if not exists repair_records_shop_accepted_idx
  on public.repair_records (shop_id, accepted_at);
create index if not exists repair_records_shop_delivered_idx
  on public.repair_records (shop_id, delivered_at);

create or replace function public.is_shop_member(target_shop uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = target_shop and m.user_id = auth.uid()
  );
$$;

create or replace function public.has_shop_role(target_shop uuid, allowed_roles text[])
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = target_shop
      and m.user_id = auth.uid()
      and m.role = any(allowed_roles)
  );
$$;

revoke all on function public.is_shop_member(uuid) from public;
revoke all on function public.has_shop_role(uuid, text[]) from public;
grant execute on function public.is_shop_member(uuid) to authenticated;
grant execute on function public.has_shop_role(uuid, text[]) to authenticated;

create or replace function public.create_shop(shop_name text, shop_slug text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare new_shop_id uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(trim(shop_name)) not between 2 and 120 then raise exception 'Invalid shop name'; end if;
  if shop_slug !~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$' then raise exception 'Invalid shop slug'; end if;

  insert into public.shops(name, slug, created_by)
  values (trim(shop_name), lower(shop_slug), auth.uid())
  returning id into new_shop_id;

  insert into public.shop_members(shop_id, user_id, role)
  values (new_shop_id, auth.uid(), 'owner');

  insert into public.shop_settings(shop_id) values (new_shop_id);
  return new_shop_id;
end;
$$;
revoke all on function public.create_shop(text, text) from public;
grant execute on function public.create_shop(text, text) to authenticated;

-- Invoice numbers are allocated atomically per shop; concurrent users cannot collide.
create or replace function public.next_invoice_number(target_shop uuid)
returns text
language plpgsql security definer
set search_path = public
as $$
declare pfx text; seq bigint; pad smallint;
begin
  if not public.has_shop_role(target_shop, array['owner','admin','reception']) then
    raise exception 'Not authorized';
  end if;
  update public.shop_settings
    set invoice_next = invoice_next + 1, updated_at = now()
    where shop_id = target_shop
    returning invoice_prefix, invoice_next - 1, invoice_padding into pfx, seq, pad;
  if not found then raise exception 'Shop settings not found'; end if;
  return pfx || '-' || lpad(seq::text, pad, '0');
end;
$$;
revoke all on function public.next_invoice_number(uuid) from public;
grant execute on function public.next_invoice_number(uuid) to authenticated;

alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.shop_settings enable row level security;
alter table public.repair_records enable row level security;

create policy "members can read their shops" on public.shops
  for select to authenticated using (public.is_shop_member(id));
create policy "members can read memberships" on public.shop_members
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "members can read shop settings" on public.shop_settings
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "owners and admins manage shop settings" on public.shop_settings
  for update to authenticated using (public.has_shop_role(shop_id, array['owner','admin']))
  with check (public.has_shop_role(shop_id, array['owner','admin']));
create policy "members can read repair records" on public.repair_records
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "staff can add repair records" on public.repair_records
  for insert to authenticated with check (
    public.has_shop_role(shop_id, array['owner','admin','technician','reception'])
    and (created_by is null or created_by = auth.uid())
  );
create policy "staff can update repair records" on public.repair_records
  for update to authenticated using (
    public.has_shop_role(shop_id, array['owner','admin','technician','reception'])
  ) with check (
    public.has_shop_role(shop_id, array['owner','admin','technician','reception'])
  );

-- Private logo bucket. Upload/download policies are scoped to a shop UUID folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop-logos', 'shop-logos', false, 2097152, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do nothing;

create policy "shop members read own logo" on storage.objects
  for select to authenticated using (
    bucket_id = 'shop-logos'
    and public.is_shop_member((storage.foldername(name))[1]::uuid)
  );
create policy "shop admins upload own logo" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'shop-logos'
    and public.has_shop_role((storage.foldername(name))[1]::uuid, array['owner','admin'])
  );
create policy "shop admins update own logo" on storage.objects
  for update to authenticated using (
    bucket_id = 'shop-logos'
    and public.has_shop_role((storage.foldername(name))[1]::uuid, array['owner','admin'])
  ) with check (
    bucket_id = 'shop-logos'
    and public.has_shop_role((storage.foldername(name))[1]::uuid, array['owner','admin'])
  );
