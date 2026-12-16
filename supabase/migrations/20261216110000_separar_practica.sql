-- Separar el conjunto inicial de capacitación sin borrar ni modificar sus filas.
-- Aplicar una sola vez. Los registros nuevos no se clasifican por texto.
create table private.practica_inicial(
  tabla text not null, fila uuid not null, archivada timestamptz not null default now(),
  primary key(tabla,fila)
);
revoke all on private.practica_inicial from public,anon,authenticated;

create function private.en_practica(t text, f uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from private.practica_inicial where tabla=t and fila=f)
$$;
revoke all on function private.en_practica(text,uuid) from public,anon;
grant execute on function private.en_practica(text,uuid) to authenticated;

-- El prefijo de los UUID de la carga original distingue las filas sembradas.
do $$
declare t text;
begin
  foreach t in array array['socios','cuotas','participaciones','cursos','cohortes',
    'matriculas','sesiones','asistencias','evaluaciones','certificados','productos',
    'kardex','cajas','ventas','venta_detalles','pagos','movimientos_caja','comprobantes',
    'donaciones','proyectos','voluntarios','horas_voluntariado','servicios_interpretacion']
  loop
    execute format('insert into private.practica_inicial(tabla,fila)
      select %L,id from public.%I r where id::text like ''de000000-0000-4000-8000-%%''
      and (to_jsonb(r)::text ~* ''demo'' or %L in (''asistencias'',''horas_voluntariado'',''cajas''))', t,t,t);
    execute format('create policy separar_practica on public.%I as restrictive for all to authenticated
      using (not private.en_practica(%L,id)) with check (not private.en_practica(%L,id))',t,t,t);
  end loop;
end $$;
-- Registros creados por las operaciones del ejercicio, con identificador aleatorio.
insert into private.practica_inicial(tabla,fila)
  select 'socios',id from public.socios where documento ilike 'DEMO%' and user_id is null
  union all select 'certificados',id from public.certificados
    where private.en_practica('matriculas',matricula_id) and alumno_snapshot like 'DEMO · %'
  union all select 'kardex',id from public.kardex
    where private.en_practica('productos',producto_id) and motivo ilike '%demo%'
  union all select 'comprobantes',id from public.comprobantes
    where private.en_practica('ventas',venta_id)
on conflict do nothing;

-- Conservar la caja de práctica intacta sin reservar el turno del operador.
do $$begin
 if private.en_practica('cajas','de000000-0000-4000-8000-000000001302') then
  create unique index caja_abierta_operativa on public.cajas(usuario)
    where cierre is null and id <> 'de000000-0000-4000-8000-000000001302';
  drop index public.caja_abierta_usuario;
  alter index public.caja_abierta_operativa rename to caja_abierta_usuario;
 end if;
end$$;

-- Evitar referencias nuevas al conjunto archivado, incluso en operaciones internas.
create function private.aislar_practica() returns trigger
language plpgsql security definer set search_path='' as $$
declare n int; datos jsonb;
begin
 if tg_op <> 'INSERT' and private.en_practica(tg_table_name,old.id) then
   raise exception 'Registro de capacitación archivado';
 end if;
 if tg_op = 'DELETE' then return old;end if;
 datos:=to_jsonb(new);
 for n in 0..tg_nargs-1 by 2 loop
   if private.en_practica(tg_argv[n],(datos->>tg_argv[n+1])::uuid) then
      raise exception 'La referencia pertenece al archivo de capacitación';
   end if;
 end loop;
 return new;
end$$;
revoke all on function private.aislar_practica() from public,anon,authenticated;
do $$
declare r record;
begin
 for r in
   select s.relname tabla,string_agg(format('%L,%L',p.relname,a.attname),',') argumentos
   from pg_catalog.pg_constraint c
   join pg_catalog.pg_class s on s.oid=c.conrelid
   join pg_catalog.pg_class p on p.oid=c.confrelid
   join pg_catalog.pg_attribute a on a.attrelid=s.oid and a.attnum=c.conkey[1]
   where c.contype='f' and s.relnamespace='public'::regnamespace
    and p.relnamespace='public'::regnamespace and p.relname <> 'profiles'
    and s.relname in (select tablename from pg_catalog.pg_policies where schemaname='public' and policyname='separar_practica')
   group by s.relname
 loop
   execute format('create trigger aislar_practica before insert or update or delete on public.%I
     for each row execute function private.aislar_practica(%s)',r.tabla,r.argumentos);
 end loop;
end$$;

create or replace function private.validar_certificado(p_hash text) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('valido',true,'tipo',tipo,'curso',curso_snapshot,'emitido',emitido)
    from public.certificados where hash=p_hash and p_hash ~ '^[0-9a-f]{64}$'
    and alumno_snapshot is not null and curso_snapshot is not null
    and alumno_snapshot !~* '^demo([[:space:]]|$)'
    and not private.en_practica('certificados',id)
    and not private.en_practica('matriculas',matricula_id)),jsonb_build_object('valido',false))
$$;
-- Las funciones internas tienen privilegios elevados. Comprobar visibilidad antes de llamarlas.
create or replace function public.emitir_certificado(p_matricula uuid,p_tipo text)
returns public.certificados language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.matriculas where id=p_matricula and estudiante !~* '^demo([[:space:]]|$)') then
   raise exception 'Matrícula no disponible para emisión';
 end if;
 return private.emitir_certificado(p_matricula,p_tipo);
end$$;
create or replace function public.reemitir_certificado(p_id uuid,p_motivo text)
returns public.certificados language plpgsql security invoker set search_path='' as $$
begin
 if not exists(select 1 from public.certificados where id=p_id and alumno_snapshot !~* '^demo([[:space:]]|$)') then
   raise exception 'Certificado no vigente';
 end if;
 return private.reemitir_certificado(p_id,p_motivo);
end$$;
