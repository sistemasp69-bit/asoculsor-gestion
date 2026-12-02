
create view public.reporte_impacto with(security_invoker=true) as
select 'Socios activos'::text indicador,'Total'::text grupo,count(*)::numeric valor from public.socios where activo
union all select 'Estado auditivo',coalesce(estado_auditivo,'No informado'),count(*)::numeric from public.socios where activo group by estado_auditivo
union all select 'Edad socios activos',case when nacimiento is null then 'No informada' when age(nacimiento)<interval '18 years' then 'Menor de 18' when age(nacimiento)<interval '30 years' then '18 a 29' when age(nacimiento)<interval '60 years' then '30 a 59' else '60 o más' end,count(*)::numeric from public.socios where activo group by 2
union all select 'Alumnos aprobados en LSEC','Total',count(distinct m.documento)::numeric from public.matriculas m join public.cohortes h on h.id=m.cohorte_id join public.cursos c on c.id=h.curso_id where m.estado='aprobado' and (c.codigo ilike '%LSEC%' or c.nombre ilike '%lengua de señas%')
union all select 'Horas de interpretación','Total',coalesce(sum(horas),0) from public.servicios_interpretacion
union all select 'Atenciones de interpretación','Total',coalesce(sum(beneficiarios),0)::numeric from public.servicios_interpretacion
union all select 'Horas de voluntariado','Total',coalesce(sum(horas),0) from public.horas_voluntariado;
revoke all on public.reporte_impacto from anon,authenticated;
grant select on public.reporte_impacto to authenticated;

