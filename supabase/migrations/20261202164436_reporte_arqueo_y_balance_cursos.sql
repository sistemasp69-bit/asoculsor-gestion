
create view public.reporte_arqueo with(security_invoker=true) as
select c.id,c.apertura::date fecha,c.apertura,c.cierre,c.saldo_inicial,
coalesce((select sum(p.importe) from public.pagos p join public.ventas v on v.id=p.venta_id where v.caja_id=c.id and v.estado='pagada' and p.metodo='efectivo'),0) cobros_efectivo,
coalesce((select sum(m.importe) from public.movimientos_caja m where m.caja_id=c.id),0) movimientos_netos,
c.saldo_inicial+coalesce((select sum(p.importe) from public.pagos p join public.ventas v on v.id=p.venta_id where v.caja_id=c.id and v.estado='pagada' and p.metodo='efectivo'),0)+coalesce((select sum(m.importe) from public.movimientos_caja m where m.caja_id=c.id),0) saldo_esperado,
c.saldo_contado from public.cajas c;
revoke all on public.reporte_arqueo from anon,authenticated;
grant select on public.reporte_arqueo to authenticated;

