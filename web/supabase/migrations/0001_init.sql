-- Skema awal sistem pre-order kantin BINUS @Alam Sutera.
-- Prinsip utama: pesanan (orders) TIDAK PERNAH dibuat sebelum pembayaran lunas.
-- Mahasiswa hanya membuat "checkout" (sesi pembayaran). Pesanan untuk tiap tenant
-- baru dibuat oleh confirm_checkout_payment() setelah gateway pembayaran mengonfirmasi.

create extension if not exists pgcrypto with schema extensions;

-- Rahasia server (tidak diekspos lewat API) -----------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.app_secrets (
  key text primary key,
  value text not null
);
insert into private.app_secrets (key, value)
values ('payment_confirm', encode(extensions.gen_random_bytes(24), 'hex'));

create or replace function private.assert_secret(p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_secret is null or not exists (
    select 1 from private.app_secrets where key = 'payment_confirm' and value = p_secret
  ) then
    raise exception 'Tidak diizinkan';
  end if;
end;
$$;
revoke all on function private.assert_secret(text) from public, anon, authenticated;

-- Tabel ------------------------------------------------------------------------
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  service_fee int not null default 1000 check (service_fee >= 0),
  checkout_ttl_minutes int not null default 15 check (checkout_ttl_minutes between 5 and 60)
);
insert into public.app_settings default values;

create table public.tenants (
  id text primary key,
  name text not null,
  category text not null,
  description text,
  emoji text not null default '🍽️',
  location text not null default 'Kantin Lantai 7',
  booth text,
  prep_minutes int not null default 10 check (prep_minutes between 1 and 120),
  is_open boolean not null default true,
  menu_verified boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null references public.tenants(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  description text,
  price int not null check (price between 0 and 1000000),
  category text,
  is_available boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index menu_items_tenant_idx on public.menu_items(tenant_id);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  nim text,
  role text not null default 'student' check (role in ('student', 'tenant', 'admin')),
  tenant_id text references public.tenants(id),
  created_at timestamptz not null default now()
);
create index profiles_tenant_idx on public.profiles(tenant_id);

create table public.checkouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null,
  subtotal int not null,
  service_fee int not null,
  total int not null,
  pickup_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'paid', 'expired', 'failed')),
  provider text not null check (provider in ('midtrans', 'simulator')),
  provider_ref text,
  payment_url text,
  paid_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index checkouts_user_idx on public.checkouts(user_id, created_at desc);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  checkout_id uuid not null references public.checkouts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  tenant_id text not null references public.tenants(id),
  queue_no int not null,
  pickup_code text not null,
  pickup_at timestamptz,
  subtotal int not null,
  status text not null default 'baru' check (status in ('baru', 'diproses', 'siap', 'selesai')),
  customer_name text not null,
  created_at timestamptz not null default now(),
  ready_at timestamptz,
  completed_at timestamptz,
  unique (checkout_id, tenant_id)
);
create index orders_tenant_idx on public.orders(tenant_id, created_at desc);
create index orders_user_idx on public.orders(user_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  name text not null,
  price int not null,
  qty int not null check (qty > 0),
  note text
);
create index order_items_order_idx on public.order_items(order_id);
create index order_items_menu_idx on public.order_items(menu_item_id);

-- Helper peran -----------------------------------------------------------------
create or replace function public.my_tenant_id()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select tenant_id from public.profiles where id = auth.uid() and role = 'tenant'
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;

-- Profil otomatis saat akun dibuat ----------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, nim)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data->>'nim'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- RLS ----------------------------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.tenants enable row level security;
alter table public.menu_items enable row level security;
alter table public.profiles enable row level security;
alter table public.checkouts enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "settings dibaca semua" on public.app_settings for select using (true);

create policy "tenant dibaca semua" on public.tenants for select using (true);
create policy "tenant ubah miliknya" on public.tenants for update to authenticated
  using (id = (select public.my_tenant_id())) with check (id = (select public.my_tenant_id()));
revoke update on public.tenants from anon, authenticated;
grant update (is_open, booth, prep_minutes, description) on public.tenants to authenticated;

create policy "menu dibaca semua" on public.menu_items for select using (true);
create policy "tenant tambah menu" on public.menu_items for insert to authenticated
  with check (tenant_id = (select public.my_tenant_id()));
create policy "tenant ubah menu" on public.menu_items for update to authenticated
  using (tenant_id = (select public.my_tenant_id())) with check (tenant_id = (select public.my_tenant_id()));
create policy "tenant hapus menu" on public.menu_items for delete to authenticated
  using (tenant_id = (select public.my_tenant_id()));

create policy "profil sendiri" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "ubah profil sendiri" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from anon, authenticated;
grant update (full_name, nim) on public.profiles to authenticated;

create policy "checkout sendiri" on public.checkouts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "pesanan terkait" on public.orders for select to authenticated
  using (
    user_id = (select auth.uid())
    or tenant_id = (select public.my_tenant_id())
    or (select public.is_admin())
  );

create policy "item pesanan terkait" on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id
      and (
        o.user_id = (select auth.uid())
        or o.tenant_id = (select public.my_tenant_id())
        or (select public.is_admin())
      )
  ));

-- Pendaftaran mahasiswa (prototipe; produksi sebaiknya pakai SSO BINUS) ------------
create or replace function public.register_student(
  p_email text, p_password text, p_full_name text, p_nim text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Format email tidak valid';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'Password minimal 8 karakter';
  end if;
  if coalesce(trim(p_full_name), '') = '' then
    raise exception 'Nama wajib diisi';
  end if;
  if exists (select 1 from auth.users where email = v_email) then
    raise exception 'Email sudah terdaftar, silakan masuk';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', trim(p_full_name), 'nim', nullif(trim(p_nim), '')),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );

  return v_id;
end;
$$;

-- Checkout: harga selalu diambil dari database, bukan dari browser ----------------
create or replace function public.create_checkout(
  p_items jsonb, p_pickup_at timestamptz, p_provider text
)
returns public.checkouts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_items jsonb := '[]'::jsonb;
  v_subtotal int := 0;
  v_fee int;
  v_ttl int;
  r record;
  v_row public.checkouts;
begin
  if v_uid is null then
    raise exception 'Silakan masuk terlebih dahulu';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang masih kosong';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Terlalu banyak item dalam satu pesanan';
  end if;
  if p_pickup_at is not null and (p_pickup_at < now() or p_pickup_at > now() + interval '12 hours') then
    raise exception 'Waktu ambil tidak valid';
  end if;

  for r in
    select m.id, m.name, m.price, m.tenant_id, m.is_available,
           t.is_open, t.name as tenant_name,
           (x->>'qty')::int as qty,
           nullif(left(trim(x->>'note'), 140), '') as note
    from jsonb_array_elements(p_items) x
    left join public.menu_items m on m.id = (x->>'menu_item_id')::uuid
    left join public.tenants t on t.id = m.tenant_id
  loop
    if r.id is null then
      raise exception 'Ada menu yang sudah tidak tersedia, perbarui keranjang';
    end if;
    if not r.is_available then
      raise exception '% sedang habis', r.name;
    end if;
    if not r.is_open then
      raise exception '% sedang tutup', r.tenant_name;
    end if;
    if r.qty is null or r.qty < 1 or r.qty > 20 then
      raise exception 'Jumlah % tidak valid', r.name;
    end if;
    v_subtotal := v_subtotal + r.price * r.qty;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'menu_item_id', r.id, 'tenant_id', r.tenant_id, 'tenant_name', r.tenant_name,
      'name', r.name, 'price', r.price, 'qty', r.qty, 'note', r.note
    ));
  end loop;

  select service_fee, checkout_ttl_minutes into v_fee, v_ttl
  from public.app_settings where id = 1;

  insert into public.checkouts (user_id, items, subtotal, service_fee, total, pickup_at, provider, expires_at)
  values (v_uid, v_items, v_subtotal, v_fee, v_subtotal + v_fee, p_pickup_at, p_provider,
          now() + make_interval(mins => v_ttl))
  returning * into v_row;

  return v_row;
end;
$$;

-- Dipanggil server setelah gateway membuat transaksi (simpan link pembayaran)
create or replace function public.set_checkout_payment(
  p_checkout_id uuid, p_secret text, p_provider_ref text, p_payment_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_secret(p_secret);
  update public.checkouts
  set provider_ref = p_provider_ref, payment_url = p_payment_url
  where id = p_checkout_id and status = 'pending';
end;
$$;

-- Satu-satunya jalan pesanan tercipta: pembayaran terkonfirmasi ---------------------
create or replace function public.confirm_checkout_payment(
  p_checkout_id uuid, p_secret text, p_gross_amount int, p_provider_ref text
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_co public.checkouts;
  v_tenant text;
  v_order_id uuid;
  v_no int;
  v_name text;
  v_count int := 0;
  v_day_start timestamptz := date_trunc('day', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
begin
  perform private.assert_secret(p_secret);

  select * into v_co from public.checkouts where id = p_checkout_id for update;
  if not found then
    raise exception 'Checkout tidak ditemukan';
  end if;
  if v_co.status = 'paid' then
    return 0; -- idempoten: notifikasi ganda dari gateway tidak membuat pesanan ganda
  end if;
  if p_gross_amount <> v_co.total then
    raise exception 'Nominal pembayaran tidak sesuai';
  end if;

  update public.checkouts
  set status = 'paid', paid_at = now(), provider_ref = coalesce(p_provider_ref, provider_ref)
  where id = v_co.id;

  select full_name into v_name from public.profiles where id = v_co.user_id;

  for v_tenant in
    select distinct x->>'tenant_id' from jsonb_array_elements(v_co.items) x
  loop
    perform pg_advisory_xact_lock(hashtext('queue:' || v_tenant));
    select coalesce(max(queue_no), 0) + 1 into v_no
    from public.orders where tenant_id = v_tenant and created_at >= v_day_start;

    insert into public.orders (checkout_id, user_id, tenant_id, queue_no, pickup_code, pickup_at, subtotal, customer_name)
    values (
      v_co.id, v_co.user_id, v_tenant, v_no,
      lpad(floor(random() * 10000)::int::text, 4, '0'),
      v_co.pickup_at,
      (select sum((x->>'price')::int * (x->>'qty')::int)
       from jsonb_array_elements(v_co.items) x where x->>'tenant_id' = v_tenant),
      coalesce(v_name, 'Mahasiswa')
    )
    returning id into v_order_id;

    insert into public.order_items (order_id, menu_item_id, name, price, qty, note)
    select v_order_id, (x->>'menu_item_id')::uuid, x->>'name', (x->>'price')::int, (x->>'qty')::int, x->>'note'
    from jsonb_array_elements(v_co.items) x
    where x->>'tenant_id' = v_tenant;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- Gateway melaporkan pembayaran gagal / kedaluwarsa
create or replace function public.close_checkout(
  p_checkout_id uuid, p_secret text, p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_secret(p_secret);
  if p_status not in ('expired', 'failed') then
    raise exception 'Status tidak valid';
  end if;
  update public.checkouts set status = p_status
  where id = p_checkout_id and status = 'pending';
end;
$$;

-- Alur kerja tenant -----------------------------------------------------------------
create or replace function public.update_order_status(p_order_id uuid, p_status text)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.orders;
begin
  select * into v from public.orders where id = p_order_id for update;
  if not found or v.tenant_id is distinct from public.my_tenant_id() then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if not (
    (v.status = 'baru' and p_status in ('diproses', 'siap'))
    or (v.status = 'diproses' and p_status = 'siap')
  ) then
    raise exception 'Perubahan status tidak valid';
  end if;
  update public.orders
  set status = p_status,
      ready_at = case when p_status = 'siap' then now() else ready_at end
  where id = p_order_id
  returning * into v;
  return v;
end;
$$;

-- Serah terima: tenant wajib mencocokkan kode ambil dari HP mahasiswa
create or replace function public.complete_order(p_order_id uuid, p_code text)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.orders;
begin
  select * into v from public.orders where id = p_order_id for update;
  if not found or v.tenant_id is distinct from public.my_tenant_id() then
    raise exception 'Pesanan tidak ditemukan';
  end if;
  if v.status <> 'siap' then
    raise exception 'Pesanan belum siap diambil';
  end if;
  if v.pickup_code <> trim(p_code) then
    raise exception 'Kode ambil salah';
  end if;
  update public.orders set status = 'selesai', completed_at = now()
  where id = p_order_id
  returning * into v;
  return v;
end;
$$;

-- Hak eksekusi fungsi ---------------------------------------------------------------
revoke all on function public.register_student(text, text, text, text) from public;
revoke all on function public.create_checkout(jsonb, timestamptz, text) from public;
revoke all on function public.set_checkout_payment(uuid, text, text, text) from public;
revoke all on function public.confirm_checkout_payment(uuid, text, int, text) from public;
revoke all on function public.close_checkout(uuid, text, text) from public;
revoke all on function public.update_order_status(uuid, text) from public;
revoke all on function public.complete_order(uuid, text) from public;
revoke all on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.register_student(text, text, text, text) to anon, authenticated;
grant execute on function public.create_checkout(jsonb, timestamptz, text) to authenticated;
grant execute on function public.set_checkout_payment(uuid, text, text, text) to anon, authenticated;
grant execute on function public.confirm_checkout_payment(uuid, text, int, text) to anon, authenticated;
grant execute on function public.close_checkout(uuid, text, text) to anon, authenticated;
grant execute on function public.update_order_status(uuid, text) to authenticated;
grant execute on function public.complete_order(uuid, text) to authenticated;

-- Realtime: status pesanan langsung muncul di HP mahasiswa & layar dapur tenant
alter publication supabase_realtime add table public.orders, public.checkouts;
