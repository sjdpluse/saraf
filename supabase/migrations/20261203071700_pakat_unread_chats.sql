create function public.pakat_chat_unread(actor_id bigint) returns bigint language sql stable security invoker set search_path='' as $$
 select count(*) from public.pakat_chat_threads
 where (buyer=actor_id and seller_latest>buyer_seen) or (seller=actor_id and buyer_latest>seller_seen)
$$;
revoke all on function public.pakat_chat_unread(bigint) from public,anon,authenticated;
grant execute on function public.pakat_chat_unread(bigint) to service_role;
