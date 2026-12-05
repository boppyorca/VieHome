-- 0001_initial_schema.sql
-- Phiếu Trọ P0+P1 Cloud Schema: 1 User = 1 Landlord (user_id = auth.uid())

create extension if not exists pgcrypto;

-- 1. Landlord Profiles
create table if not exists public.landlord_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Houses
create table if not exists public.houses (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  address text not null default '',
  archived boolean not null default false,
  use_custom_bank boolean not null default false,
  bank_override jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_houses_user_id on public.houses(user_id);

-- 3. Rooms
create table if not exists public.rooms (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  house_id text references public.houses(id) on delete set null,
  room_code text not null,
  floor integer not null default 1,
  photo_uri text,
  notes text not null default '',
  status text not null default 'occupied' check (status in ('occupied', 'vacant', 'archived')),
  tenant_name text not null default '',
  tenant_phone text not null default '',
  residents_count integer not null default 1,
  contract_until text,
  deposit bigint not null default 0,
  deposit_returned_at timestamptz,
  rent bigint not null default 0,
  extra_fees jsonb not null default '[]'::jsonb,
  discount bigint not null default 0,
  meter_day integer not null default 31,
  collect_day integer not null default 5,
  prev_electric integer not null default 0,
  prev_water integer not null default 0,
  track_water_meter boolean not null default true,
  use_custom_electric_pricing boolean not null default false,
  electric_pricing_override text not null default 'fixed',
  electric_rate_override integer not null default 3500,
  use_custom_water_pricing boolean not null default false,
  water_pricing_override text not null default 'per_m3',
  water_rate_override integer not null default 15000,
  flat_water_fee_override integer not null default 100000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rooms_user_id on public.rooms(user_id);
create index if not exists idx_rooms_house_id on public.rooms(house_id);

-- 4. Room Cycles
create table if not exists public.room_cycles (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id text not null references public.rooms(id) on delete cascade,
  cycle_month text not null,
  cycle_label text not null,
  start_date text not null,
  end_date text not null,
  due_date text not null,
  tenant_name text not null default '',
  tenant_phone text not null default '',
  residents_count integer not null default 1,
  rent bigint not null default 0,
  extra_fees jsonb not null default '[]'::jsonb,
  extra_fees_total bigint not null default 0,
  discount bigint not null default 0,
  prior_debt bigint not null default 0,
  prev_electric integer not null default 0,
  curr_electric integer,
  electric_photo_uri text,
  electric_read_at timestamptz,
  electric_cost bigint not null default 0,
  electric_summary text not null default '',
  electric_breakdown jsonb not null default '[]'::jsonb,
  track_water_meter boolean not null default true,
  prev_water integer not null default 0,
  curr_water integer,
  water_photo_uri text,
  water_read_at timestamptz,
  water_cost bigint not null default 0,
  water_drainage_cost bigint not null default 0,
  water_vat_cost bigint not null default 0,
  water_summary text not null default '',
  water_breakdown jsonb not null default '[]'::jsonb,
  total_amount bigint not null default 0,
  paid_amount bigint not null default 0,
  paid_at timestamptz,
  invoice_sent boolean not null default false,
  invoice_sent_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed')),
  vacated_at timestamptz,
  notes text not null default '',
  public_token text unique not null default encode(gen_random_bytes(16), 'hex'),
  payment_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_room_cycles_user_id on public.room_cycles(user_id);
create index if not exists idx_room_cycles_room_id on public.room_cycles(room_id);
create index if not exists idx_room_cycles_payment_code on public.room_cycles(payment_code);
create unique index if not exists idx_room_cycles_one_open_per_room
  on public.room_cycles(room_id) where status = 'open';

-- 5. Append-only Payment Entries
create table if not exists public.payment_entries (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  cycle_id text not null references public.room_cycles(id) on delete cascade,
  room_id text not null references public.rooms(id) on delete cascade,
  amount bigint not null check (amount > 0),
  source text not null check (source in ('manual', 'sepay', 'unmatched_assigned')),
  sepay_tx_id bigint,
  reference_code text,
  note text not null default '',
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint uq_payment_entries_sepay_tx_id unique (sepay_tx_id)
);

create index if not exists idx_payment_entries_user_cycle on public.payment_entries(user_id, cycle_id);

-- 6. Unmatched Bank Transfers Inbox
create table if not exists public.unmatched_bank_transfers (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  sepay_tx_id bigint not null unique,
  amount bigint not null check (amount > 0),
  content text not null default '',
  gateway text not null default '',
  account_number text not null default '',
  transaction_date timestamptz not null default now(),
  reference_code text,
  assigned_cycle_id text references public.room_cycles(id) on delete set null,
  assigned_at timestamptz,
  dismissed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_unmatched_transfers_user_open
  on public.unmatched_bank_transfers(user_id, dismissed, assigned_cycle_id);

-- Row-Level Security (Strict 1 User = 1 Landlord)
alter table public.landlord_profiles enable row level security;
alter table public.houses enable row level security;
alter table public.rooms enable row level security;
alter table public.room_cycles enable row level security;
alter table public.payment_entries enable row level security;
alter table public.unmatched_bank_transfers enable row level security;

create policy landlord_profiles_owner on public.landlord_profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy houses_owner on public.houses
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy rooms_owner on public.rooms
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy room_cycles_owner on public.room_cycles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy payment_entries_owner on public.payment_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy unmatched_bank_transfers_owner on public.unmatched_bank_transfers
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Storage Bucket for Meter Proof Photos (6-cycle retention managed by app/edge cleanup)
insert into storage.buckets (id, name, public)
values ('meter-proofs', 'meter-proofs', false)
on conflict (id) do nothing;

create policy meter_proofs_owner_select on storage.objects
  for select using (
    bucket_id = 'meter-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy meter_proofs_owner_insert on storage.objects
  for insert with check (
    bucket_id = 'meter-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy meter_proofs_owner_delete on storage.objects
  for delete using (
    bucket_id = 'meter-proofs'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Atomic RPC: Open Next Room Cycle (closes current open cycle, carries Prior Debt / Prepaid Credit)
create or replace function public.open_next_room_cycle(
  p_room_id text,
  p_next_cycle jsonb
) returns public.room_cycles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prev public.room_cycles;
  v_carry bigint;
  v_new_prev_water integer;
  v_inserted public.room_cycles;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_prev
  from public.room_cycles
  where room_id = p_room_id
    and user_id = v_uid
    and status = 'open'
  for update;

  if not found then
    raise exception 'NO_OPEN_CYCLE';
  end if;

  if v_prev.curr_electric is null or (v_prev.track_water_meter and v_prev.curr_water is null) then
    raise exception 'METER_INCOMPLETE';
  end if;

  v_carry := v_prev.total_amount - v_prev.paid_amount;
  v_new_prev_water := coalesce(v_prev.curr_water, v_prev.prev_water);

  update public.room_cycles
  set status = 'closed',
      updated_at = now()
  where id = v_prev.id;

  insert into public.room_cycles (
    id, user_id, room_id, cycle_month, cycle_label, start_date, end_date, due_date,
    tenant_name, tenant_phone, residents_count, rent, extra_fees, extra_fees_total,
    discount, prior_debt, prev_electric, curr_electric, electric_cost, electric_summary,
    electric_breakdown, track_water_meter, prev_water, curr_water, water_cost,
    water_drainage_cost, water_vat_cost, water_summary, water_breakdown,
    total_amount, paid_amount, invoice_sent, status, notes, payment_code
  ) values (
    p_next_cycle->>'id',
    v_uid,
    p_room_id,
    p_next_cycle->>'cycleMonth',
    p_next_cycle->>'cycleLabel',
    p_next_cycle->>'startDate',
    p_next_cycle->>'endDate',
    p_next_cycle->>'dueDate',
    coalesce(p_next_cycle->>'tenantName', v_prev.tenant_name),
    coalesce(p_next_cycle->>'tenantPhone', v_prev.tenant_phone),
    coalesce((p_next_cycle->>'residentsCount')::integer, v_prev.residents_count),
    coalesce((p_next_cycle->>'rent')::bigint, v_prev.rent),
    coalesce(p_next_cycle->'extraFees', v_prev.extra_fees),
    coalesce((p_next_cycle->>'extraFeesTotal')::bigint, v_prev.extra_fees_total),
    coalesce((p_next_cycle->>'discount')::bigint, v_prev.discount),
    v_carry,
    v_prev.curr_electric,
    null,
    0,
    '',
    '[]'::jsonb,
    coalesce((p_next_cycle->>'trackWaterMeter')::boolean, v_prev.track_water_meter),
    v_new_prev_water,
    null,
    0,
    0,
    0,
    '',
    '[]'::jsonb,
    coalesce((p_next_cycle->>'totalAmount')::bigint, 0),
    0,
    false,
    'open',
    coalesce(p_next_cycle->>'notes', ''),
    p_next_cycle->>'paymentCode'
  )
  returning * into v_inserted;

  update public.rooms
  set prev_electric = v_prev.curr_electric,
      prev_water = v_new_prev_water,
      updated_at = now()
  where id = p_room_id
    and user_id = v_uid;

  return v_inserted;
end;
$$;

-- Atomic RPC: Batch Open Next Cycles (skips incomplete rooms, returns summary)
create or replace function public.batch_open_next_cycles(
  p_house_id text default null,
  p_next_cycles jsonb default '[]'::jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_room_id text;
  v_room_house text;
  v_opened_count integer := 0;
  v_skipped text[] := '{}';
  v_opened_ids text[] := '{}';
  v_res public.room_cycles;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  for v_item in select * from jsonb_array_elements(p_next_cycles)
  loop
    v_room_id := v_item->>'roomId';

    select house_id into v_room_house
    from public.rooms
    where id = v_room_id and user_id = v_uid;

    if not found or (p_house_id is not null and v_room_house is distinct from p_house_id) then
      v_skipped := array_append(v_skipped, v_room_id);
      continue;
    end if;

    begin
      v_res := public.open_next_room_cycle(v_room_id, v_item->'nextCycle');
      v_opened_count := v_opened_count + 1;
      v_opened_ids := array_append(v_opened_ids, v_res.id);
    exception
      when others then
        v_skipped := array_append(v_skipped, v_room_id);
    end;
  end loop;

  return jsonb_build_object(
    'openedCount', v_opened_count,
    'openedCycleIds', to_jsonb(v_opened_ids),
    'skippedRoomIds', to_jsonb(v_skipped)
  );
end;
$$;

-- Atomic RPC: Append-only Payment Entry
create or replace function public.add_payment_entry(
  p_entry_id text,
  p_cycle_id text,
  p_amount bigint,
  p_source text default 'manual',
  p_sepay_tx_id bigint default null,
  p_reference_code text default null,
  p_note text default '',
  p_paid_at timestamptz default now()
) returns public.room_cycles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cycle public.room_cycles;
  v_existing public.payment_entries;
  v_new_paid bigint;
begin
  if p_amount <= 0 then
    raise exception 'INVALID_AMOUNT';
  end if;

  if p_sepay_tx_id is not null then
    select * into v_existing
    from public.payment_entries
    where sepay_tx_id = p_sepay_tx_id;

    if found then
      select * into v_cycle from public.room_cycles where id = v_existing.cycle_id;
      return v_cycle;
    end if;
  end if;

  select * into v_cycle
  from public.room_cycles
  where id = p_cycle_id
    and (v_uid is null or user_id = v_uid)
  for update;

  if not found then
    raise exception 'CYCLE_NOT_FOUND';
  end if;

  insert into public.payment_entries (
    id, user_id, cycle_id, room_id, amount, source, sepay_tx_id, reference_code, note, paid_at
  ) values (
    p_entry_id, v_cycle.user_id, v_cycle.id, v_cycle.room_id,
    p_amount, p_source, p_sepay_tx_id, p_reference_code, p_note, p_paid_at
  );

  v_new_paid := v_cycle.paid_amount + p_amount;

  update public.room_cycles
  set paid_amount = v_new_paid,
      paid_at = case when v_new_paid >= total_amount then coalesce(paid_at, p_paid_at) else paid_at end,
      updated_at = now()
  where id = v_cycle.id
  returning * into v_cycle;

  return v_cycle;
end;
$$;

-- Public RPC: Read-only Public Invoice by Token (callable by anon)
create or replace function public.get_public_invoice(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cycle public.room_cycles;
  v_room public.rooms;
  v_house public.houses;
  v_profile public.landlord_profiles;
  v_bank jsonb;
  v_zalo text;
begin
  select * into v_cycle
  from public.room_cycles
  where public_token = p_token;

  if not found then
    return null;
  end if;

  select * into v_room from public.rooms where id = v_cycle.room_id;
  select * into v_house from public.houses where id = v_room.house_id;
  select * into v_profile from public.landlord_profiles where user_id = v_cycle.user_id;

  if v_house.id is not null and v_house.use_custom_bank then
    v_bank := v_house.bank_override;
  else
    v_bank := coalesce(v_profile.settings->'bank', '{}'::jsonb);
  end if;

  v_zalo := coalesce(v_profile.settings->>'zaloPhone', '');

  return jsonb_build_object(
    'cycleId', v_cycle.id,
    'roomCode', coalesce(v_room.room_code, ''),
    'houseName', coalesce(v_house.name, 'Nhà trọ'),
    'cycleLabel', v_cycle.cycle_label,
    'startDate', v_cycle.start_date,
    'endDate', v_cycle.end_date,
    'dueDate', v_cycle.due_date,
    'tenantName', v_cycle.tenant_name,
    'rent', v_cycle.rent,
    'extraFees', v_cycle.extra_fees,
    'extraFeesTotal', v_cycle.extra_fees_total,
    'discount', v_cycle.discount,
    'priorDebt', v_cycle.prior_debt,
    'prevElectric', v_cycle.prev_electric,
    'currElectric', v_cycle.curr_electric,
    'electricCost', v_cycle.electric_cost,
    'electricSummary', v_cycle.electric_summary,
    'electricBreakdown', v_cycle.electric_breakdown,
    'trackWaterMeter', v_cycle.track_water_meter,
    'prevWater', v_cycle.prev_water,
    'currWater', v_cycle.curr_water,
    'waterCost', v_cycle.water_cost,
    'waterDrainageCost', v_cycle.water_drainage_cost,
    'waterVatCost', v_cycle.water_vat_cost,
    'waterSummary', v_cycle.water_summary,
    'waterBreakdown', v_cycle.water_breakdown,
    'totalAmount', v_cycle.total_amount,
    'paidAmount', v_cycle.paid_amount,
    'paidAt', v_cycle.paid_at,
    'status', v_cycle.status,
    'paymentCode', v_cycle.payment_code,
    'bank', v_bank,
    'landlordZaloPhone', v_zalo
  );
end;
$$;

grant execute on function public.get_public_invoice(text) to anon, authenticated;
grant execute on function public.open_next_room_cycle(text, jsonb) to authenticated;
grant execute on function public.batch_open_next_cycles(text, jsonb) to authenticated;
grant execute on function public.add_payment_entry(text, text, bigint, text, bigint, text, text, timestamptz) to authenticated;
