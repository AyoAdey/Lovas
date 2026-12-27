-- Lovas pairing foundation. No shared data is visible before mutual confirmation.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists lovas_private;
revoke all on schema lovas_private from public, anon, authenticated;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null check (char_length(trim(display_name)) between 1 and 60)
);
create table public.couples (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 ended_at timestamptz, membership_version integer not null default 1
);
create table public.couple_members (
 couple_id uuid not null references public.couples(id), user_id uuid not null references auth.users(id),
 ended_at timestamptz, primary key(couple_id,user_id)
);
create unique index one_active_pair on public.couple_members(user_id) where ended_at is null;
create table lovas_private.invites (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
 token_hash bytea not null unique, candidate_id uuid references auth.users(id),
 expires_at timestamptz not null, state text not null default 'pending' check(state in ('pending','accepted','confirmed','cancelled')),
 check(owner_id is distinct from candidate_id)
);
create unique index one_open_invite on lovas_private.invites(owner_id) where state in ('pending','accepted');
alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table lovas_private.invites enable row level security;
revoke all on public.profiles,public.couples,public.couple_members from public,anon,authenticated;
-- All access is through explicit authenticated RPCs. No direct table mutation or reads.
create function lovas_private.actor() returns uuid language plpgsql stable set search_path='' as $$
begin if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if; return auth.uid(); end $$;
create function lovas_private.require_unpaired(u uuid) returns void language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=u) then raise exception 'Complete your profile first'; end if;
 if exists(select 1 from public.couple_members where user_id=u and ended_at is null) then raise exception 'Already paired'; end if;
end $$;
create function public.lovas_profile(name text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid := lovas_private.actor(); begin
 if name is null or char_length(trim(name)) not between 1 and 60 then raise exception 'Enter a display name (1–60 characters)'; end if;
 insert into public.profiles values (u,trim(name)) on conflict(id) do update set display_name=excluded.display_name;
end $$;
create function public.lovas_state() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := lovas_private.actor(); result jsonb; begin
 select jsonb_build_object('name',p.display_name,'couple_id',m.couple_id,'partner_name',partner.display_name) into result
 from public.profiles p left join public.couple_members m on m.user_id=p.id and m.ended_at is null
 left join public.couple_members other on other.couple_id=m.couple_id and other.user_id<>u and other.ended_at is null
 left join public.profiles partner on partner.id=other.user_id where p.id=u;
 if result is null then return jsonb_build_object('name',null); end if;
 return result || jsonb_build_object('invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'owner',i.owner_id=u,'state',i.state,'other_name',p.display_name,'expires_at',i.expires_at)) from lovas_private.invites i left join public.profiles p on p.id=case when i.owner_id=u then i.candidate_id else i.owner_id end where (i.owner_id=u or i.candidate_id=u) and i.state in ('pending','accepted') and i.expires_at>now()),'[]'::jsonb));
end $$;
create function public.lovas_create_invite() returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=lovas_private.actor(); token text; begin
 perform pg_advisory_xact_lock(17304201); perform lovas_private.require_unpaired(u);
 -- Prevent flooding by limiting creation to ten per rolling hour.
 if (select count(*) from lovas_private.invites where owner_id=u and expires_at > now()+interval '23 hours') >= 10 then raise exception 'Please try again later'; end if;
 update lovas_private.invites set state='cancelled' where owner_id=u and state in ('pending','accepted');
 token:=encode(extensions.gen_random_bytes(32),'hex');
 insert into lovas_private.invites(owner_id,token_hash,expires_at) values(u,extensions.digest(token,'sha256'),now()+interval '24 hours'); return token;
end $$;
create function public.lovas_preview_invite(code text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=lovas_private.actor(); result jsonb; begin
 perform lovas_private.require_unpaired(u);
 if code is null or code !~ '^[0-9a-f]{64}$' then raise exception 'Invite is invalid or expired'; end if;
 select jsonb_build_object('owner_name',p.display_name,'expires_at',i.expires_at) into result from lovas_private.invites i join public.profiles p on p.id=i.owner_id where i.token_hash=extensions.digest(code,'sha256') and i.state='pending' and i.expires_at>now() and i.owner_id<>u;
 if result is null then raise exception 'Invite is invalid or expired'; end if; return result;
end $$;
create function public.lovas_accept_invite(code text) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=lovas_private.actor(); i lovas_private.invites%rowtype; begin
 perform pg_advisory_xact_lock(17304201); perform lovas_private.require_unpaired(u);
 if code is null or code !~ '^[0-9a-f]{64}$' then raise exception 'Invite is invalid or expired'; end if;
 select * into i from lovas_private.invites where token_hash=extensions.digest(code,'sha256') and state='pending' and expires_at>now() and owner_id<>u;
 if not found then raise exception 'Invite is invalid or expired'; end if;
 perform lovas_private.require_unpaired(i.owner_id);
 -- Each person may have only one outstanding acceptance.
 if exists(select 1 from lovas_private.invites where candidate_id=u and state='accepted' and expires_at>now()) then raise exception 'Cancel your existing acceptance first'; end if;
 update lovas_private.invites set candidate_id=u,state='accepted' where id=i.id;
end $$;
create function public.lovas_confirm_invite(invite_id uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=lovas_private.actor(); i lovas_private.invites%rowtype; pair uuid; begin
 perform pg_advisory_xact_lock(17304201); perform lovas_private.require_unpaired(u);
 select * into i from lovas_private.invites where id=invite_id and owner_id=u and state='accepted' and expires_at>now();
 if not found then raise exception 'Invitation is not awaiting your confirmation'; end if;
 perform lovas_private.require_unpaired(i.candidate_id);
 insert into public.couples default values returning id into pair;
 insert into public.couple_members(couple_id,user_id) values(pair,u),(pair,i.candidate_id);
 update lovas_private.invites set state='confirmed' where id=i.id;
 update lovas_private.invites set state='cancelled' where state in ('pending','accepted') and (owner_id in (u,i.candidate_id) or candidate_id in (u,i.candidate_id));
 return pair;
end $$;
create function public.lovas_cancel_invite(invite_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=lovas_private.actor(); begin
 perform pg_advisory_xact_lock(17304201);
 update lovas_private.invites set state='cancelled' where id=invite_id and (owner_id=u or candidate_id=u) and state in ('pending','accepted');
 if not found then raise exception 'Invitation unavailable'; end if;
end $$;
create function public.lovas_leave() returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=lovas_private.actor(); pair uuid; begin
 perform pg_advisory_xact_lock(17304201);
 select couple_id into pair from public.couple_members where user_id=u and ended_at is null;
 if pair is null then raise exception 'No active relationship'; end if;
 update public.couple_members set ended_at=now() where couple_id=pair and ended_at is null;
 update public.couples set ended_at=now(),membership_version=membership_version+1 where id=pair;
end $$;
-- Explicit grants, including removal of Supabase default function execution privileges.
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'lovas_%' loop
 execute format('revoke all on function %s from public, anon, authenticated',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
revoke all on all functions in schema lovas_private from public,anon,authenticated;
