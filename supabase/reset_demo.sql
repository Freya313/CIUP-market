-- Resets the demo to the same starting point. Run in the ORIGINAL Supabase project
-- (flirwewrsqgrqdbjftzq) before each tester. It DELETES all demo items and chats.
-- Safe to run as often as you like, after schema.sql has been run once.

alter table public.items add column if not exists sold_at timestamptz;

create or replace function public.set_sold_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'sold' and old.status <> 'sold' then new.sold_at := now(); end if;
  return new;
end $$;
drop trigger if exists set_sold_at on public.items;
create trigger set_sold_at before update on public.items
  for each row execute function public.set_sold_at();

truncate public.messages, public.threads, public.items restart identity cascade;

-- "lea" is the tester. Deadlines count from today in Paris.
insert into public.items (id, title, cat, price, seller, status, deadline, buyer, sold_at)
select v.id, v.title, v.cat, v.price, v.seller, v.status,
       (now() at time zone 'Europe/Paris')::date + v.days, v.buyer, now() - v.sold_ago::interval
  from (values
    (1,  'Desk lamp',                   'Electronics',                     8,  'aiko',  'avail', 1,         null,    null),
    (2,  'Mini fridge',                 'Kitchen',                         45, 'tomas', 'avail', 2,         null,    null),
    (3,  'Desk chair',                  'Furniture',                       15, 'tomas', 'avail', 2,         null,    null),
    (4,  'Wall mirror',                 'Home decor',                      14, 'tomas', 'avail', 5,         null,    null),
    (5,  'Bookshelf',                   'Furniture',                       25, 'aiko',  'avail', 7,         null,    null),
    (6,  'Drying rack',                 'Cleaning & household essentials', 6,  'tomas', 'avail', 10,        null,    null),
    (7,  'Yoga mat',                    'Gym stuff',                       9,  'aiko',  'avail', 16,        null,    null),
    (8,  'Winter coat, size M',         'Clothing',                        20, 'tomas', 'avail', null::int, null,    null),
    (9,  'Intro to Economics textbook', 'Books',                           12, 'aiko',  'avail', null,      null,    null),
    (10, 'Shoe rack',                   'Storage & organization',          7,  'aiko',  'avail', null,      null,    null),
    (11, 'Rice cooker',                 'Kitchen',                         10, 'tomas', 'sold',  null,      'aiko',  '1 day'),
    (12, 'Kettle',                      'Kitchen',                         8,  'tomas', 'sold',  null,      'aiko',  '20 hours'),
    (13, 'Monitor 24 inch',             'Electronics',                     60, 'aiko',  'sold',  null,      'tomas', '3 hours'),
    (14, 'Bedside table',               'Furniture',                       12, 'aiko',  'avail', 6,         null,    null),
    (15, 'Folding desk',                'Furniture',                       20, 'tomas', 'avail', 12,        null,    null),
    (16, 'Wooden stool',                'Furniture',                       7,  'aiko',  'avail', null,      null,    null),
    (17, 'Fairy lights',                'Home decor',                      5,  'aiko',  'avail', null,      null,    null),
    (18, 'Large plant pot',             'Home decor',                      6,  'tomas', 'avail', 9,         null,    null),
    (19, 'Framed posters, set of 3',    'Home decor',                      8,  'aiko',  'avail', 20,        null,    null),
    (20, 'Cushion set',                 'Home decor',                      9,  'tomas', 'avail', null,      null,    null),
    (21, 'Under-bed storage boxes',     'Storage & organization',          8,  'tomas', 'avail', 4,         null,    null),
    (22, 'Clothes rail',                'Storage & organization',          15, 'aiko',  'avail', 2,         null,    null),
    (23, 'Hanging organiser',           'Storage & organization',          4,  'tomas', 'avail', null,      null,    null),
    (24, 'Vacuum cleaner',              'Cleaning & household essentials', 25, 'aiko',  'avail', 8,         null,    null),
    (25, 'Iron and ironing board',      'Cleaning & household essentials', 14, 'tomas', 'avail', 14,        null,    null),
    (26, 'Mop and bucket',              'Cleaning & household essentials', 6,  'aiko',  'avail', null,      null,    null),
    (27, 'Laundry basket',              'Cleaning & household essentials', 5,  'tomas', 'avail', 3,         null,    null),
    (28, 'Pots and pans set',           'Kitchen',                         18, 'aiko',  'avail', 11,        null,    null),
    (29, 'Microwave',                   'Kitchen',                         30, 'tomas', 'avail', 1,         null,    null),
    (30, 'Coffee maker',                'Kitchen',                         15, 'aiko',  'avail', null,      null,    null),
    (31, 'Plates and bowls',            'Kitchen',                         8,  'tomas', 'avail', 18,        null,    null),
    (32, 'Bluetooth speaker',           'Electronics',                     18, 'tomas', 'avail', null,      null,    null),
    (33, 'Wireless keyboard',           'Electronics',                     12, 'aiko',  'avail', 13,        null,    null),
    (34, 'Extension cord',              'Electronics',                     4,  'tomas', 'avail', 6,         null,    null),
    (35, 'French grammar book',         'Books',                           6,  'tomas', 'avail', null,      null,    null),
    (36, 'Statistics textbook',         'Books',                           14, 'aiko',  'avail', 15,        null,    null),
    (37, 'Bundle of 5 novels',          'Books',                           10, 'tomas', 'avail', 5,         null,    null),
    (38, 'Rain jacket, size S',         'Clothing',                        12, 'aiko',  'avail', null,      null,    null),
    (39, 'Winter boots, size 39',       'Clothing',                        18, 'aiko',  'avail', 10,        null,    null),
    (40, 'Jeans, size 32',              'Clothing',                        8,  'tomas', 'avail', null,      null,    null),
    (41, 'Dumbbell set',                'Gym stuff',                       22, 'tomas', 'avail', 7,         null,    null),
    (42, 'Resistance bands',            'Gym stuff',                       6,  'aiko',  'avail', null,      null,    null),
    (43, 'Foam roller',                 'Gym stuff',                       7,  'tomas', 'avail', 21,        null,    null)
  ) as v (id, title, cat, price, seller, status, days, buyer, sold_ago);

-- The tester has asked about the bookshelf (still available) and the rice cooker (now sold).
insert into public.threads (id, item_id, buyer) values (1, 5, 'lea'), (2, 11, 'lea');
insert into public.messages (thread_id, sender, body) values
  (1, 'lea',   'Hi! Is the bookshelf still available?'),
  (1, 'aiko',  'Yes! I can drop it at your room tomorrow evening.'),
  (2, 'lea',   'Is the rice cooker still available?'),
  (2, 'tomas', 'I will let you know tonight.');

select setval(pg_get_serial_sequence('public.items', 'id'),   43);
select setval(pg_get_serial_sequence('public.threads', 'id'), 2);
