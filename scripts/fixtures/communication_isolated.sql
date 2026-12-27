\set ON_ERROR_STOP on
\i /tmp/pairing-test.sql
\i /tmp/communication.sql
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.code',public.lovas_create_invite(),false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_accept_invite(current_setting('test.code'));
select set_config('test.invite',public.lovas_state()->'invites'->0->>'id',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.pair',public.lovas_confirm_invite(current_setting('test.invite')::uuid)::text,false);
select set_config('test.op',gen_random_uuid()::text,false);
select set_config('test.message',public.lovas_send_message(current_setting('test.pair')::uuid,current_setting('test.op')::uuid,'hello A')::text,false);
do $$ begin
 if public.lovas_send_message(current_setting('test.pair')::uuid,current_setting('test.op')::uuid,'hello A')::text is distinct from current_setting('test.message') then raise exception 'Retry created new message';end if;
 if jsonb_array_length(public.lovas_messages(current_setting('test.pair')::uuid))<>1 then raise exception 'Duplicate message';end if;
 begin perform public.lovas_send_message(current_setting('test.pair')::uuid,current_setting('test.op')::uuid,'different');raise exception 'Conflicting retry accepted';exception when raise_exception then if sqlerrm='Conflicting retry accepted' then raise;end if;end;
 begin perform * from public.messages;raise exception 'Direct message read allowed';exception when insufficient_privilege then null;end;
 begin perform * from public.moods;raise exception 'Direct mood read allowed';exception when insufficient_privilege then null;end;
end $$;
select public.lovas_share_mood(current_setting('test.pair')::uuid,'Happy','Good day');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ declare m jsonb; begin
 m:=public.lovas_messages(current_setting('test.pair')::uuid)->0;
 if m->>'body' is distinct from 'hello A' or (m->>'mine')::boolean is distinct from false then raise exception 'Partner did not receive message';end if;
 m:=public.lovas_moods(current_setting('test.pair')::uuid)->0;
 if m->>'mood' is distinct from 'Happy' or m->>'note' is distinct from 'Good day' or (m->>'mine')::boolean is distinct from false then raise exception 'Partner did not receive mood';end if;
 perform public.lovas_withdraw_mood(current_setting('test.pair')::uuid);
 if jsonb_array_length(public.lovas_moods(current_setting('test.pair')::uuid))<>1 then raise exception 'Partner withdrew someone else mood';end if;
end $$;
select public.lovas_send_message(current_setting('test.pair')::uuid,current_setting('test.op')::uuid,'hello B');
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ begin
 begin perform public.lovas_messages(current_setting('test.pair')::uuid);raise exception 'Outsider read chat';exception when insufficient_privilege then null;end;
 begin perform public.lovas_send_message(current_setting('test.pair')::uuid,gen_random_uuid(),'injection');raise exception 'Outsider sent chat';exception when insufficient_privilege then null;end;
 begin perform public.lovas_moods(current_setting('test.pair')::uuid);raise exception 'Outsider read moods';exception when insufficient_privilege then null;end;
 begin perform public.lovas_share_mood(current_setting('test.pair')::uuid,'Low',null);raise exception 'Outsider wrote mood';exception when insufficient_privilege then null;end;
end $$;
reset role;
update public.moods set expires_at=now()-interval '1 second';
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$ begin if jsonb_array_length(public.lovas_moods(current_setting('test.pair')::uuid))<>0 then raise exception 'Expired mood visible';end if;end $$;
select public.lovas_share_mood(current_setting('test.pair')::uuid,'Calm',null);
select public.lovas_withdraw_mood(current_setting('test.pair')::uuid);
do $$ begin if jsonb_array_length(public.lovas_moods(current_setting('test.pair')::uuid))<>0 then raise exception 'Withdrawn mood visible';end if;end $$;
select public.lovas_share_mood(current_setting('test.pair')::uuid,'Happy',null);
select public.lovas_leave();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ begin
 begin perform public.lovas_messages(current_setting('test.pair')::uuid);raise exception 'Former partner read chat';exception when insufficient_privilege then null;end;
 begin perform public.lovas_send_message(current_setting('test.pair')::uuid,gen_random_uuid(),'after leave');raise exception 'Former partner sent chat';exception when insufficient_privilege then null;end;
 begin perform public.lovas_moods(current_setting('test.pair')::uuid);raise exception 'Former partner read mood';exception when insufficient_privilege then null;end;
end $$;
select set_config('test.code',public.lovas_create_invite(),false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
select public.lovas_accept_invite(current_setting('test.code'));
select set_config('test.invite',public.lovas_state()->'invites'->0->>'id',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select set_config('test.newpair',public.lovas_confirm_invite(current_setting('test.invite')::uuid)::text,false);
do $$ begin
 if current_setting('test.newpair')=current_setting('test.pair') then raise exception 'Reused ended pair';end if;
 if jsonb_array_length(public.lovas_messages(current_setting('test.newpair')::uuid))<>0 or jsonb_array_length(public.lovas_moods(current_setting('test.newpair')::uuid))<>0 then raise exception 'Old pair content leaked into new relationship';end if;
end $$;
reset role;
select 'PASS: real message delivery, idempotent retry, read/write isolation, mood expiry and withdrawal, unlink and re-pair isolation' as result;
