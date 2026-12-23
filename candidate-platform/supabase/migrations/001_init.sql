-- منصة المرشح: الجداول والصلاحيات. القاعدة: المتصفح لا يقدر يفعّل حساباً أو يغير حالة دفع.
create table public.admins (user_id uuid primary key references auth.users on delete cascade);

create table public.settings (
  id int primary key default 1 check (id = 1),
  price numeric(8,2) not null default 75 check (price >= 0),
  cliq_alias text not null default '',
  cliq_name text not null default '',
  support_phone text not null default '',
  hidden_builtin text[] not null default '{}'
);
insert into public.settings default values;

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique default auth.uid() references auth.users on delete cascade,
  name text not null default '' check (length(name) <= 80),
  title text not null default '' check (length(title) <= 40),
  kunya text not null default '' check (length(kunya) <= 40),
  gender text not null default 'm' check (gender in ('m','f')),
  role text not null default 'mayor' check (role in ('mayor','member','amman')),
  municipality text not null default '' check (length(municipality) <= 80),
  slogan text not null default '' check (length(slogan) <= 120),
  list_name text not null default '' check (length(list_name) <= 60),
  number text not null default '' check (length(number) <= 6),
  family text not null default 'wave' check (length(family) <= 60),
  color text not null default '#B3121F' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  flag text not null default 'ribbon' check (flag in ('ribbon','back','side','none')),
  photo text check (length(photo) <= 300),
  photo_fit jsonb not null default '{"s":1,"x":0,"y":0}' check (pg_column_size(photo_fit) < 500),
  texts jsonb not null default '{}' check (pg_column_size(texts) < 20000),
  declared boolean not null default false,
  status text not null default 'draft' check (status in ('draft','pending','active','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns on delete cascade,
  amount numeric(8,2) not null,
  reference text not null check (length(trim(reference)) between 3 and 60),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  note text not null default '' check (length(note) <= 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users on delete set null
);
create unique index one_pending_payment on public.payments (campaign_id) where status = 'pending';
-- نفس رقم الحوالة لا يفعّل حسابين
create unique index reference_once on public.payments (lower(trim(reference))) where status = 'approved';

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  family text not null check (length(family) between 1 and 60),
  family_name text not null check (length(family_name) between 1 and 60),
  layout text not null check (layout in ('hero','message')),
  height int not null check (height between 300 and 4000),
  slots jsonb not null,
  flags jsonb not null default '{}',
  fonts jsonb not null default '[]',
  layers jsonb not null, -- {"bg":true,"fg":true,"color":false}
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

create function public.has_active_campaign() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.campaigns where owner = (select auth.uid()) and status = 'active') $$;

-- بعد التفعيل يثبت الاسم والبلدية ونوع الترشح: اشتراك واحد = مرشح واحد
create function public.guard_campaign() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status in ('active','pending') and not public.is_admin()
     and (new.name, new.municipality, new.role) is distinct from (old.name, old.municipality, old.role) then
    raise exception 'identity_locked';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger guard_campaign before update on public.campaigns for each row execute function public.guard_campaign();

create function public.submit_payment(p_reference text) returns void language plpgsql security definer set search_path = '' as $$
declare c public.campaigns;
begin
  select * into c from public.campaigns where owner = auth.uid() for update;
  if not found then raise exception 'no_campaign'; end if;
  if c.status not in ('draft','rejected') then raise exception 'already_submitted'; end if;
  if trim(c.name) = '' or trim(c.municipality) = '' or c.photo is null or not c.declared then raise exception 'incomplete'; end if;
  insert into public.payments (campaign_id, amount, reference) select c.id, price, trim(p_reference) from public.settings where id = 1;
  update public.campaigns set status = 'pending' where id = c.id;
end $$;

create function public.review_payment(p_id uuid, p_approve boolean, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
declare p public.payments;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into p from public.payments where id = p_id for update;
  if not found or p.status <> 'pending' then raise exception 'not_pending'; end if;
  update public.payments set status = case when p_approve then 'approved' else 'rejected' end, note = coalesce(p_note, ''), reviewed_at = now(), reviewed_by = auth.uid() where id = p_id;
  update public.campaigns set status = case when p_approve then 'active' else 'rejected' end where id = p.campaign_id;
end $$;

alter table public.admins enable row level security;
alter table public.settings enable row level security;
alter table public.campaigns enable row level security;
alter table public.payments enable row level security;
alter table public.templates enable row level security;

revoke all on public.admins, public.settings, public.campaigns, public.payments, public.templates from anon, authenticated;
grant select on public.settings, public.templates to anon, authenticated;
grant update (price, cliq_alias, cliq_name, support_phone, hidden_builtin) on public.settings to authenticated;
grant select, delete on public.campaigns to authenticated;
-- لا يوجد status ولا owner في القائمة عمداً
grant insert (name, title, kunya, gender, role, municipality, slogan, list_name, number, family, color, flag, photo, photo_fit, texts, declared) on public.campaigns to authenticated;
grant update (name, title, kunya, gender, role, municipality, slogan, list_name, number, family, color, flag, photo, photo_fit, texts, declared) on public.campaigns to authenticated;
grant select on public.payments to authenticated;
grant insert, update, delete on public.templates to authenticated;

create policy settings_read on public.settings for select using (true);
create policy settings_admin on public.settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy campaign_read on public.campaigns for select to authenticated using (owner = (select auth.uid()) or (select public.is_admin()));
create policy campaign_insert on public.campaigns for insert to authenticated with check (owner = (select auth.uid()));
create policy campaign_update on public.campaigns for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy campaign_delete on public.campaigns for delete to authenticated using (owner = (select auth.uid()));
create policy payment_read on public.payments for select to authenticated using ((select public.is_admin()) or campaign_id in (select id from public.campaigns where owner = (select auth.uid())));
create policy template_read on public.templates for select using (published or (select public.is_admin()));
create policy template_write on public.templates for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

revoke execute on function public.submit_payment(text), public.review_payment(uuid, boolean, text), public.has_active_campaign(), public.guard_campaign() from public, anon;
grant execute on function public.submit_payment(text), public.review_payment(uuid, boolean, text), public.has_active_campaign() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- الملفات: photos خاصة بصاحبها، tpl-preview نسخة صغيرة للمعاينة، tpl-full للمشتركين فقط
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('photos', 'photos', false, 8388608, '{image/png,image/jpeg,image/webp}'),
  ('tpl-preview', 'tpl-preview', true, 2097152, '{image/png,image/jpeg,image/webp}'),
  ('tpl-full', 'tpl-full', false, 12582912, '{image/png,image/jpeg,image/webp}');

create policy photos_own on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy photos_admin on storage.objects for select to authenticated using (bucket_id = 'photos' and (select public.is_admin()));
create policy full_read on storage.objects for select to authenticated using (bucket_id = 'tpl-full' and ((select public.has_active_campaign()) or (select public.is_admin())));
create policy tpl_admin on storage.objects for all to authenticated
  using (bucket_id in ('tpl-full','tpl-preview') and (select public.is_admin()))
  with check (bucket_id in ('tpl-full','tpl-preview') and (select public.is_admin()));
