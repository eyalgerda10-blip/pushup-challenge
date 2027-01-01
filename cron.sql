-- תזמון: כל 15 דקות השרת שולח תזכורות ומוחק סרטונים שעברו 24 שעות.
-- לפני ההרצה להחליף את שני הערכים:
--   PROJECT_REF  = המזהה של הפרויקט (מופיע בכתובת, xxxx.supabase.co)
--   CRON_SECRET  = אותה מילה סודית ששמת ב-Edge Functions > Secrets
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('pushup-tick') where exists (select 1 from cron.job where jobname = 'pushup-tick');
select cron.schedule('pushup-tick', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://PROJECT_REF.supabase.co/functions/v1/cron-tick',
    headers := '{"Content-Type": "application/json", "x-cron-secret": "CRON_SECRET"}'::jsonb,
    body := '{}'::jsonb
  );
$$);
