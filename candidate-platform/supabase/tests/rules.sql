\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-0000000000ad');
insert into public.admins values ('00000000-0000-0000-0000-0000000000ad');
insert into public.templates (family,family_name,layout,height,slots,layers,published) values ('x','x','hero',1350,'{}','{}',false);
insert into storage.objects values ('tpl-full','t/bg.png'),('photos','00000000-0000-0000-0000-00000000000b/p.png');

create function public.fails(q text, want text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm like '%'||want||'%' then return; end if; raise exception 'خطأ غير متوقع: % / %', q, sqlerrm; end;
  raise exception 'كان يجب أن يُرفض: %', q;
end $$;
create function public.eq(a bigint, b bigint, what text) returns void language plpgsql as $$ begin if a is distinct from b then raise exception '%: % بدل %', what, a, b; end if; end $$;

set role anon;
select fails('select * from public.campaigns', 'permission denied');
select fails($$select public.review_payment(gen_random_uuid(), true)$$, 'permission denied');
select eq((select count(*) from public.templates), 0, 'قالب غير منشور ظاهر للزائر');

set role authenticated;
select set_config('request.uid','00000000-0000-0000-0000-00000000000b',false);
insert into public.campaigns (name) values ('ب');
select set_config('request.uid','00000000-0000-0000-0000-00000000000a',false);
select fails($$insert into public.campaigns (name, status) values ('أ','active')$$, 'permission denied');
insert into public.campaigns (name) values ('أ');
select eq((select count(*) from public.campaigns), 1, 'مرشح يرى غيره');
select fails($$update public.campaigns set status='active'$$, 'permission denied');
select fails($$insert into public.admins values (auth.uid())$$, 'permission denied');
select fails($$insert into public.payments (campaign_id,amount,reference) select id,0,'abc' from public.campaigns$$, 'permission denied');
select fails($$select public.submit_payment('REF-1')$$, 'incomplete');
update public.campaigns set municipality='السهل', photo='a/p.png', declared=true;
select fails($$select public.submit_payment('1')$$, 'check constraint');
select public.submit_payment('REF-1');
select fails($$select public.submit_payment('REF-2')$$, 'already_submitted');
select fails($$select public.review_payment((select id from public.payments), true)$$, 'forbidden');
select fails($$update public.campaigns set name='غيره'$$, 'identity_locked');
select eq((select count(*) from storage.objects), 0, 'ملفات غير مسموحة ظاهرة قبل الدفع');
update public.settings set price = 0;
select eq((select price::bigint from public.settings), 75, 'مرشح غيّر السعر');
select fails($$insert into storage.objects values ('photos','00000000-0000-0000-0000-00000000000b/x.png')$$, 'row-level security');

select set_config('request.uid','00000000-0000-0000-0000-0000000000ad',false);
select eq((select count(*) from public.campaigns), 2, 'المدير لا يرى الكل');
select public.review_payment((select id from public.payments), true);
select fails($$select public.review_payment((select id from public.payments), true)$$, 'not_pending');

select set_config('request.uid','00000000-0000-0000-0000-00000000000a',false);
select eq((select count(*) from public.campaigns where status='active'), 1, 'لم يُفعّل');
select eq((select count(*) from storage.objects where bucket_id='tpl-full'), 1, 'المشترك لا يقرأ القوالب');
update public.campaigns set color='#0C4A9E', slug='samer', page_on=true, page_topics='{why}', texts='{"why":{"body":"نص"},"meet":{"body":"سر"}}', page_photo=auth.uid()::text||'/p.webp';
select fails($$update public.campaigns set page_photo='00000000-0000-0000-0000-00000000000b/p.webp'$$, 'check constraint');
select fails($$update public.campaigns set page_blocked=false$$, 'permission denied');
select fails($$select public.block_page((select id from public.campaigns), true)$$, 'forbidden');
insert into storage.objects values ('pages', auth.uid()::text||'/p.webp');
reset role; set role anon;
select eq((select count(*) from (select public.public_page('samer') j) x where j->>'name'='أ' and j->'texts' ? 'why' and not j->'texts' ? 'meet' and not j ? 'owner'), 1, 'الصفحة العامة غلط');
reset role; set role authenticated;
select set_config('request.uid','00000000-0000-0000-0000-0000000000ad',false);
select public.block_page((select id from public.campaigns where slug='samer'), true);
select eq((select count(*) from (select public.public_page('samer') j) x where j is not null), 0, 'صفحة موقوفة ما زالت ظاهرة');
select set_config('request.uid','00000000-0000-0000-0000-00000000000b',false);
select fails($$insert into storage.objects values ('pages', auth.uid()::text||'/p.webp')$$, 'row-level security');
update public.campaigns set slug='other', page_on=true;
select eq((select count(*) from (select public.public_page('other') j) x where j is not null), 0, 'صفحة بدون اشتراك ظاهرة');
select set_config('request.uid','00000000-0000-0000-0000-00000000000a',false);
select fails($$update public.campaigns set name='غيره'$$, 'identity_locked');

select set_config('request.uid','00000000-0000-0000-0000-00000000000b',false);
update public.campaigns set municipality='السهل', photo='b/p.png', declared=true;
select public.submit_payment(' ref-1 ');
select set_config('request.uid','00000000-0000-0000-0000-0000000000ad',false);
select fails($$select public.review_payment((select id from public.payments where status='pending'), true)$$, 'reference_once');
select public.review_payment((select id from public.payments where status='pending'), false, 'الحوالة مكررة');

select set_config('request.uid','00000000-0000-0000-0000-00000000000a',false);
delete from public.campaigns;
reset role;
select eq((select count(*) from public.payments), 1, 'لم تُحذف بيانات المرشح');
