-- Run through Supabase execute_sql or psql. All fixtures roll back.
begin;
insert into auth.users(id) values
 ('a17a0000-0000-4000-8000-000000000001'),
 ('a17a0000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','a17a0000-0000-4000-8000-000000000002',true);
select public.save_project('a17a0000-0000-4000-8000-000000000012',-1,'{"name":"Other owner","house":null}'::jsonb);
select set_config('request.jwt.claim.sub','a17a0000-0000-4000-8000-000000000001',true);
select public.save_project('a17a0000-0000-4000-8000-000000000011',-1,'{"name":"RLS upload regression","house":null}'::jsonb);
insert into storage.objects(bucket_id,name) values ('house-materials','a17a0000-0000-4000-8000-000000000001/a17a0000-0000-4000-8000-000000000011/plan.webp');
do $$
declare n integer; snap jsonb;
begin
 assert (select count(*) from public.projects where id in ('a17a0000-0000-4000-8000-000000000011','a17a0000-0000-4000-8000-000000000012'))=1, 'Project isolation failed';
 assert (select count(*) from storage.objects where name='a17a0000-0000-4000-8000-000000000001/a17a0000-0000-4000-8000-000000000011/plan.webp')=1, 'Owner cannot read uploaded image';
 begin
  insert into storage.objects(bucket_id,name) values ('house-materials','a17a0000-0000-4000-8000-000000000001/a17a0000-0000-4000-8000-000000000012/foreign.webp');
  raise exception 'Upload to another project was allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  insert into storage.objects(bucket_id,name) values ('house-materials','a17a0000-0000-4000-8000-000000000002/a17a0000-0000-4000-8000-000000000011/spoof.webp');
  raise exception 'Upload with spoofed owner was allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  insert into storage.objects(bucket_id,name) values ('house-materials','a17a0000-0000-4000-8000-000000000001/not-a-project/orphan.webp');
  raise exception 'Upload without project was allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  insert into public.projects(owner_id,name,data) values ('a17a0000-0000-4000-8000-000000000002','Spoof','{}');
  raise exception 'Spoofed project owner was allowed';
 exception when insufficient_privilege then null;
 end;
 perform public.save_project('a17a0000-0000-4000-8000-000000000011',0,'{"name":"Saved","house":{"rooms":[]},"furniture":[]}'::jsonb);
 begin
  perform public.save_project('a17a0000-0000-4000-8000-000000000011',0,'{"name":"Stale"}'::jsonb);
  raise exception 'Stale revision was allowed';
 exception when serialization_failure then null;
 end;
 snap := public.confirm_tour('a17a0000-0000-4000-8000-000000000011',1);
 assert snap=public.confirm_tour('a17a0000-0000-4000-8000-000000000011',1), 'Tour is not idempotent';
 begin
  insert into public.tours(project_id,owner_id,source_revision,snapshot) values ('a17a0000-0000-4000-8000-000000000012',auth.uid(),0,'{}');
  raise exception 'Tour for another project was allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  update public.tours set snapshot='{}' where project_id='a17a0000-0000-4000-8000-000000000011';
  raise exception 'Immutable tour was modified';
 exception when insufficient_privilege then null;
 end;
 insert into public.interpretation_jobs(project_id,owner_id,source_revision) values ('a17a0000-0000-4000-8000-000000000011',auth.uid(),1);
 update public.interpretation_jobs set status='running',attempts=1 where project_id='a17a0000-0000-4000-8000-000000000011';
 get diagnostics n=row_count;
 assert n=1, 'Job update failed';
 begin
  update public.interpretation_jobs set project_id='a17a0000-0000-4000-8000-000000000012' where project_id='a17a0000-0000-4000-8000-000000000011';
  raise exception 'Job reassignment was allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  insert into public.interpretation_jobs(project_id,owner_id,source_revision) values ('a17a0000-0000-4000-8000-000000000012',auth.uid(),0);
  raise exception 'Job for another project was allowed';
 exception when insufficient_privilege then null;
 end;
 assert not has_table_privilege('authenticated','public.projects','TRUNCATE'), 'TRUNCATE bypasses RLS';
end $$;
select set_config('request.jwt.claim.sub','a17a0000-0000-4000-8000-000000000002',true);
do $$
begin
 assert not exists(select 1 from storage.objects where name='a17a0000-0000-4000-8000-000000000001/a17a0000-0000-4000-8000-000000000011/plan.webp'), 'Foreign image exposed';
 assert not exists(select 1 from public.tours where project_id='a17a0000-0000-4000-8000-000000000011'), 'Foreign tour exposed';
 assert not exists(select 1 from public.interpretation_jobs where project_id='a17a0000-0000-4000-8000-000000000011'), 'Foreign job exposed';
 begin
  perform public.save_project('a17a0000-0000-4000-8000-000000000011',1,'{"name":"Foreign edit"}'::jsonb);
  raise exception 'Foreign project edit was allowed';
 exception when serialization_failure then null;
 end;
end $$;
reset role;
do $$
begin
 assert not has_table_privilege('anon','public.projects','SELECT');
 assert not has_table_privilege('anon','public.tours','SELECT');
 assert not has_table_privilege('anon','public.interpretation_jobs','SELECT');
end $$;
rollback;
select 'PASS: project creation/save, image upload/read, tours, jobs, cross-user isolation and anonymous access' as result;
