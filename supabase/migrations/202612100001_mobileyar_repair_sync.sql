-- MobileYar cloud repair-record sync permissions and server timestamps.
-- Safe to apply after 202612070001_mobileyar_tenant_foundation.sql.
alter table public.repair_records enable row level security;

drop policy if exists "members can read repair records" on public.repair_records;
create policy "members can read repair records" on public.repair_records
  for select to authenticated using (public.is_shop_member(shop_id));

drop policy if exists "staff can add repair records" on public.repair_records;
create policy "staff can add repair records" on public.repair_records
  for insert to authenticated with check (
    public.has_shop_role(shop_id, array['owner','admin','technician','reception'])
    and (created_by is null or created_by = auth.uid())
  );

drop policy if exists "staff can update repair records" on public.repair_records;
create policy "staff can update repair records" on public.repair_records
  for update to authenticated using (
    public.has_shop_role(shop_id, array['owner','admin','technician','reception'])
  ) with check (
    public.has_shop_role(shop_id, array['owner','admin','technician','reception'])
  );

grant select, insert, update on public.repair_records to authenticated;

create or replace function public.mobileyar_set_updated_at()
returns trigger language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists mobileyar_repair_records_updated_at on public.repair_records;
create trigger mobileyar_repair_records_updated_at
before update on public.repair_records
for each row execute function public.mobileyar_set_updated_at();

create index if not exists repair_records_shop_updated_idx
  on public.repair_records (shop_id, updated_at);