begin;
create table public.clientes (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 nome text not null check (length(trim(nome))>0), telefone text not null default '', instagram text not null default '', observacoes text not null default '',
 legacy_key text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id, owner_id), unique(owner_id,legacy_key)
);
create table public.pedidos (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 cliente_id uuid not null, descricao text not null default '', valor numeric(12,2) not null check(valor>=0), valor_pago numeric(12,2) not null default 0 check(valor_pago>=0 and valor_pago<=valor),
 data_pedido date not null default current_date, data_entrega date,
 status text not null default 'Novo' check(status in ('Novo','Em produção','Pronto','Entregue','Cancelado')),
 observacoes text not null default '', forma_pagamento text not null default '', prioridade text not null default 'Normal' check(prioridade in ('Normal','Alta')),
 imagem_path text check(imagem_path is null or split_part(imagem_path,'/',1)=owner_id::text), legacy_id text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 foreign key(cliente_id,owner_id) references public.clientes(id,owner_id) on delete restrict,
 unique(owner_id,legacy_id)
);
create index clientes_owner_nome on public.clientes(owner_id,nome);
create index pedidos_owner_entrega on public.pedidos(owner_id,data_entrega);
create index pedidos_owner_status on public.pedidos(owner_id,status);
create index pedidos_cliente on public.pedidos(cliente_id,owner_id);
create function public.set_updated_at() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at=now(); return new; end; $$;
create trigger clientes_updated before update on public.clientes for each row execute function public.set_updated_at();
create trigger pedidos_updated before update on public.pedidos for each row execute function public.set_updated_at();
alter table public.clientes enable row level security;
alter table public.pedidos enable row level security;
create policy clientes_owner on public.clientes for all to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create policy pedidos_owner on public.pedidos for all to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
grant select,insert,update,delete on public.clientes,public.pedidos to authenticated;
revoke all on public.clientes,public.pedidos from anon;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('pedido-imagens','pedido-imagens',false,10485760,array['image/jpeg','image/png','image/webp']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy imagens_read on storage.objects for select to authenticated using(bucket_id='pedido-imagens' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy imagens_insert on storage.objects for insert to authenticated with check(bucket_id='pedido-imagens' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy imagens_update on storage.objects for update to authenticated using(bucket_id='pedido-imagens' and (storage.foldername(name))[1]=(select auth.uid())::text) with check(bucket_id='pedido-imagens' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy imagens_delete on storage.objects for delete to authenticated using(bucket_id='pedido-imagens' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
