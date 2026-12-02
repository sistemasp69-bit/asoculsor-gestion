
create function public.confirmar_venta(p_venta uuid) returns numeric language plpgsql security invoker set search_path='' as $$
declare v public.ventas%rowtype; d public.venta_detalles%rowtype; total numeric; abonado numeric; c public.cajas%rowtype;
begin
 if auth.uid() is null or coalesce(private.rol(),'') not in ('admin','caja') then raise exception 'Acceso denegado'; end if;
 select * into v from public.ventas where id=p_venta for update;
 if not found or v.estado<>'borrador' then raise exception 'Venta no disponible';end if;
 select * into c from public.cajas where id=v.caja_id for update;
 if c.cierre is not null or (c.usuario<>auth.uid() and private.rol()<>'admin') then raise exception 'Caja cerrada o ajena';end if;
 select sum(round(cantidad*precio*(1+iva/100),2)) into total from public.venta_detalles where venta_id=p_venta;
 select coalesce(sum(importe),0) into abonado from public.pagos where venta_id=p_venta;
 if total is null or total<=0 or total<>abonado then raise exception 'El pago no coincide con el total de la venta';end if;
 for d in select * from public.venta_detalles where venta_id=p_venta order by producto_id,id loop
 if d.producto_id is not null then insert into public.kardex(producto_id,cantidad,motivo) values(d.producto_id,-d.cantidad,'Venta '||p_venta);end if;
 if d.cuota_id is not null then update public.cuotas set pagado=pagado+d.cantidad*d.precio where id=d.cuota_id;end if;
 end loop;
 update public.ventas set estado='pagada' where id=p_venta;
 insert into public.comprobantes(venta_id,tipo,numero,estado) values(p_venta,'recibo interno','INT-'||p_venta,'interno');
 return total;
end$$;
revoke all on function public.confirmar_venta(uuid) from public,anon;
grant execute on function public.confirmar_venta(uuid) to authenticated;
create function private.proteger_detalle_pagado() returns trigger language plpgsql security invoker set search_path='' as $$declare estado_venta text;begin
 if tg_op='UPDATE' and new.venta_id<>old.venta_id then raise exception 'No se puede cambiar la venta de un registro';end if;
 select estado into estado_venta from public.ventas where id=case when tg_op='DELETE' then old.venta_id else new.venta_id end for update;
 if estado_venta is distinct from 'borrador' then raise exception 'La venta no está en borrador';end if;
 if tg_op='DELETE' then return old;else return new;end if;
 end$$;
revoke all on function private.proteger_detalle_pagado() from public;
create trigger bloquear_detalle before insert or update or delete on public.venta_detalles for each row execute function private.proteger_detalle_pagado();
create trigger bloquear_pago before insert or update or delete on public.pagos for each row execute function private.proteger_detalle_pagado();

