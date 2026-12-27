-- Lovas communication: authorized RPCs only; no direct reads/writes.
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 couple_id uuid not null references public.couples(id),
 sender_id uuid not null references auth.users(id),
 client_op_id uuid not null,
 body text not null check(char_length(btrim(body)) between 1 and 2000),
 sent_at timestamptz not null default clock_timestamp(),
 unique(couple_id,sender_id,client_op_id)
);
create index messages_pair_recent on public.messages(couple_id,sent_at desc,id desc);
create table public.moods (
 couple_id uuid not null references public.couples(id),
 user_id uuid not null references auth.users(id),
 mood text not null check(mood in ('Happy','Calm','Tired','Low','Stressed')),
 note text check(note is null or char_length(note)<=200),
 shared_at timestamptz not null,
 expires_at timestamptz not null,
 primary key(couple_id,user_id)
);
alter table public.messages enable row level security;
alter table public.moods enable row level security;
revoke all on public.messages,public.moods from public,anon,authenticated;
create function lovas_private.require_pair(p_pair uuid) returns uuid language plpgsql stable set search_path='' as $$
declare u uuid:=lovas_private.actor(); begin
 if p_pair is null or not exists(select 1 from public.couple_members m join public.couples c on c.id=m.couple_id where m.couple_id=p_pair and m.user_id=u and m.ended_at is null and c.ended_at is null) then raise exception 'Relationship unavailable' using errcode='42501';end if;
 return u;
end $$;
revoke all on function lovas_private.require_pair(uuid) from public,anon,authenticated;
create function public.lovas_messages(p_pair uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.require_pair(p_pair); result jsonb; begin
 select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'mine',m.sender_id=u,'body',m.body,'sent_at',m.sent_at) order by m.sent_at,m.id),'[]'::jsonb) into result from (select * from public.messages where couple_id=p_pair order by sent_at desc,id desc limit 100) m;
 return result;
end $$;
create function public.lovas_send_message(p_pair uuid,p_op uuid,p_body text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid; existing public.messages%rowtype; result uuid; begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 if p_op is null or p_body is null or char_length(btrim(p_body)) not between 1 and 2000 then raise exception 'Enter a message (1–2000 characters)';end if;
 select * into existing from public.messages m where m.couple_id=p_pair and m.sender_id=u and m.client_op_id=p_op;
 if found then if existing.body<>btrim(p_body) then raise exception 'Operation already used for another message';end if;return existing.id;end if;
 insert into public.messages(couple_id,sender_id,client_op_id,body) values(p_pair,u,p_op,btrim(p_body)) returning id into result;
 return result;
end $$;
create function public.lovas_moods(p_pair uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.require_pair(p_pair);result jsonb;begin
 select coalesce(jsonb_agg(jsonb_build_object('mine',m.user_id=u,'mood',m.mood,'note',m.note,'shared_at',m.shared_at,'expires_at',m.expires_at) order by m.user_id),'[]'::jsonb) into result from public.moods m join public.couple_members cm on cm.couple_id=m.couple_id and cm.user_id=m.user_id and cm.ended_at is null where m.couple_id=p_pair and m.expires_at>now();
 return result;
end $$;
create function public.lovas_share_mood(p_pair uuid,p_mood text,p_note text default null) returns void language plpgsql security definer set search_path='' as $$
declare u uuid; begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);
 if p_mood is null or p_mood not in ('Happy','Calm','Tired','Low','Stressed') or char_length(coalesce(p_note,''))>200 then raise exception 'Invalid mood or note';end if;
 insert into public.moods(couple_id,user_id,mood,note,shared_at,expires_at) values(p_pair,u,p_mood,nullif(btrim(p_note),''),now(),now()+interval '24 hours') on conflict(couple_id,user_id) do update set mood=excluded.mood,note=excluded.note,shared_at=excluded.shared_at,expires_at=excluded.expires_at;
end $$;
create function public.lovas_withdraw_mood(p_pair uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid; begin
 perform pg_advisory_xact_lock(17304201);u:=lovas_private.require_pair(p_pair);delete from public.moods where couple_id=p_pair and user_id=u;
end $$;
revoke all on function public.lovas_messages(uuid),public.lovas_send_message(uuid,uuid,text),public.lovas_moods(uuid),public.lovas_share_mood(uuid,text,text),public.lovas_withdraw_mood(uuid) from public,anon,authenticated;
grant execute on function public.lovas_messages(uuid),public.lovas_send_message(uuid,uuid,text),public.lovas_moods(uuid),public.lovas_share_mood(uuid,text,text),public.lovas_withdraw_mood(uuid) to authenticated;
