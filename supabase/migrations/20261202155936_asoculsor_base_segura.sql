
create table public.profiles(id uuid primary key references auth.users(id), role text not null check(role in ('admin','caja','academico','secretaria','socio')), name text not null);
create table public.socios(id uuid primary key default gen_random_uuid(), documento text unique not null, nombres text not null, nacimiento date, estado_auditivo text, nivel_lsec text, sangre text, emergencia text, carnet text, activo boolean not null default true, user_id uuid unique references auth.users(id));
create table public.cuotas(id uuid primary key default gen_random_uuid(), socio_id uuid not null references public.socios, concepto text not null, vencimiento date not null, importe numeric(12,2) not null check(importe>0), pagado numeric(12,2) not null default 0 check(pagado>=0 and pagado<=importe));
create table public.participaciones(id uuid primary key default gen_random_uuid(), socio_id uuid not null references public.socios, tipo text not null, descripcion text not null, fecha date not null default current_date);
create table public.cursos(id uuid primary key default gen_random_uuid(), codigo text unique not null, nombre text not null, objetivos text, modalidad text check(modalidad in ('presencial','virtual')), cupo_min int not null default 1, cupo_max int not null check(cupo_max>0 and cupo_max>=cupo_min), requisitos text, costo numeric(12,2) not null default 0 check(costo>=0), tarifa_socio numeric(12,2) check(tarifa_socio>=0));
create table public.cohortes(id uuid primary key default gen_random_uuid(), curso_id uuid not null references public.cursos, inicio date not null, horario text, instructor text, interprete text);
create table public.matriculas(id uuid primary key default gen_random_uuid(), cohorte_id uuid not null references public.cohortes, socio_id uuid references public.socios, estudiante text not null, documento text not null, importe numeric(12,2) not null check(importe>=0), estado text not null default 'inscrito' check(estado in ('inscrito','aprobado','retirado')), unique(cohorte_id,documento));
create table public.sesiones(id uuid primary key default gen_random_uuid(), cohorte_id uuid not null references public.cohortes, fecha date not null, tema text);
create table public.asistencias(id uuid primary key default gen_random_uuid(), sesion_id uuid not null references public.sesiones, matricula_id uuid not null references public.matriculas, presente boolean not null, unique(sesion_id,matricula_id));
create table public.evaluaciones(id uuid primary key default gen_random_uuid(), matricula_id uuid not null references public.matriculas, concepto text not null, nota numeric check(nota between 0 and 100), cualitativa text);
create table public.certificados(id uuid primary key default gen_random_uuid(), matricula_id uuid not null references public.matriculas, tipo text not null, hash text unique not null, emitido timestamptz not null default now(), unique(matricula_id,tipo));
create table public.productos(id uuid primary key default gen_random_uuid(), sku text unique not null, nombre text not null, categoria text, stock int not null default 0 check(stock>=0), stock_min int not null default 0 check(stock_min>=0), precio numeric(12,2) not null check(precio>=0), costo_promedio numeric(12,4) not null default 0 check(costo_promedio>=0));
create table public.kardex(id uuid primary key default gen_random_uuid(), producto_id uuid not null references public.productos, cantidad int not null check(cantidad<>0), motivo text not null, costo_unitario numeric(12,4) check(costo_unitario>=0), fecha timestamptz not null default now(), usuario uuid references auth.users);
create table public.cajas(id uuid primary key default gen_random_uuid(), usuario uuid not null references auth.users, apertura timestamptz not null default now(), saldo_inicial numeric(12,2) not null check(saldo_inicial>=0), cierre timestamptz, saldo_contado numeric(12,2) check(saldo_contado>=0));
create unique index caja_abierta_usuario on public.cajas(usuario) where cierre is null;
create table public.ventas(id uuid primary key default gen_random_uuid(), caja_id uuid not null references public.cajas, cliente text not null, fecha timestamptz not null default now(), estado text not null default 'borrador' check(estado in ('borrador','pagada','anulada')));
create table public.venta_detalles(id uuid primary key default gen_random_uuid(), venta_id uuid not null references public.ventas, producto_id uuid references public.productos, cuota_id uuid references public.cuotas, matricula_id uuid references public.matriculas, concepto text not null, cantidad int not null check(cantidad>0), precio numeric(12,2) not null check(precio>=0), iva numeric(5,2) not null default 0 check(iva between 0 and 100));
create table public.pagos(id uuid primary key default gen_random_uuid(), venta_id uuid not null references public.ventas, metodo text not null check(metodo in ('efectivo','transferencia','tarjeta','deposito')), importe numeric(12,2) not null check(importe>0), referencia text, comprobante text);
create table public.movimientos_caja(id uuid primary key default gen_random_uuid(), caja_id uuid not null references public.cajas, concepto text not null, importe numeric(12,2) not null check(importe<>0), fecha timestamptz not null default now());
create table public.comprobantes(id uuid primary key default gen_random_uuid(), venta_id uuid references public.ventas, tipo text not null, numero text unique not null, estado text not null default 'interno', autorizacion_sri text, fecha timestamptz not null default now());
create table public.donaciones(id uuid primary key default gen_random_uuid(), donante text not null, tipo text not null, descripcion text, importe numeric(12,2) check(importe>=0), fecha date not null default current_date);
create table public.proyectos(id uuid primary key default gen_random_uuid(), nombre text not null, descripcion text, activo boolean not null default true);
create table public.voluntarios(id uuid primary key default gen_random_uuid(), nombre text not null, contacto text, area text);
create table public.horas_voluntariado(id uuid primary key default gen_random_uuid(), voluntario_id uuid not null references public.voluntarios, proyecto_id uuid not null references public.proyectos, fecha date not null, horas numeric(6,2) not null check(horas>0 and horas<=24));
create table public.servicios_interpretacion(id uuid primary key default gen_random_uuid(), fecha date not null, beneficiarios int not null check(beneficiarios>=0), horas numeric(6,2) not null check(horas>0), descripcion text);
create table public.auditoria(id bigint generated always as identity primary key, tabla text not null, operacion text not null, usuario uuid, fecha timestamptz not null default now(), ip inet, previo jsonb, nuevo jsonb);
create schema if not exists private;
create function private.rol() returns text language sql stable security definer set search_path='' as $$select role from public.profiles where id=auth.uid()$$;
revoke all on function private.rol() from public;
grant usage on schema private to authenticated;
grant execute on function private.rol() to authenticated;
do $$declare t text; roles text; begin
 for t,roles in select * from (values
 ('profiles','admin'),('socios','admin,secretaria'),('cuotas','admin,caja,secretaria'),('participaciones','admin,secretaria'),('cursos','admin,academico'),('cohortes','admin,academico'),('matriculas','admin,academico,secretaria'),('sesiones','admin,academico'),('asistencias','admin,academico'),('evaluaciones','admin,academico'),('certificados','admin,academico'),('productos','admin,caja'),('kardex','admin,caja'),('cajas','admin,caja'),('ventas','admin,caja'),('venta_detalles','admin,caja'),('pagos','admin,caja'),('movimientos_caja','admin,caja'),('comprobantes','admin,caja'),('donaciones','admin,caja'),('proyectos','admin,secretaria'),('voluntarios','admin,secretaria'),('horas_voluntariado','admin,secretaria'),('servicios_interpretacion','admin,secretaria')) as x(t,r) loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon, authenticated',t);
 execute format('grant select,insert,update on public.%I to authenticated',t);
 execute format('create policy staff_access on public.%I for all to authenticated using ((select private.rol()) = any(string_to_array(%L,'',''))) with check ((select private.rol()) = any(string_to_array(%L,'','')))',t,roles,roles);
 end loop;
end$$;
create policy profile_self on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy socio_self on public.socios for select to authenticated using(user_id=(select auth.uid()));
alter table public.auditoria enable row level security;
revoke all on public.auditoria from anon,authenticated;
grant select on public.auditoria to authenticated;
create policy admin_audit on public.auditoria for select to authenticated using((select private.rol())='admin');
create function private.audit_log() returns trigger language plpgsql security definer set search_path='' as $$begin insert into public.auditoria(tabla,operacion,usuario,ip,previo,nuevo) values(TG_TABLE_NAME,TG_OP,auth.uid(),inet_client_addr(),case when TG_OP='INSERT' then null else to_jsonb(old) end,case when TG_OP='DELETE' then null else to_jsonb(new) end); return null;end$$;
revoke all on function private.audit_log() from public;
do $$declare t text;begin foreach t in array array['productos','kardex','ventas','venta_detalles','pagos','comprobantes','profiles'] loop execute format('create trigger audit_changes after insert or update or delete on public.%I for each row execute function private.audit_log()',t);end loop;end$$;

