-- Identitas visual tenant: foto makanan andalan, warna logo, dan teks logo.
-- Foto di public/images/tenants adalah ilustrasi buatan AI (Figma, Okt 2026), bukan foto asli tenant.
-- Logo adalah monogram sementara sampai tenant memberikan logo resminya.

alter table public.tenants
  add column photo_url text,
  add column brand_color text not null default '#ea580c' check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  add column logo_text text check (length(logo_text) between 1 and 4);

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
