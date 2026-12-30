-- Deliberately public read-only synthetic demo table; never store client data.
create table public.demo_orders (
  number text primary key,
  customer text not null,
  status text not null check (status in ('new','confirmed','shipped','completed','cancelled')),
  total_cents integer not null check (total_cents >= 0)
);
alter table public.demo_orders enable row level security;
revoke all on public.demo_orders from anon, authenticated;
grant select on public.demo_orders to anon, authenticated;
create policy demo_orders_read on public.demo_orders for select to anon, authenticated using (true);
insert into public.demo_orders (number,customer,status,total_cents) values
('OD-2001','Distribuidora Aurora','new',11910),
('OD-2002','Ferretería Los Cedros','confirmed',21620),
('OD-2003','Panadería Montecarlo','shipped',22420),
('OD-2004','Clínica Veterinaria Patitas','completed',4580),
('OD-2005','Librería El Faro','cancelled',11360),
('OD-2006','Taller Mecánico Ruiz','new',10470);
