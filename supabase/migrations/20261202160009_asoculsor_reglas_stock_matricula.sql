
create function private.control_matricula() returns trigger language plpgsql security definer set search_path='' as $$
declare maximo int; ocupados int; base numeric; preferente numeric; es_socio boolean;
begin
 select c.cupo_max,c.costo,c.tarifa_socio into maximo,base,preferente from public.cohortes h join public.cursos c on c.id=h.curso_id where h.id=new.cohorte_id for update of h;
 if not found then raise exception 'Cohorte inexistente'; end if;
 if new.estado<>'retirado' then
 select count(*) into ocupados from public.matriculas where cohorte_id=new.cohorte_id and estado<>'retirado' and id<>new.id;
 if ocupados>=maximo then raise exception 'No hay cupos disponibles'; end if;
 end if;
 if tg_op='INSERT' then
 select exists(select 1 from public.socios where id=new.socio_id and activo and documento=new.documento) into es_socio;
 if new.socio_id is not null and not es_socio then raise exception 'Socio no válido'; end if;
 new.importe=case when es_socio then coalesce(preferente,base) else base end;
 end if;
 return new;
end$$;
revoke all on function private.control_matricula() from public;
create trigger validar_matricula before insert or update of cohorte_id,estado on public.matriculas for each row execute function private.control_matricula();
create function private.movimiento_stock() returns trigger language plpgsql security definer set search_path='' as $$
declare actual int; promedio numeric;
begin
 select stock,costo_promedio into actual,promedio from public.productos where id=new.producto_id for update;
 if not found or actual+new.cantidad<0 then raise exception 'Stock insuficiente o producto inexistente'; end if;
 if new.cantidad>0 and new.costo_unitario is null then raise exception 'Indique costo unitario de entrada'; end if;
 update public.productos set stock=actual+new.cantidad,costo_promedio=case when new.cantidad>0 then (actual*promedio+new.cantidad*new.costo_unitario)/(actual+new.cantidad) else promedio end where id=new.producto_id;
 new.usuario=auth.uid();new.fecha=now();return new;
end$$;
revoke all on function private.movimiento_stock() from public;
create trigger aplicar_stock before insert on public.kardex for each row execute function private.movimiento_stock();
revoke update on public.kardex from authenticated;
revoke insert,update on public.productos from authenticated;
grant insert(sku,nombre,categoria,stock_min,precio),update(sku,nombre,categoria,stock_min,precio) on public.productos to authenticated;
create view public.alertas_stock with(security_invoker=true) as select id,sku,nombre,stock,stock_min from public.productos where stock<=stock_min;
create view public.estado_cuotas with(security_invoker=true) as select *,case when pagado=importe then 'al_dia' when vencimiento<current_date then 'moroso' else 'pendiente' end as estado from public.cuotas;
revoke all on public.alertas_stock,public.estado_cuotas from anon,authenticated;
grant select on public.alertas_stock,public.estado_cuotas to authenticated;
create index matriculas_cohorte_idx on public.matriculas(cohorte_id);
create index kardex_producto_idx on public.kardex(producto_id);
create index cuotas_socio_idx on public.cuotas(socio_id);
create index ventas_caja_idx on public.ventas(caja_id);
create index pagos_venta_idx on public.pagos(venta_id);
create index detalles_venta_idx on public.venta_detalles(venta_id);

