-- Pedidos sem duplicidade, aviso de mudança de preço, cancelamento, histórico e indicadores.
-- Rode uma vez, inteiro, depois do 001. Não apaga dados e o site publicado antes dele continua funcionando.
begin;

-- 1. Colunas novas. Etapas: 0 recebido, 1 em preparo, 2 pronto, 3 entregue, 4 cancelado.
alter table public.pedidos
  add column chave uuid,
  add column preparo timestamptz,
  add column pronto timestamptz,
  add column entregue timestamptz,
  add column cancelado timestamptz,
  add column motivo text not null default '' check (length(motivo) <= 140);
alter table public.pedidos drop constraint pedidos_st_check;
alter table public.pedidos add constraint pedidos_st_check check (st between 0 and 4);

-- Pedidos entregues antes deste script não têm a hora da entrega; vale a hora em que foram feitos.
update public.pedidos set entregue = criado where st = 3;

create unique index pedidos_casa_chave on public.pedidos (casa, chave) where chave is not null;
create index pedidos_abertos on public.pedidos (casa, criado) where st < 3;
create index pedidos_entregues on public.pedidos (casa, entregue) where st = 3;

-- 2. Apoio
create function privado.fuso(p_menu jsonb) returns text language sql immutable set search_path = '' as $$
  select case when p_menu #>> '{shop,fuso}' in ('America/Noronha', 'America/Sao_Paulo', 'America/Manaus', 'America/Rio_Branco')
    then p_menu #>> '{shop,fuso}' else 'America/Sao_Paulo' end $$;

create function privado.total_pedido(p public.pedidos) returns numeric language sql immutable set search_path = '' as $$
  select p.taxa + coalesce(sum((l->>'q')::integer * (l->>'price')::numeric), 0) from jsonb_array_elements(p.linhas) l $$;

create function privado.pedido_json(p public.pedidos) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'n', p.n, 'mesa', p.mesa, 'nome', p.nome, 'st', p.st, 'taxa', p.taxa, 'linhas', p.linhas, 'total', privado.total_pedido(p),
    'criado', p.criado, 'preparo', p.preparo, 'pronto', p.pronto, 'entregue', p.entregue, 'cancelado', p.cancelado, 'motivo', p.motivo) $$;

-- 3. Pedido do cliente.
-- p_chave: identifica a tentativa. A mesma chave devolve sempre o pedido original, sem criar outro.
-- "preco" em cada linha e p_total: o que o cliente viu. Servem só para comparar; o preço gravado vem sempre do cardápio salvo.
drop function public.faz_pedido(text, text, text, boolean, jsonb);
create function public.faz_pedido(p_slug text, p_mesa text, p_nome text, p_servico boolean, p_linhas jsonb, p_chave uuid default null, p_total numeric default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.casas; ja public.pedidos; l jsonb; i jsonb; t jsonb; x jsonb; nomes text[]; e text; q integer; preco numeric; soma numeric := 0; saida jsonb := '[]'; num integer; pid uuid; tx numeric := 0; ip text; mudou boolean := false;
begin
  select * into c from public.casas where slug = p_slug;
  if not found then raise exception 'Cardápio não encontrado.'; end if;
  if p_chave is not null then
    -- Dois envios da mesma tentativa ao mesmo tempo: o segundo espera e encontra o pedido do primeiro.
    perform pg_advisory_xact_lock(hashtextextended(c.id::text || p_chave::text, 0));
    select * into ja from public.pedidos where casa = c.id and chave = p_chave;
    if found then return jsonb_build_object('id', ja.id, 'n', ja.n, 'st', ja.st, 'total', privado.total_pedido(ja), 'repetido', true); end if;
  end if;
  if c.menu #>> '{shop,open}' is distinct from 'true' or c.menu #>> '{shop,mode}' is distinct from 'mesa' or c.menu #>> '{shop,pub}' = 'false' then
    raise exception 'A casa não está recebendo pedidos por aqui agora.';
  end if;
  if btrim(coalesce(p_mesa, '')) = '' then raise exception 'Informe a mesa ou o quarto.'; end if;
  if jsonb_typeof(p_linhas) is distinct from 'array' or jsonb_array_length(p_linhas) not between 1 and 40 then raise exception 'O pedido está vazio ou grande demais.'; end if;
  ip := coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', 'sem-ip');
  -- Todos no Wi-Fi da casa chegam com o mesmo endereço, por isso o limite por endereço não pode ser apertado.
  perform privado.limite('pedido|' || c.id || '|' || md5(ip), 60, interval '10 minutes');
  perform privado.limite('casa|' || c.id, 150, interval '10 minutes');
  for l in select * from jsonb_array_elements(p_linhas) loop
    i := null;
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
    if jsonb_typeof(l->'preco') = 'number' and round((l->>'preco')::numeric, 2) <> preco then mudou := true; end if;
    saida := saida || jsonb_build_object('q', q, 'name', left(i->>'name', 60), 'size', coalesce(t->>'n', ''), 'extras', to_jsonb(nomes), 'obs', left(coalesce(l->>'obs', ''), 140), 'price', preco);
  end loop;
  if p_servico and c.menu #>> '{shop,fee}' = 'true' then tx := round(soma * 0.1, 2); end if;
  if mudou or (p_total is not null and abs(p_total - soma - tx) > 0.01) then return jsonb_build_object('mudou', true, 'total', soma + tx); end if;
  update public.casas set n = n + 1 where id = c.id returning n into num;
  insert into public.pedidos (casa, n, mesa, nome, taxa, linhas, chave) values (c.id, num, left(btrim(p_mesa), 30), left(btrim(coalesce(p_nome, '')), 40), tx, saida, p_chave) returning id into pid;
  return jsonb_build_object('id', pid, 'n', num, 'st', 0, 'total', soma + tx);
end $$;

-- Pergunta se uma tentativa sem resposta chegou a virar pedido.
create function public.pedido_da_chave(p_slug text, p_chave uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'n', p.n, 'st', p.st) from public.pedidos p join public.casas c on c.id = p.casa where c.slug = p_slug and p.chave = p_chave $$;

-- 4. Painel: pedidos
-- Todos os abertos, sem limite de quantidade. p_sig é a última versão recebida; se nada mudou, volta só a assinatura.
create function public.pedidos_abertos(p_sig text default '') returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c uuid; s text;
begin
  select id into c from public.casas where dono = auth.uid();
  if c is null then raise exception 'Entre na sua conta.'; end if;
  select md5(coalesce(string_agg(id::text || st, ',' order by criado, id), '')) into s from public.pedidos where casa = c and st < 3;
  if s = p_sig then return jsonb_build_object('sig', s); end if;
  return jsonb_build_object('sig', s, 'pedidos', (select coalesce(jsonb_agg(privado.pedido_json(p) order by p.criado, p.id), '[]') from public.pedidos p where p.casa = c and p.st < 3));
end $$;

-- Entregues e cancelados, do mais novo para o mais antigo. Para a página seguinte, passe a hora e o id do último recebido.
create function public.historico_pedidos(p_busca text default '', p_st integer default null, p_antes timestamptz default null, p_id uuid default null, p_limite integer default 20)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c uuid; b text := btrim(coalesce(p_busca, '')); lim integer := least(greatest(coalesce(p_limite, 20), 1), 50); r jsonb;
begin
  select id into c from public.casas where dono = auth.uid();
  if c is null then raise exception 'Entre na sua conta.'; end if;
  select coalesce(jsonb_agg(privado.pedido_json(x::public.pedidos) order by x.criado desc, x.id desc), '[]') into r from (
    select p.* from public.pedidos p where p.casa = c and p.st >= 3 and (p_st is null or p.st = p_st)
      and (p_antes is null or (p.criado, p.id) < (p_antes, p_id))
      and (b = '' or p.n::text = ltrim(b, '#') or position(lower(b) in lower(p.mesa)) > 0 or position(lower(b) in lower(p.nome)) > 0
        or exists (select 1 from jsonb_array_elements(p.linhas) l where position(lower(b) in lower(l->>'name')) > 0))
    order by p.criado desc, p.id desc limit lim + 1) x;
  return jsonb_build_object('mais', jsonb_array_length(r) > lim, 'pedidos', case when jsonb_array_length(r) > lim then r - lim else r end);
end $$;

-- Só muda se o pedido ainda está na etapa que a tela mostrava (p_de). Assim, dois aparelhos não avançam o mesmo pedido duas vezes.
create function public.muda_pedido(p_id uuid, p_de integer, p_st integer, p_motivo text default '') returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.pedidos; m text := left(btrim(coalesce(p_motivo, '')), 140);
begin
  if p_st not between 0 and 4 or p_de not between 0 and 3 or p_st = p_de then raise exception 'Etapa inválida.'; end if;
  if p_st = 4 and p_de > 2 then raise exception 'Um pedido entregue não pode ser cancelado.'; end if;
  if p_st = 4 and m = '' then raise exception 'Escreva o motivo do cancelamento.'; end if;
  update public.pedidos p set st = p_st,
    preparo = case when p_st = 4 then p.preparo when p_st >= 1 then coalesce(p.preparo, now()) end,
    pronto = case when p_st = 4 then p.pronto when p_st >= 2 then coalesce(p.pronto, now()) end,
    entregue = case when p_st = 3 then now() end,
    cancelado = case when p_st = 4 then now() end,
    motivo = case when p_st = 4 then m else '' end
    from public.casas c where p.id = p_id and c.id = p.casa and c.dono = auth.uid() and p.st = p_de returning p.* into r;
  if found then return jsonb_build_object('ok', true, 'st', r.st); end if;
  select p.* into r from public.pedidos p join public.casas c on c.id = p.casa where p.id = p_id and c.dono = auth.uid();
  if not found then raise exception 'Pedido não encontrado.'; end if;
  return jsonb_build_object('ok', false, 'st', r.st);
end $$;

-- Continua valendo para o painel antigo, agora com a hora de cada etapa.
create or replace function public.avanca_pedido(p_id uuid, p_st integer) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_st not between 1 and 3 then raise exception 'Etapa inválida.'; end if;
  update public.pedidos p set st = p_st, preparo = coalesce(p.preparo, now()), pronto = case when p_st >= 2 then coalesce(p.pronto, now()) end, entregue = case when p_st = 3 then now() end
    from public.casas c where p.id = p_id and c.id = p.casa and c.dono = auth.uid() and p.st < p_st;
  return found;
end $$;

-- 5. Painel: indicadores calculados com todos os pedidos, no fuso da casa. p_dias: 1 (hoje), 7 ou 30.
create function public.resumo_pedidos(p_dias integer default 1) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare c public.casas; z text; hoje date; ini timestamptz; g date; r jsonb;
begin
  select * into c from public.casas where dono = auth.uid();
  if not found then raise exception 'Entre na sua conta.'; end if;
  if p_dias not in (1, 7, 30) then raise exception 'Período inválido.'; end if;
  z := privado.fuso(c.menu); hoje := (now() at time zone z)::date;
  ini := (hoje - (p_dias - 1))::timestamp at time zone z;
  g := hoje - (greatest(p_dias, 7) - 1);
  select jsonb_build_object(
    'hoje', hoje,
    'algum', exists (select 1 from public.pedidos where casa = c.id),
    'andamento', (select count(*) from public.pedidos where casa = c.id and st < 3),
    'cancelados', (select count(*) from public.pedidos where casa = c.id and st = 4 and cancelado >= ini),
    'entregues', (select count(*) from public.pedidos where casa = c.id and st = 3 and entregue >= ini),
    'valor', (select coalesce(sum(privado.total_pedido(p)), 0) from public.pedidos p where p.casa = c.id and p.st = 3 and p.entregue >= ini),
    'dias', (select jsonb_agg(jsonb_build_object('d', d::date, 'valor', coalesce(v, 0), 'n', coalesce(k, 0)) order by d) from generate_series(g::timestamp, hoje::timestamp, interval '1 day') d
      left join (select (p.entregue at time zone z)::date dia, sum(privado.total_pedido(p)) v, count(*) k from public.pedidos p
        where p.casa = c.id and p.st = 3 and p.entregue >= g::timestamp at time zone z group by 1) t on t.dia = d::date),
    'produtos', (select coalesce(jsonb_agg(jsonb_build_object('nome', nome, 'q', q) order by q desc, nome), '[]') from (
      select l->>'name' nome, sum((l->>'q')::integer) q from public.pedidos p, jsonb_array_elements(p.linhas) l
        where p.casa = c.id and p.st = 3 and p.entregue >= ini group by 1 order by 2 desc, 1 limit 5) t),
    'recentes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'n', n, 'mesa', mesa, 'nome', nome, 'st', st, 'criado', criado, 'total', total) order by criado desc), '[]') from (
      select p.id, p.n, p.mesa, p.nome, p.st, p.criado, privado.total_pedido(p) total from public.pedidos p where p.casa = c.id order by p.criado desc limit 5) t)
  ) into r;
  return r;
end $$;

-- 6. Acesso: o visitante só faz e acompanha pedidos; o resto exige conta e olha só a própria casa.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.cardapio(text), public.faz_pedido(text, text, text, boolean, jsonb, uuid, numeric), public.pedido_da_chave(text, uuid), public.etapa_pedido(uuid) to anon, authenticated;
grant execute on function public.cria_casa(text, text), public.salva_menu(integer, jsonb), public.avanca_pedido(uuid, integer), public.muda_pedido(uuid, integer, integer, text),
  public.pedidos_abertos(text), public.historico_pedidos(text, integer, timestamptz, uuid, integer), public.resumo_pedidos(integer) to authenticated;

notify pgrst, 'reload schema';
commit;
