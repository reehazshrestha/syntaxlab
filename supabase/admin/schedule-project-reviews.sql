-- Run once in Supabase SQL Editor after 0017 and after the production deployment.
-- Replace BOTH placeholders. Use the same random value as PROJECT_REVIEW_CRON_SECRET
-- in Vercel's server environment. Never use a public anon key or commit a real secret.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

do $$
declare
 site_url text := 'REPLACE_WITH_VERIFIED_PRODUCTION_URL'; -- Use your actual verified deployment URL.
 worker_secret text := 'REPLACE_WITH_PROJECT_REVIEW_CRON_SECRET';
 secret_id uuid;
begin
 if site_url='REPLACE_WITH_VERIFIED_PRODUCTION_URL' or site_url !~ '^https://[A-Za-z0-9.-]+$' then
  raise exception 'Use the verified production URL owned by your Vercel project';
 end if;
 if worker_secret='REPLACE_WITH_PROJECT_REVIEW_CRON_SECRET' or length(worker_secret)<32 then
  raise exception 'Set a random worker secret (at least 32 characters), matching Vercel';
 end if;
 select id into secret_id from vault.secrets where name='syntaxlab_review_url' limit 1;
 if secret_id is null then perform vault.create_secret(rtrim(site_url,'/'),'syntaxlab_review_url');
 else perform vault.update_secret(secret_id,rtrim(site_url,'/')); end if;
 select id into secret_id from vault.secrets where name='syntaxlab_review_secret' limit 1;
 if secret_id is null then perform vault.create_secret(worker_secret,'syntaxlab_review_secret');
 else perform vault.update_secret(secret_id,worker_secret); end if;
end $$;

select cron.schedule('syntaxlab-project-review-tick','* * * * *', $job$
 select public.expire_project_reviews();
 select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name='syntaxlab_review_url' limit 1) || '/api/internal/project-reviews',
  headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='syntaxlab_review_secret' limit 1)),
  body := '{}'::jsonb,
  timeout_milliseconds := 10000
 );
$job$);
commit;
-- Check: select jobname, schedule, active from cron.job where jobname='syntaxlab-project-review-tick';
