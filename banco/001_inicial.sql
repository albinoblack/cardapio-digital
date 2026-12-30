-- Cardápio digital: tabelas, regras de acesso e funções.
-- Clientes do restaurante nunca leem tabelas direto; só chamam as funções públicas.

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table public.casas (
  id uuid primary key default gen_random_uuid(),
  dono uuid not null unique references auth.users (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  menu jsonb not null check (jsonb_typeof(menu) = 'object' and pg_column_size(menu) < 600000),
  v integer not null default 1,
  n integer not null default 0,
  criado timestamptz not null default now()
);

create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  casa uuid not null references public.casas (id) on delete cascade,
  n integer not null,
  mesa text not null check (length(mesa) between 1 and 30),
  nome text not null default '' check (length(nome) <= 40),
  st smallint not null default 0 check (st between 0 and 3),
  taxa numeric(10,2) not null default 0,
  linhas jsonb not null,
  criado timestamptz not null default now()
);
create index pedidos_casa_criado on public.pedidos (casa, criado desc);

create table privado.convites (codigo text primary key, casa uuid references public.casas (id) on delete set null, criado timestamptz not null default now());
create table privado.tentativas (chave text not null, em timestamptz not null default now());
create index tentativas_chave on privado.tentativas (chave, em);

alter table public.casas enable row level security;
alter table public.pedidos enable row level security;
alter table privado.convites enable row level security;
alter table privado.tentativas enable row level security;
revoke all on public.casas, public.pedidos from anon, authenticated;
grant select on public.casas, public.pedidos to authenticated;
create policy "dono le a propria casa" on public.casas for select to authenticated using (dono = (select auth.uid()));
create policy "dono le os proprios pedidos" on public.pedidos for select to authenticated
  using (casa in (select id from public.casas where dono = (select auth.uid())));

-- Gera um convite de uso único. Só pelo SQL Editor: select novo_convite();
create function public.novo_convite() returns text language plpgsql security definer set search_path = '' as $$
declare c text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
begin insert into privado.convites (codigo) values (c); return c; end $$;

-- Limite simples por chave.
create function privado.limite(p_chave text, p_max integer, p_janela interval) returns void language plpgsql set search_path = '' as $$
begin
  delete from privado.tentativas where em < now() - interval '1 day';
  if (select count(*) from privado.tentativas where chave = p_chave and em > now() - p_janela) >= p_max then
    raise exception 'Muitas tentativas. Espere alguns minutos.' using errcode = 'P0001';
  end if;
  insert into privado.tentativas (chave) values (p_chave);
end $$;

create function public.cria_casa(p_nome text, p_convite text) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); s text; nova uuid; nome text := left(btrim(p_nome), 40); cod text := upper(btrim(coalesce(p_convite, '')));
begin
  if u is null then raise exception 'Entre na sua conta.'; end if;
  if coalesce(nome, '') = '' then raise exception 'Escreva o nome da casa.'; end if;
  if exists (select 1 from public.casas where dono = u) then raise exception 'Esta conta já tem uma casa.'; end if;
  perform 1 from privado.convites where codigo = cod and casa is null for update;
  if not found then raise exception 'Código de convite inválido ou já usado.'; end if;
  s := btrim(left(regexp_replace(translate(lower(nome), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn'), '[^a-z0-9]+', '-', 'g'), 30), '-');
  if s = '' then s := 'casa'; end if;
  if exists (select 1 from public.casas where slug = s) then s := s || '-' || substr(md5(gen_random_uuid()::text), 1, 5); end if;
  insert into public.casas (dono, slug, menu) values (u, s, jsonb_build_object(
    'shop', jsonb_build_object('name', nome, 'line', '', 'hours', '', 'open', true, 'mode', 'ver', 'fee', false, 'zap', '', 'cor', '#c81e2c', 'logo', '', 'capa', ''),
    'cats', '[{"id":"c1","name":"Pratos","tr":{}},{"id":"c2","name":"Bebidas","tr":{}}]'::jsonb, 'items', '[]'::jsonb)) returning id into nova;
  update privado.convites set casa = nova where codigo = cod;
end $$;

-- Salva só se ninguém salvou antes (p_v é a versão que o painel tinha). Devolve a versão nova, ou nulo em conflito.
create function public.salva_menu(p_v integer, p_menu jsonb) returns integer language plpgsql security definer set search_path = '' as $$
declare r integer;
begin
  if jsonb_typeof(p_menu->'shop') is distinct from 'object' or jsonb_typeof(p_menu->'cats') is distinct from 'array' or jsonb_typeof(p_menu->'items') is distinct from 'array' then
    raise exception 'Cardápio inválido.';
  end if;
  update public.casas set menu = jsonb_build_object('shop', p_menu->'shop', 'cats', p_menu->'cats', 'items', p_menu->'items'), v = v + 1
    where dono = auth.uid() and v = p_v returning v into r;
  return r;
end $$;

create function public.cardapio(p_slug text) returns jsonb language sql stable security definer set search_path = '' as $$
  select menu from public.casas where slug = p_slug $$;

-- O preço vem sempre do cardápio salvo, nunca do celular do cliente.
create function public.faz_pedido(p_slug text, p_mesa text, p_nome text, p_servico boolean, p_linhas jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.casas; l jsonb; i jsonb; t jsonb; x jsonb; nomes text[]; e text; q integer; preco numeric; soma numeric := 0; saida jsonb := '[]'; num integer; pid uuid; tx numeric := 0; ip text;
begin
  select * into c from public.casas where slug = p_slug;
  if not found then raise exception 'Cardápio não encontrado.'; end if;
  if c.menu #>> '{shop,open}' is distinct from 'true' or c.menu #>> '{shop,mode}' is distinct from 'mesa' then raise exception 'A casa não está recebendo pedidos por aqui agora.'; end if;
  if btrim(coalesce(p_mesa, '')) = '' then raise exception 'Informe a mesa ou o quarto.'; end if;
  if jsonb_typeof(p_linhas) is distinct from 'array' or jsonb_array_length(p_linhas) not between 1 and 40 then raise exception 'O pedido está vazio ou grande demais.'; end if;
  ip := coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', 'sem-ip');
  perform privado.limite('pedido|' || c.id || '|' || md5(ip), 12, interval '10 minutes');
  perform privado.limite('casa|' || c.id, 150, interval '10 minutes');
  for l in select * from jsonb_array_elements(p_linhas) loop
    select it into i from jsonb_array_elements(c.menu->'items') it where it->>'id' = l->>'id' limit 1;
    if i is null or i->>'on' is distinct from 'true' then raise exception 'Um item do pedido acabou. Confira o pedido.'; end if;
    if coalesce(l->>'q', '') !~ '^[0-9]{1,2}$' or (l->>'q')::integer not between 1 and 50 then raise exception 'Quantidade inválida.'; end if;
    q := (l->>'q')::integer; nomes := '{}'; t := null;
    if jsonb_typeof(i->'sizes') = 'array' and jsonb_array_length(i->'sizes') > 0 then
      select z into t from jsonb_array_elements(i->'sizes') z where z->>'n' = l->>'size' limit 1;
      if t is null then raise exception 'O cardápio mudou. Confira o pedido.'; end if;
      preco := (t->>'p')::numeric;
    else preco := (i->>'price')::numeric; end if;
    if jsonb_typeof(l->'extras') = 'array' then
      for e in select distinct value from jsonb_array_elements_text(l->'extras') loop
        x := null;
        if jsonb_typeof(i->'extras') = 'array' then select z into x from jsonb_array_elements(i->'extras') z where z->>'n' = e limit 1; end if;
        if x is null then raise exception 'O cardápio mudou. Confira o pedido.'; end if;
        preco := preco + (x->>'p')::numeric; nomes := nomes || e;
      end loop;
    end if;
    if preco is null or preco < 0 then raise exception 'Preço inválido no cardápio.'; end if;
    preco := round(preco, 2); soma := soma + preco * q;
    saida := saida || jsonb_build_object('q', q, 'name', left(i->>'name', 60), 'size', coalesce(t->>'n', ''), 'extras', to_jsonb(nomes), 'obs', left(coalesce(l->>'obs', ''), 140), 'price', preco);
  end loop;
  if p_servico and c.menu #>> '{shop,fee}' = 'true' then tx := round(soma * 0.1, 2); end if;
  update public.casas set n = n + 1 where id = c.id returning n into num;
  insert into public.pedidos (casa, n, mesa, nome, taxa, linhas) values (c.id, num, left(btrim(p_mesa), 30), left(btrim(coalesce(p_nome, '')), 40), tx, saida) returning id into pid;
  return jsonb_build_object('id', pid, 'n', num, 'st', 0, 'total', soma + tx);
end $$;

create function public.etapa_pedido(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('n', n, 'st', st) from public.pedidos where id = p_id $$;

create function public.avanca_pedido(p_id uuid, p_st integer) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_st not between 1 and 3 then raise exception 'Etapa inválida.'; end if;
  update public.pedidos p set st = p_st from public.casas c where p.id = p_id and c.id = p.casa and c.dono = auth.uid() and p.st < p_st;
  return found;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.cardapio(text), public.faz_pedido(text, text, text, boolean, jsonb), public.etapa_pedido(uuid) to anon, authenticated;
grant execute on function public.cria_casa(text, text), public.salva_menu(integer, jsonb), public.avanca_pedido(uuid, integer) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('fotos', 'fotos', true, 700000, array['image/jpeg']);
create policy "dono envia fotos na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.casas where dono = (select auth.uid())));
