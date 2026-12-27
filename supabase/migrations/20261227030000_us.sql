-- Questions and shared memories: only active partners may access their pair.
create table public.daily_questions (
 couple_id uuid not null references public.couples(id), day date not null,
 prompt text not null, primary key(couple_id,day)
);
create table public.question_answers (
 couple_id uuid not null, day date not null, user_id uuid not null references auth.users(id),
 answer text check(answer is null or char_length(btrim(answer)) between 1 and 1000),
 primary key(couple_id,day,user_id), foreign key(couple_id,day) references public.daily_questions(couple_id,day)
);
create table public.shared_memories (
 id uuid primary key default gen_random_uuid(), couple_id uuid not null references public.couples(id),
 author_id uuid not null references auth.users(id), client_op_id uuid not null,
 title text not null check(char_length(btrim(title)) between 1 and 80),
 note text check(note is null or char_length(note)<=1000), happened_on date not null,
 plan_id uuid references public.plans(id), created_at timestamptz not null default clock_timestamp(),
 unique(couple_id,author_id,client_op_id), unique(couple_id,plan_id)
);
create index shared_memories_pair_day on public.shared_memories(couple_id,happened_on desc,created_at desc);
alter table public.daily_questions enable row level security;
alter table public.question_answers enable row level security;
alter table public.shared_memories enable row level security;
revoke all on public.daily_questions,public.question_answers,public.shared_memories from public,anon,authenticated;
create function lovas_private.question_prompt(d date) returns text language sql immutable set search_path='' as $$
 select (array['What small thing made you smile today?','What is something you appreciate about us?','What is a simple way we could spend time together this week?','What is a memory you would love to relive?','What is one thing that helps you feel cared for?','What is something you are looking forward to?','What is a new experience you would like to try together?','What is one thing you wish we made more time for?','What was a lovely surprise recently?','What is one little tradition we could start?','What would make tomorrow feel special?','What is a quiet moment you have enjoyed together?','What is one thing you learned about yourself recently?','How do you like to unwind with someone you love?'])[1+((d-date '2026-01-01')%14+14)%14];
$$;
revoke all on function lovas_private.question_prompt(date) from public,anon,authenticated;
create function public.lovas_questions(p_pair uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.require_pair(p_pair); today date:=(now() at time zone 'UTC')::date; result jsonb; begin
 select coalesce(jsonb_agg(jsonb_build_object('day',x.day,'prompt',x.prompt,'current',x.day=today,'own_answer',x.own_answer,'skipped',x.mine_exists and x.own_answer is null,'partner_answered',x.their_answer is not null,'revealed',x.own_answer is not null and x.their_answer is not null,'partner_answer',case when x.own_answer is not null then x.their_answer else null end) order by x.day desc),'[]'::jsonb) into result
 from (select q.day,q.prompt,a.answer as own_answer,a.user_id is not null as mine_exists,b.answer as their_answer from (select today as day,coalesce((select d.prompt from public.daily_questions d where d.couple_id=p_pair and d.day=today),lovas_private.question_prompt(today)) as prompt union all select d.day,d.prompt from public.daily_questions d where d.couple_id=p_pair and d.day<today) q left join public.question_answers a on a.couple_id=p_pair and a.day=q.day and a.user_id=u left join public.question_answers b on b.couple_id=p_pair and b.day=q.day and b.user_id<>u where q.day=today or (a.answer is not null and b.answer is not null) order by q.day desc limit 31) x;
 return result;
end $$;
create function public.lovas_question_answer(p_pair uuid,p_day date,p_answer text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid; old_answer text; today date; begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);today:=(now() at time zone 'UTC')::date;
 if p_day is distinct from today then raise exception 'A new daily question is available; refresh and try again';end if;
 if p_answer is not null and char_length(btrim(p_answer)) not between 1 and 1000 then raise exception 'Enter an answer of 1–1000 characters';end if;
 insert into public.daily_questions(couple_id,day,prompt) values(p_pair,today,lovas_private.question_prompt(today)) on conflict do nothing;
 select answer into old_answer from public.question_answers where couple_id=p_pair and day=today and user_id=u;
 if old_answer is not null and exists(select 1 from public.question_answers where couple_id=p_pair and day=today and user_id<>u and answer is not null) then
  if old_answer is not distinct from btrim(p_answer) then return;end if;
  raise exception 'Both answers have already been revealed';
 end if;
 insert into public.question_answers(couple_id,day,user_id,answer) values(p_pair,today,u,btrim(p_answer)) on conflict(couple_id,day,user_id) do update set answer=excluded.answer;
end $$;
create function public.lovas_memories(p_pair uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.require_pair(p_pair); result jsonb; begin
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'mine',x.author_id=u,'title',x.title,'note',x.note,'happened_on',x.happened_on,'plan_id',x.plan_id) order by x.happened_on desc,x.created_at desc,x.id),'[]'::jsonb) into result from (select * from public.shared_memories m where m.couple_id=p_pair order by m.happened_on desc,m.created_at desc,m.id limit 200) x; return result;
end $$;
create function public.lovas_memory_add(p_pair uuid,p_op uuid,p_title text,p_day date,p_note text default null,p_plan uuid default null,p_revision integer default null) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid;old public.shared_memories%rowtype;plan_day date;result uuid;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 if p_op is null or p_title is null or char_length(btrim(p_title)) not between 1 and 80 or p_day is null or not isfinite(p_day) or p_day<date '1900-01-01' or p_day>(now() at time zone 'UTC')::date+1 or char_length(coalesce(p_note,''))>1000 then raise exception 'Choose a valid memory title, past or current date, and note';end if;
 select * into old from public.shared_memories where couple_id=p_pair and author_id=u and client_op_id=p_op;
 if found then
  if old.title is distinct from btrim(p_title) or old.note is distinct from nullif(btrim(p_note),'') or old.happened_on is distinct from p_day or old.plan_id is distinct from p_plan then raise exception 'Operation already used for another memory';end if;return old.id;
 end if;
 if p_plan is not null then
  select (r.starts_at at time zone r.timezone)::date into plan_day from public.plans p join public.plan_revisions r on r.plan_id=p.id and r.revision=p.current_revision where p.id=p_plan and p.couple_id=p_pair and p.current_revision=p_revision and p.status='confirmed' and r.starts_at<=now();
  if not found or p_day is distinct from plan_day then raise exception 'Only a past confirmed plan can be logged on its planned date';end if;
  if exists(select 1 from public.shared_memories where couple_id=p_pair and plan_id=p_plan) then raise exception 'This date already has a shared memory';end if;
 elsif p_revision is not null then raise exception 'Unexpected plan revision';end if;
 insert into public.shared_memories(couple_id,author_id,client_op_id,title,note,happened_on,plan_id) values(p_pair,u,p_op,btrim(p_title),nullif(btrim(p_note),''),p_day,p_plan) returning id into result;return result;
end $$;
create function public.lovas_memory_remove(p_pair uuid,p_memory uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid;begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 delete from public.shared_memories where id=p_memory and couple_id=p_pair and author_id=u;
 if not found then raise exception 'Only the person who shared a memory can remove it';end if;
end $$;
revoke all on function public.lovas_questions(uuid),public.lovas_question_answer(uuid,date,text),public.lovas_memories(uuid),public.lovas_memory_add(uuid,uuid,text,date,text,uuid,integer),public.lovas_memory_remove(uuid,uuid) from public,anon,authenticated;
grant execute on function public.lovas_questions(uuid),public.lovas_question_answer(uuid,date,text),public.lovas_memories(uuid),public.lovas_memory_add(uuid,uuid,text,date,text,uuid,integer),public.lovas_memory_remove(uuid,uuid) to authenticated;
