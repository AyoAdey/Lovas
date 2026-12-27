\set ON_ERROR_STOP on
\i /tmp/bootstrap.sql
\i /tmp/communication.sql
\i /tmp/plans.sql
\i /tmp/us.sql
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select public.lovas_profile('Test A');select set_config('test.code',public.lovas_create_invite(),false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_profile('Test B');select public.lovas_accept_invite(current_setting('test.code'));select set_config('test.invite',public.lovas_state()->'invites'->0->>'id',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.pair',public.lovas_confirm_invite(current_setting('test.invite')::uuid)::text,false);
select set_config('test.day',(now() at time zone 'UTC')::date::text,false);
select set_config('test.prompt',public.lovas_questions(current_setting('test.pair')::uuid)->0->>'prompt',false);
select public.lovas_question_answer(current_setting('test.pair')::uuid,current_setting('test.day')::date,'Secret A');
select set_config('test.memory',public.lovas_memory_add(current_setting('test.pair')::uuid,'10000000-0000-0000-0000-000000000001','Coffee memory',current_setting('test.day')::date,'Shared note')::text,false);
do $$ declare p uuid:=current_setting('test.pair')::uuid;begin
 if public.lovas_questions(p)->0->>'own_answer' is distinct from 'Secret A' or public.lovas_questions(p)->0->>'partner_answer' is not null then raise exception 'Wrong own response';end if;
 if public.lovas_memory_add(p,'10000000-0000-0000-0000-000000000001','Coffee memory',current_setting('test.day')::date,'Shared note')::text is distinct from current_setting('test.memory') then raise exception 'Duplicate on retry';end if;
 begin perform * from public.question_answers;raise exception 'Direct answer read';exception when insufficient_privilege then null;end;
 begin perform public.lovas_question_answer(p,current_setting('test.day')::date-1,'old');raise exception 'Stale day allowed';exception when raise_exception then if sqlerrm='Stale day allowed' then raise;end if;end;
end $$;
select set_config('test.plan',public.lovas_plan_propose(current_setting('test.pair')::uuid,'10000000-0000-0000-0000-000000000002','Date walk',now()+interval '1 day','UTC')::text,false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ declare p uuid:=current_setting('test.pair')::uuid; q jsonb:=public.lovas_questions(p)->0;begin
 if q->>'prompt' is distinct from current_setting('test.prompt') or q->>'partner_answer' is not null or q->>'own_answer' is not null or q->>'partner_answered' is distinct from 'true' then raise exception 'Secret leaked or question mismatch';end if;
 if public.lovas_memories(p)->0->>'note' is distinct from 'Shared note' then raise exception 'Memory not shared';end if;
 begin perform public.lovas_memory_remove(p,current_setting('test.memory')::uuid);raise exception 'Partner removed another memory';exception when raise_exception then if sqlerrm='Partner removed another memory' then raise;end if;end;
end $$;
select public.lovas_question_answer(current_setting('test.pair')::uuid,current_setting('test.day')::date,null);
do $$ begin if public.lovas_questions(current_setting('test.pair')::uuid)->0->>'partner_answer' is not null then raise exception 'Skip revealed response';end if;end $$;
select public.lovas_question_answer(current_setting('test.pair')::uuid,current_setting('test.day')::date,'Secret B');
do $$ begin if public.lovas_questions(current_setting('test.pair')::uuid)->0->>'partner_answer' is distinct from 'Secret A' then raise exception 'Mutual reveal failed';end if;end $$;
select public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,true);
do $$ begin begin perform public.lovas_memory_add(current_setting('test.pair')::uuid,'10000000-0000-0000-0000-000000000003','Future',current_setting('test.day')::date,null,current_setting('test.plan')::uuid,1);raise exception 'Future date accepted';exception when raise_exception then if sqlerrm='Future date accepted' then raise;end if;end;end $$;
reset role;
update public.plan_revisions set starts_at=now()-interval '1 day' where plan_id=current_setting('test.plan')::uuid;
set role authenticated;
select public.lovas_memory_add(current_setting('test.pair')::uuid,'10000000-0000-0000-0000-000000000003','Completed date',current_setting('test.day')::date-1,'A lovely walk',current_setting('test.plan')::uuid,1);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ declare p uuid:=current_setting('test.pair')::uuid;begin
 if public.lovas_questions(p)->0->>'partner_answer' is distinct from 'Secret B' then raise exception 'Mutual reveal failed for A';end if;
 begin perform public.lovas_question_answer(p,current_setting('test.day')::date,'Edited after reveal');raise exception 'Revealed answer edited';exception when raise_exception then if sqlerrm='Revealed answer edited' then raise;end if;end;
 if public.lovas_memories(p)->0->>'title' is distinct from 'Coffee memory' then raise exception 'Older memory overwrote latest';end if;
 begin perform public.lovas_memory_add(p,'10000000-0000-0000-0000-000000000004','Duplicate date',current_setting('test.day')::date-1,null,current_setting('test.plan')::uuid,1);raise exception 'Duplicate linked date';exception when raise_exception then if sqlerrm='Duplicate linked date' then raise;end if;end;
end $$;
select public.lovas_memory_remove(current_setting('test.pair')::uuid,current_setting('test.memory')::uuid);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ declare p uuid:=current_setting('test.pair')::uuid;begin
 begin perform public.lovas_questions(p);raise exception 'Outsider questions read';exception when insufficient_privilege then null;end;
 begin perform public.lovas_memories(p);raise exception 'Outsider memory read';exception when insufficient_privilege then null;end;
 begin perform public.lovas_memory_add(p,'10000000-0000-0000-0000-000000000005','Outsider',current_setting('test.day')::date);raise exception 'Outsider write';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);select public.lovas_leave();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ declare p uuid:=current_setting('test.pair')::uuid;begin
 begin perform public.lovas_questions(p);raise exception 'Former partner questions read';exception when insufficient_privilege then null;end;
 begin perform public.lovas_memories(p);raise exception 'Former partner memory read';exception when insufficient_privilege then null;end;
end $$;
reset role;
set role anon;
do $$ begin begin perform public.lovas_questions(current_setting('test.pair')::uuid);raise exception 'Anon questions read';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'PASS: mutual reveal, skip, stale day, hidden direct rows, idempotent memories, date validation, ownership and unpair isolation' as result;
