begin;
alter table public.pedidos drop constraint if exists pedidos_status_check;
update public.pedidos set status = 'Pago' where status = 'Em produção';
alter table public.pedidos add constraint pedidos_status_check
  check (status in ('Novo','Pago','Pronto','Entregue','Cancelado'));
commit;
