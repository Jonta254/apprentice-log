begin;
drop policy if exists evidence_objects_insert on storage.objects;
create function public.evidence_upload_path_allowed(object_name text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare parts text[]; org uuid; apprenticeship uuid; entry uuid;
begin
 parts:=storage.foldername(object_name); if array_length(parts,1)<>4 or parts[1]!~'^[0-9a-f-]{36}$' or parts[2]!~'^[0-9a-f-]{36}$' or parts[3]!~'^[0-9a-f-]{36}$' then return false; end if;
 org:=parts[1]::uuid; apprenticeship:=parts[2]::uuid; entry:=parts[3]::uuid;
 return exists(select 1 from public.work_entries e where e.id=entry and e.organization_id=org and e.apprenticeship_id=apprenticeship and e.author_user_id=(select auth.uid()) and e.status in('draft','returned') and public.owns_apprenticeship(apprenticeship));
exception when others then return false;
end $$;
create policy evidence_objects_insert on storage.objects for insert to authenticated with check(bucket_id='evidence' and public.evidence_upload_path_allowed(name));

create function public.reject_mutation() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'append-only record'; end $$;
create trigger audit_events_append_only before update or delete on public.audit_events for each row execute function public.reject_mutation();
create trigger status_events_append_only before update or delete on public.entry_status_events for each row execute function public.reject_mutation();
create trigger revisions_append_only before update or delete on public.work_entry_revisions for each row execute function public.reject_mutation();
create trigger reviews_append_only before update or delete on public.review_decisions for each row execute function public.reject_mutation();

create function public.write_audit(org uuid, action_name text, kind text, subject uuid, revision integer, request uuid, metadata jsonb default '{}'::jsonb) returns void language plpgsql security definer set search_path='' as $$
begin insert into public.audit_events(organization_id,actor_user_id,action,resource_type,resource_id,resource_revision,request_id,safe_metadata) values(org,(select auth.uid()),action_name,kind,subject,revision,request,coalesce(metadata,'{}'::jsonb)); end $$;

create function public.submit_work_entry(target_entry uuid, expected_revision integer, request uuid) returns public.work_entries language plpgsql security definer set search_path='' as $$
declare current public.work_entries;
begin
 select * into current from public.work_entries where id=target_entry for update;
 if current.id is null or current.author_user_id<>(select auth.uid()) or not public.owns_apprenticeship(current.apprenticeship_id) then raise exception 'access denied' using errcode='42501'; end if;
 if current.current_revision<>expected_revision then raise exception 'revision conflict' using errcode='40001'; end if;
 if current.status not in('draft','returned') then raise exception 'invalid status transition' using errcode='23514'; end if;
 if not exists(select 1 from public.work_entry_revisions r where r.entry_id=current.id and r.revision=current.current_revision) then raise exception 'current revision missing' using errcode='23503'; end if;
 update public.work_entries set status='submitted',submitted_at=now() where id=current.id returning * into current;
 insert into public.entry_status_events(organization_id,entry_id,entry_revision,actor_user_id,from_status,to_status,request_id) values(current.organization_id,current.id,current.current_revision,(select auth.uid()),case when current.status='submitted' then 'draft'::public.entry_status else current.status end,'submitted',request);
 perform public.write_audit(current.organization_id,'entry.submitted','work_entry',current.id,current.current_revision,request);
 return current;
end $$;

create function public.review_work_entry(target_entry uuid, expected_revision integer, assignment uuid, verdict public.review_decision_type, feedback_text text, request uuid) returns public.review_decisions language plpgsql security definer set search_path='' as $$
declare current public.work_entries; assign public.supervisor_assignments; decision public.review_decisions;
begin
 if verdict not in('approved','returned') then raise exception 'invalid review decision'; end if;
 select * into current from public.work_entries where id=target_entry for update;
 select * into assign from public.supervisor_assignments where id=assignment for update;
 if current.id is null or assign.id is null or assign.apprenticeship_id<>current.apprenticeship_id or assign.organization_id<>current.organization_id or assign.supervisor_user_id<>(select auth.uid()) or assign.revoked_at is not null or assign.starts_at>now() or (assign.ends_at is not null and assign.ends_at<=now()) then raise exception 'access denied' using errcode='42501'; end if;
 if not public.is_assigned_supervisor(current.apprenticeship_id) then raise exception 'assignment inactive' using errcode='42501'; end if;
 if current.status<>'submitted' then raise exception 'entry is not submitted' using errcode='23514'; end if;
 if current.current_revision<>expected_revision then raise exception 'revision conflict' using errcode='40001'; end if;
 if verdict='returned' and char_length(trim(coalesce(feedback_text,'')))=0 then raise exception 'feedback required' using errcode='23514'; end if;
 insert into public.review_decisions(organization_id,entry_id,entry_revision,assignment_id,reviewer_user_id,decision,feedback) values(current.organization_id,current.id,current.current_revision,assign.id,(select auth.uid()),verdict,nullif(trim(feedback_text),'')) returning * into decision;
 update public.work_entries set status=case when verdict='approved' then 'approved'::public.entry_status else 'returned'::public.entry_status end where id=current.id;
 insert into public.entry_status_events(organization_id,entry_id,entry_revision,actor_user_id,from_status,to_status,reason,request_id) values(current.organization_id,current.id,current.current_revision,(select auth.uid()),'submitted',case when verdict='approved' then 'approved'::public.entry_status else 'returned'::public.entry_status end,nullif(trim(feedback_text),''),request);
 perform public.write_audit(current.organization_id,'entry.'||verdict::text,'work_entry',current.id,current.current_revision,request);
 return decision;
end $$;

create function public.begin_migration_batch(batch uuid, target_org uuid, target_apprenticeship uuid, schema_version integer, source_hash text, request uuid) returns public.migration_batches language plpgsql security definer set search_path='' as $$
declare result public.migration_batches;
begin
 if not public.owns_apprenticeship(target_apprenticeship) then raise exception 'access denied' using errcode='42501'; end if;
 if not exists(select 1 from public.apprenticeships a where a.id=target_apprenticeship and a.organization_id=target_org) then raise exception 'organization mismatch' using errcode='23503'; end if;
 insert into public.migration_batches(id,organization_id,apprenticeship_id,requested_by,source_schema_version,source_sha256) values(batch,target_org,target_apprenticeship,(select auth.uid()),schema_version,source_hash) on conflict(id) do nothing;
 select * into result from public.migration_batches where id=batch and requested_by=(select auth.uid()); if result.id is null then raise exception 'batch conflict' using errcode='23505'; end if;
 perform public.write_audit(target_org,'migration.started','migration_batch',batch,null,request,jsonb_build_object('source_schema_version',schema_version)); return result;
end $$;

create function public.consume_rate_limit(bucket_key text, maximum integer, window_seconds integer) returns table(allowed boolean,remaining integer,retry_after integer) language plpgsql security definer set search_path='' as $$
declare hits integer; reset_at timestamptz;
begin
 if maximum<1 or maximum>10000 or window_seconds<1 or window_seconds>86400 then raise exception 'invalid rate limit'; end if;
 create table if not exists public.rate_limit_counters(key_hash text primary key,hit_count integer not null,window_ends_at timestamptz not null,updated_at timestamptz not null default now());
 insert into public.rate_limit_counters(key_hash,hit_count,window_ends_at) values(encode(digest(bucket_key,'sha256'),'hex'),1,now()+make_interval(secs=>window_seconds)) on conflict(key_hash) do update set hit_count=case when public.rate_limit_counters.window_ends_at<=now() then 1 else public.rate_limit_counters.hit_count+1 end,window_ends_at=case when public.rate_limit_counters.window_ends_at<=now() then now()+make_interval(secs=>window_seconds) else public.rate_limit_counters.window_ends_at end,updated_at=now() returning hit_count,window_ends_at into hits,reset_at;
 return query select hits<=maximum,greatest(maximum-hits,0),greatest(ceil(extract(epoch from(reset_at-now())))::integer,0);
end $$;

revoke all on function public.write_audit(uuid,text,text,uuid,integer,uuid,jsonb) from public,authenticated;
revoke all on function public.submit_work_entry(uuid,integer,uuid) from public; grant execute on function public.submit_work_entry(uuid,integer,uuid) to authenticated;
revoke all on function public.review_work_entry(uuid,integer,uuid,public.review_decision_type,text,uuid) from public; grant execute on function public.review_work_entry(uuid,integer,uuid,public.review_decision_type,text,uuid) to authenticated;
revoke all on function public.begin_migration_batch(uuid,uuid,uuid,integer,text,uuid) from public; grant execute on function public.begin_migration_batch(uuid,uuid,uuid,integer,text,uuid) to authenticated;
revoke all on function public.consume_rate_limit(text,integer,integer) from public; grant execute on function public.consume_rate_limit(text,integer,integer) to authenticated,anon;
revoke all on function public.evidence_upload_path_allowed(text) from public; grant execute on function public.evidence_upload_path_allowed(text) to authenticated;
commit;
