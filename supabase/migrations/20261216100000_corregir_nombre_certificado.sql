create function public.corregir_nombre_certificado(
  p_id uuid, p_anterior text, p_nombre text, p_motivo text
) returns public.certificados language plpgsql security invoker set search_path='' as $$
declare
  ref uuid;
  nombre text := btrim(p_nombre);
begin
  if coalesce(private.rol(),'') not in ('academico','admin') then
    raise exception 'Acceso denegado';
  end if;
  if coalesce(char_length(nombre),0) not between 2 and 100
     or nombre ~ '[[:cntrl:]]' or nombre !~ '[^[:space:]]' then
    raise exception 'Revisa el nombre del estudiante';
  end if;
  select matricula_id into ref from public.certificados where id=p_id;
  if not found then raise exception 'Certificado no vigente. Actualiza la lista'; end if;
  if (p_anterior like 'DEMO · %') is distinct from (nombre like 'DEMO · %') then
    raise exception 'No puedes cambiar la condición de demostración';
  end if;
  update public.matriculas set estudiante=nombre
    where id=ref and estudiante=p_anterior;
  if not found then raise exception 'La matrícula cambió. Revisa los datos antes de corregir'; end if;
  -- Si falla la reemisión, PostgreSQL también revierte el cambio de nombre.
  return public.reemitir_certificado(p_id,p_motivo);
end $$;
revoke all on function public.corregir_nombre_certificado(uuid,text,text,text) from public,anon;
grant execute on function public.corregir_nombre_certificado(uuid,text,text,text) to authenticated;
