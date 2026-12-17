-- Listas de selección para formularios. No conceden acceso a las fichas.
create function private.opciones_formulario(tipo text)
returns table(id uuid, etiqueta text)
language plpgsql stable security definer set search_path = ''
as $$
declare perfil text := private.rol();
begin
  if tipo = 'socios' and perfil in ('academico','caja') then
    return query select s.id, s.nombres || ' · ' || left(s.id::text,8)
      from public.socios s
      where s.activo and not private.en_practica('socios',s.id);
  elsif tipo = 'cohortes' and perfil = 'secretaria' then
    return query select h.id, c.nombre || ' · ' || h.inicio::text || ' · ' || left(h.id::text,8)
      from public.cohortes h join public.cursos c on c.id=h.curso_id
      where not private.en_practica('cohortes',h.id) and not private.en_practica('cursos',c.id);
  elsif tipo = 'matriculas' and perfil = 'caja' then
    return query select m.id, m.estudiante || ' · ' || c.nombre || ' · ' || h.inicio::text || ' · ' || left(m.id::text,8)
      from public.matriculas m join public.cohortes h on h.id=m.cohorte_id
      join public.cursos c on c.id=h.curso_id
      where m.estado <> 'retirado' and not private.en_practica('matriculas',m.id)
        and not private.en_practica('cohortes',h.id) and not private.en_practica('cursos',c.id);
  end if;
end;
$$;
revoke all on function private.opciones_formulario(text) from public,anon;
grant execute on function private.opciones_formulario(text) to authenticated;
create view public.opciones_socios with (security_invoker=true) as
  select id, etiqueta from private.opciones_formulario('socios');
revoke all on public.opciones_socios from public,anon,authenticated;
grant select on public.opciones_socios to authenticated;
create view public.opciones_cohortes with (security_invoker=true) as
  select id, etiqueta from private.opciones_formulario('cohortes');
revoke all on public.opciones_cohortes from public,anon,authenticated;
grant select on public.opciones_cohortes to authenticated;
create view public.opciones_matriculas with (security_invoker=true) as
  select id, etiqueta from private.opciones_formulario('matriculas');
revoke all on public.opciones_matriculas from public,anon,authenticated;
grant select on public.opciones_matriculas to authenticated;
-- El disparador necesita bloquear la venta, sin conceder UPDATE a Caja.
create or replace function private.proteger_detalle_pagado()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare estado_venta text; v_id uuid; perfil text := private.rol();
begin
  if coalesce(perfil,'') not in ('admin','caja') then
    raise exception 'Acceso denegado' using errcode='42501';
  end if;
  if tg_op='UPDATE' and new.venta_id<>old.venta_id then
    raise exception 'No se puede cambiar la venta de un registro';
  end if;
  v_id := case when tg_op='DELETE' then old.venta_id else new.venta_id end;
  select v.estado into estado_venta from public.ventas v
    join public.cajas c on c.id=v.caja_id
    where v.id=v_id and not private.en_practica('ventas',v.id)
      and not private.en_practica('cajas',c.id)
      and c.cierre is null and (perfil='admin' or c.usuario=auth.uid())
    for update of v;
  if estado_venta is distinct from 'borrador' then
    raise exception 'La venta no está en borrador o la caja no está disponible';
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end;
$$;
revoke all on function private.proteger_detalle_pagado() from public,anon,authenticated;
notify pgrst, 'reload schema';
