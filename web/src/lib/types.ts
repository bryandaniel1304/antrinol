export type Tenant = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  emoji: string;
  location: string;
  booth: string | null;
  prep_minutes: number;
  is_open: boolean;
  menu_verified: boolean;
  sort: number;
  photo_url: string | null;
  brand_color: string;
  logo_text: string | null;
};

export type TenantBrand = Pick<Tenant, "name" | "brand_color" | "logo_text">;

export type MenuItem = {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  is_available: boolean;
  sort: number;
};

export type Role = "student" | "tenant" | "admin";

export type Profile = {
  id: string;
  full_name: string;
  nim: string | null;
  role: Role;
  tenant_id: string | null;
};

export type CheckoutItem = {
  menu_item_id: string;
  tenant_id: string;
  tenant_name: string;
  name: string;
  price: number;
  qty: number;
  note: string | null;
};

export type CheckoutStatus = "pending" | "paid" | "expired" | "failed";

export type Checkout = {
  id: string;
  user_id: string;
  items: CheckoutItem[];
  subtotal: number;
  service_fee: number;
  total: number;
  pickup_at: string | null;
  status: CheckoutStatus;
  provider: "midtrans" | "simulator";
  provider_ref: string | null;
  payment_url: string | null;
  paid_at: string | null;
  expires_at: string;
  created_at: string;
};

export type OrderStatus = "baru" | "diproses" | "siap" | "selesai";

export type OrderItem = {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  name: string;
  price: number;
  qty: number;
  note: string | null;
};

export type Order = {
  id: string;
  checkout_id: string;
  user_id: string;
  tenant_id: string;
  queue_no: number;
  pickup_code: string;
  pickup_at: string | null;
  subtotal: number;
  status: OrderStatus;
  customer_name: string;
  created_at: string;
  ready_at: string | null;
  completed_at: string | null;
  order_items?: OrderItem[];
  tenants?: Pick<Tenant, "name" | "location" | "booth" | "brand_color" | "logo_text" | "photo_url">;
};

export type CartItem = {
  menuItemId: string;
  tenantId: string;
  tenantName: string;
  name: string;
  price: number;
  qty: number;
  note: string;
};
