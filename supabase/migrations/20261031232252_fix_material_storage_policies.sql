-- Qualify the outer Storage row: projects also has a "name" column.
alter policy house_materials_select on storage.objects
using (
  bucket_id = 'house-materials'
  and (storage.foldername(objects.name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.projects p
    where p.id::text = (storage.foldername(objects.name))[2]
      and p.owner_id = (select auth.uid())
  )
);
alter policy house_materials_insert on storage.objects
with check (
  bucket_id = 'house-materials'
  and (storage.foldername(objects.name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.projects p
    where p.id::text = (storage.foldername(objects.name))[2]
      and p.owner_id = (select auth.uid())
  )
);
alter policy house_materials_delete on storage.objects
using (
  bucket_id = 'house-materials'
  and (storage.foldername(objects.name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.projects p
    where p.id::text = (storage.foldername(objects.name))[2]
      and p.owner_id = (select auth.uid())
  )
);

-- Remove Supabase default grants; allow only the operations used by the app.
-- Tours remain immutable; image uploads use unique paths (upsert: false).
revoke all on public.projects, public.tours, public.interpretation_jobs from anon, authenticated;
grant select, insert, update on public.projects to authenticated;
grant select, insert on public.tours to authenticated;
grant select, insert, update on public.interpretation_jobs to authenticated;
