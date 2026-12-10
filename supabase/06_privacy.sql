-- Stage 6: carry out the promise made at sign-up and in the privacy notice.
-- Run once, after 05_safety.sql, in the LOGIN project (edwtrkbjholbsyfzzjxx).
--
-- Every night at 03:00 (UTC): 30 days after verification expires, the login is deleted and
-- the name, house and residency date are removed. This cannot be undone.
-- The admin account and banned accounts are not touched.
create extension if not exists pg_cron;
select cron.schedule('remove-former-residents', '0 3 * * *', 'select public.remove_former_residents()');

-- When someone writes to ask for deletion, run the lines below one person at a time,
-- with their email address, after removing the leading dashes:
--
--   delete from public.messages  where sender_id = (select id from auth.users where email = 'THEIR-EMAIL');
--   delete from public.listings  where seller_id = (select id from auth.users where email = 'THEIR-EMAIL');
--   update public.profiles set verified_until = current_date - 31
--    where id = (select id from auth.users where email = 'THEIR-EMAIL');
--   select public.remove_former_residents();
--
-- Delete their photos too: Storage > listing-photos > the folder named after their user ID
-- (Authentication > Users shows the ID, so note it down first).
