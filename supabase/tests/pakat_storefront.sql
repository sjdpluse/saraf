begin;
set local role service_role;
do $$
declare seller_id bigint:=8877001000000001; customer bigint:=8877001000000002; outsider bigint:=8877001000000003;
  ad_id uuid:=gen_random_uuid(); nonce uuid:=gen_random_uuid(); slug text:='qa-'||gen_random_uuid()::text;
  r jsonb; rid uuid; tid uuid;
begin
  assert not has_table_privilege('authenticated','public.pakat_store_requests','select');
  assert not has_function_privilege('anon','public.pakat_decide_purchase(bigint,uuid,text)','execute');
  insert into public.karaex_listings(id,owner_id,title,category,city,description,price,currency) values(ad_id,seller_id,'QA store listing','goods','کابل','QA store workflow',120,'AFN');
  assert public.pakat_request_purchase(customer,ad_id,nonce,120,'AFN')='"MISSING"';
  insert into public.pakat_shops(owner_id,slug,name,description,city) values(seller_id,slug,'Test store','','کابل');
  assert public.pakat_request_purchase(customer,ad_id,nonce,121,'AFN')='"ITEM_PRICE_CHANGED"';
  assert public.pakat_request_purchase(seller_id,ad_id,nonce,120,'AFN')='"CHAT_SELF"';
  r:=public.pakat_request_purchase(customer,ad_id,nonce,120,'AFN');
  rid:=(r->>'id')::uuid;tid:=(r->>'thread')::uuid;assert rid is not null and tid is not null;
  assert r=public.pakat_request_purchase(customer,ad_id,nonce,120,'AFN');
  assert r=public.pakat_request_purchase(customer,ad_id,gen_random_uuid(),120,'AFN');
  assert public.pakat_decide_purchase(outsider,rid,'accepted')='"MISSING"';
  assert public.pakat_decide_purchase(customer,rid,'accepted')='"FORBIDDEN"';
  assert public.pakat_decide_purchase(seller_id,rid,'accepted')->>'status'='accepted';
  assert public.pakat_decide_purchase(seller_id,rid,'accepted')->>'status'='accepted';
  assert (select count(*) from public.pakat_chat_messages where thread_id=tid)=2;
  assert public.pakat_decide_purchase(customer,rid,'cancelled')='"STALE"';
  assert public.pakat_decide_purchase(seller_id,rid,'completed')->>'status'='completed';
  r:=public.pakat_request_purchase(customer,ad_id,gen_random_uuid(),120,'AFN');
  assert public.pakat_decide_purchase(customer,(r->>'id')::uuid,'cancelled')->>'status'='cancelled';
  r:=public.pakat_request_purchase(customer,ad_id,gen_random_uuid(),120,'AFN');
  assert public.pakat_decide_purchase(seller_id,(r->>'id')::uuid,'declined')->>'status'='declined';
  update public.pakat_shops set hidden_at=now() where owner_id=seller_id;
  assert public.pakat_request_purchase(customer,ad_id,gen_random_uuid(),120,'AFN')='"MISSING"';
  begin
    update public.pakat_shops set slug='should-never-change' where owner_id=seller_id;
    raise exception 'expected immutable public URL';
  exception when check_violation then null; end;
end $$;
rollback;
