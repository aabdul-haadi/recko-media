create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null check (char_length(btrim(invoice_number)) between 1 and 60),
  status text not null default 'draft' check (status in ('draft','sent','paid','overdue')),
  currency text not null default 'USD' check (char_length(currency) = 3),

  issue_date date not null default current_date,
  due_date date not null,
  payment_terms text not null default '' check (char_length(payment_terms) <= 200),

  business_name text not null default '' check (char_length(business_name) <= 200),
  business_address text not null default '' check (char_length(business_address) <= 500),
  business_email text not null default '' check (char_length(business_email) <= 200),
  business_phone text not null default '' check (char_length(business_phone) <= 50),
  business_logo text not null default '',

  client_name text not null check (char_length(btrim(client_name)) between 1 and 200),
  client_address text not null default '' check (char_length(client_address) <= 500),
  client_email text not null default '' check (char_length(client_email) <= 200),
  client_phone text not null default '' check (char_length(client_phone) <= 50),

  line_items jsonb not null default '[]'::jsonb,
  discount_type text not null default 'percent' check (discount_type in ('percent','fixed')),
  discount_value numeric(12,2) not null default 0 check (discount_value >= 0),
  tax_type text not null default 'percent' check (tax_type in ('percent','fixed')),
  tax_value numeric(12,2) not null default 0 check (tax_value >= 0),

  subtotal numeric(12,2) not null default 0,
  discount_amount numeric(12,2) not null default 0,
  tax_amount numeric(12,2) not null default 0,
  grand_total numeric(12,2) not null default 0,

  payment_instructions text not null default '' check (char_length(payment_instructions) <= 2000),
  notes text not null default '' check (char_length(notes) <= 2000),
  footer_text text not null default '' check (char_length(footer_text) <= 500),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invoices_list on public.invoices(issue_date desc, created_at desc);
create unique index invoices_number_unique on public.invoices(invoice_number);

create trigger invoices_updated before update on public.invoices
  for each row execute function public.set_updated_at();

alter table public.invoices enable row level security;
-- Fully private: invoices carry client/business/pricing data and are never shown to anonymous
-- visitors, unlike case_studies/blog_posts. No anon policy at all — default-deny for anon.
create policy invoices_admin on public.invoices
  for all to authenticated using(public.is_admin()) with check(public.is_admin());

grant select, insert, update, delete on public.invoices to authenticated;
grant all on public.invoices to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('invoices','invoices',false,5242880,array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do nothing;

-- Admin-only bucket: no public-read object policy (mirrors the table's privacy).
create policy invoices_object_admin on storage.objects
  for all to authenticated using(bucket_id = 'invoices' and public.is_admin())
  with check(bucket_id = 'invoices' and public.is_admin());

alter publication supabase_realtime add table public.invoices;
