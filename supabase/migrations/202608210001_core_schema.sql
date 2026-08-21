begin;
create extension if not exists pgcrypto;
create type public.membership_role as enum ('apprentice','supervisor','coordinator','organization_admin');
create type public.membership_status as enum ('invited','active','suspended','revoked');
create type public.entry_status as enum ('draft','submitted','returned','approved','withdrawn','void');
create type public.review_decision_type as enum ('approved','returned','revoked');
create type public.attachment_scan_status as enum ('not_scanned','pending','clean','rejected','failed');
create type public.migration_batch_status as enum ('pending','processing','completed','completed_with_errors','failed');

create table public.organizations (
 id uuid primary key default gen_random_uuid(), name text not null check(char_length(name) between 2 and 160), slug text not null unique check(slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'), country_code text check(country_code ~ '^[A-Z]{2}$'), timezone text not null default 'UTC', status text not null default 'active' check(status in('active','suspended','archived')), settings jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz
);
create table public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade, display_name text not null check(char_length(display_name) between 1 and 160), locale text not null default 'en', timezone text not null default 'UTC', status text not null default 'active' check(status in('active','disabled','deleted')), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.organization_memberships (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, role public.membership_role not null, status public.membership_status not null default 'invited', invited_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), accepted_at timestamptz, revoked_at timestamptz, unique(organization_id,user_id)
);
create table public.competency_frameworks (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, name text not null, trade text not null, version_label text not null, description text not null default '', status text not null default 'draft' check(status in('draft','published','retired')), created_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id,name,version_label)
);
create table public.competency_categories (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, framework_id uuid not null references public.competency_frameworks(id) on delete cascade, code text not null, title text not null, sort_order integer not null default 0 check(sort_order>=0), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(framework_id,code), unique(id,organization_id,framework_id)
);
create table public.competencies (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, framework_id uuid not null references public.competency_frameworks(id) on delete cascade, category_id uuid, code text not null, title text not null, description text not null default '', guidance_minutes integer check(guidance_minutes is null or guidance_minutes>=0), active boolean not null default true, sort_order integer not null default 0 check(sort_order>=0), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(framework_id,code), unique(id,organization_id), foreign key(category_id,organization_id,framework_id) references public.competency_categories(id,organization_id,framework_id) on delete restrict
);
create table public.apprenticeships (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, apprentice_user_id uuid not null references auth.users(id) on delete restrict, framework_id uuid references public.competency_frameworks(id) on delete restrict, trade text not null, qualification text not null default '', employer text not null default '', provider text not null default '', start_date date, expected_end_date date, target_minutes integer check(target_minutes is null or target_minutes>0), status text not null default 'active' check(status in('planned','active','paused','completed','cancelled')), revision integer not null default 1 check(revision>0), created_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(id,organization_id), check(expected_end_date is null or start_date is null or expected_end_date>=start_date)
);
create table public.supervisor_assignments (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, apprenticeship_id uuid not null, supervisor_user_id uuid not null references auth.users(id) on delete restrict, assigned_by uuid not null references auth.users(id) on delete restrict, starts_at timestamptz not null default now(), ends_at timestamptz, revoked_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), foreign key(apprenticeship_id,organization_id) references public.apprenticeships(id,organization_id) on delete cascade, check(ends_at is null or ends_at>starts_at)
);
create unique index supervisor_assignments_active_unique on public.supervisor_assignments(apprenticeship_id,supervisor_user_id) where revoked_at is null;

create table public.work_entries (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, apprenticeship_id uuid not null, author_user_id uuid not null references auth.users(id) on delete restrict, local_source_id text, reference text not null, work_date date not null, duration_minutes integer not null check(duration_minutes between 1 and 1440), task text not null check(char_length(task) between 1 and 500), site text not null check(char_length(site) between 1 and 240), classification text not null check(classification in('on-the-job','off-the-job','custom')), current_revision integer not null default 1 check(current_revision>0), status public.entry_status not null default 'draft', submitted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz, unique(id,organization_id), unique(apprenticeship_id,reference), unique(apprenticeship_id,local_source_id), foreign key(apprenticeship_id,organization_id) references public.apprenticeships(id,organization_id) on delete restrict
);
create table public.work_entry_revisions (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null, revision integer not null check(revision>0), author_user_id uuid not null references auth.users(id) on delete restrict, payload jsonb not null check(jsonb_typeof(payload)='object'), payload_sha256 text not null check(payload_sha256 ~ '^[a-f0-9]{64}$'), reason text, created_at timestamptz not null default now(), unique(entry_id,revision), unique(id,organization_id,entry_id), foreign key(entry_id,organization_id) references public.work_entries(id,organization_id) on delete restrict
);
create table public.entry_competencies (
 organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null, entry_revision integer not null, competency_id uuid not null, mapped_by uuid not null references auth.users(id) on delete restrict, created_at timestamptz not null default now(), primary key(entry_id,entry_revision,competency_id), foreign key(entry_id,entry_revision) references public.work_entry_revisions(entry_id,revision) on delete cascade, foreign key(competency_id,organization_id) references public.competencies(id,organization_id) on delete restrict
);
create table public.evidence_attachments (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null, entry_revision integer not null, uploader_user_id uuid not null references auth.users(id) on delete restrict, storage_bucket text not null default 'evidence' check(storage_bucket='evidence'), storage_key text not null unique check(storage_key !~ '(^|/)\.\.(/|$)'), original_filename text not null, media_type text not null check(media_type in('image/jpeg','image/png','image/webp','application/pdf')), byte_size bigint not null check(byte_size between 1 and 10485760), sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'), scan_status public.attachment_scan_status not null default 'not_scanned', created_at timestamptz not null default now(), deleted_at timestamptz, foreign key(entry_id,entry_revision) references public.work_entry_revisions(entry_id,revision) on delete restrict
);
create table public.review_decisions (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null, entry_revision integer not null, assignment_id uuid not null references public.supervisor_assignments(id) on delete restrict, reviewer_user_id uuid not null references auth.users(id) on delete restrict, decision public.review_decision_type not null, feedback text, created_at timestamptz not null default now(), supersedes_id uuid references public.review_decisions(id) on delete restrict, unique(entry_id,entry_revision,reviewer_user_id,decision), foreign key(entry_id,entry_revision) references public.work_entry_revisions(entry_id,revision) on delete restrict, check(decision<>'returned' or char_length(trim(feedback))>0)
);
create table public.entry_status_events (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, entry_id uuid not null, entry_revision integer not null, actor_user_id uuid not null references auth.users(id) on delete restrict, from_status public.entry_status, to_status public.entry_status not null, reason text, request_id uuid not null, created_at timestamptz not null default now(), foreign key(entry_id,entry_revision) references public.work_entry_revisions(entry_id,revision) on delete restrict
);
create table public.report_snapshots (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, apprenticeship_id uuid, created_by uuid not null references auth.users(id) on delete restrict, report_type text not null, parameters jsonb not null default '{}'::jsonb, max_entry_revision integer not null default 0, storage_key text, sha256 text check(sha256 is null or sha256 ~ '^[a-f0-9]{64}$'), created_at timestamptz not null default now(), expires_at timestamptz, foreign key(apprenticeship_id,organization_id) references public.apprenticeships(id,organization_id) on delete restrict
);
create table public.migration_batches (
 id uuid primary key, organization_id uuid not null references public.organizations(id) on delete cascade, apprenticeship_id uuid not null, requested_by uuid not null references auth.users(id) on delete restrict, source_schema_version integer not null check(source_schema_version>0), source_sha256 text not null check(source_sha256 ~ '^[a-f0-9]{64}$'), status public.migration_batch_status not null default 'pending', counts jsonb not null default '{}'::jsonb, errors jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(), completed_at timestamptz, unique(organization_id,source_sha256), foreign key(apprenticeship_id,organization_id) references public.apprenticeships(id,organization_id) on delete restrict
);
create table public.notification_records (
 id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations(id) on delete cascade, recipient_user_id uuid not null references auth.users(id) on delete cascade, kind text not null, idempotency_key text not null, status text not null default 'pending' check(status in('pending','sending','sent','failed','cancelled')), attempts integer not null default 0 check(attempts>=0), available_at timestamptz not null default now(), sent_at timestamptz, safe_metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), unique(organization_id,idempotency_key)
);
create table public.audit_events (
 id uuid primary key default gen_random_uuid(), organization_id uuid references public.organizations(id) on delete restrict, actor_user_id uuid references auth.users(id) on delete restrict, action text not null, resource_type text not null, resource_id uuid, resource_revision integer, request_id uuid not null, safe_metadata jsonb not null default '{}'::jsonb check(jsonb_typeof(safe_metadata)='object'), created_at timestamptz not null default now()
);

create index memberships_user_active_idx on public.organization_memberships(user_id,organization_id) where status='active';
create index apprenticeships_org_apprentice_idx on public.apprenticeships(organization_id,apprentice_user_id,status);
create index assignments_supervisor_active_idx on public.supervisor_assignments(supervisor_user_id,organization_id,apprenticeship_id) where revoked_at is null;
create index entries_apprenticeship_status_date_idx on public.work_entries(apprenticeship_id,status,work_date desc,id desc) where deleted_at is null;
create index entries_org_status_date_idx on public.work_entries(organization_id,status,work_date desc,id desc) where deleted_at is null;
create index revisions_entry_created_idx on public.work_entry_revisions(entry_id,revision desc);
create index entry_competencies_competency_idx on public.entry_competencies(organization_id,competency_id,entry_id);
create index reviews_assignment_created_idx on public.review_decisions(assignment_id,created_at desc);
create index evidence_entry_idx on public.evidence_attachments(entry_id,entry_revision) where deleted_at is null;
create index audit_org_created_idx on public.audit_events(organization_id,created_at desc,id desc);
create index migration_source_idx on public.migration_batches(organization_id,source_sha256);

create function public.set_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
do $$ declare t text; begin foreach t in array array['organizations','profiles','organization_memberships','competency_frameworks','competency_categories','competencies','apprenticeships','supervisor_assignments','work_entries'] loop execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',t); end loop; end $$;
commit;
