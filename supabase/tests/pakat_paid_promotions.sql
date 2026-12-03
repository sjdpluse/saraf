-- Integration check in an explicit rollback transaction. Requires published launch tariffs.
begin;
set local role service_role;
do $$
declare
 seller bigint:=8900799900123400; manager bigint;
 ad uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); inv jsonb; second jsonb; quote jsonb; proof jsonb; approved jsonb;
 date1 timestamptz; date2 timestamptz; original_seq bigint; checked_seq bigint; ref text:=upper(left(replace(ad::text,'-',''),16));
begin
 select owner_id into strict manager from public.pakat_market_staff limit 1;
 assert not has_function_privilege('service_role','public.pakat_legacy_review_market(bigint,uuid,text,text)','execute');
 assert not has_function_privilege('authenticated','public.pakat_invoice(bigint,text,jsonb)','execute');
 insert into public.karaex_listings(id,owner_id,title,category,city,description,contact) values
 (ad,seller,'QA listing','other','کابل','transaction rollback test','0700000001'),
 (other,seller,'QA second','other','کابل','transaction rollback test','0700000001');
 select seq into original_seq from public.karaex_listings where id=ad;
 quote:=jsonb_build_object('id',ad,'kind','featured','amount',200,'days',7);
 assert public.pakat_invoice(seller+1,'open',quote)='"MISSING"';
 assert public.pakat_invoice(seller,'open',quote||'{"amount":199}')='"PRICE_CHANGED"';
 inv:=public.pakat_invoice(seller,'open',quote); assert inv ? 'id';
 assert public.pakat_invoice(seller,'open',quote)=inv;
 proof:=inv||jsonb_build_object('ref',ref,'digest',replace(ad::text,'-','')||replace(ad::text,'-',''));
 approved:=inv||jsonb_build_object('ref',ref,'amount',200);
 assert public.pakat_invoice(seller,'approve',approved)='"FORBIDDEN"';
 assert public.pakat_invoice(manager,'approve',approved)='"STALE"';
 assert public.pakat_invoice(seller,'submit',proof)='"STALE"';
 assert public.pakat_invoice(seller+1,'reserve',proof)='"MISSING"';
 assert public.pakat_invoice(seller,'reserve',proof)='"OK"';
 assert public.pakat_invoice(seller,'reserve',proof)='"OK"';
 assert public.pakat_invoice(seller,'submit',proof)='"OK"';
 assert public.pakat_invoice(seller,'submit',proof)='"DONE"';
 assert not public.pakat_review_market(manager,(inv->>'id')::uuid,'promotion','approve');
 assert public.pakat_invoice(manager,'approve',approved||'{"amount":201}')='"MISMATCH"';
 assert public.pakat_invoice(manager,'approve',approved||'{"ref":"WRONG"}')='"MISMATCH"';
 assert public.pakat_invoice(manager,'approve',approved)='"OK"';
 assert public.pakat_invoice(manager,'approve',approved)='"STALE"';
 select seq,featured_until into checked_seq,date1 from public.karaex_listings where id=ad;
 assert checked_seq>original_seq and date1=now()+interval '7 days';
 second:=public.pakat_invoice(seller,'open',quote);
 assert public.pakat_invoice(seller,'reserve',proof||second)='"DUPLICATE"';
 proof:=second||jsonb_build_object('ref',ref||'B','digest',replace(other::text,'-','')||replace(other::text,'-',''));
 assert public.pakat_invoice(seller,'reserve',proof)='"OK"';
 assert public.pakat_invoice(seller,'submit',proof)='"OK"';
 assert public.pakat_invoice(manager,'approve',second||jsonb_build_object('ref',ref||'B','amount',200))='"OK"';
 select featured_until into date2 from public.karaex_listings where id=ad;
 assert date2=date1+interval '7 days';
 assert exists(select 1 from public.pakat_featured_window('other',array['کابل'],array['rollback','test'],null,null,null,null) where listing_id=ad);
 assert not exists(select 1 from public.pakat_featured_window('vehicles',null,array['rollback'],null,null,null,null) where listing_id=ad);
 second:=public.pakat_invoice(seller,'open',jsonb_build_object('id',ad,'kind','boost','amount',50,'days',0));
 proof:=second||jsonb_build_object('ref',ref||'C','digest',md5(ref)||md5(ref));
 assert public.pakat_invoice(seller,'reserve',proof)='"OK"';
 assert public.pakat_invoice(seller,'submit',proof)='"OK"';
 assert public.pakat_invoice(manager,'approve',second||jsonb_build_object('ref',ref||'C','amount',50))='"OK"';
 assert (select featured_until=date2 from public.karaex_listings where id=ad);
 second:=public.pakat_invoice(seller,'open',jsonb_build_object('id',other,'kind','boost','amount',50,'days',0));
 assert second ? 'id';
 assert public.pakat_invoice(seller,'cancel',second)='"OK"';
 assert public.pakat_invoice(seller,'submit',proof||second)='"STALE"';
 delete from public.karaex_listings where id=ad;
 assert exists(select 1 from public.pakat_promotion_requests where id=(inv->>'id')::uuid and listing_snapshot=ad and listing_id is null and amount_afn=200 and recipient='0775146747');
end $$;
rollback;
