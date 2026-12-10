-- Resets the demo to the same starting point. Run in the ORIGINAL Supabase project
-- (flirwewrsqgrqdbjftzq) before each tester. It DELETES all demo items and chats.
-- Safe to run as often as you like, after schema.sql has been run once.

alter table public.items add column if not exists sold_at timestamptz;
alter table public.items add column if not exists color text check (color in ('black','white','grey','brown','beige','red','orange','yellow','green','blue','purple','pink','multi'));
alter table public.items add column if not exists brand text check (char_length(brand) between 1 and 40);
alter table public.items add column if not exists condition text check (condition in ('new','very_good','good','used'));
alter table public.items add column if not exists size text check (char_length(size) <= 10);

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

-- Categories are paths from src/categories.js, such as home/appliances/kettles.
alter table public.items drop constraint if exists items_cat_check;
alter table public.items add constraint items_cat_check
  check (cat ~ '^(women|men|home|electronics|books|sports|hobbies)(/[a-z]+){1,2}$');

-- "lea" is the tester. Deadlines count from today in Paris.
insert into public.items (id, title, cat, price, seller, status, deadline, buyer, sold_at)
select v.id, v.title, v.cat, v.price, v.seller, v.status,
       (now() at time zone 'Europe/Paris')::date + v.days, v.buyer, now() - v.sold_ago::interval
  from (values
    (1,  'Desk lamp',                   'home/decor',                     8,  'aiko',  'avail', 1,         null,    null),
    (2,  'Mini fridge',                 'home/appliances/fridges',        45, 'tomas', 'avail', 2,         null,    null),
    (3,  'Desk chair',                  'home/furniture/chairs',          15, 'tomas', 'avail', 2,         null,    null),
    (4,  'Wall mirror',                 'home/decor',                     14, 'tomas', 'avail', 5,         null,    null),
    (5,  'Bookshelf',                   'home/furniture/shelves',         25, 'aiko',  'avail', 7,         null,    null),
    (6,  'Drying rack',                 'home/household',                 6,  'tomas', 'avail', 10,        null,    null),
    (7,  'Yoga mat',                    'sports/fitness',                 9,  'aiko',  'avail', 16,        null,    null),
    (8,  'Winter coat',                 'men/clothing/outerwear',         20, 'tomas', 'avail', null::int, null,    null),
    (9,  'Intro to Economics textbook', 'books/books/textbooks',          12, 'aiko',  'avail', null,      null,    null),
    (10, 'Shoe rack',                   'home/storage',                   7,  'aiko',  'avail', null,      null,    null),
    (11, 'Rice cooker',                 'home/appliances/other',          10, 'tomas', 'sold',  null,      'aiko',  '1 day'),
    (12, 'Kettle',                      'home/appliances/kettles',        8,  'tomas', 'sold',  null,      'aiko',  '20 hours'),
    (13, 'Monitor 24 inch',             'electronics/computers',          60, 'aiko',  'sold',  null,      'tomas', '3 hours'),
    (14, 'Bedside table',               'home/furniture/tables',          12, 'aiko',  'avail', 6,         null,    null),
    (15, 'Folding desk',                'home/furniture/desks',           20, 'tomas', 'avail', 12,        null,    null),
    (16, 'Wooden stool',                'home/furniture/chairs',          7,  'aiko',  'avail', null,      null,    null),
    (17, 'Fairy lights',                'home/decor',                     5,  'aiko',  'avail', null,      null,    null),
    (18, 'Large plant pot',             'home/decor',                     6,  'tomas', 'avail', 9,         null,    null),
    (19, 'Framed posters, set of 3',    'home/decor',                     8,  'aiko',  'avail', 20,        null,    null),
    (20, 'Cushion set',                 'home/textiles',                  9,  'tomas', 'avail', null,      null,    null),
    (21, 'Under-bed storage boxes',     'home/storage',                   8,  'tomas', 'avail', 4,         null,    null),
    (22, 'Clothes rail',                'home/storage',                   15, 'aiko',  'avail', 2,         null,    null),
    (23, 'Hanging organiser',           'home/storage',                   4,  'tomas', 'avail', null,      null,    null),
    (24, 'Vacuum cleaner',              'home/household',                 25, 'aiko',  'avail', 8,         null,    null),
    (25, 'Iron and ironing board',      'home/household',                 14, 'tomas', 'avail', 14,        null,    null),
    (26, 'Mop and bucket',              'home/household',                 6,  'aiko',  'avail', null,      null,    null),
    (27, 'Laundry basket',              'home/household',                 5,  'tomas', 'avail', 3,         null,    null),
    (28, 'Pots and pans set',           'home/cookware',                  18, 'aiko',  'avail', 11,        null,    null),
    (29, 'Microwave',                   'home/appliances/microwaves',     30, 'tomas', 'avail', 1,         null,    null),
    (30, 'Coffee maker',                'home/appliances/coffee',         15, 'aiko',  'avail', null,      null,    null),
    (31, 'Plates and bowls',            'home/tableware',                 8,  'tomas', 'avail', 18,        null,    null),
    (32, 'Bluetooth speaker',           'electronics/audio',              18, 'tomas', 'avail', null,      null,    null),
    (33, 'Wireless keyboard',           'electronics/computers',          12, 'aiko',  'avail', 13,        null,    null),
    (34, 'Extension cord',              'electronics/other',              4,  'tomas', 'avail', 6,         null,    null),
    (35, 'French grammar book',         'books/books/textbooks',          6,  'tomas', 'avail', null,      null,    null),
    (36, 'Statistics textbook',         'books/books/textbooks',          14, 'aiko',  'avail', 15,        null,    null),
    (37, 'Bundle of 5 novels',          'books/books/fiction',            10, 'tomas', 'avail', 5,         null,    null),
    (38, 'Rain jacket',                 'women/clothing/outerwear',       12, 'aiko',  'avail', null,      null,    null),
    (39, 'Winter boots',                'women/shoes',                    18, 'aiko',  'avail', 10,        null,    null),
    (40, 'Blue jeans',                  'men/clothing/jeans',             8,  'tomas', 'avail', null,      null,    null),
    (41, 'Dumbbell set',                'sports/fitness',                 22, 'tomas', 'avail', 7,         null,    null),
    (42, 'Resistance bands',            'sports/fitness',                 6,  'aiko',  'avail', null,      null,    null),
    (43, 'Foam roller',                 'sports/fitness',                 7,  'tomas', 'avail', 21,        null,    null),
    (44, 'Desk fan',                    'home/decor',                     10, 'lea',   'sold',  null,      'aiko',  '2 days')
  ) as v (id, title, cat, price, seller, status, days, buyer, sold_ago);

update public.items set condition = (array['very_good','good','good','used','new'])[1 + id % 5];
update public.items set size = case id when 8 then 'M' when 38 then 'S' when 39 then '39' when 40 then 'M' end where id in (8, 38, 39, 40);

update public.items i set color = v.color, brand = v.brand
  from (values
  (1, 'white', 'IKEA'), (2, 'white', 'Bosch'), (3, 'black', 'IKEA'), (4, 'white', 'IKEA'), (5, 'brown', 'IKEA'), (6, 'grey', null),
  (7, 'purple', 'Decathlon'), (8, 'black', 'Uniqlo'), (9, 'multi', null), (10, 'black', null), (11, 'white', 'Moulinex'), (12, 'grey', 'Philips'),
  (13, 'black', 'Samsung'), (14, 'white', 'IKEA'), (15, 'beige', 'IKEA'), (16, 'brown', null), (17, 'yellow', null), (18, 'orange', null),
  (19, 'multi', null), (20, 'green', 'H&M'), (21, 'grey', 'IKEA'), (22, 'black', null), (23, 'beige', 'IKEA'), (24, 'red', 'Dyson'),
  (25, 'blue', 'Philips'), (26, 'blue', null), (27, 'white', null), (28, 'black', 'Tefal'), (29, 'black', 'Samsung'), (30, 'black', 'Philips'),
  (31, 'white', 'IKEA'), (32, 'blue', 'JBL'), (33, 'white', 'Logitech'), (34, 'white', null), (35, 'multi', null), (36, 'blue', null),
  (37, 'multi', null), (38, 'yellow', 'Decathlon'), (39, 'brown', 'Zara'), (40, 'blue', 'Levi''s'), (41, 'black', 'Decathlon'), (42, 'pink', 'Decathlon'),
  (43, 'green', 'Decathlon'), (44, 'white', null)
  ) as v (id, color, brand)
 where i.id = v.id;

-- The tester has asked about the bookshelf (still available) and the rice cooker (now sold).
insert into public.threads (id, item_id, buyer) values (1, 5, 'lea'), (2, 11, 'lea');
insert into public.messages (thread_id, sender, body) values
  (1, 'lea',   'Hi! Is the bookshelf still available?'),
  (1, 'aiko',  'Yes! I can drop it at your room tomorrow evening.'),
  (2, 'lea',   'Is the rice cooker still available?'),
  (2, 'tomas', 'I will let you know tonight.');

select setval(pg_get_serial_sequence('public.items', 'id'),   44);
select setval(pg_get_serial_sequence('public.threads', 'id'), 2);
