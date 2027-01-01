-- Link each cached Gemini draft to its approval workflow proposal.
alter table public.phase_suggestions
  add column if not exists proposal_id uuid unique references public.plan_proposals(id) on delete set null;
