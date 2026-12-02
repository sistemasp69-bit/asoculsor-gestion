
alter table public.certificados add column if not exists alumno_snapshot text, add column if not exists curso_snapshot text, add column if not exists asistencia_pct numeric(5,2), add column if not exists promedio numeric(5,2);
revoke insert,update on public.certificados from authenticated;
create function private.emitir_certificado(p_matricula uuid,p_tipo text) returns public.certificados language plpgsql security definer set search_path='' as $$
declare m public.matriculas%rowtype; nombre_curso text; sesiones int; presentes int; pct numeric; nota numeric; cert public.certificados%rowtype; cid uuid:=gen_random_uuid(); fecha timestamptz:=now();
begin
 if auth.uid() is null or coalesce(private.rol(),'') not in ('admin','academico') then raise exception 'Acceso denegado';end if;
 if p_tipo not in ('aprobacion','asistencia') then raise exception 'Tipo de certificado inválido';end if;
 select * into m from public.matriculas where id=p_matricula for update;
 if not found or m.estado='retirado' then raise exception 'Matrícula no elegible';end if;
 select c.nombre into nombre_curso from public.cohortes h join public.cursos c on c.id=h.curso_id where h.id=m.cohorte_id;
 select count(s.id),count(a.id) filter(where a.presente) into sesiones,presentes from public.sesiones s left join public.asistencias a on a.sesion_id=s.id and a.matricula_id=m.id where s.cohorte_id=m.cohorte_id and s.fecha<=current_date;
 pct=case when sesiones>0 then round(100.0*presentes/sesiones,2) else 0 end;
 select round(avg(nota),2) into nota from public.evaluaciones where matricula_id=m.id;
 if pct<80 then raise exception 'Asistencia insuficiente: se requiere al menos 80%%';end if;
 if p_tipo='aprobacion' and (m.estado<>'aprobado' or nota is null or nota<70) then raise exception 'Se requiere matrícula aprobada y promedio mínimo de 70';end if;
 select * into cert from public.certificados where matricula_id=m.id and tipo=p_tipo;
 if found then return cert;end if;
 insert into public.certificados(id,matricula_id,tipo,hash,emitido,alumno_snapshot,curso_snapshot,asistencia_pct,promedio)
 values(cid,m.id,p_tipo,encode(sha256(convert_to(concat_ws('|',cid::text,m.id::text,p_tipo,m.estudiante,nombre_curso,fecha::text,pct::text,coalesce(nota::text,'')),'UTF8')),'hex'),fecha,m.estudiante,nombre_curso,pct,nota) returning * into cert;
 return cert;
end$$;
revoke all on function private.emitir_certificado(uuid,text) from public,anon;
grant execute on function private.emitir_certificado(uuid,text) to authenticated;
create function public.emitir_certificado(p_matricula uuid,p_tipo text) returns public.certificados language sql security invoker set search_path='' as $$select private.emitir_certificado(p_matricula,p_tipo)$$;
revoke all on function public.emitir_certificado(uuid,text) from public,anon;
grant execute on function public.emitir_certificado(uuid,text) to authenticated;
create function private.validar_certificado(p_hash text) returns jsonb language sql stable security definer set search_path='' as $$
select coalesce((select jsonb_build_object('valido',true,'tipo',tipo,'curso',curso_snapshot,'emitido',emitido,'demo',coalesce(alumno_snapshot like 'DEMO · %',false)) from public.certificados where hash=p_hash and p_hash ~ '^[0-9a-f]{64}$' and alumno_snapshot is not null and curso_snapshot is not null),jsonb_build_object('valido',false))
$$;
revoke all on function private.validar_certificado(text) from public;
grant usage on schema private to anon;
grant execute on function private.validar_certificado(text) to anon,authenticated;
create function public.validar_certificado(p_hash text) returns jsonb language sql stable security invoker set search_path='' as $$select private.validar_certificado(p_hash)$$;
revoke all on function public.validar_certificado(text) from public;
grant execute on function public.validar_certificado(text) to anon,authenticated;
create trigger audit_certificados after insert or update or delete on public.certificados for each row execute function private.audit_log();
create view public.reporte_ingresos with(security_invoker=true) as
select v.id,v.fecha::date fecha,v.cliente,p.metodo,p.importe from public.ventas v join public.pagos p on p.venta_id=v.id where v.estado='pagada';
create view public.reporte_ventas_producto with(security_invoker=true) as
select v.fecha::date fecha,pr.sku,pr.nombre,d.cantidad,d.precio,round(d.cantidad*d.precio*(1+d.iva/100),2) total from public.ventas v join public.venta_detalles d on d.venta_id=v.id join public.productos pr on pr.id=d.producto_id where v.estado='pagada';
create view public.reporte_cursos with(security_invoker=true) as
select c.id,c.codigo,c.nombre,h.inicio,count(m.id) filter(where m.estado<>'retirado') inscritos,coalesce(sum(m.importe) filter(where m.estado<>'retirado'),0) importe_matriculas from public.cursos c join public.cohortes h on h.curso_id=c.id left join public.matriculas m on m.cohorte_id=h.id group by c.id,c.codigo,c.nombre,h.inicio,h.id;
revoke all on public.reporte_ingresos,public.reporte_ventas_producto,public.reporte_cursos from anon,authenticated;
grant select on public.reporte_ingresos,public.reporte_ventas_producto,public.reporte_cursos to authenticated;

