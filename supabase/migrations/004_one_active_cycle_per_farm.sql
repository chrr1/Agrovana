-- Keep the newest active cycle for each farm and close older duplicate active cycles.
with ranked_active_cycles as (
  select
    id,
    row_number() over (
      partition by farm_id
      order by created_at desc, id desc
    ) as active_rank
  from public.crop_cycles
  where status = 'active'
)
update public.crop_cycles as cycles
set status = 'completed'
from ranked_active_cycles as ranked
where cycles.id = ranked.id
  and ranked.active_rank > 1;

create unique index if not exists idx_crop_cycles_one_active_per_farm
  on public.crop_cycles(farm_id)
  where status = 'active';
