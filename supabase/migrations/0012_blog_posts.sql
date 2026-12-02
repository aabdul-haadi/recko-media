create sequence public.blog_posts_order_seq;

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  author text not null default '' check (char_length(author) <= 120),
  excerpt text not null default '' check (char_length(excerpt) <= 500),
  body_html text not null default '',
  cover_image text not null default '',
  category text not null default '' check (char_length(category) <= 100),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  status text not null default 'draft' check (status in ('draft','published')),
  is_featured boolean not null default false,
  display_order bigint not null default nextval('public.blog_posts_order_seq'),
  seo_title text not null default '' check (char_length(seo_title) <= 200),
  seo_description text not null default '' check (char_length(seo_description) <= 320),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);

create unique index blog_posts_public_slug on public.blog_posts(slug) where status = 'published';
create unique index blog_posts_featured_unique on public.blog_posts(is_featured) where is_featured = true;
create index blog_posts_public_list on public.blog_posts(status, display_order, is_featured);
create trigger blog_posts_updated before update on public.blog_posts
  for each row execute function public.set_updated_at();

alter table public.blog_posts enable row level security;
create policy blog_posts_published on public.blog_posts
  for select to anon, authenticated using(status = 'published');
create policy blog_posts_admin on public.blog_posts
  for all to authenticated using(public.is_admin()) with check(public.is_admin());

grant select on public.blog_posts to anon;
grant select, insert, update, delete on public.blog_posts to authenticated;
grant usage on sequence public.blog_posts_order_seq to authenticated;
grant all on public.blog_posts to service_role;
grant all on sequence public.blog_posts_order_seq to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('blog','blog',false,20971520,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy blog_posts_object_published on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'blog'
    and exists (
      select 1 from public.blog_posts b
      where b.status = 'published'
      and name = b.cover_image
    )
  );
create policy blog_posts_object_admin on storage.objects
  for all to authenticated using(bucket_id = 'blog' and public.is_admin())
  with check(bucket_id = 'blog' and public.is_admin());

create or replace function public.swap_blog_post(p_id uuid,p_other uuid,p_order bigint,p_other_order bigint)
returns void language plpgsql security definer set search_path = public as $$
declare a bigint; b bigint;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode='42501'; end if;
  lock table public.blog_posts in share row exclusive mode;
  select display_order into a from public.blog_posts where id=p_id;
  select display_order into b from public.blog_posts where id=p_other;
  if a is null or b is null or a<>p_order or b<>p_other_order or p_id=p_other
  then raise exception 'blog_post_order_changed'; end if;
  update public.blog_posts set display_order=case id when p_id then b else a end where id in(p_id,p_other);
end $$;
revoke all on function public.swap_blog_post(uuid,uuid,bigint,bigint) from public,anon;
grant execute on function public.swap_blog_post(uuid,uuid,bigint,bigint) to authenticated;

create function public.blog_post_categories()
returns setof text language sql stable security invoker set search_path=public as $$
  select distinct btrim(category) from public.blog_posts
  where status='published' and btrim(category) <> ''
  order by btrim(category);
$$;
revoke all on function public.blog_post_categories() from public;
grant execute on function public.blog_post_categories() to anon,authenticated;

alter publication supabase_realtime add table public.blog_posts;

-- Clearly labeled demonstration records. Replace or delete these through the admin.
insert into public.blog_posts
(title,slug,author,excerpt,body_html,category,tags,status,is_featured,display_order,published_at)
values
('5 Signs Your Small Business Is Ready for Paid Ads','5-signs-small-business-ready-paid-ads','ReckoMEDIA Team',
'A demonstration post outlining practical signals that usually mean a paid-ads budget will be well spent.',
'<p>A demonstration article. Replace this through the admin editor.</p><p>Common signals include a validated offer, a working landing page, and a way to track leads to sales.</p>',
'Paid Advertising',array['Google Ads','Meta Ads','Strategy'],'published',true,10,now()),
('Why Tracking Matters More Than Your Ad Creative','why-tracking-matters-more-than-ad-creative','ReckoMEDIA Team',
'A demonstration post on why clean conversion tracking usually outperforms creative tweaks alone.',
'<p>A demonstration article. Replace this through the admin editor.</p><p>Without reliable tracking, it is difficult to know which creative, audience or offer is actually driving results.</p>',
'Analytics',array['Tracking','GA4','Reporting'],'published',false,20,now());
