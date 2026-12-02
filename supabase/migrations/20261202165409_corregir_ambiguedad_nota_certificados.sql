
create or replace function private.emitir_certificado(p_matricula uuid,p_tipo text) returns public.certificados language plpgsql security definer set search_path='' as $$
declare m public.matriculas%rowtype; v_curso text; v_sesiones int; v_presentes int; v_pct numeric; v_promedio numeric; cert public.certificados%rowtype; v_id uuid:=gen_random_uuid(); v_fecha timestamptz:=now();
begin
 if auth.uid() is null or coalesce(private.rol(),'') not in ('admin','academico') then raise exception 'Acceso denegado';end if;
 if p_tipo is null or p_tipo not in ('aprobacion','asistencia') then raise exception 'Tipo de certificado inválido';end if;
 select mat.* into m from public.matriculas mat where mat.id=p_matricula for update;
 if not found or m.estado='retirado' then raise exception 'Matrícula no elegible';end if;
 select c.nombre into v_curso from public.cohortes h join public.cursos c on c.id=h.curso_id where h.id=m.cohorte_id;
 select count(s.id),count(a.id) filter(where a.presente) into v_sesiones,v_presentes from public.sesiones s left join public.asistencias a on a.sesion_id=s.id and a.matricula_id=m.id where s.cohorte_id=m.cohorte_id and s.fecha<=current_date;
 v_pct=case when v_sesiones>0 then round(100.0*v_presentes/v_sesiones,2) else 0 end;
 select round(avg(e.nota),2) into v_promedio from public.evaluaciones e where e.matricula_id=m.id;
 if v_pct<80 then raise exception 'Asistencia insuficiente: % de asistencia registrada; mínimo requerido 80%%',v_pct;end if;
 if p_tipo='aprobacion' and m.estado<>'aprobado' then raise exception 'No se puede emitir certificado de aprobación: la matrícula debe estar aprobada';end if;
 if p_tipo='aprobacion' and (v_promedio is null or v_promedio<70) then raise exception 'Promedio insuficiente o sin calificaciones: mínimo requerido 70/100';end if;
 select c.* into cert from public.certificados c where c.matricula_id=m.id and c.tipo=p_tipo;
 if found then return cert;end if;
 insert into public.certificados(id,matricula_id,tipo,hash,emitido,alumno_snapshot,curso_snapshot,asistencia_pct,promedio)
 values(v_id,m.id,p_tipo,encode(sha256(convert_to(concat_ws('|',v_id::text,m.id::text,p_tipo,m.estudiante,v_curso,v_fecha::text,v_pct::text,coalesce(v_promedio::text,'')),'UTF8')),'hex'),v_fecha,m.estudiante,v_curso,v_pct,v_promedio) returning * into cert;
 return cert;
end$$;
