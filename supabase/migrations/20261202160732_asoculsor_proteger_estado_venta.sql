alter function public.confirmar_venta(uuid) set schema private;
alter function private.confirmar_venta(uuid) security definer;
revoke all on function private.confirmar_venta(uuid) from public,anon;
grant execute on function private.confirmar_venta(uuid) to authenticated;
create function public.confirmar_venta(p_venta uuid) returns numeric language sql security invoker set search_path='' as $$select private.confirmar_venta(p_venta)$$;
revoke all on function public.confirmar_venta(uuid) from public,anon;
grant execute on function public.confirmar_venta(uuid) to authenticated;
revoke insert,update on public.ventas from authenticated;
grant insert(caja_id,cliente) on public.ventas to authenticated;
revoke insert,update on public.comprobantes from authenticated;

