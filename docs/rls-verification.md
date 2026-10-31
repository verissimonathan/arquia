# RLS correction — 2026-10-31

Production logs showed `42501` on `storage.objects` while submitting the intake.
The Storage policy's correlated subquery resolved the unqualified `name` to
`projects.name`, rather than the outer object's path. Consequently legitimate
uploads failed even though project creation and ownership checks succeeded.

The migration qualifies `objects.name` in the read, insert and delete policies.
Files require both the authenticated user's folder and an existing project owned
by that user. Uploads use unique paths with `upsert: false`; replacement is not
granted. Projects, tours and jobs retain RLS and their existing ownership rules.
Default table grants were reduced to the operations the application uses,
including revoking TRUNCATE (which is outside row-level access control).

## Verification

- Reproduced the failed upload under `authenticated` before the fix.
- `scripts/verify-rls.sql` passed on the remote database with two synthetic users
  and a rollback. Covers project creation/save, revision conflicts, tours,
  interpretation jobs, private uploads/read, foreign owner/path rejection,
  cross-user isolation and anonymous denial.
- `scripts/verify-live-permissions.mjs` passed against the production API and
  Supabase with a dedicated temporary authenticated account: project creation,
  floor-plan/photo uploads, private list/download, furniture save, tour creation,
  reload, job creation/update and image deletion.
- Temporary files, user and project records were removed after verification.
- Supabase advisors reported no RLS findings. The separate existing Auth setting
  for leaked-password protection is disabled; this migration does not change it.

The live permission test does not invoke an LLM. Hosted ChatGPT interpretation
remains unavailable until the separate provider integration is enabled.

To rerun the live test, provision a dedicated temporary account whose email
starts with `arquia-rls-`, set `ARQUIA_TEST_EMAIL` and `ARQUIA_TEST_PASSWORD` in the
process environment, and run `node --import tsx scripts/verify-live-permissions.mjs`.
Delete that test account afterward. Never supply real user credentials or commit
credentials to the repository.
