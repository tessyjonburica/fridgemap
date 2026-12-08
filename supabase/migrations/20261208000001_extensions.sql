-- PostGIS for location search, pg_cron for the expiry job.
create extension if not exists postgis with schema extensions;
create extension if not exists pg_cron;
