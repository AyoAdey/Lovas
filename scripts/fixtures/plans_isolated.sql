\set ON_ERROR_STOP on
\i /tmp/pairing-test.sql
\i /tmp/communication.sql
\i /tmp/plans.sql
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.code',public.lovas_create_invite(),false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_accept_invite(current_setting('test.code'));
select set_config('test.invite',public.lovas_state()->'invites'->0->>'id',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.pair',public.lovas_confirm_invite(current_setting('test.invite')::uuid)::text,false);
select set_config('test.start',(now()+interval '2 days')::text,false);
select set_config('test.op',gen_random_uuid()::text,false);
select set_config('test.plan',public.lovas_plan_propose(current_setting('test.pair')::uuid,current_setting('test.op')::uuid,'Coffee',current_setting('test.start')::timestamptz,'UTC','Park',null)::text,false);
do $$ declare p jsonb;begin
 p:=public.lovas_plans(current_setting('test.pair')::uuid)->0;
 if p->>'status' is distinct from 'proposed' or (p->>'mine')::boolean is distinct from true then raise exception 'New proposal is not pending';end if;
 if public.lovas_plan_propose(current_setting('test.pair')::uuid,current_setting('test.op')::uuid,'Coffee',current_setting('test.start')::timestamptz,'UTC','Park',null)::text is distinct from current_setting('test.plan') then raise exception 'Retry duplicated plan';end if;
 begin perform public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,true);raise exception 'Self acceptance allowed';exception when raise_exception then if sqlerrm='Self acceptance allowed' then raise;end if;end;
 begin perform public.lovas_plan_reminder(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,60);raise exception 'Pending reminder allowed';exception when raise_exception then if sqlerrm='Pending reminder allowed' then raise;end if;end;
 begin perform * from public.plan_revisions;raise exception 'Direct read allowed';exception when insufficient_privilege then null;end;
 begin perform public.lovas_plan_propose(current_setting('test.pair')::uuid,gen_random_uuid(),'Past',now()-interval '1 minute','UTC');raise exception 'Past proposal allowed';exception when raise_exception then if sqlerrm='Past proposal allowed' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ begin
 begin perform public.lovas_plans(current_setting('test.pair')::uuid);raise exception 'Outsider read plans';exception when insufficient_privilege then null;end;
 begin perform public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,true);raise exception 'Outsider accepted';exception when insufficient_privilege then null;end;
 begin perform public.lovas_plan_cancel(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1);raise exception 'Outsider cancelled';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ declare p jsonb;begin p:=public.lovas_plans(current_setting('test.pair')::uuid)->0;if p->>'title' is distinct from 'Coffee' or (p->>'mine')::boolean is distinct from false then raise exception 'Partner sees incorrect proposal';end if;end $$;
select public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,true);
select public.lovas_plan_reminder(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,60);
do $$ declare p jsonb;begin p:=public.lovas_plans(current_setting('test.pair')::uuid)->0;if p->>'status' is distinct from 'confirmed' or (p->>'reminder_minutes')::int is distinct from 60 then raise exception 'Confirmation or reminder failed';end if;end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ begin if public.lovas_plans(current_setting('test.pair')::uuid)->0->>'reminder_minutes' is not null then raise exception 'Partner reminder leaked';end if;end $$;
select public.lovas_plan_reminder(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,15);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_plan_reschedule(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,'Dinner',current_setting('test.start')::timestamptz+interval '1 hour','UTC','Cafe',null);
do $$ declare p jsonb;begin p:=public.lovas_plans(current_setting('test.pair')::uuid)->0;if p->>'status' is distinct from 'proposed' or (p->>'revision')::int is distinct from 2 or p->>'reminder_minutes' is not null then raise exception 'Revision did not reset consent/reminder';end if;end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ begin
 begin perform public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1,true);raise exception 'Stale response accepted';exception when raise_exception then if sqlerrm='Stale response accepted' then raise;end if;end;
 begin perform public.lovas_plan_cancel(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,1);raise exception 'Stale cancel accepted';exception when raise_exception then if sqlerrm='Stale cancel accepted' then raise;end if;end;
end $$;
select public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,2,true);
do $$ declare p jsonb;begin p:=public.lovas_plans(current_setting('test.pair')::uuid)->0;if p->>'status' is distinct from 'confirmed' or p->>'title' is distinct from 'Dinner' or p->>'reminder_minutes' is not null then raise exception 'New revision confirmation incorrect';end if;end $$;
select public.lovas_plan_cancel(current_setting('test.pair')::uuid,current_setting('test.plan')::uuid,2);
do $$ begin if public.lovas_plans(current_setting('test.pair')::uuid)->0->>'status' is distinct from 'cancelled' then raise exception 'Cancel did not propagate';end if;end $$;
select set_config('test.second',public.lovas_plan_propose(current_setting('test.pair')::uuid,gen_random_uuid(),'Movie',now()+interval '3 days','UTC')::text,false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_plan_respond(current_setting('test.pair')::uuid,current_setting('test.second')::uuid,1,false);
do $$ begin if not exists(select 1 from jsonb_array_elements(public.lovas_plans(current_setting('test.pair')::uuid)) x where x->>'id'=current_setting('test.second') and x->>'status'='declined') then raise exception 'Decline failed';end if;end $$;
select public.lovas_leave();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ begin begin perform public.lovas_plans(current_setting('test.pair')::uuid);raise exception 'Former partner read plans';exception when insufficient_privilege then null;end;end $$;
select set_config('test.code',public.lovas_create_invite(),false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
select public.lovas_accept_invite(current_setting('test.code'));
select set_config('test.invite',public.lovas_state()->'invites'->0->>'id',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.newpair',public.lovas_confirm_invite(current_setting('test.invite')::uuid)::text,false);
do $$ begin
 if jsonb_array_length(public.lovas_plans(current_setting('test.newpair')::uuid))<>0 then raise exception 'Old couple plans leaked';end if;
 begin perform public.lovas_plan_cancel(current_setting('test.newpair')::uuid,current_setting('test.plan')::uuid,2);raise exception 'Foreign plan ID accepted';exception when raise_exception then if sqlerrm='Foreign plan ID accepted' then raise;end if;end;
end $$;
reset role;
select 'PASS: proposal idempotency, mutual consent, stale revision rejection, private reminders, cancellation, decline and outsider/unpair isolation' as result;
