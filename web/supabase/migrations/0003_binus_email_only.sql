-- Pendaftaran mahasiswa hanya untuk email @binus.ac.id.
-- Pembuatan akun dipindah ke private.create_auth_user supaya seed tetap bisa membuat
-- akun demo @kantin.test, sementara pendaftaran publik lewat register_student dibatasi.
-- Catatan: kepemilikan email belum diverifikasi (belum ada email konfirmasi / SSO).

create or replace function private.create_auth_user(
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
revoke all on function private.create_auth_user(text, text, text, text) from public, anon, authenticated;

create or replace function public.register_student(
  p_email text, p_password text, p_full_name text, p_nim text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(trim(p_email)) !~ '^[^@\s]+@binus\.ac\.id$' then
    raise exception 'Pendaftaran khusus email BINUS (@binus.ac.id)';
  end if;
  return private.create_auth_user(p_email, p_password, p_full_name, p_nim);
end;
$$;
