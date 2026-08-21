begin;
create table public.rate_limit_counters(key_hash text primary key,hit_count integer not null check(hit_count>0),window_ends_at timestamptz not null,updated_at timestamptz not null default now());
alter table public.rate_limit_counters enable row level security; alter table public.rate_limit_counters force row level security;
create or replace function public.consume_rate_limit(bucket_key text, maximum integer, window_seconds integer) returns table(allowed boolean,remaining integer,retry_after integer) language plpgsql security definer set search_path='' as $$
declare hits integer; reset_at timestamptz;
begin
 if maximum<1 or maximum>10000 or window_seconds<1 or window_seconds>86400 then raise exception 'invalid rate limit'; end if;
 insert into public.rate_limit_counters(key_hash,hit_count,window_ends_at) values(encode(digest(bucket_key,'sha256'),'hex'),1,now()+make_interval(secs=>window_seconds)) on conflict(key_hash) do update set hit_count=case when public.rate_limit_counters.window_ends_at<=now() then 1 else public.rate_limit_counters.hit_count+1 end,window_ends_at=case when public.rate_limit_counters.window_ends_at<=now() then now()+make_interval(secs=>window_seconds) else public.rate_limit_counters.window_ends_at end,updated_at=now() returning hit_count,window_ends_at into hits,reset_at;
 return query select hits<=maximum,greatest(maximum-hits,0),greatest(ceil(extract(epoch from(reset_at-now())))::integer,0);
end $$;
create or replace function public.submit_work_entry(target_entry uuid, expected_revision integer, request uuid) returns public.work_entries language plpgsql security definer set search_path='' as $$
declare current public.work_entries; prior public.entry_status;
begin
 select * into current from public.work_entries where id=target_entry for update; prior:=current.status;
 if current.id is null or current.author_user_id<>(select auth.uid()) or not public.owns_apprenticeship(current.apprenticeship_id) then raise exception 'access denied' using errcode='42501'; end if;
 if current.current_revision<>expected_revision then raise exception 'revision conflict' using errcode='40001'; end if;
 if prior not in('draft','returned') then raise exception 'invalid status transition' using errcode='23514'; end if;
 if not exists(select 1 from public.work_entry_revisions r where r.entry_id=current.id and r.revision=current.current_revision) then raise exception 'current revision missing' using errcode='23503'; end if;
 update public.work_entries set status='submitted',submitted_at=now() where id=current.id returning * into current;
 insert into public.entry_status_events(organization_id,entry_id,entry_revision,actor_user_id,from_status,to_status,request_id) values(current.organization_id,current.id,current.current_revision,(select auth.uid()),prior,'submitted',request);
 perform public.write_audit(current.organization_id,'entry.submitted','work_entry',current.id,current.current_revision,request); return current;
end $$;
commit;
