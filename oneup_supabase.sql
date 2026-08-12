-- ONE UP: Supabase database + security setup
-- Run this entire script in Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('T-Shirt','Shirt','Pant','Shoes','Other')),
  price numeric(12,2) not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  description text default '',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  price numeric(12,2) not null default 0,
  quantity integer not null default 1 check (quantity > 0),
  total numeric(12,2) not null default 0,
  customer_name text not null,
  customer_phone text not null,
  customer_address text not null,
  note text default '',
  status text not null default 'pending' check (status in ('pending','confirmed','processing','delivered','cancelled')),
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.orders enable row level security;

-- Public customers can see active products.
drop policy if exists "public can view active products" on public.products;
create policy "public can view active products"
on public.products for select
to anon, authenticated
using (is_active = true);

-- Logged-in admin can manage all products.
drop policy if exists "admins can view all products" on public.products;
create policy "admins can view all products"
on public.products for select
to authenticated
using (true);

drop policy if exists "admins can insert products" on public.products;
create policy "admins can insert products"
on public.products for insert
to authenticated
with check (true);

drop policy if exists "admins can update products" on public.products;
create policy "admins can update products"
on public.products for update
to authenticated
using (true)
with check (true);

drop policy if exists "admins can delete products" on public.products;
create policy "admins can delete products"
on public.products for delete
to authenticated
using (true);

-- Customers can create orders without logging in.
drop policy if exists "public can create orders" on public.orders;
create policy "public can create orders"
on public.orders for insert
to anon, authenticated
with check (
  char_length(customer_name) between 2 and 120
  and char_length(customer_phone) between 8 and 30
  and char_length(customer_address) between 5 and 500
  and quantity between 1 and 100
);

-- Customers must NOT be able to read all orders.
-- Only authenticated admin users can read/update/delete orders.
drop policy if exists "admins can view orders" on public.orders;
create policy "admins can view orders"
on public.orders for select
to authenticated
using (true);

drop policy if exists "admins can update orders" on public.orders;
create policy "admins can update orders"
on public.orders for update
to authenticated
using (true)
with check (true);

drop policy if exists "admins can delete orders" on public.orders;
create policy "admins can delete orders"
on public.orders for delete
to authenticated
using (true);

-- Storage bucket for product images.
insert into storage.buckets (id, name, public)
values ('product-images','product-images',true)
on conflict (id) do update set public = true;

-- Anyone can view product images.
drop policy if exists "public can view product images" on storage.objects;
create policy "public can view product images"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'product-images');

-- Logged-in admin can upload/update/delete images.
drop policy if exists "admins can upload product images" on storage.objects;
create policy "admins can upload product images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images');

drop policy if exists "admins can update product images" on storage.objects;
create policy "admins can update product images"
on storage.objects for update
to authenticated
using (bucket_id = 'product-images')
with check (bucket_id = 'product-images');

drop policy if exists "admins can delete product images" on storage.objects;
create policy "admins can delete product images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images');

-- Optional starter products. Delete these INSERT statements if you want a blank store.
insert into public.products (name,category,price,stock,description)
select * from (values
  ('Premium T-Shirt','T-Shirt',499,20,'Add your real product photo, sizes and colors from the admin panel.'),
  ('Classic Shirt','Shirt',799,15,'Add your real product details from the admin panel.'),
  ('Premium Pant','Pant',999,10,'Add size and color details from the admin panel.'),
  ('Fashion Shoes','Shoes',1299,8,'Replace this demo product with your real product.')
) as v(name,category,price,stock,description)
where not exists (select 1 from public.products);
