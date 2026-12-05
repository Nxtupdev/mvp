-- ============================================================
-- NXTUP 088 · Demo sin login: dos meses de historia + candados
-- Correr en el SQL Editor del proyecto NXTUP (wxrlhpjiyqnjuujjcozm)
-- ANTES de subir el código de la demo sin login.
--
-- 1) reset_demo_shop() siembra, además del piso en vivo de la 087,
--    60 días de historia: turnos atendidos, clientes que repiten,
--    líneas de cobro y cierres semanales. Stats compara 30 días contra
--    los 30 anteriores, por eso son 60. Las cuentas quedan ENCENDIDAS
--    en la demo: la semana en curso sale "por liquidar".
--    setseed() hace que cada reseteo dé los mismos números (las fechas
--    siempre terminan hoy).
-- 2) demo_guard(): los visitantes entran como el dueño demo sin
--    contraseña, todos a la misma barbería. El trigger les impide lo que
--    rompería la demo para los demás o saldría en la TV pública: borrar
--    o crear la barbería, renombrarla, cambiar el cintillo o el logo,
--    crear, renombrar o borrar barberos y servicios. Solo aplica cuando
--    quien escribe ES el dueño demo (auth.uid()); el reseed, los crons y
--    las rutas del servidor (service role) pasan.
-- 3) nxtup_broadcast_change() (070) se salta las filas cuando la
--    transacción marca nxtup.skip_broadcast. El reseed lo marca mientras
--    borra y siembra la historia: sin esto, cada reseteo (cada 30 min)
--    mandaba ~2.600 mensajes de Realtime al canal de la demo.
-- ============================================================

create or replace function public.nxtup_broadcast_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row    jsonb;
  v_shop   text;
  v_record jsonb;
begin
  if current_setting('nxtup.skip_broadcast', true) = 'on' then
    return null;
  end if;

  v_row := to_jsonb(coalesce(new, old));
  -- `shops` lleva su propio id; el resto, shop_id.
  v_shop := coalesce(v_row->>'shop_id', case when tg_table_name = 'shops' then v_row->>'id' end);
  if v_shop is null then
    return null;
  end if;

  -- Lista BLANCA. Solo las claves que la tabla tiene; un barber_id
  -- nulo (walk-in sin asignar) sí viaja como null, no desaparece.
  -- Un campo nuevo NO sale por el canal salvo que se agregue aquí.
  v_record := '{}'::jsonb
    || case when v_row ? 'id'        then jsonb_build_object('id',        v_row->'id')        else '{}'::jsonb end
    || case when v_row ? 'shop_id'   then jsonb_build_object('shop_id',   v_row->'shop_id')   else '{}'::jsonb end
    || case when v_row ? 'barber_id' then jsonb_build_object('barber_id', v_row->'barber_id') else '{}'::jsonb end
    || case when v_row ? 'status'    then jsonb_build_object('status',    v_row->'status')    else '{}'::jsonb end;

  begin
    perform realtime.send(
      jsonb_build_object(
        'table', tg_table_name,
        'op', tg_op,
        'record', v_record
      ),
      'change',
      'shop:' || v_shop,
      true
    );
  exception when others then
    -- Una falla de Realtime no puede tumbar un check-in.
    null;
  end;
  return null;
end;
$$;

revoke execute on function public.nxtup_broadcast_change() from public, anon, authenticated;

create or replace function reset_demo_shop()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz    text := 'America/New_York';
  v_owner uuid;
  v_shop  uuid;
  b_carlos uuid; b_miguel uuid; b_andres uuid; b_jose uuid;
  c_juan uuid; c_pedro uuid; c_diego uuid;
  c_luis uuid; c_marcos uuid; c_samuel uuid; c_kevin uuid; c_roberto uuid;
  c_angel uuid; c_raul uuid;
  -- historia
  pool_names text[] := array[
    'Alejandro','Andrés','Antonio','Brayan','Bryan','Carlos','César','Christian','Cristian','Daniel',
    'David','Diego','Eduardo','Edwin','Emanuel','Emilio','Enrique','Erick','Fernando','Francisco',
    'Gabriel','Gerardo','Gustavo','Héctor','Hugo','Iván','Jairo','Javier','Jesús','Jhon',
    'Joel','Jonathan','Jorge','José','Josué','Juan','Julián','Kevin','Leonardo','Luis',
    'Manuel','Marco','Mario','Martín','Mateo','Matías','Miguel','Moisés','Nelson','Néstor',
    'Omar','Óscar','Pablo','Pedro','Rafael','Ramón','Ricardo','Roberto','Rodrigo','Rubén',
    'Samuel','Santiago','Saúl','Sebastián','Sergio','Tomás','Víctor','Wilson','Yeison','Alex',
    'Anthony','Brandon','Chris','Dylan','Ethan','Isaac','Jason','Justin','Kenny','Mike'];
  pool_src text[] := array['walk-by','walk-by','google','instagram','friend','friend','tiktok','google'];
  n_pool  int := 80;
  c_ids    uuid[] := '{}';
  s_ids    uuid[];
  s_names  text[];
  s_prices numeric[];
  b_ids    uuid[];
  v_cid    uuid;
  v_eid    uuid;
  v_day    timestamptz;
  v_dow    int;
  v_n      int;
  v_pos    int := 100000;
  v_arr    timestamptz;
  v_call   timestamptz;
  v_done   timestamptz;
  v_bar    uuid;
  v_ci     int;
  v_si     int;
  v_r      float8;
  v_amt    numeric;
  v_week   timestamptz;
  v_wend   timestamptz;
  v_totals jsonb;
  v_sid    uuid;
  d int; k int; i int;
begin
  select id into v_owner from auth.users where email = 'demo@getnxtup.com' limit 1;
  if v_owner is null then
    raise exception 'Falta el usuario demo@getnxtup.com en Auth.';
  end if;

  -- Shop demo con id ESTABLE (no cambia entre resets → URLs fijas)
  select id into v_shop from shops where owner_id = v_owner order by created_at asc limit 1;
  if v_shop is null then
    insert into shops (name, owner_id, is_open, max_queue_size,
                       display_message, display_language, timezone, trusted_public_ip)
    values ('NXTUP Demo', v_owner, true, 20,
            'Bienvenido a NXTUP · turnos en vivo, sin trampa · demo',
            'es', v_tz, null)
    returning id into v_shop;
  else
    update shops set
      name = 'NXTUP Demo', is_open = true, max_queue_size = 20,
      display_message = 'Bienvenido a NXTUP · turnos en vivo, sin trampa · demo',
      display_language = 'es', timezone = v_tz, trusted_public_ip = null
    where id = v_shop;
  end if;
  -- 088: las cuentas por porcentaje se muestran en la demo.
  update shops set tickets_enabled = true, barber_split_percent = 60 where id = v_shop;

  -- Sin broadcast mientras se borra y se siembra la historia (solo esta
  -- transacción); se vuelve a encender antes del piso en vivo.
  perform set_config('nxtup.skip_broadcast', 'on', true);

  delete from settlements   where shop_id = v_shop;
  delete from tickets       where shop_id = v_shop;
  delete from queue_entries where shop_id = v_shop;
  delete from clients       where shop_id = v_shop;
  delete from services      where shop_id = v_shop;
  delete from barbers       where shop_id = v_shop;

  insert into services (shop_id, name, duration_minutes, sort_order, price, active) values
    (v_shop, 'Corte',           30, 10, 25.00, true),
    (v_shop, 'Barba',           15, 20, 15.00, true),
    (v_shop, 'Corte + Barba',   45, 30, 35.00, true),
    (v_shop, 'Corte Niño',      20, 40, 18.00, true),
    (v_shop, 'Delineado',       10, 50, 12.00, true),
    (v_shop, 'Afeitado Toalla', 30, 60, 30.00, true);

  insert into barbers (shop_id, name, status, avatar)
    values (v_shop, 'Carlos', 'busy', 'lion') returning id into b_carlos;
  insert into barbers (shop_id, name, status, avatar)
    values (v_shop, 'José',   'busy', 'scissors') returning id into b_jose;
  insert into barbers (shop_id, name, status, avatar)
    values (v_shop, 'Miguel', 'busy', 'flame') returning id into b_miguel;
  insert into barbers (shop_id, name, status, break_started_at, break_minutes_at_start, avatar)
    values (v_shop, 'Andrés', 'break', now() - interval '3 min', 10, 'crown') returning id into b_andres;

  -- ── Historia: 60 días ────────────────────────────────────────────
  perform setseed(0.42);

  select array_agg(id order by sort_order), array_agg(name order by sort_order),
         array_agg(price order by sort_order)
    into s_ids, s_names, s_prices
    from services where shop_id = v_shop;
  b_ids := array[b_carlos, b_jose, b_miguel, b_andres];

  for i in 1..n_pool loop
    insert into clients (shop_id, phone_number, first_name, referral_source,
                         first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop, '9195' || lpad(i::text, 6, '0'), pool_names[i],
            pool_src[1 + floor(random() * array_length(pool_src, 1))::int],
            now(), now(), 0, case when random() < 0.8 then 'es' else 'en' end)
    returning id into v_cid;
    c_ids := c_ids || v_cid;
  end loop;

  for d in 1..60 loop
    -- medianoche local de ese día
    v_day := (date_trunc('day', now() at time zone v_tz) - d * interval '1 day') at time zone v_tz;
    v_dow := extract(isodow from v_day at time zone v_tz)::int;
    v_n := case
      when v_dow = 1 then 6 + floor(random() * 6)::int          -- lunes flojo
      when v_dow in (5, 6) then 24 + floor(random() * 8)::int   -- viernes y sábado
      else 15 + floor(random() * 8)::int
    end;

    for k in 1..v_n loop
      v_arr  := v_day + interval '9 hours' + random() * interval '10 hours';
      v_call := v_arr + (3 + random() * 22) * interval '1 minute';
      v_done := v_call + (20 + random() * 25) * interval '1 minute';
      v_r := random();
      v_bar := b_ids[case when v_r < 0.32 then 1 when v_r < 0.58 then 2 when v_r < 0.82 then 3 else 4 end];
      -- clientes sesgados: unos pocos vienen muy seguido
      v_ci := 1 + floor(power(random(), 1.6) * n_pool)::int;
      v_r := random();
      v_si := case when v_r < 0.40 then 1 when v_r < 0.65 then 3 when v_r < 0.75 then 2
                   when v_r < 0.85 then 4 when v_r < 0.93 then 5 else 6 end;
      v_amt := s_prices[v_si] + case when random() < 0.08 then 5 else 0 end;

      insert into queue_entries (shop_id, client_id, client_name, client_phone, barber_id,
                                 service_id, position, status, created_at, called_at,
                                 completed_at, arrived_at)
      values (v_shop, c_ids[v_ci], pool_names[v_ci], '9195' || lpad(v_ci::text, 6, '0'), v_bar,
              s_ids[v_si], v_pos, 'done', v_arr, v_call, v_done, v_arr)
      returning id into v_eid;
      v_pos := v_pos + 1;

      insert into tickets (shop_id, barber_id, entry_id, service_id, service_name, amount,
                           list_price, client_name, status, created_at, updated_at)
      values (v_shop, v_bar, v_eid, s_ids[v_si], s_names[v_si], v_amt,
              s_prices[v_si], pool_names[v_ci], 'confirmed', v_done, v_done);
    end loop;
  end loop;

  -- Visitas de cada cliente según lo sembrado
  update clients c set
    total_visits   = h.n,
    first_visit_at = h.first_at,
    last_visit_at  = h.last_at
  from (
    select client_id, count(*) as n, min(created_at) as first_at, max(created_at) as last_at
    from queue_entries where shop_id = v_shop group by client_id
  ) h
  where c.id = h.client_id and c.shop_id = v_shop;
  delete from clients where shop_id = v_shop and total_visits = 0;

  -- Cierres semanales (domingo 9 pm) de las semanas ya terminadas; la
  -- semana en curso queda por liquidar.
  v_week := (date_trunc('week', now() at time zone v_tz) - interval '9 weeks') at time zone v_tz;
  while v_week < (date_trunc('week', now() at time zone v_tz) at time zone v_tz) loop
    v_wend := v_week + interval '7 days';
    select jsonb_agg(jsonb_build_object(
             'barber_id', t.barber_id,
             'name', b.name,
             'percent', 60,
             'count', t.n,
             'total', t.total,
             'barber_part', round(t.total * 0.60, 2),
             'house_part', t.total - round(t.total * 0.60, 2)) order by t.total desc)
      into v_totals
      from (select barber_id, count(*) as n, sum(amount) as total
              from tickets
             where shop_id = v_shop and settlement_id is null
               and created_at >= v_week and created_at < v_wend
             group by barber_id) t
      join barbers b on b.id = t.barber_id;
    if v_totals is not null then
      insert into settlements (shop_id, range_start, range_end, totals, created_at)
      values (v_shop, v_week, v_wend - interval '1 second', v_totals, v_wend - interval '3 hours')
      returning id into v_sid;
      update tickets set settlement_id = v_sid, updated_at = v_wend - interval '3 hours'
       where shop_id = v_shop and settlement_id is null
         and created_at >= v_week and created_at < v_wend;
    end if;
    v_week := v_wend;
  end loop;

  -- ── Piso en vivo de hoy (igual que la 087) ───────────────────────
  -- Con broadcast: las pantallas abiertas de la demo se refrescan solas.
  perform set_config('nxtup.skip_broadcast', 'off', true);

  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000001','Juan',   'google',   now()-interval '40 days', now()-interval '5 days',  4,'es') returning id into c_juan;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000002','Pedro',  'friend',   now()-interval '12 days', now()-interval '2 days',  3,'es') returning id into c_pedro;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000003','Diego',  'walk-by',  now()-interval '6 days',  now()-interval '6 days',  2,'es') returning id into c_diego;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000004','Luis',   'friend',   now()-interval '18 min',  now()-interval '18 min',  1,'es') returning id into c_luis;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000005','Marcos', 'walk-by',  now()-interval '9 min',   now()-interval '9 min',   1,'en') returning id into c_marcos;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000006','Samuel', 'google',   now()-interval '5 min',   now()-interval '5 min',   1,'es') returning id into c_samuel;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000007','Kevin',  'instagram',now()-interval '50 min',  now()-interval '50 min',  1,'es') returning id into c_kevin;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000008','Roberto','tiktok',   now()-interval '70 min',  now()-interval '70 min',  1,'es') returning id into c_roberto;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000010','Ángel',  'walk-by',  now()-interval '30 days', now()-interval '16 min',  5,'es') returning id into c_angel;
  insert into clients (shop_id, phone_number, first_name, referral_source, first_visit_at, last_visit_at, total_visits, preferred_language)
    values (v_shop,'9190000011','Raúl',   'google',   now()-interval '13 min',  now()-interval '13 min',  1,'es') returning id into c_raul;

  insert into queue_entries (shop_id, client_id, client_name, client_phone, barber_id, position, status, created_at, called_at, completed_at, arrived_at) values
    (v_shop, c_juan,   'Juan',   '9190000001', b_carlos, 1, 'done', now()-interval '3 hours',        now()-interval '2 hours 52 min', now()-interval '2 hours 25 min', now()-interval '3 hours'),
    (v_shop, c_pedro,  'Pedro',  '9190000002', b_miguel, 2, 'done', now()-interval '2 hours 20 min', now()-interval '2 hours 10 min', now()-interval '1 hour 48 min',  now()-interval '2 hours 20 min'),
    (v_shop, c_diego,  'Diego',  '9190000003', b_carlos, 3, 'done', now()-interval '95 min',         now()-interval '86 min',         now()-interval '64 min',         now()-interval '95 min'),
    (v_shop, c_roberto,'Roberto','9190000008', b_jose,   4, 'done', now()-interval '70 min',         now()-interval '61 min',         now()-interval '40 min',         now()-interval '70 min'),
    (v_shop, c_kevin,  'Kevin',  '9190000007', b_miguel, 5, 'done', now()-interval '50 min',         now()-interval '43 min',         now()-interval '22 min',         now()-interval '50 min');

  -- Lo cobrado hoy, para que la semana en curso no salga vacía
  insert into tickets (shop_id, barber_id, entry_id, service_id, service_name, amount,
                       list_price, client_name, status, created_at, updated_at)
  select e.shop_id, e.barber_id, e.id, s.id, s.name, s.price, s.price, e.client_name,
         'confirmed', e.completed_at, e.completed_at
    from queue_entries e
    join services s on s.shop_id = e.shop_id and s.name = case e.client_name
      when 'Pedro' then 'Corte + Barba' when 'Diego' then 'Barba' else 'Corte' end
   where e.shop_id = v_shop and e.status = 'done' and e.position < 100;

  insert into queue_entries (shop_id, client_id, client_name, client_phone, barber_id, position, status, created_at, called_at, arrived_at) values
    (v_shop, c_luis,  'Luis',  '9190000004', b_miguel, 6, 'in_progress', now()-interval '18 min', now()-interval '12 min', now()-interval '18 min'),
    (v_shop, c_angel, 'Ángel', '9190000010', b_carlos, 7, 'in_progress', now()-interval '16 min', now()-interval '9 min',  now()-interval '16 min'),
    (v_shop, c_raul,  'Raúl',  '9190000011', b_jose,   8, 'in_progress', now()-interval '13 min', now()-interval '4 min',  now()-interval '13 min');
  insert into queue_entries (shop_id, client_id, client_name, client_phone, position, status, created_at, arrived_at) values
    (v_shop, c_marcos, 'Marcos', '9190000005', 9,  'waiting', now()-interval '9 min', now()-interval '9 min'),
    (v_shop, c_samuel, 'Samuel', '9190000006', 10, 'waiting', now()-interval '5 min', now()-interval '5 min');
  insert into queue_entries (shop_id, client_name, client_phone, position, status, created_at, mamacita_entry_id, check_in_code, eta_at)
    values (v_shop, 'Jesús', '9190000009', 11, 'waiting', now()-interval '6 min', gen_random_uuid(), 'A7K2', now()+interval '12 min');

  return v_shop;
end;
$$;

revoke execute on function reset_demo_shop() from public, anon, authenticated;
grant execute on function reset_demo_shop() to service_role;

-- ── Candados de la demo ─────────────────────────────────────────────
create or replace function demo_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_demo  uuid := '8581694a-71db-4185-a2ca-d662877d507a';
  v_owner uuid;
  v_shop  uuid;
  v_msg   text := 'En la demo esto no se puede cambiar. Prueba lo demás: se reinicia sola cada 30 minutos.';
begin
  -- Reseed, crons y rutas del servidor (service role) no traen usuario.
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  select owner_id into v_owner from shops where id = v_demo;
  if v_owner is null or auth.uid() <> v_owner then
    return coalesce(new, old);
  end if;

  if tg_table_name = 'shops' then
    if tg_op = 'INSERT' then
      raise exception '%', v_msg using errcode = 'P0001';
    end if;
    if tg_op = 'DELETE' then
      if old.id = v_demo then
        raise exception '%', v_msg using errcode = 'P0001';
      end if;
      return old;
    end if;
    if new.id <> v_demo then
      return new;
    end if;
    if new.name is distinct from old.name
       or new.display_message is distinct from old.display_message
       or new.logo_url is distinct from old.logo_url
       or new.owner_id is distinct from old.owner_id
       or new.trial_ends_at is distinct from old.trial_ends_at
       or new.address is distinct from old.address
       or new.owner_whatsapp is distinct from old.owner_whatsapp then
      raise exception '%', v_msg using errcode = 'P0001';
    end if;
    return new;
  end if;

  -- barbers y services
  if tg_op = 'DELETE' then
    v_shop := old.shop_id;
  else
    v_shop := new.shop_id;
  end if;
  if v_shop <> v_demo then
    return coalesce(new, old);
  end if;
  if tg_op in ('INSERT', 'DELETE') then
    raise exception '%', v_msg using errcode = 'P0001';
  end if;
  if new.name is distinct from old.name then
    raise exception '%', v_msg using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function demo_guard() from public, anon, authenticated;

drop trigger if exists demo_guard on shops;
create trigger demo_guard before insert or update or delete on shops
  for each row execute function demo_guard();
drop trigger if exists demo_guard on barbers;
create trigger demo_guard before insert or update or delete on barbers
  for each row execute function demo_guard();
drop trigger if exists demo_guard on services;
create trigger demo_guard before insert or update or delete on services
  for each row execute function demo_guard();

-- Aplicar ya (no esperar al próximo reseed de 30 min)
select public.reset_demo_shop();

-- ── Verificación ────────────────────────────────────────────────────
select
  (select count(*) from queue_entries where shop_id = '8581694a-71db-4185-a2ca-d662877d507a' and status = 'done') as turnos_atendidos,
  (select count(*) from clients       where shop_id = '8581694a-71db-4185-a2ca-d662877d507a') as clientes,
  (select count(*) from tickets       where shop_id = '8581694a-71db-4185-a2ca-d662877d507a') as lineas_cobro,
  (select count(*) from settlements   where shop_id = '8581694a-71db-4185-a2ca-d662877d507a') as cierres,
  (select count(*) from tickets       where shop_id = '8581694a-71db-4185-a2ca-d662877d507a' and settlement_id is null) as por_liquidar;
