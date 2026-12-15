-- Stage 7: launch features. Run once, after 06_privacy.sql, in the LOGIN project (edwtrkbjholbsyfzzjxx).
--   1. Visitors who are not signed in can look at the available items (no seller names).
--   2. Feedback from the in-app survey.
--   3. Anonymous visit statistics for the admin (no names, no emails, no IP addresses).
--   4. Sales: the seller confirms who bought, the buyer pays by PayPal, Revolut or cash.
--      The app never touches the money.
begin;

-- ===== 1. Guests can browse =====
-- No seller identity is returned; the seller's id and the authenticity note stay private.
create function public.public_listings() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(l) - 'seller_id' - 'authenticity_note' - 'model' - 'size_system'
         || jsonb_build_object('photos', coalesce((select jsonb_agg(i.storage_path order by i.position)
                                                     from public.listing_images i where i.listing_id = l.id), '[]'::jsonb))
    from public.listings l
   where l.status = 'active' and public.is_verified(l.seller_id)
   order by l.created_at desc, l.id desc
   limit 500
$$;

-- Used by the photo rule below: is this picture part of an item that is for sale?
create function public.is_public_photo(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.listing_images i join public.listings l on l.id = i.listing_id
                  where i.storage_path = p_path and l.status = 'active' and public.is_verified(l.seller_id))
$$;
create policy "guests see photos of available items" on storage.objects for select to anon
  using (bucket_id = 'listing-photos' and public.is_public_photo(name));

revoke execute on function public.public_listings(), public.is_public_photo(text) from public;
grant execute on function public.public_listings(), public.is_public_photo(text) to anon, authenticated;

-- ===== 2. Feedback =====
create table public.feedback (
  id         bigint generated always as identity primary key,
  at         timestamptz not null default now(),
  user_id    uuid references public.profiles (id) on delete set null,
  visitor    uuid,
  rating     smallint check (rating between 1 and 5),
  liked      text check (char_length(liked) <= 1000),
  improve    text check (char_length(improve) <= 1000),
  check (rating is not null or liked is not null or improve is not null)
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select on public.feedback to authenticated;
create policy "admin reads feedback" on public.feedback for select to authenticated
  using (public.has_role(array['admin']));
create policy "admin deletes feedback" on public.feedback for delete to authenticated
  using (public.has_role(array['admin']));
grant delete on public.feedback to authenticated;

create function public.send_feedback(p_visitor uuid, p_rating smallint, p_liked text, p_improve text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor is null then raise exception 'Please reload the page and try again'; end if;
  if (select count(*) from public.feedback
       where at > now() - interval '1 day' and (visitor = p_visitor or user_id = auth.uid())) >= 5 then
    raise exception 'Thank you! You have sent a lot of feedback today. Please try again tomorrow.';
  end if;
  insert into public.feedback (user_id, visitor, rating, liked, improve)
  values (auth.uid(), p_visitor, p_rating, nullif(trim(p_liked), ''), nullif(trim(p_improve), ''));
end $$;
revoke execute on function public.send_feedback(uuid, smallint, text, text) from public;
grant execute on function public.send_feedback(uuid, smallint, text, text) to anon, authenticated;

-- ===== 3. Anonymous statistics =====
-- visitor = random id kept in the browser, session = one visit. Neither says who someone is.
create table public.events (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  visitor uuid not null,
  session uuid not null,
  name    text not null,
  page    text,
  seconds integer
);
create index on public.events (at);
create index on public.events (session);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;   -- reachable only through the functions below

create function public.track_event(p_visitor uuid, p_session uuid, p_name text, p_page text default null, p_seconds integer default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor is null or p_session is null then return; end if;
  if p_name not in ('view','leave','wall','signup_started','signup_done','heart','message','offer',
                    'listing_posted','sold','feedback','pay_click','search') then return; end if;
  -- a runaway page cannot fill the table
  if (select count(*) from public.events where session = p_session and at > now() - interval '1 hour') >= 400 then return; end if;
  insert into public.events (visitor, session, name, page, seconds)
  values (p_visitor, p_session, p_name, left(p_page, 40), least(greatest(p_seconds, 0), 14400));
end $$;
revoke execute on function public.track_event(uuid, uuid, text, text, integer) from public;
grant execute on function public.track_event(uuid, uuid, text, text, integer) to anon, authenticated;

-- Everything the admin dashboard shows, for the last p_days days.
create function public.traction_stats(p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(p_days, 90)));
  r jsonb;
begin
  if not public.has_role(array['admin']) then raise exception 'Only the admin can see this'; end if;
  with e as (select * from public.events where at >= since),
  sess as (
    select session, visitor, min(at) as first_at,
           count(*) filter (where name = 'view') as views,
           count(*) filter (where name not in ('view','leave')) as actions,
           max(seconds) filter (where name = 'leave') as secs
      from e group by session, visitor),
  back as (
    select visitor from public.events
     group by visitor having count(distinct (at at time zone 'Europe/Paris')::date) >= 2),
  exits as (
    select distinct on (session) session, page from e where name = 'view' order by session, id desc)
  select jsonb_build_object(
    'days', greatest(1, least(p_days, 90)),
    'visitors', (select count(distinct visitor) from sess),
    'sessions', (select count(*) from sess),
    'bounce_sessions', (select count(*) from sess where views <= 1 and actions = 0),
    'returning_visitors', (select count(distinct visitor) from sess where visitor in (select visitor from back)),
    'avg_seconds', (select round(avg(secs)) from sess where secs is not null),
    'median_seconds', (select round((percentile_cont(0.5) within group (order by secs))::numeric) from sess where secs is not null),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('page', page, 'views', n, 'visitors', v) order by n desc)
                         from (select page, count(*) n, count(distinct visitor) v from e where name = 'view' group by page) x), '[]'),
    'exits', coalesce((select jsonb_agg(jsonb_build_object('page', page, 'n', n) order by n desc)
                         from (select page, count(*) n from exits group by page) x), '[]'),
    'actions', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'page', page, 'n', n) order by n desc)
                           from (select name, case when name = 'wall' then page end as page, count(*) n
                                   from e where name not in ('view','leave') group by 1, 2) x), '[]'),
    'daily', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'visitors', v) order by d)
                         from (select (at at time zone 'Europe/Paris')::date d, count(distinct visitor) v from e group by 1) x), '[]'),
    'accounts', jsonb_build_object(
      'total', (select count(*) from public.profiles where deleted_at is null),
      'verified', (select count(*) from public.profiles where verification_status = 'verified' and deleted_at is null),
      'waiting', (select count(*) from public.profiles where verification_status = 'pending' and deleted_at is null),
      'new', (select count(*) from public.profiles where created_at >= since)),
    'market', jsonb_build_object(
      'active', (select count(*) from public.listings where status = 'active'),
      'sold', (select count(*) from public.listings where status = 'sold'),
      'posted', (select count(*) from public.listings where created_at >= since),
      'chats', (select count(*) from public.conversations where created_at >= since),
      'messages', (select count(*) from public.messages where sent_at >= since),
      'sales', (select count(*) from public.sales where created_at >= since)),
    'feedback', jsonb_build_object(
      'count', (select count(*) from public.feedback where at >= since),
      'avg_rating', (select round(avg(rating), 1) from public.feedback where at >= since))
  ) into r;
  return r;
end $$;
revoke execute on function public.traction_stats(integer) from public, anon;
grant execute on function public.traction_stats(integer) to authenticated;

-- statistics are kept for 6 months, then deleted every night
select cron.schedule('delete-old-events', '30 3 * * *', $$delete from public.events where at < now() - interval '180 days'$$);

-- ===== 4. Sales and payment =====
-- PayPal.me and Revolut usernames. Only their owner can read them here; a buyer gets the
-- seller's usernames only through sale_for_chat() once the seller has confirmed the sale.
create table public.payment_handles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  paypal  text check (paypal ~ '^[A-Za-z0-9._-]{2,40}$'),
  revolut text check (revolut ~ '^[A-Za-z0-9._-]{2,40}$')
);
alter table public.payment_handles enable row level security;
revoke all on public.payment_handles from anon, authenticated;
grant select on public.payment_handles to authenticated;
create policy "own handles" on public.payment_handles for select to authenticated using (user_id = auth.uid());

create function public.set_payment_handles(p_paypal text, p_revolut text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_verified(auth.uid()) then raise exception 'Not allowed'; end if;
  insert into public.payment_handles (user_id, paypal, revolut)
  values (auth.uid(), nullif(trim(p_paypal), ''), nullif(trim(p_revolut), ''))
  on conflict (user_id) do update set paypal = excluded.paypal, revolut = excluded.revolut;
end $$;

create table public.sales (
  id              bigint generated always as identity primary key,
  listing_id      bigint not null unique references public.listings (id) on delete cascade,
  conversation_id bigint not null references public.conversations (id) on delete cascade,
  seller_id       uuid not null references public.profiles (id),
  buyer_id        uuid not null references public.profiles (id),
  amount_cents    integer not null check (amount_cents between 0 and 10000000),
  status          text not null default 'awaiting_payment' check (status in ('awaiting_payment','paid_claimed','received')),
  method          text check (method in ('paypal','revolut','cash')),
  created_at      timestamptz not null default now(),
  paid_at         timestamptz,
  received_at     timestamptz
);
create index on public.sales (buyer_id);
create index on public.sales (seller_id);
alter table public.sales enable row level security;
revoke all on public.sales from anon, authenticated;
grant select on public.sales to authenticated;
create policy "read own sales" on public.sales for select to authenticated
  using (auth.uid() in (seller_id, buyer_id));

-- The seller confirms that the item was sold to the person in this chat.
-- The price is the last accepted offer, otherwise the listed price.
create function public.sell_to(p_conversation bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare c public.conversations; l public.listings; amount integer; new_id bigint;
begin
  select * into c from public.conversations where id = p_conversation;
  select * into l from public.listings where id = c.listing_id for update;
  if c.id is null or l.seller_id is distinct from auth.uid() or not public.is_verified(auth.uid()) then
    raise exception 'Only the seller can do this';
  end if;
  if l.status <> 'active' then raise exception 'This item is no longer available'; end if;
  if not public.is_verified(c.buyer_id) then raise exception 'This person can no longer buy'; end if;
  select offer_cents into amount from public.messages
   where conversation_id = c.id and offer_status = 'accepted' order by id desc limit 1;
  update public.listings set status = 'sold' where id = l.id;
  insert into public.sales (listing_id, conversation_id, seller_id, buyer_id, amount_cents)
  values (l.id, c.id, l.seller_id, c.buyer_id, coalesce(amount, l.price_cents))
  returning id into new_id;
  return new_id;
end $$;

-- What the people in a chat see about its sale: amount, status and (for the buyer) the seller's usernames.
create function public.sale_for_chat(p_conversation bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'status', s.status, 'method', s.method, 'amount_cents', s.amount_cents,
                            'i_am_buyer', s.buyer_id = auth.uid(),
                            'paypal', h.paypal, 'revolut', h.revolut)
    from public.sales s left join public.payment_handles h on h.user_id = s.seller_id
   where s.conversation_id = p_conversation and auth.uid() in (s.seller_id, s.buyer_id)
$$;

-- The buyer says how and that they paid.
create function public.buyer_paid(p_sale bigint, p_method text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_method not in ('paypal','revolut','cash') then raise exception 'Unknown payment method'; end if;
  update public.sales set status = 'paid_claimed', method = p_method, paid_at = now()
   where id = p_sale and buyer_id = auth.uid() and status = 'awaiting_payment';
  if not found then raise exception 'Nothing to confirm'; end if;
end $$;

-- The seller confirms the money (or the cash) arrived.
create function public.seller_received(p_sale bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.sales set status = 'received', received_at = now(),
         method = coalesce(method, 'cash')
   where id = p_sale and seller_id = auth.uid() and status <> 'received';
  if not found then raise exception 'Nothing to confirm'; end if;
end $$;

-- The seller changes their mind or the buyer never showed up: the item goes back on sale.
create function public.cancel_sale(p_sale bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.sales;
begin
  select * into s from public.sales where id = p_sale for update;
  if s.id is null or s.seller_id <> auth.uid() or s.status = 'received' then raise exception 'Cannot cancel this sale'; end if;
  delete from public.sales where id = s.id;
  update public.listings set status = 'active' where id = s.listing_id;
end $$;

-- If the seller puts a sold item back on sale or hides it in the market, an open sale ends.
create function public.end_sale_when_unsold() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'sold' and new.status <> 'sold' then
    delete from public.sales where listing_id = old.id and status <> 'received';
  end if;
  return new;
end $$;
create trigger end_sale_when_unsold after update of status on public.listings
  for each row execute function public.end_sale_when_unsold();

-- A sold item stays visible to its buyer.
create policy "buyer sees bought item" on public.listings for select to authenticated using (
  exists (select 1 from public.sales s where s.listing_id = listings.id and s.buyer_id = auth.uid()));

revoke execute on function
  public.set_payment_handles(text, text), public.sell_to(bigint), public.sale_for_chat(bigint),
  public.buyer_paid(bigint, text), public.seller_received(bigint), public.cancel_sale(bigint)
  from public, anon;
grant execute on function
  public.set_payment_handles(text, text), public.sell_to(bigint), public.sale_for_chat(bigint),
  public.buyer_paid(bigint, text), public.seller_received(bigint), public.cancel_sale(bigint)
  to authenticated;

commit;
