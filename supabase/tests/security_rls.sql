begin;
create extension if not exists pgtap with schema extensions;
select plan(12);
insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at) values
 ('00000000-0000-0000-0000-000000000000','10000000-0000-0000-0000-000000000001','authenticated','authenticated','a@example.invalid','x',now(),now(),now()),
 ('00000000-0000-0000-0000-000000000000','10000000-0000-0000-0000-000000000002','authenticated','authenticated','b@example.invalid','x',now(),now(),now()),
 ('00000000-0000-0000-0000-000000000000','10000000-0000-0000-0000-000000000003','authenticated','authenticated','supervisor@example.invalid','x',now(),now(),now());
insert into public.organizations(id,name,slug) values('20000000-0000-0000-0000-000000000001','Org A','org-a'),('20000000-0000-0000-0000-000000000002','Org B','org-b');
insert into public.organization_memberships(organization_id,user_id,role,status,accepted_at) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','apprentice','active',now()),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','apprentice','active',now()),
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','supervisor','active',now());
insert into public.apprenticeships(id,organization_id,apprentice_user_id,trade,created_by) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Electrical','10000000-0000-0000-0000-000000000001'),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','Electrical','10000000-0000-0000-0000-000000000002');
insert into public.work_entries(id,organization_id,apprenticeship_id,author_user_id,reference,work_date,duration_minutes,task,site,classification) values
 ('40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','A-1',current_date,60,'A task','A site','on-the-job'),
 ('40000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','B-1',current_date,60,'B task','B site','on-the-job');

set local role anon;
select is((select count(*) from public.work_entries),0::bigint,'anonymous cannot read entries');
reset role;
set local role authenticated;select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000001',true);select set_config('request.jwt.claim.role','authenticated',true);
select is((select count(*) from public.work_entries),1::bigint,'apprentice sees only own entry');
select is((select count(*) from public.work_entries where id='40000000-0000-0000-0000-000000000002'),0::bigint,'apprentice cannot read other tenant');
select throws_ok($$update public.work_entries set task='forged' where id='40000000-0000-0000-0000-000000000002'$$,'42501',null,'apprentice cannot update other tenant');
select throws_ok($$update public.organization_memberships set role='organization_admin' where user_id='10000000-0000-0000-0000-000000000001'$$,'42501',null,'user cannot change role');
select throws_ok($$select public.review_work_entry('40000000-0000-0000-0000-000000000001',1,'50000000-0000-0000-0000-000000000001','approved',null,gen_random_uuid())$$,'42501',null,'apprentice cannot self approve');
reset role;
insert into public.supervisor_assignments(id,organization_id,apprenticeship_id,supervisor_user_id,assigned_by) values('50000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001');
set local role authenticated;select set_config('request.jwt.claim.sub','10000000-0000-0000-0000-000000000003',true);select set_config('request.jwt.claim.role','authenticated',true);
select is((select count(*) from public.work_entries),1::bigint,'supervisor sees assigned apprentice only');
select is((select count(*) from public.work_entries where organization_id='20000000-0000-0000-0000-000000000002'),0::bigint,'supervisor cannot cross organization');
select throws_ok($$select public.review_work_entry('40000000-0000-0000-0000-000000000001',1,'50000000-0000-0000-0000-000000000001','approved',null,gen_random_uuid())$$,'23514',null,'supervisor cannot approve draft');
select throws_ok($$select public.review_work_entry('40000000-0000-0000-0000-000000000002',1,'50000000-0000-0000-0000-000000000001','approved',null,gen_random_uuid())$$,'42501',null,'assignment cannot approve unrelated entry');
select is((select count(*) from public.audit_events),0::bigint,'ordinary supervisor cannot read audit events');
select throws_ok($$delete from public.audit_events$$,'42501',null,'ordinary users cannot delete audit events');
select * from finish();
rollback;
