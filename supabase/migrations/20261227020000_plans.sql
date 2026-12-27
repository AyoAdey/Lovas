-- Shared date plans: every accepted time belongs to one immutable revision.
create table public.plans (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id),
 creator_id uuid not null references auth.users(id),
 client_op_id uuid not null,
 current_revision integer not null default 1 check(current_revision>0),
 status text not null default 'proposed' check(status in ('proposed','confirmed','declined','cancelled')),
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 closed_by uuid references auth.users(id),
 unique(couple_id,creator_id,client_op_id)
);
create index plans_couple on public.plans(couple_id,updated_at desc);
create table public.plan_revisions (
 plan_id uuid not null references public.plans(id), revision integer not null check(revision>0),
 proposer_id uuid not null references auth.users(id),
 title text not null check(char_length(btrim(title)) between 1 and 80),
 starts_at timestamptz not null, timezone text not null,
 location text check(location is null or char_length(location)<=160),
 note text check(note is null or char_length(note)<=500),
 created_at timestamptz not null default clock_timestamp(),
 primary key(plan_id,revision)
);
alter table public.plans add constraint current_revision_exists foreign key(id,current_revision) references public.plan_revisions(plan_id,revision) deferrable initially deferred;
create table public.plan_responses (
 plan_id uuid not null, revision integer not null, user_id uuid not null references auth.users(id),
 decision text not null check(decision in ('accepted','declined')), responded_at timestamptz not null default clock_timestamp(),
 primary key(plan_id,revision,user_id), foreign key(plan_id,revision) references public.plan_revisions(plan_id,revision)
);
create table public.plan_reminders (
 plan_id uuid not null, revision integer not null, user_id uuid not null references auth.users(id),
 minutes_before integer not null check(minutes_before in (15,60,1440)),
 primary key(plan_id,revision,user_id), foreign key(plan_id,revision) references public.plan_revisions(plan_id,revision)
);
alter table public.plans enable row level security;
alter table public.plan_revisions enable row level security;
alter table public.plan_responses enable row level security;
alter table public.plan_reminders enable row level security;
revoke all on public.plans,public.plan_revisions,public.plan_responses,public.plan_reminders from public,anon,authenticated;
create function lovas_private.validate_plan(p_title text,p_start timestamptz,p_zone text,p_location text,p_note text) returns void language plpgsql stable set search_path='' as $$
begin
 if p_title is null or char_length(btrim(p_title)) not between 1 and 80 then raise exception 'Enter a plan title (1–80 characters)';end if;
 if p_start is null or not isfinite(p_start) or p_start<=now() or p_start>now()+interval '2 years' then raise exception 'Choose a future date within two years';end if;
 if p_zone is null or char_length(p_zone)>100 or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_zone) then raise exception 'Invalid time zone';end if;
 if char_length(coalesce(p_location,''))>160 or char_length(coalesce(p_note,''))>500 then raise exception 'Location or note is too long';end if;
end $$;
revoke all on function lovas_private.validate_plan(text,timestamptz,text,text,text) from public,anon,authenticated;
create function public.lovas_plans(p_pair uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.require_pair(p_pair);result jsonb;begin
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'revision',x.current_revision,'status',x.status,'mine',x.proposer_id=u,'title',x.title,'starts_at',x.starts_at,'timezone',x.timezone,'location',x.location,'note',x.note,'reminder_minutes',x.minutes_before) order by x.starts_at,x.id),'[]'::jsonb) into result
 from (select p.id,p.current_revision,p.status,r.proposer_id,r.title,r.starts_at,r.timezone,r.location,r.note,m.minutes_before from public.plans p join public.plan_revisions r on r.plan_id=p.id and r.revision=p.current_revision left join public.plan_reminders m on m.plan_id=p.id and m.revision=p.current_revision and m.user_id=u and p.status='confirmed' where p.couple_id=p_pair order by case when p.status in ('proposed','confirmed') and r.starts_at>=now() then 0 else 1 end, case when r.starts_at>=now() then r.starts_at end asc, r.starts_at desc,p.id limit 200) x;
 return result;
end $$;
create function public.lovas_plan_propose(p_pair uuid,p_op uuid,p_title text,p_start timestamptz,p_zone text,p_location text default null,p_note text default null) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid;pid uuid;old public.plan_revisions%rowtype;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 if p_op is null then raise exception 'Operation is required';end if;
 select id into pid from public.plans where couple_id=p_pair and creator_id=u and client_op_id=p_op;
 if found then select * into old from public.plan_revisions where plan_id=pid and revision=1;
  if old.title is distinct from btrim(p_title) or old.starts_at is distinct from p_start or old.timezone is distinct from p_zone or old.location is distinct from nullif(btrim(p_location),'') or old.note is distinct from nullif(btrim(p_note),'') then raise exception 'Operation already used for another plan';end if;return pid;end if;
 perform lovas_private.validate_plan(p_title,p_start,p_zone,p_location,p_note);
 insert into public.plans(couple_id,creator_id,client_op_id) values(p_pair,u,p_op) returning id into pid;
 insert into public.plan_revisions(plan_id,revision,proposer_id,title,starts_at,timezone,location,note) values(pid,1,u,btrim(p_title),p_start,p_zone,nullif(btrim(p_location),''),nullif(btrim(p_note),''));
 insert into public.plan_responses(plan_id,revision,user_id,decision) values(pid,1,u,'accepted');return pid;
end $$;
create function public.lovas_plan_reschedule(p_pair uuid,p_plan uuid,p_revision integer,p_title text,p_start timestamptz,p_zone text,p_location text default null,p_note text default null) returns integer language plpgsql security definer set search_path='' as $$
declare u uuid;p public.plans%rowtype;v integer;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 select * into p from public.plans where id=p_plan and couple_id=p_pair and current_revision=p_revision and status in ('proposed','confirmed');
 if not found or not exists(select 1 from public.plan_revisions where plan_id=p_plan and revision=p_revision and starts_at>now()) then raise exception 'Plan changed or is no longer available';end if;
 perform lovas_private.validate_plan(p_title,p_start,p_zone,p_location,p_note);v:=p_revision+1;
 insert into public.plan_revisions(plan_id,revision,proposer_id,title,starts_at,timezone,location,note) values(p_plan,v,u,btrim(p_title),p_start,p_zone,nullif(btrim(p_location),''),nullif(btrim(p_note),''));
 insert into public.plan_responses(plan_id,revision,user_id,decision) values(p_plan,v,u,'accepted');
 update public.plans set current_revision=v,status='proposed',updated_at=clock_timestamp(),closed_by=null where id=p_plan;
 delete from public.plan_reminders where plan_id=p_plan;return v;
end $$;
create function public.lovas_plan_respond(p_pair uuid,p_plan uuid,p_revision integer,p_accept boolean) returns void language plpgsql security definer set search_path='' as $$
declare u uuid;r public.plan_revisions%rowtype;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 select v.* into r from public.plans p join public.plan_revisions v on v.plan_id=p.id and v.revision=p.current_revision where p.id=p_plan and p.couple_id=p_pair and p.current_revision=p_revision and p.status='proposed' and v.starts_at>now();
 if not found then raise exception 'Plan changed or is no longer awaiting a response';end if;
 if r.proposer_id=u or p_accept is null then raise exception 'Only your partner can respond to your proposal';end if;
 insert into public.plan_responses(plan_id,revision,user_id,decision) values(p_plan,p_revision,u,case when p_accept then 'accepted' else 'declined' end);
 update public.plans set status=case when p_accept then 'confirmed' else 'declined' end,updated_at=clock_timestamp(),closed_by=case when p_accept then null else u end where id=p_plan;
end $$;
create function public.lovas_plan_cancel(p_pair uuid,p_plan uuid,p_revision integer) returns void language plpgsql security definer set search_path='' as $$
declare u uuid;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 update public.plans p set status='cancelled',closed_by=u,updated_at=clock_timestamp() where id=p_plan and couple_id=p_pair and current_revision=p_revision and status in ('proposed','confirmed') and exists(select 1 from public.plan_revisions r where r.plan_id=p.id and r.revision=p_revision and r.starts_at>now());
 if not found then raise exception 'Plan changed or is no longer available';end if;
 delete from public.plan_reminders where plan_id=p_plan;
end $$;
create function public.lovas_plan_reminder(p_pair uuid,p_plan uuid,p_revision integer,p_minutes integer) returns void language plpgsql security definer set search_path='' as $$
declare u uuid;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 if not exists(select 1 from public.plans p join public.plan_revisions r on r.plan_id=p.id and r.revision=p.current_revision where p.id=p_plan and p.couple_id=p_pair and p.current_revision=p_revision and p.status='confirmed' and r.starts_at>now()) then raise exception 'Reminder requires a current confirmed plan';end if;
 if p_minutes is null then delete from public.plan_reminders where plan_id=p_plan and revision=p_revision and user_id=u;
 elsif p_minutes in (15,60,1440) then insert into public.plan_reminders values(p_plan,p_revision,u,p_minutes) on conflict(plan_id,revision,user_id) do update set minutes_before=excluded.minutes_before;
 else raise exception 'Invalid reminder interval';end if;
end $$;
revoke all on function public.lovas_plans(uuid),public.lovas_plan_propose(uuid,uuid,text,timestamptz,text,text,text),public.lovas_plan_reschedule(uuid,uuid,integer,text,timestamptz,text,text,text),public.lovas_plan_respond(uuid,uuid,integer,boolean),public.lovas_plan_cancel(uuid,uuid,integer),public.lovas_plan_reminder(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.lovas_plans(uuid),public.lovas_plan_propose(uuid,uuid,text,timestamptz,text,text,text),public.lovas_plan_reschedule(uuid,uuid,integer,text,timestamptz,text,text,text),public.lovas_plan_respond(uuid,uuid,integer,boolean),public.lovas_plan_cancel(uuid,uuid,integer),public.lovas_plan_reminder(uuid,uuid,integer,integer) to authenticated;
