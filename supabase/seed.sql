-- BalikGamit seed data. Run after 0001_init.sql.
-- All item data below is MADE UP for testing. Never put real student data here.

insert into public.settings (id, holding_days) values (1, 90)
on conflict (id) do nothing;

insert into public.categories (name, sensitive, is_school_id) values
  ('School ID', true, true),
  ('Phone', true, false),
  ('Wallet / Money', true, false),
  ('Documents', true, false),
  ('Bottle / Tumbler', false, false),
  ('Umbrella', false, false),
  ('Bag', false, false),
  ('Helmet', false, false),
  ('Keys', false, false),
  ('Clothing', false, false),
  ('Electronics / Accessories', false, false),
  ('Notebook / Books', false, false),
  ('Eyewear', false, false),
  ('Other', false, false)
on conflict (name) do nothing;

-- Sample found items so the public board is not empty on first run.
insert into public.found_items
  (category_id, description, color, brand, features, public_summary, summary_approved,
   verification_details, place_found, found_at, location, status)
select c.id, v.description, v.color, v.brand, v.features, v.summary, true,
       v.verify, v.place, now() - (v.days || ' days')::interval, v.loc::public.item_location,
       v.status::public.item_status
from (values
  ('Bottle / Tumbler', 'Black steel tumbler with a sticker on the side', 'black', 'Aqua Flask',
   array['sticker','steel'], 'Black tumbler, found at the IC lobby', 'Sticker shows a cartoon cat; dent near the base',
   'IC lobby', 2, 'sdsd', 'held_at_sdsd'),
  ('Umbrella', 'Blue folding umbrella with white polka dots', 'blue', null,
   array['folding','polka dots'], 'Blue folding umbrella, found at the library', 'Handle is wrapped in green tape',
   'Library', 5, 'sdsd', 'held_at_sdsd'),
  ('Helmet', 'Red full-face motorcycle helmet', 'red', 'EVO',
   array['full-face','visor'], 'Red helmet, found at the parking area', 'Scratch on the left side; tinted visor',
   'Parking area', 1, 'guard_house', 'held_at_guard'),
  ('Bag', 'Grey drawstring bag with a PE uniform inside', 'grey', null,
   array['drawstring'], 'Grey drawstring bag, found at the gym', 'Contains a PE shirt size M and a towel',
   'Gymnasium', 8, 'sdsd', 'held_at_sdsd')
) as v(cat, description, color, brand, features, summary, verify, place, days, loc, status)
join public.categories c on c.name = v.cat;
