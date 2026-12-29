-- Supabase memberi EXECUTE ke anon secara langsung (bukan lewat PUBLIC),
-- jadi fungsi khusus pengguna login dicabut eksplisit dari anon.
-- Yang sengaja tetap terbuka untuk anon:
--   register_student                  -> pendaftaran mahasiswa
--   set_checkout_payment / confirm_checkout_payment / close_checkout
--                                     -> dipanggil server, dijaga PAYMENT_CONFIRM_SECRET
revoke execute on function public.create_checkout(jsonb, timestamptz, text) from anon;
revoke execute on function public.update_order_status(uuid, text) from anon;
revoke execute on function public.complete_order(uuid, text) from anon;
revoke execute on function public.my_tenant_id() from anon;
revoke execute on function public.is_admin() from anon;
