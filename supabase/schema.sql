-- Arquia: private projects, immutable tours and private materials.
create table public.projects (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(length(name) between 1 and 120), revision integer not null default 0 check(revision>=0),
 data jsonb not null check(jsonb_typeof(data)='object'), updated_at timestamptz not null default now()
);
create index projects_owner_updated on public.projects(owner_id,updated_at desc);
alter table public.projects enable row level security;
create policy projects_select on public.projects for select to authenticated using((select auth.uid())=owner_id);
create policy projects_insert on public.projects for insert to authenticated with check((select auth.uid())=owner_id);
create policy projects_update on public.projects for update to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
grant select,insert,update on public.projects to authenticated;
revoke all on public.projects from anon;

create function public.guard_project() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if TG_OP='UPDATE' then
  if new.owner_id<>old.owner_id or new.id<>old.id then raise exception 'Project identity is immutable'; end if;
  if new.revision<>old.revision+1 then raise exception 'Revision conflict' using errcode='40001';end if;
  if old.data->'house' is not null and old.data->'house'<>'null'::jsonb and new.data->'house' is distinct from old.data->'house' then raise exception 'House geometry is fixed after confirmation' using errcode='23514';end if;
 end if;
 new.updated_at=now();
 new.data=new.data||jsonb_build_object('id',new.id,'revision',new.revision,'name',new.name,'updatedAt',new.updated_at);
 return new;
end $$;
create trigger project_guard before insert or update on public.projects for each row execute function public.guard_project();
revoke execute on function public.guard_project() from public,anon,authenticated;

create function public.save_project(p_id uuid,p_expected integer,p_data jsonb) returns jsonb language plpgsql security invoker set search_path='' as $$
declare saved public.projects;
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501';end if;
 if p_expected=-1 then
  insert into public.projects(id,owner_id,name,revision,data) values(p_id,auth.uid(),p_data->>'name',0,p_data) returning * into saved;
 else
  update public.projects set name=p_data->>'name',data=p_data,revision=revision+1 where id=p_id and owner_id=auth.uid() and revision=p_expected returning * into saved;
  if not found then raise exception 'Project missing or revision conflict' using errcode='40001';end if;
 end if;
 return saved.data;
end $$;
revoke execute on function public.save_project(uuid,integer,jsonb) from public,anon;
grant execute on function public.save_project(uuid,integer,jsonb) to authenticated;

create table public.tours (
 id uuid primary key default gen_random_uuid(),project_id uuid not null references public.projects(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,source_revision integer not null,
 snapshot jsonb not null,created_at timestamptz not null default now(),unique(project_id,source_revision)
);
create index tours_owner_project on public.tours(owner_id,project_id,created_at desc);
alter table public.tours enable row level security;
create policy tours_select on public.tours for select to authenticated using((select auth.uid())=owner_id);
create policy tours_insert on public.tours for insert to authenticated with check((select auth.uid())=owner_id and exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid()) and p.revision=source_revision));
grant select,insert on public.tours to authenticated;revoke all on public.tours from anon;
create function public.confirm_tour(p_project uuid,p_expected integer) returns jsonb language plpgsql security invoker set search_path='' as $$
declare p public.projects;t public.tours;tid uuid:=gen_random_uuid();s jsonb;
begin
 select * into p from public.projects where id=p_project and owner_id=auth.uid() for update;
 if not found then raise exception 'Project not found' using errcode='42501';end if;
 if p.revision<>p_expected then raise exception 'Revision conflict' using errcode='40001';end if;
 if p.data->'house' is null or p.data->'house'='null'::jsonb then raise exception 'Confirm the floor plan first';end if;
 select * into t from public.tours where project_id=p_project and source_revision=p_expected;
 if found then return t.snapshot;end if;
 s=jsonb_build_object('id',tid,'projectId',p.id,'sourceRevision',p.revision,'house',p.data->'house','furniture',p.data->'furniture','catalogVersion','1','createdAt',now());
 insert into public.tours(id,project_id,owner_id,source_revision,snapshot) values(tid,p.id,auth.uid(),p.revision,s);
 return s;
end $$;
revoke execute on function public.confirm_tour(uuid,integer) from public,anon;
grant execute on function public.confirm_tour(uuid,integer) to authenticated;

create table public.interpretation_jobs (
 id uuid primary key default gen_random_uuid(),project_id uuid not null references public.projects(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,source_revision integer not null,
 status text not null default 'queued' check(status in('queued','running','needs_review','failed')),
 attempts integer not null default 0 check(attempts between 0 and 2),result jsonb,error text,
 lease_until timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(project_id,source_revision)
);
create index interpretation_jobs_owner_project on public.interpretation_jobs(owner_id,project_id);
alter table public.interpretation_jobs enable row level security;
create policy jobs_select on public.interpretation_jobs for select to authenticated using((select auth.uid())=owner_id);
create policy jobs_insert on public.interpretation_jobs for insert to authenticated with check((select auth.uid())=owner_id and exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid())));
create policy jobs_update on public.interpretation_jobs for update to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id and exists(select 1 from public.projects p where p.id=project_id and p.owner_id=(select auth.uid())));
grant select,insert,update on public.interpretation_jobs to authenticated;revoke all on public.interpretation_jobs from anon;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('house-materials','house-materials',false,15728640,array['image/jpeg','image/png','image/webp']);
create policy house_materials_select on storage.objects for select to authenticated using(bucket_id='house-materials' and (storage.foldername(objects.name))[1]=(select auth.uid())::text and exists(select 1 from public.projects p where p.id::text=(storage.foldername(objects.name))[2] and p.owner_id=(select auth.uid())));
create policy house_materials_insert on storage.objects for insert to authenticated with check(bucket_id='house-materials' and (storage.foldername(objects.name))[1]=(select auth.uid())::text and exists(select 1 from public.projects p where p.id::text=(storage.foldername(objects.name))[2] and p.owner_id=(select auth.uid())));
create policy house_materials_delete on storage.objects for delete to authenticated using(bucket_id='house-materials' and (storage.foldername(objects.name))[1]=(select auth.uid())::text and exists(select 1 from public.projects p where p.id::text=(storage.foldername(objects.name))[2] and p.owner_id=(select auth.uid())));

-- Keep API grants limited even when Supabase default privileges grant ALL.
revoke all on public.projects, public.tours, public.interpretation_jobs from anon, authenticated;
grant select,insert,update on public.projects to authenticated;
grant select,insert on public.tours to authenticated;
grant select,insert,update on public.interpretation_jobs to authenticated;
