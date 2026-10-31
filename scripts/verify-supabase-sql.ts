import { referenceProject } from "../src/domain/reference";
const p = referenceProject(),
  fixture = JSON.stringify(p).replaceAll("'", "''");
console.log(`begin;
select set_config('arquia.test_a',gen_random_uuid()::text,true),set_config('arquia.test_b',gen_random_uuid()::text,true),set_config('arquia.project','${p.id}',true);
insert into auth.users(id,email) values(current_setting('arquia.test_a')::uuid,'arquia-verification-a@example.invalid'),(current_setting('arquia.test_b')::uuid,'arquia-verification-b@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub',current_setting('arquia.test_a'),true);
select public.save_project(current_setting('arquia.project')::uuid,-1,'${fixture}'::jsonb);
do $$declare t jsonb; t2 jsonb; p jsonb; begin
 t:=public.confirm_tour(current_setting('arquia.project')::uuid,0);
 t2:=public.confirm_tour(current_setting('arquia.project')::uuid,0);
 if t->>'id'<>t2->>'id' then raise exception 'Confirmation is not idempotent';end if;
 select data into p from public.projects where id=current_setting('arquia.project')::uuid;
 p:=jsonb_set(p,'{furniture,0,pose,x}','2.0'::jsonb);
 perform public.save_project(current_setting('arquia.project')::uuid,0,p);
 select snapshot into t2 from public.tours where id=(t->>'id')::uuid;
 if (t2#>>'{furniture,0,pose,x}')::numeric<>1.5 then raise exception 'Snapshot changed after draft edit';end if;
 begin perform public.confirm_tour(current_setting('arquia.project')::uuid,0);raise exception 'Stale tour accepted';exception when serialization_failure then null;end;
 begin perform public.save_project(current_setting('arquia.project')::uuid,0,p);raise exception 'Stale save accepted';exception when serialization_failure then null;end;
end $$;
select set_config('request.jwt.claim.sub',current_setting('arquia.test_b'),true);
do $$begin
 if exists(select 1 from public.projects where id=current_setting('arquia.project')::uuid) then raise exception 'Foreign project visible';end if;
 if exists(select 1 from public.tours where project_id=current_setting('arquia.project')::uuid) then raise exception 'Foreign tour visible';end if;
end $$;
reset role;
select 'PASS: full project, immutable tour, idempotent confirmation, stale revision protection and owner isolation' as result;
rollback;`);
