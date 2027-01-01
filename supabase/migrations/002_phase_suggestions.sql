-- Cache draft Gemini per fase. Approval tetap menggunakan plan_proposals/approvals.
create table if not exists public.phase_suggestions (
  id uuid primary key default gen_random_uuid(),
  crop_cycle_id uuid not null references public.crop_cycles(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  growth_stage text not null,
  context_key text not null,
  suggestion_data jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  proposal_id uuid unique references public.plan_proposals(id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (crop_cycle_id, growth_stage, context_key)
);
create index if not exists idx_phase_suggestions_cycle on public.phase_suggestions(crop_cycle_id, growth_stage, created_at desc);
alter table public.phase_suggestions enable row level security;
create policy "Users manage own phase suggestions" on public.phase_suggestions for all
  using (exists (select 1 from public.crop_cycles cc join public.farms f on f.id = cc.farm_id where cc.id = phase_suggestions.crop_cycle_id and f.user_id = auth.uid()))
  with check (exists (select 1 from public.crop_cycles cc join public.farms f on f.id = cc.farm_id where cc.id = phase_suggestions.crop_cycle_id and f.user_id = auth.uid()));
