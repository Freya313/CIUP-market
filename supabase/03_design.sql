-- Stage 3: the new category tree, conditions and colours, and who may see sold items.
-- Run once, after 02_listings.sql, in the LOGIN project (edwtrkbjholbsyfzzjxx),
-- not in the one the live demo uses. Existing listings are kept.
begin;

-- Categories are paths from src/categories.js, such as home/appliances/kettles.
alter table public.listings add column cat text;
update public.listings l set cat = case c.name
    when 'Furniture' then 'home/furniture/other'
    when 'Home decor' then 'home/decor'
    when 'Storage & organization' then 'home/storage'
    when 'Cleaning & household essentials' then 'home/household'
    when 'Kitchen' then 'home/tools'
    when 'Electronics' then 'electronics/other'
    when 'Books' then 'books/books/textbooks'
    when 'Clothing' then 'women/clothing/other'
    else 'sports/fitness' end
  from public.categories c where c.id = l.category_id;
alter table public.listings alter column cat set not null;
alter table public.listings add constraint listings_cat_check
  check (cat ~ '^(women|men|home|electronics|books|sports|hobbies)(/[a-z]+){1,2}$');

drop function public.create_listing(text, smallint, integer, text, text, text, text, text, text, date);
alter table public.listings drop column category_id;
drop table public.categories;
create index on public.listings (cat) where status = 'active';

alter table public.listings drop constraint listings_condition_check;
update public.listings set condition = case condition
  when 'like_new' then 'very_good' when 'fair' then 'used' when 'for_parts' then 'used' else condition end;
alter table public.listings add constraint listings_condition_check
  check (condition in ('new','very_good','good','used'));

alter table public.listings drop constraint listings_color_check;
update public.listings set color = case
  when lower(trim(color)) in ('black','white','grey','brown','beige','red','orange','yellow','green','blue','purple','pink','multi')
  then lower(trim(color)) end;
alter table public.listings add constraint listings_color_check
  check (color in ('black','white','grey','brown','beige','red','orange','yellow','green','blue','purple','pink','multi'));

-- Remember when something was sold.
alter table public.listings add column sold_at timestamptz;
create function public.set_sold_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status <> 'sold' then new.sold_at := null;
  elsif old.status <> 'sold' then new.sold_at := now();
  end if;
  return new;
end $$;
create trigger set_sold_at before update on public.listings
  for each row execute function public.set_sold_at();

grant insert (cat) on public.listings to authenticated;
grant update (cat) on public.listings to authenticated;

-- A sold item stays visible to the people who had hearted it. The function looks only at the
-- caller's own hearts; a plain subquery would make the two tables' access rules loop.
create function public.has_hearted(p_listing bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.interests where listing_id = p_listing and buyer_id = auth.uid())
$$;
create policy "read hearted sold listings" on public.listings for select to authenticated using (
  status = 'sold' and public.has_hearted(id)
  and public.is_verified(auth.uid()) and public.is_verified(seller_id));

-- Saves a listing and its photo together. Runs with the caller's rights, so access rules apply.
create function public.create_listing(
  p_title text, p_cat text, p_price_cents integer, p_photo text,
  p_description text default null, p_condition text default null, p_brand text default null,
  p_size text default null, p_color text default null, p_sell_by date default null
) returns bigint
language plpgsql set search_path = '' as $$
declare new_id bigint;
begin
  if p_photo is null then raise exception 'Add a photo'; end if;
  insert into public.listings
    (title, cat, price_cents, description, condition, brand, size, color, sell_by)
  values (trim(p_title), p_cat, p_price_cents, p_description, p_condition, p_brand, p_size, p_color, p_sell_by)
  returning id into new_id;
  insert into public.listing_images (listing_id, storage_path) values (new_id, p_photo);
  return new_id;
end $$;

revoke execute on function
  public.has_hearted(bigint),
  public.create_listing(text, text, integer, text, text, text, text, text, text, date)
  from public, anon;
grant execute on function
  public.has_hearted(bigint),
  public.create_listing(text, text, integer, text, text, text, text, text, text, date)
  to authenticated;

commit;
