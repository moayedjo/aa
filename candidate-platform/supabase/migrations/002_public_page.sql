-- صفحة المرشح العامة وإطار المؤيدين. الزائر لا يقرأ جدول الحملات أبداً، بل دالة ترجع حقول الصفحة فقط.
alter table public.campaigns
  add slug text unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  add page_on boolean not null default false,
  add contact text not null default '' check (contact ~ '^\+?[0-9]{0,15}$'),
  add page_topics text[] not null default '{}' check (cardinality(page_topics) <= 10),
  add page_photo text check (length(page_photo) <= 300 and page_photo like owner::text || '/%'),
  add page_blocked boolean not null default false;

-- page_blocked للإدارة فقط، فلا يظهر هنا
grant insert (slug, page_on, contact, page_topics, page_photo) on public.campaigns to authenticated;
grant update (slug, page_on, contact, page_topics, page_photo) on public.campaigns to authenticated;

create function public.public_page(p_slug text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('name', name, 'title', title, 'gender', gender, 'role', role, 'municipality', municipality, 'slogan', slogan,
    'list_name', list_name, 'number', number, 'color', color, 'flag', flag, 'contact', contact, 'page_photo', page_photo, 'page_topics', page_topics,
    'texts', (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(texts) e where e.key = any (page_topics)))
  from public.campaigns where slug = p_slug and page_on and not page_blocked and status = 'active'
$$;

create function public.block_page(p_campaign uuid, p_blocked boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.campaigns set page_blocked = p_blocked where id = p_campaign;
end $$;

revoke execute on function public.block_page(uuid, boolean), public.public_page(text) from public, anon;
grant execute on function public.block_page(uuid, boolean) to authenticated;
grant execute on function public.public_page(text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('pages', 'pages', true, 2097152, '{image/webp,image/png}');
create policy pages_own_read on storage.objects for select to authenticated using (bucket_id = 'pages' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy pages_own_delete on storage.objects for delete to authenticated using (bucket_id = 'pages' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy pages_own_insert on storage.objects for insert to authenticated with check (bucket_id = 'pages' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.has_active_campaign()));
