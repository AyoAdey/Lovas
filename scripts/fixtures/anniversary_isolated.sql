\set ON_ERROR_STOP on
\i /tmp/bootstrap.sql
\i /tmp/communication.sql
\i /tmp/anniversary.sql
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select public.lovas_profile('Test A');select set_config('test.code',public.lovas_create_invite(),false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_profile('Test B');select public.lovas_accept_invite(current_setting('test.code'));select set_config('test.invite',public.lovas_state()->'invites'->0->>'id',false);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select set_config('test.pair',public.lovas_confirm_invite(current_setting('test.invite')::uuid)::text,false);
select public.lovas_relationship_date_set(current_setting('test.pair')::uuid,date '2021-04-10');
do $$ declare r jsonb:=public.lovas_relationship_dates(current_setting('test.pair')::uuid)->0;begin
 if r->>'agreed_start' is not null or r->>'own_proposal' is distinct from '2021-04-10' then raise exception 'One vote established date';end if;
 begin perform * from public.relationship_date_votes;raise exception 'Direct votes access';exception when insufficient_privilege then null;end;
 begin perform public.lovas_relationship_date_set(current_setting('test.pair')::uuid,date '2999-01-01');raise exception 'Future vote accepted';exception when raise_exception then if sqlerrm='Future vote accepted' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select public.lovas_relationship_date_set(current_setting('test.pair')::uuid,date '2021-04-11');
do $$ declare r jsonb:=public.lovas_relationship_dates(current_setting('test.pair')::uuid)->0;begin if r->>'agreed_start' is not null or r->>'partner_proposal' is distinct from '2021-04-10' then raise exception 'Mismatched votes agreed';end if;end $$;
select public.lovas_relationship_date_set(current_setting('test.pair')::uuid,date '2021-04-10');
do $$ declare r jsonb:=public.lovas_relationship_dates(current_setting('test.pair')::uuid)->0;begin if r->>'agreed_start' is distinct from '2021-04-10' or r->>'own_proposal' is not null or r->>'partner_proposal' is not null then raise exception 'No agreement or stale votes';end if;end $$;
select public.lovas_relationship_date_set(current_setting('test.pair')::uuid,date '2021-04-12');
do $$ begin if public.lovas_relationship_dates(current_setting('test.pair')::uuid)->0->>'agreed_start' is distinct from '2021-04-10' then raise exception 'Unilateral revision';end if;end $$;
select public.lovas_relationship_date_set(current_setting('test.pair')::uuid,null);
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ begin
 begin perform public.lovas_relationship_dates(current_setting('test.pair')::uuid);raise exception 'Outsider read';exception when insufficient_privilege then null;end;
 begin perform public.lovas_relationship_date_set(current_setting('test.pair')::uuid,date '2021-04-12');raise exception 'Outsider write';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);select public.lovas_leave();
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ begin begin perform public.lovas_relationship_dates(current_setting('test.pair')::uuid);raise exception 'Former partner read';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'PASS: mutual agreement, disagreement, revision, withdrawal, isolation' as result;
