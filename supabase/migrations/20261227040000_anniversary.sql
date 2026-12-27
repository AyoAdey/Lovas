-- Shared anniversary is established or revised only through mutual agreement.
create table public.relationship_start_dates(couple_id uuid primary key references public.couples(id), agreed_start date not null);
create table public.relationship_date_votes(couple_id uuid not null references public.couples(id), user_id uuid not null references auth.users(id), proposed_start date not null, primary key(couple_id,user_id));
alter table public.relationship_start_dates enable row level security;
alter table public.relationship_date_votes enable row level security;
revoke all on public.relationship_start_dates,public.relationship_date_votes from public,anon,authenticated;
create function public.lovas_relationship_dates(p_pair uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.require_pair(p_pair);begin
 return jsonb_build_array(jsonb_build_object('agreed_start',(select agreed_start from public.relationship_start_dates where couple_id=p_pair),'own_proposal',(select proposed_start from public.relationship_date_votes where couple_id=p_pair and user_id=u),'partner_proposal',(select proposed_start from public.relationship_date_votes where couple_id=p_pair and user_id<>u)));
end $$;
create function public.lovas_relationship_date_set(p_pair uuid,p_day date) returns void language plpgsql security definer set search_path='' as $$
declare u uuid; agreed date; their_day date; begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 if p_day is not null and (not isfinite(p_day) or p_day<date '1900-01-01' or p_day>(now() at time zone 'UTC')::date+1) then raise exception 'Choose a valid relationship start date, no later than today';end if;
 select agreed_start into agreed from public.relationship_start_dates where couple_id=p_pair;
 if p_day is null or p_day is not distinct from agreed then
  delete from public.relationship_date_votes where couple_id=p_pair and user_id=u;return;
 end if;
 select proposed_start into their_day from public.relationship_date_votes where couple_id=p_pair and user_id<>u;
 if their_day=p_day then
  insert into public.relationship_start_dates(couple_id,agreed_start) values(p_pair,p_day) on conflict(couple_id) do update set agreed_start=excluded.agreed_start;
  delete from public.relationship_date_votes where couple_id=p_pair;
 else
  insert into public.relationship_date_votes(couple_id,user_id,proposed_start) values(p_pair,u,p_day) on conflict(couple_id,user_id) do update set proposed_start=excluded.proposed_start;
 end if;
end $$;
revoke all on function public.lovas_relationship_dates(uuid),public.lovas_relationship_date_set(uuid,date) from public,anon,authenticated;
grant execute on function public.lovas_relationship_dates(uuid),public.lovas_relationship_date_set(uuid,date) to authenticated;
