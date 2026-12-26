-- Agrovana Initial Database Schema & Row Level Security (RLS)
-- Compatible with Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- Helper function for automatic updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. farms
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  location_name text not null,
  latitude double precision,
  longitude double precision,
  area_hectares numeric(10, 2) not null check (area_hectares > 0),
  soil_notes text,
  additional_info text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farms_user_id on public.farms(user_id);

create trigger trg_farms_updated_at
  before update on public.farms
  for each row execute function public.set_updated_at();

-- 3. crop_cycles
create table if not exists public.crop_cycles (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  variety text not null,
  planting_date date not null,
  current_growth_stage text not null default 'persiapan_lahan' check (
    current_growth_stage in (
      'persiapan_lahan',
      'persemaian',
      'penanaman',
      'vegetatif',
      'reproduktif',
      'pematangan',
      'panen'
    )
  ),
  status text not null default 'active' check (status in ('planned', 'active', 'completed', 'cancelled')),
  plant_condition_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_crop_cycles_farm_id on public.crop_cycles(farm_id);

create trigger trg_crop_cycles_updated_at
  before update on public.crop_cycles
  for each row execute function public.set_updated_at();

-- 4. farm_tasks
create table if not exists public.farm_tasks (
  id uuid primary key default gen_random_uuid(),
  crop_cycle_id uuid not null references public.crop_cycles(id) on delete cascade,
  title text not null,
  description text,
  task_type text not null check (
    task_type in (
      'persiapan_lahan',
      'persemaian',
      'penanaman',
      'pemupukan',
      'pengairan',
      'pemeliharaan',
      'panen',
      'lainnya'
    )
  ),
  scheduled_date date not null,
  estimated_cost numeric(14, 2) not null default 0 check (estimated_cost >= 0),
  actual_cost numeric(14, 2) check (actual_cost is null or actual_cost >= 0),
  status text not null default 'pending' check (
    status in ('pending', 'in_progress', 'completed', 'rescheduled', 'cancelled')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farm_tasks_cycle_date on public.farm_tasks(crop_cycle_id, scheduled_date);

create trigger trg_farm_tasks_updated_at
  before update on public.farm_tasks
  for each row execute function public.set_updated_at();

-- 5. farm_budgets
create table if not exists public.farm_budgets (
  id uuid primary key default gen_random_uuid(),
  crop_cycle_id uuid not null unique references public.crop_cycles(id) on delete cascade,
  total_budget numeric(14, 2) not null check (total_budget >= 0),
  currency text not null default 'IDR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_farm_budgets_updated_at
  before update on public.farm_budgets
  for each row execute function public.set_updated_at();

-- 6. weather_snapshots
create table if not exists public.weather_snapshots (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  source text not null check (source in ('BMKG', 'NASA_POWER', 'SIMULATION')),
  forecast_date date not null,
  temperature numeric(5, 2),
  precipitation numeric(7, 2),
  weather_condition text,
  fetched_at timestamptz not null default now(),
  raw_data jsonb
);

create index if not exists idx_weather_snapshots_farm_fetched on public.weather_snapshots(farm_id, fetched_at desc);

-- 7. agent_runs
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  crop_cycle_id uuid references public.crop_cycles(id) on delete set null,
  user_prompt text not null,
  execution_status text not null default 'running' check (
    execution_status in ('running', 'completed', 'failed', 'cancelled')
  ),
  execution_summary jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_agent_runs_user_id on public.agent_runs(user_id, started_at desc);

-- 8. plan_proposals
create table if not exists public.plan_proposals (
  id uuid primary key default gen_random_uuid(),
  agent_run_id uuid not null references public.agent_runs(id) on delete cascade,
  crop_cycle_id uuid not null references public.crop_cycles(id) on delete cascade,
  proposal_data jsonb not null,
  explanation text not null,
  status text not null default 'pending' check (
    status in ('pending', 'approved', 'rejected', 'expired', 'applied', 'failed')
  ),
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_plan_proposals_cycle_status on public.plan_proposals(crop_cycle_id, status);

create trigger trg_plan_proposals_updated_at
  before update on public.plan_proposals
  for each row execute function public.set_updated_at();

-- 9. approvals
create table if not exists public.approvals (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references public.plan_proposals(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected')),
  notes text,
  decided_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.crop_cycles enable row level security;
alter table public.farm_tasks enable row level security;
alter table public.farm_budgets enable row level security;
alter table public.weather_snapshots enable row level security;
alter table public.agent_runs enable row level security;
alter table public.plan_proposals enable row level security;
alter table public.approvals enable row level security;

-- profiles
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- farms
create policy "Users can manage own farms"
  on public.farms for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- crop_cycles
create policy "Users can manage own crop cycles"
  on public.crop_cycles for all
  using (
    exists (
      select 1 from public.farms f
      where f.id = crop_cycles.farm_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.farms f
      where f.id = crop_cycles.farm_id and f.user_id = auth.uid()
    )
  );

-- farm_tasks
create policy "Users can manage own farm tasks"
  on public.farm_tasks for all
  using (
    exists (
      select 1 from public.crop_cycles cc
      join public.farms f on f.id = cc.farm_id
      where cc.id = farm_tasks.crop_cycle_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.crop_cycles cc
      join public.farms f on f.id = cc.farm_id
      where cc.id = farm_tasks.crop_cycle_id and f.user_id = auth.uid()
    )
  );

-- farm_budgets
create policy "Users can manage own farm budgets"
  on public.farm_budgets for all
  using (
    exists (
      select 1 from public.crop_cycles cc
      join public.farms f on f.id = cc.farm_id
      where cc.id = farm_budgets.crop_cycle_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.crop_cycles cc
      join public.farms f on f.id = cc.farm_id
      where cc.id = farm_budgets.crop_cycle_id and f.user_id = auth.uid()
    )
  );

-- weather_snapshots
create policy "Users can manage own weather snapshots"
  on public.weather_snapshots for all
  using (
    exists (
      select 1 from public.farms f
      where f.id = weather_snapshots.farm_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.farms f
      where f.id = weather_snapshots.farm_id and f.user_id = auth.uid()
    )
  );

-- agent_runs
create policy "Users can view and insert own agent runs"
  on public.agent_runs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- plan_proposals
create policy "Users can manage own plan proposals"
  on public.plan_proposals for all
  using (
    exists (
      select 1 from public.crop_cycles cc
      join public.farms f on f.id = cc.farm_id
      where cc.id = plan_proposals.crop_cycle_id and f.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.crop_cycles cc
      join public.farms f on f.id = cc.farm_id
      where cc.id = plan_proposals.crop_cycle_id and f.user_id = auth.uid()
    )
  );

-- approvals
create policy "Users can manage own approvals"
  on public.approvals for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
