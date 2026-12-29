-- Data awal tenant kantin BINUS @Alam Sutera (hasil riset publik, Oktober 2026).
-- Nama tenant: Linktree resmi "Foodcourt Binus Alam Sutera" + artikel BINUS TV Club.
-- Lokasi: "Kantin Lantai 7" (Foursquare + keterangan "JJS lantai 7" di Linktree).
-- Menu & harga: CONTOH berdasarkan jenis tenant, kecuali yang disebut di RISET-TENANT.md.
-- Wajib diverifikasi ke pengelola kantin sebelum dipakai sungguhan.

insert into public.tenants (id, name, category, description, emoji, booth, prep_minutes, sort) values
  ('umami-dimsum',       'Umami Dimsum',             'Dimsum',             'Aneka dimsum kukus & goreng.',                       '🥟', null, 10, 1),
  ('claude-kitchen',     'Claude Kitchen',           'Nasi Hainan',        'Spesialis nasi hainan dengan pilihan ayam.',          '🍗', null, 10, 2),
  ('nara-kitchen',       'Nara Kitchen',             'Rice Bowl',          'Rice bowl dan menu nasi praktis.',                    '🍱', null, 10, 3),
  ('the-k-food',         'The K-Food',               'Korean Food',        'Jajanan dan makanan Korea.',                          '🍜', null, 12, 4),
  ('dapur-penyet',       'Dapur Penyet',             'Penyet',             'Ayam & lele penyet dengan sambal pedas.',             '🌶️', null, 12, 5),
  ('rocky-rooster',      'Rocky Rooster',            'Ayam Goreng',        'Ayam goreng crispy dan geprek.',                      '🐓', null, 10, 6),
  ('bakso-gepeng-kiki',  'Bakso Gepeng Kiki',        'Bakso',              'Bakso gepeng, urat, dan tahu berkuah kaldu sapi.',     '🍲', null,  8, 7),
  ('tinas-kitchen-pasta','Tina''s Kitchen Pasta',    'Pasta',              'Pasta ala rumahan.',                                  '🍝', null, 12, 8),
  ('dapur-nieta',        'Dapur Nieta',              'Masakan Rumahan',    'Nasi dan lauk khas rumahan.',                         '🍛', null, 10, 9),
  ('rasela-catering',    'Rasela Catering',          'Nasi Box',           'Nasi box & snack box, juga untuk acara kampus.',      '📦', null, 15, 10),
  ('jjs',                'JJS (Jeruk Jajan Snack)',  'Minuman & Snack',    'Es jeruk peras dan jajanan.',                         '🍊', null,  5, 11),
  ('good-waffle',        'Good Waffle',              'Waffle',             'Waffle hangat dengan berbagai topping.',              '🧇', null,  8, 12),
  ('fresh-fruit',        'Fresh Fruit',              'Buah & Jus',         'Jus dan potongan buah segar.',                        '🍉', null,  5, 13),
  ('koffielogik',        'Koffielogik',              'Kopi',               'Kopi dan minuman non-kopi.',                          '☕', null,  5, 14),
  ('tomoro-coffee',      'Tomoro Coffee',            'Kopi',               'Kopi kekinian.',                                      '☕', null,  5, 15),
  ('es-teh-poci',        'Es Teh Poci',              'Teh',                'Es teh poci aneka rasa.',                             '🧋', null,  3, 16),
  ('es-coklat-impian',   'Es Coklat Impian',         'Minuman Cokelat',    'Es cokelat dengan berbagai topping.',                 '🍫', null,  4, 17),
  ('m-kubik',            'M Kubik',                  'Lainnya',            'Menu belum terdata — tenant dapat mengisi sendiri.',  '🍽️', null, 10, 18),
  ('j-and-d',            'J & D',                    'Lainnya',            'Menu belum terdata — tenant dapat mengisi sendiri.',  '🍽️', null, 10, 19),
  ('foodpedia',          'Foodpedia',                'Lainnya',            'Menu belum terdata — tenant dapat mengisi sendiri.',  '🍽️', null, 10, 20);

insert into public.menu_items (tenant_id, name, description, price, category, sort) values
  ('umami-dimsum', 'Siomay Ayam (3 pcs)', null, 18000, 'Dimsum', 1),
  ('umami-dimsum', 'Hakau Udang (3 pcs)', null, 22000, 'Dimsum', 2),
  ('umami-dimsum', 'Lumpia Kulit Tahu (3 pcs)', null, 18000, 'Dimsum', 3),
  ('umami-dimsum', 'Ceker Ayam Saus Tausi', null, 18000, 'Dimsum', 4),
  ('umami-dimsum', 'Bakpao Ayam', null, 15000, 'Dimsum', 5),
  ('umami-dimsum', 'Paket Dimsum Mix (6 pcs)', 'Campur siomay, hakau, lumpia', 32000, 'Paket', 6),

  ('claude-kitchen', 'Nasi Hainan Ayam Rebus', null, 28000, 'Nasi Hainan', 1),
  ('claude-kitchen', 'Nasi Hainan Ayam Panggang', null, 30000, 'Nasi Hainan', 2),
  ('claude-kitchen', 'Nasi Hainan Ayam Crispy', null, 30000, 'Nasi Hainan', 3),
  ('claude-kitchen', 'Nasi Hainan Charsiu', null, 33000, 'Nasi Hainan', 4),
  ('claude-kitchen', 'Telur Kecap (tambahan)', null, 6000, 'Tambahan', 5),

  ('nara-kitchen', 'Chicken Teriyaki Rice Bowl', null, 27000, 'Rice Bowl', 1),
  ('nara-kitchen', 'Chicken Katsu Curry', null, 30000, 'Rice Bowl', 2),
  ('nara-kitchen', 'Beef Yakiniku Rice Bowl', null, 33000, 'Rice Bowl', 3),
  ('nara-kitchen', 'Chicken Sambal Matah Bowl', null, 27000, 'Rice Bowl', 4),

  ('the-k-food', 'Tteokbokki', null, 28000, 'Korean', 1),
  ('the-k-food', 'Kimbab Tuna', null, 25000, 'Korean', 2),
  ('the-k-food', 'Odeng (Fish Cake Soup)', null, 25000, 'Korean', 3),
  ('the-k-food', 'Corn Dog Mozzarella', null, 22000, 'Korean', 4),
  ('the-k-food', 'Bibimbap Ayam', null, 35000, 'Korean', 5),
  ('the-k-food', 'Cheese Ramyeon', null, 30000, 'Korean', 6),

  ('dapur-penyet', 'Ayam Penyet + Nasi', null, 25000, 'Penyet', 1),
  ('dapur-penyet', 'Lele Penyet + Nasi', null, 22000, 'Penyet', 2),
  ('dapur-penyet', 'Bebek Penyet + Nasi', null, 35000, 'Penyet', 3),
  ('dapur-penyet', 'Tahu Tempe Penyet + Nasi', null, 15000, 'Penyet', 4),
  ('dapur-penyet', 'Ati Ampela Penyet + Nasi', null, 20000, 'Penyet', 5),

  ('rocky-rooster', 'Rocky Chicken + Nasi', 'Ayam goreng crispy', 25000, 'Ayam', 1),
  ('rocky-rooster', 'Ayam Geprek Sambal Bawang + Nasi', null, 23000, 'Ayam', 2),
  ('rocky-rooster', 'Chicken Strips', null, 22000, 'Ayam', 3),
  ('rocky-rooster', 'Chicken Wings (6 pcs)', null, 30000, 'Ayam', 4),
  ('rocky-rooster', 'Kentang Goreng', null, 15000, 'Snack', 5),

  ('bakso-gepeng-kiki', 'Bakso Gepeng', 'Kuah kaldu sapi', 25000, 'Bakso', 1),
  ('bakso-gepeng-kiki', 'Bakso Urat', 'Kuah kaldu sapi', 28000, 'Bakso', 2),
  ('bakso-gepeng-kiki', 'Bakso Tahu', 'Kuah kaldu sapi', 27000, 'Bakso', 3),
  ('bakso-gepeng-kiki', 'Bakso Campur', 'Gepeng, urat, dan tahu', 32000, 'Bakso', 4),

  ('tinas-kitchen-pasta', 'Spaghetti Bolognese', null, 30000, 'Pasta', 1),
  ('tinas-kitchen-pasta', 'Spaghetti Aglio Olio', null, 28000, 'Pasta', 2),
  ('tinas-kitchen-pasta', 'Fettuccine Carbonara', null, 32000, 'Pasta', 3),
  ('tinas-kitchen-pasta', 'Mac & Cheese', null, 28000, 'Pasta', 4),
  ('tinas-kitchen-pasta', 'Beef Lasagna', null, 35000, 'Pasta', 5),

  ('dapur-nieta', 'Nasi Rames', 'Nasi, ayam, telur, sayur', 22000, 'Nasi', 1),
  ('dapur-nieta', 'Nasi Ayam Bakar', null, 27000, 'Nasi', 2),
  ('dapur-nieta', 'Nasi Rendang', null, 30000, 'Nasi', 3),
  ('dapur-nieta', 'Soto Ayam + Nasi', null, 22000, 'Kuah', 4),
  ('dapur-nieta', 'Nasi Telur Balado', null, 18000, 'Nasi', 5),

  ('rasela-catering', 'Nasi Box Ayam Bakar', null, 30000, 'Nasi Box', 1),
  ('rasela-catering', 'Nasi Box Ayam Goreng', null, 28000, 'Nasi Box', 2),
  ('rasela-catering', 'Nasi Box Rendang', null, 35000, 'Nasi Box', 3),
  ('rasela-catering', 'Snack Box (3 kue)', null, 15000, 'Snack', 4),

  ('jjs', 'Es Jeruk Peras', null, 12000, 'Minuman', 1),
  ('jjs', 'Jeruk Peras Hangat', null, 10000, 'Minuman', 2),
  ('jjs', 'Cireng Rujak', null, 12000, 'Snack', 3),
  ('jjs', 'Pisang Goreng Keju', null, 15000, 'Snack', 4),
  ('jjs', 'Roti Bakar Coklat Keju', null, 18000, 'Snack', 5),

  ('good-waffle', 'Waffle Original', null, 15000, 'Waffle', 1),
  ('good-waffle', 'Waffle Coklat', null, 18000, 'Waffle', 2),
  ('good-waffle', 'Waffle Keju', null, 18000, 'Waffle', 3),
  ('good-waffle', 'Waffle Ice Cream', null, 25000, 'Waffle', 4),

  ('fresh-fruit', 'Jus Alpukat', null, 18000, 'Jus', 1),
  ('fresh-fruit', 'Jus Mangga', null, 15000, 'Jus', 2),
  ('fresh-fruit', 'Jus Jambu', null, 15000, 'Jus', 3),
  ('fresh-fruit', 'Salad Buah', null, 20000, 'Buah', 4),
  ('fresh-fruit', 'Potongan Buah Segar', null, 12000, 'Buah', 5),

  ('koffielogik', 'Americano', null, 20000, 'Kopi', 1),
  ('koffielogik', 'Kopi Susu Gula Aren', null, 22000, 'Kopi', 2),
  ('koffielogik', 'Cafe Latte', null, 25000, 'Kopi', 3),
  ('koffielogik', 'Matcha Latte', null, 27000, 'Non-Kopi', 4),
  ('koffielogik', 'Chocolate', null, 25000, 'Non-Kopi', 5),

  ('tomoro-coffee', 'Americano', null, 18000, 'Kopi', 1),
  ('tomoro-coffee', 'Aren Latte', null, 22000, 'Kopi', 2),
  ('tomoro-coffee', 'Caramel Macchiato', null, 26000, 'Kopi', 3),
  ('tomoro-coffee', 'Butterscotch Sea Salt Latte', null, 26000, 'Kopi', 4),
  ('tomoro-coffee', 'Matcha Latte', null, 26000, 'Non-Kopi', 5),

  ('es-teh-poci', 'Es Teh Poci Original', null, 6000, 'Teh', 1),
  ('es-teh-poci', 'Es Teh Poci Lemon', null, 8000, 'Teh', 2),
  ('es-teh-poci', 'Es Teh Poci Leci', null, 10000, 'Teh', 3),
  ('es-teh-poci', 'Es Teh Poci Susu', null, 10000, 'Teh', 4),

  ('es-coklat-impian', 'Es Coklat Original', null, 12000, 'Cokelat', 1),
  ('es-coklat-impian', 'Es Coklat Oreo', null, 15000, 'Cokelat', 2),
  ('es-coklat-impian', 'Es Coklat Keju', null, 15000, 'Cokelat', 3),
  ('es-coklat-impian', 'Es Coklat Milo Dinosaur', null, 18000, 'Cokelat', 4);

-- Akun demo (password ada di README.md). Lewat private.create_auth_user karena
-- register_student hanya menerima email @binus.ac.id.
select private.create_auth_user('admin@kantin.test', 'demo12345', 'Admin Kantin', null);
select private.create_auth_user('mahasiswa@kantin.test', 'demo12345', 'Mahasiswa Demo', '2601234567');
select private.create_auth_user(t.id || '@kantin.test', 'demo12345', t.name, null) from public.tenants t;

update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'admin@kantin.test');

update public.profiles p set role = 'tenant', tenant_id = split_part(u.email, '@', 1)
from auth.users u
where u.id = p.id
  and u.email like '%@kantin.test'
  and split_part(u.email, '@', 1) in (select id from public.tenants);

-- Identitas visual tenant (sama dengan migrations/0004_tenant_branding.sql, untuk setup baru).
update public.tenants t set
  photo_url = v.photo_url,
  brand_color = v.brand_color,
  logo_text = v.logo_text
from (values
  ('umami-dimsum',        '/images/tenants/umami-dimsum.jpg',        '#c2410c', 'UD'),
  ('claude-kitchen',      '/images/tenants/claude-kitchen.jpg',      '#b45309', 'CK'),
  ('nara-kitchen',        '/images/tenants/nara-kitchen.jpg',        '#be123c', 'NK'),
  ('the-k-food',          '/images/tenants/the-k-food.jpg',          '#dc2626', 'KF'),
  ('dapur-penyet',        '/images/tenants/dapur-penyet.jpg',        '#991b1b', 'DP'),
  ('rocky-rooster',       '/images/tenants/rocky-rooster.jpg',       '#ea580c', 'RR'),
  ('bakso-gepeng-kiki',   '/images/tenants/bakso-gepeng-kiki.jpg',   '#a16207', 'BGK'),
  ('tinas-kitchen-pasta', '/images/tenants/tinas-kitchen-pasta.jpg', '#15803d', 'TK'),
  ('dapur-nieta',         '/images/tenants/dapur-nieta.jpg',         '#7c2d12', 'DN'),
  ('rasela-catering',     '/images/tenants/rasela-catering.jpg',     '#0f766e', 'RC'),
  ('jjs',                 '/images/tenants/jjs.jpg',                 '#f59e0b', 'JJS'),
  ('good-waffle',         '/images/tenants/good-waffle.jpg',         '#d97706', 'GW'),
  ('fresh-fruit',         '/images/tenants/fresh-fruit.jpg',         '#16a34a', 'FF'),
  ('koffielogik',         '/images/tenants/koffielogik.jpg',         '#44403c', 'KL'),
  ('tomoro-coffee',       '/images/tenants/tomoro-coffee.jpg',       '#57534e', 'TC'),
  ('es-teh-poci',         '/images/tenants/es-teh-poci.jpg',         '#9a3412', 'TP'),
  ('es-coklat-impian',    '/images/tenants/es-coklat-impian.jpg',    '#78350f', 'CI'),
  ('m-kubik',             '/images/tenants/lainnya.jpg',             '#4f46e5', 'MK'),
  ('j-and-d',             '/images/tenants/lainnya.jpg',             '#0369a1', 'J&D'),
  ('foodpedia',           '/images/tenants/lainnya.jpg',             '#7e22ce', 'FP')
) as v(id, photo_url, brand_color, logo_text)
where t.id = v.id;
