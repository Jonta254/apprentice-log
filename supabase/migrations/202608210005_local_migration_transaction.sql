begin;
create table public.legacy_acknowledgements(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null references public.work_entries(id) on delete restrict, migration_batch_id uuid not null references public.migration_batches(id) on delete restrict, local_reviewer_name text not null, local_decision text not null, local_reviewed_at timestamptz, local_content_version integer not null check(local_content_version>0), note text, requires_reverification boolean not null default true, created_at timestamptz not null default now()
);
create table public.migration_legacy_records(
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null references public.work_entries(id) on delete restrict, migration_batch_id uuid not null references public.migration_batches(id) on delete restrict, record_type text not null check(record_type in('status_history','evidence_reference','backup_metadata')), local_id text, payload jsonb not null, created_at timestamptz not null default now()
);
create index legacy_ack_entry_idx on public.legacy_acknowledgements(entry_id,created_at);
create index migration_legacy_entry_idx on public.migration_legacy_records(entry_id,record_type);
alter table public.legacy_acknowledgements enable row level security; alter table public.legacy_acknowledgements force row level security;
alter table public.migration_legacy_records enable row level security; alter table public.migration_legacy_records force row level security;
create policy legacy_ack_select on public.legacy_acknowledgements for select to authenticated using(exists(select 1 from public.work_entries e where e.id=entry_id and (public.owns_apprenticeship(e.apprenticeship_id) or public.is_assigned_supervisor(e.apprenticeship_id) or public.has_org_role(e.organization_id,array['coordinator','organization_admin']::public.membership_role[]))));
create policy migration_legacy_select on public.migration_legacy_records for select to authenticated using(exists(select 1 from public.work_entries e where e.id=entry_id and (public.owns_apprenticeship(e.apprenticeship_id) or public.has_org_role(e.organization_id,array['coordinator','organization_admin']::public.membership_role[]))));

create function public.import_local_batch(batch_id uuid, source jsonb, request uuid) returns public.migration_batches language plpgsql security definer set search_path='' as $$
declare batch public.migration_batches; item jsonb; new_entry uuid; local_status text; local_review jsonb; local_event jsonb; local_evidence jsonb; local_comp text; comp_code text; target_comp uuid; imported int:=0; skipped int:=0; rejected int:=0; conflicts int:=0; unknown_comp int:=0;
begin
 select * into batch from public.migration_batches where id=batch_id for update;
 if batch.id is null or batch.requested_by<>(select auth.uid()) or not public.owns_apprenticeship(batch.apprenticeship_id) then raise exception 'access denied' using errcode='42501'; end if;
 if batch.status in('completed','completed_with_errors') then return batch; end if;
 if jsonb_typeof(source)<>'object' or jsonb_typeof(source->'entries')<>'array' then raise exception 'invalid source' using errcode='22023'; end if;
 update public.migration_batches set status='processing',errors='[]'::jsonb where id=batch.id;
 for item in select value from jsonb_array_elements(source->'entries') loop
  begin
   if coalesce(item->>'id','')='' or coalesce(item->>'task','')='' or coalesce(item->>'site','')='' or (item->>'durationMinutes')::integer not between 1 and 1440 then rejected:=rejected+1; continue; end if;
   select id into new_entry from public.work_entries where apprenticeship_id=batch.apprenticeship_id and local_source_id=item->>'id';
   if new_entry is not null then skipped:=skipped+1; continue; end if;
   local_status:=case when item->>'status'='draft' then 'draft' when item->>'status'='returned' then 'returned' else 'submitted' end;
   insert into public.work_entries(organization_id,apprenticeship_id,author_user_id,local_source_id,reference,work_date,duration_minutes,task,site,classification,current_revision,status,submitted_at,created_at,updated_at)
    values(batch.organization_id,batch.apprenticeship_id,(select auth.uid()),item->>'id',coalesce(nullif(item->>'reference',''),'MIG-'||right(encode(digest(item->>'id','sha256'),'hex'),12)),(item->>'workDate')::date,(item->>'durationMinutes')::integer,item->>'task',item->>'site',case when item->>'classification' in('on-the-job','off-the-job','custom') then item->>'classification' else 'custom' end,greatest(coalesce((item->>'contentVersion')::integer,1),1),local_status::public.entry_status,case when local_status='submitted' then now() end,coalesce((item->>'createdAt')::timestamptz,now()),now()) returning id into new_entry;
   insert into public.work_entry_revisions(organization_id,entry_id,revision,author_user_id,payload,payload_sha256,reason,created_at) values(batch.organization_id,new_entry,greatest(coalesce((item->>'contentVersion')::integer,1),1),(select auth.uid()),item,encode(digest(item::text,'sha256'),'hex'),'Imported from device-local preview',coalesce((item->>'updatedAt')::timestamptz,now()));
   for local_review in select value from jsonb_array_elements(coalesce(item->'reviews','[]'::jsonb)) loop insert into public.legacy_acknowledgements(organization_id,entry_id,migration_batch_id,local_reviewer_name,local_decision,local_reviewed_at,local_content_version,note) values(batch.organization_id,new_entry,batch.id,coalesce(nullif(local_review->>'reviewerName',''),'Local preview reviewer'),coalesce(local_review->>'decision','acknowledged'),nullif(local_review->>'reviewedAt','')::timestamptz,greatest(coalesce((local_review->>'contentVersion')::integer,1),1),local_review->>'note'); end loop;
   for local_event in select value from jsonb_array_elements(coalesce(item->'history','[]'::jsonb)) loop insert into public.migration_legacy_records(organization_id,entry_id,migration_batch_id,record_type,local_id,payload) values(batch.organization_id,new_entry,batch.id,'status_history',local_event->>'id',local_event); end loop;
   for local_evidence in select value from jsonb_array_elements(coalesce(item->'evidence','[]'::jsonb)) loop insert into public.migration_legacy_records(organization_id,entry_id,migration_batch_id,record_type,local_id,payload) values(batch.organization_id,new_entry,batch.id,'evidence_reference',local_evidence->>'id',local_evidence); end loop;
   for local_comp in select value from jsonb_array_elements_text(coalesce(item->'competencyIds','[]'::jsonb)) loop
    select c->>'code' into comp_code from jsonb_array_elements(coalesce((source->'frameworks'->0->'competencies'),'[]'::jsonb)) c where c->>'id'=local_comp limit 1;
    select c.id into target_comp from public.competencies c join public.apprenticeships a on a.framework_id=c.framework_id where a.id=batch.apprenticeship_id and c.organization_id=batch.organization_id and c.code=comp_code limit 1;
    if target_comp is null then unknown_comp:=unknown_comp+1; else insert into public.entry_competencies(organization_id,entry_id,entry_revision,competency_id,mapped_by) values(batch.organization_id,new_entry,greatest(coalesce((item->>'contentVersion')::integer,1),1),target_comp,(select auth.uid())) on conflict do nothing; end if;
   end loop;
   imported:=imported+1;
  exception when unique_violation then conflicts:=conflicts+1; when others then rejected:=rejected+1;
  end;
 end loop;
 update public.migration_batches set status=case when rejected+conflicts+unknown_comp>0 then 'completed_with_errors'::public.migration_batch_status else 'completed'::public.migration_batch_status end,counts=jsonb_build_object('imported',imported,'skipped',skipped,'rejected',rejected,'conflicted',conflicts,'unknown_competencies',unknown_comp,'source_entries',jsonb_array_length(source->'entries')),completed_at=now() where id=batch.id returning * into batch;
 perform public.write_audit(batch.organization_id,'migration.completed','migration_batch',batch.id,null,request,batch.counts); return batch;
end $$;
revoke all on function public.import_local_batch(uuid,jsonb,uuid) from public; grant execute on function public.import_local_batch(uuid,jsonb,uuid) to authenticated;
commit;
