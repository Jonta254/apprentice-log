begin;
create function public.prepare_evidence_upload(target_entry uuid, expected_revision integer, object_key text, filename text, media text, bytes bigint, file_hash text, request uuid) returns public.evidence_attachments language plpgsql security definer set search_path='' as $$
declare current public.work_entries; attachment public.evidence_attachments; usage bigint;
begin
 select * into current from public.work_entries where id=target_entry for update;
 if current.id is null or current.author_user_id<>(select auth.uid()) or not public.owns_apprenticeship(current.apprenticeship_id) then raise exception 'access denied' using errcode='42501'; end if;
 if current.current_revision<>expected_revision or current.status not in('draft','returned') then raise exception 'revision or status conflict' using errcode='40001'; end if;
 if media not in('image/jpeg','image/png','image/webp','application/pdf') or bytes not between 1 and 10485760 or file_hash!~'^[a-f0-9]{64}$' then raise exception 'invalid evidence metadata' using errcode='23514'; end if;
 if not public.evidence_upload_path_allowed(object_key)
   or (storage.foldername(object_key))[1]<>current.organization_id::text
   or (storage.foldername(object_key))[2]<>current.apprenticeship_id::text
   or (storage.foldername(object_key))[3]<>current.id::text
 then raise exception 'invalid storage key' using errcode='42501'; end if;
 select coalesce(sum(byte_size),0) into usage from public.evidence_attachments where organization_id=current.organization_id and deleted_at is null;
 if usage+bytes>1073741824 then raise exception 'organization storage quota exceeded' using errcode='54000'; end if;
 insert into public.evidence_attachments(organization_id,entry_id,entry_revision,uploader_user_id,storage_key,original_filename,media_type,byte_size,sha256,scan_status) values(current.organization_id,current.id,current.current_revision,(select auth.uid()),object_key,filename,media,bytes,file_hash,'pending') returning * into attachment;
 perform public.write_audit(current.organization_id,'evidence.prepared','evidence_attachment',attachment.id,current.current_revision,request); return attachment;
end $$;
create function public.finalize_evidence_upload(attachment_id uuid, request uuid) returns public.evidence_attachments language plpgsql security definer set search_path='' as $$
declare attachment public.evidence_attachments;
begin
 select * into attachment from public.evidence_attachments where id=attachment_id for update;
 if attachment.id is null or attachment.uploader_user_id<>(select auth.uid()) or attachment.scan_status<>'pending' then raise exception 'access denied' using errcode='42501'; end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='evidence' and o.name=attachment.storage_key) then raise exception 'evidence object missing' using errcode='23503'; end if;
 update public.evidence_attachments set scan_status='not_scanned' where id=attachment.id returning * into attachment;
 perform public.write_audit(attachment.organization_id,'evidence.uploaded','evidence_attachment',attachment.id,attachment.entry_revision,request,jsonb_build_object('byte_size',attachment.byte_size,'media_type',attachment.media_type)); return attachment;
end $$;
create function public.abort_evidence_upload(attachment_id uuid, request uuid) returns void language plpgsql security definer set search_path='' as $$
declare attachment public.evidence_attachments;
begin
 select * into attachment from public.evidence_attachments where id=attachment_id for update;
 if attachment.id is null or attachment.uploader_user_id<>(select auth.uid()) or attachment.scan_status<>'pending' then raise exception 'access denied' using errcode='42501'; end if;
 delete from public.evidence_attachments where id=attachment.id;
 perform public.write_audit(attachment.organization_id,'evidence.upload_aborted','evidence_attachment',attachment.id,attachment.entry_revision,request);
end $$;
drop policy evidence_select on public.evidence_attachments;
create policy evidence_select on public.evidence_attachments for select to authenticated using(deleted_at is null and scan_status<>'pending' and exists(select 1 from public.work_entries e where e.id=entry_id and (public.owns_apprenticeship(e.apprenticeship_id) or public.is_assigned_supervisor(e.apprenticeship_id) or public.has_org_role(e.organization_id,array['coordinator','organization_admin']::public.membership_role[]))));
create function public.evidence_delete_path_allowed(object_name text) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.evidence_attachments a join public.work_entries e on e.id=a.entry_id where a.storage_key=object_name and a.uploader_user_id=(select auth.uid()) and e.status in('draft','returned')) $$;
create policy evidence_objects_delete on storage.objects for delete to authenticated using(bucket_id='evidence' and public.evidence_delete_path_allowed(name));
revoke all on function public.evidence_delete_path_allowed(text) from public; grant execute on function public.evidence_delete_path_allowed(text) to authenticated;
revoke all on function public.prepare_evidence_upload(uuid,integer,text,text,text,bigint,text,uuid) from public; grant execute on function public.prepare_evidence_upload(uuid,integer,text,text,text,bigint,text,uuid) to authenticated;
revoke all on function public.finalize_evidence_upload(uuid,uuid) from public; grant execute on function public.finalize_evidence_upload(uuid,uuid) to authenticated;
revoke all on function public.abort_evidence_upload(uuid,uuid) from public; grant execute on function public.abort_evidence_upload(uuid,uuid) to authenticated;
commit;
