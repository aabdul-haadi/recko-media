-- Singleton settings row (id pinned to 'default' via the check constraint, so the table can
-- never hold more than one row). Simpler than content_drafts/content_published on purpose: no
-- draft/publish distinction is needed for business settings.
create table public.business_profile (
  id text primary key default 'default' check (id = 'default'),

  business_name text not null default '' check (char_length(business_name) <= 200),
  business_address text not null default '' check (char_length(business_address) <= 500),
  business_email text not null default '' check (char_length(business_email) <= 200),
  business_phone text not null default '' check (char_length(business_phone) <= 50),
  business_logo text not null default '',

  terms_and_conditions text not null default '' check (char_length(terms_and_conditions) <= 10000),

  invoice_prefix text not null default '' check (char_length(invoice_prefix) <= 20),
  invoice_next_number integer not null default 1 check (invoice_next_number >= 1),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger business_profile_updated before update on public.business_profile
  for each row execute function public.set_updated_at();

alter table public.business_profile enable row level security;
-- Same privacy model as invoices: fully private, no anon policy at all.
create policy business_profile_admin on public.business_profile
  for all to authenticated using(public.is_admin()) with check(public.is_admin());

grant select, insert, update, delete on public.business_profile to authenticated;
grant all on public.business_profile to service_role;

-- Seed the single row up front so the app never has to special-case "no profile yet".
insert into public.business_profile (id) values ('default') on conflict (id) do nothing;

alter publication supabase_realtime add table public.business_profile;

-- Atomically reads the current prefix + counter and increments the counter in the same
-- statement. The UPDATE ... RETURNING takes a row lock on the single business_profile row for
-- the rest of the transaction, so two concurrent calls serialize instead of racing — the same
-- mechanism a sequence's nextval() relies on, so two admins can never be handed the same number.
--
-- A number is consumed the instant this is called (i.e. the moment "New invoice" opens), not
-- when the invoice is saved. An abandoned draft leaves a gap in the sequence — expected, and the
-- same trade-off a real sequence has on a rolled-back transaction.
create or replace function public.next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_number integer;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.business_profile
  set invoice_next_number = invoice_next_number + 1
  where id = 'default'
  returning invoice_prefix, invoice_next_number - 1 into v_prefix, v_number;

  if v_number is null then
    raise exception 'business_profile_missing' using errcode = 'P0002';
  end if;

  return v_prefix || v_number::text;
end;
$$;

revoke all on function public.next_invoice_number() from public, anon;
grant execute on function public.next_invoice_number() to authenticated;

-- Client logo, parallel to the existing business_logo. Lives in the same `invoices` storage
-- bucket — invoices_object_admin already covers every object path in that bucket for admins,
-- so no new bucket or storage policy is needed.
alter table public.invoices add column client_logo text not null default '';
