create sequence public.case_studies_order_seq;

create table public.case_studies (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  client_name text not null default '' check (char_length(client_name) <= 200),
  industry text not null default '' check (char_length(industry) <= 100),
  category text not null default '' check (char_length(category) <= 100),
  short_description text not null default '' check (char_length(short_description) <= 500),
  overview text not null default '',
  challenge text not null default '',
  objectives text not null default '',
  strategy text not null default '',
  execution text not null default '',
  services text[] not null default '{}' check (cardinality(services) <= 20),
  results text not null default '',
  metrics jsonb not null default '[]'::jsonb,
  testimonial text not null default '',
  testimonial_attribution text not null default '',
  cover_image text not null default '',
  featured_image text not null default '',
  gallery text[] not null default '{}',
  duration text not null default '',
  completion_date date,
  status text not null default 'draft' check (status in ('draft','published')),
  is_featured boolean not null default false,
  display_order bigint not null default nextval('public.case_studies_order_seq'),
  seo_title text not null default '' check (char_length(seo_title) <= 200),
  seo_description text not null default '' check (char_length(seo_description) <= 320),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create unique index case_studies_public_slug on public.case_studies(slug) where status = 'published';
create unique index case_studies_featured_unique on public.case_studies(is_featured) where is_featured = true;
create index case_studies_public_list on public.case_studies(status, display_order, is_featured);
create trigger case_studies_updated before update on public.case_studies
  for each row execute function public.set_updated_at();

alter table public.case_studies enable row level security;
create policy case_studies_published on public.case_studies
  for select to anon, authenticated using(status = 'published');
create policy case_studies_admin on public.case_studies
  for all to authenticated using(public.is_admin()) with check(public.is_admin());

grant select on public.case_studies to anon;
grant select, insert, update, delete on public.case_studies to authenticated;
grant usage on sequence public.case_studies_order_seq to authenticated;
grant all on public.case_studies to service_role;
grant all on sequence public.case_studies_order_seq to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('case-studies','case-studies',false,20971520,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy case_studies_object_published on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'case-studies'
    and exists (
      select 1 from public.case_studies c
      where c.status = 'published'
      and (name = c.cover_image or name = c.featured_image or name = any(c.gallery))
    )
  );
create policy case_studies_object_admin on storage.objects
  for all to authenticated using(bucket_id = 'case-studies' and public.is_admin())
  with check(bucket_id = 'case-studies' and public.is_admin());

create or replace function public.swap_case_study(p_id uuid,p_other uuid,p_order bigint,p_other_order bigint)
returns void language plpgsql security definer set search_path = public as $$
declare a bigint; b bigint;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
  lock table public.case_studies in share row exclusive mode;
  select display_order into a from public.case_studies where id=p_id;
  select display_order into b from public.case_studies where id=p_other;
  if a is null or b is null or a<>p_order or b<>p_other_order or p_id=p_other
  then raise exception 'case_study_order_changed'; end if;
  update public.case_studies set display_order=case id when p_id then b else a end where id in(p_id,p_other);
end $$;
revoke all on function public.swap_case_study(uuid,uuid,bigint,bigint) from public,anon;
grant execute on function public.swap_case_study(uuid,uuid,bigint,bigint) to authenticated;

create function public.case_study_categories()
returns setof text language sql stable security invoker set search_path=public as $$
  select distinct btrim(category) from public.case_studies
  where status='published' and btrim(category) <> ''
  order by btrim(category);
$$;
revoke all on function public.case_study_categories() from public;
grant execute on function public.case_study_categories() to anon,authenticated;

alter publication supabase_realtime add table public.case_studies;

-- Clearly labeled demonstration records. Replace or delete these through the admin.
insert into public.case_studies
(title,slug,client_name,industry,category,short_description,overview,challenge,objectives,strategy,execution,services,results,metrics,status,is_featured,display_order,completion_date)
values
('Restaurant Brand Growth','restaurant-brand-growth','Demo Restaurant','Food & Beverage','Social Media',
'Illustrative demonstration of a consistent restaurant content system.',
'A demonstration project showing how a restaurant can present a clearer story across social channels.',
'Inconsistent posting and a fragmented visual presentation made the brand difficult to recognize.',
'Create a repeatable content rhythm and a cohesive presentation across key social channels.',
'Define a practical content framework, campaign themes, and a clear editorial calendar.',
'Produce campaign-ready templates and an implementation guide for ongoing publishing.',
array['Content Production','Social Media Marketing'],
'The project outline demonstrates a more consistent, scalable content workflow.',
'[{"label":"Demonstration content","value":"Sample only"},{"label":"Channel consistency","value":"Illustrative"}]'::jsonb,'published',true,10,'2026-01-15'),
('Professional Website Transformation','professional-website-transformation','Demo Advisory Firm','Professional Services','Web Design',
'Illustrative redesign of a modern professional-services website.',
'A demonstration engagement focused on clearer positioning, stronger trust signals, and simpler navigation.',
'Visitors struggled to understand the firm''s offering and next steps.',
'Clarify the story, improve navigation, and create a credible conversion journey.',
'Map the user journey and organize services around client intent.',
'Create reusable page patterns, responsive layouts, and conversion-focused calls to action.',
array['Web Design','Development'],
'The concept demonstrates an accessible, structured digital experience.',
'[{"label":"Demonstration content","value":"Sample only"},{"label":"Core flow","value":"Illustrative"}]'::jsonb,'published',false,20,'2026-02-20'),
('AI-Powered Business Automation','ai-business-automation','Demo Technology Company','Technology','AI Automation',
'Illustrative workflow automation for repetitive business operations.',
'A demonstration of how repeatable tasks can be coordinated through a practical automation system.',
'Manual handoffs created delays and made process ownership unclear.',
'Automate routine steps while preserving human review where appropriate.',
'Identify high-value workflows and map the steps, data, and approval points.',
'Prototype integrations and build a monitored automation workflow.',
array['AI Automation','Workflow Development'],
'The project concept demonstrates a more dependable and visible operating workflow.',
'[{"label":"Demonstration content","value":"Sample only"},{"label":"Workflow coverage","value":"Illustrative"}]'::jsonb,'published',false,30,'2026-03-18'),
('Healthcare Digital Presence','healthcare-digital-presence','Demo Healthcare Practice','Healthcare','Branding',
'Illustrative unified digital presence for a healthcare practice.',
'A demonstration project combining a confident visual language with clear educational content.',
'The practice needed a more consistent and reassuring experience across digital touchpoints.',
'Improve clarity and create a cohesive, professional brand system.',
'Develop a restrained identity and a structured information hierarchy.',
'Apply the system to core marketing assets and patient-facing content.',
array['Branding','Content Production','Digital Marketing'],
'The concept demonstrates a consistent and accessible communication system.',
'[{"label":"Demonstration content","value":"Sample only"},{"label":"Touchpoint system","value":"Illustrative"}]'::jsonb,'published',false,40,'2026-04-10'),
('E-commerce Growth Experience','ecommerce-growth-experience','Demo Retail Brand','Retail','Development',
'Illustrative e-commerce experience with a clearer customer journey.',
'A demonstration engagement for making product discovery and purchase more intuitive.',
'Customers encountered a fragmented collection experience and unclear purchase prompts.',
'Simplify discovery and create clearer paths to purchase.',
'Rework category navigation and emphasize useful product information.',
'Build responsive merchandising patterns and streamlined transaction prompts.',
array['Web Development','Digital Marketing'],
'The concept demonstrates a cleaner product-discovery and shopping experience.',
'[{"label":"Demonstration content","value":"Sample only"},{"label":"Journey clarity","value":"Illustrative"}]'::jsonb,'published',false,50,'2026-05-22');
