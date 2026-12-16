begin;
create function private.reemitir_certificado(p_id uuid, p_motivo text)
returns public.certificados language plpgsql security definer set search_path='' as $$
declare
  anterior public.certificados%rowtype;
  nuevo public.certificados%rowtype;
  matricula uuid;
begin
  if auth.uid() is null or coalesce(private.rol(),'') not in ('admin','academico') then
    raise exception 'Acceso denegado';
  end if;
  if coalesce(length(btrim(p_motivo)),0) not between 5 and 240 then
    raise exception 'Escriba un motivo de 5 a 240 caracteres';
  end if;
  select matricula_id into matricula from public.certificados where id=p_id;
  perform 1 from public.matriculas where id=matricula for update;
  select * into anterior from public.certificados where id=p_id for update;
  if not found or anterior.alumno_snapshot is null then
    raise exception 'Registro no vigente. Actualice el listado';
  end if;
  -- La emisión vuelve a evaluar los requisitos. Un error revierte toda la operación.
  delete from public.certificados where id=p_id;
  nuevo := private.emitir_certificado(anterior.matricula_id, anterior.tipo);
  if nuevo.id is null or nuevo.hash=anterior.hash then
    raise exception 'No se pudo generar un nuevo código';
  end if;
  insert into public.auditoria(tabla,operacion,usuario,previo,nuevo)
    values('certificados','REEMISION',auth.uid(),to_jsonb(anterior),
           to_jsonb(nuevo) || jsonb_build_object('motivo',btrim(p_motivo)));
  return nuevo;
end $$;
create function public.reemitir_certificado(p_id uuid,p_motivo text)
returns public.certificados language sql security invoker set search_path='' as $$
  select private.reemitir_certificado(p_id,p_motivo)
$$;
revoke all on function private.reemitir_certificado(uuid,text) from public,anon;
revoke all on function public.reemitir_certificado(uuid,text) from public,anon;
grant execute on function private.reemitir_certificado(uuid,text) to authenticated;
grant execute on function public.reemitir_certificado(uuid,text) to authenticated;
commit;
