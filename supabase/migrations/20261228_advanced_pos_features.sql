alter table public.transactions
  add column if not exists payment_method text not null default 'cash' check (payment_method in ('cash', 'qris', 'transfer')),
  add column if not exists order_type text not null default 'takeaway' check (order_type in ('dine_in', 'takeaway')),
  add column if not exists customer_name text,
  add column if not exists table_number text,
  add column if not exists subtotal_amount integer not null default 0 check (subtotal_amount >= 0),
  add column if not exists discount_type text check (discount_type is null or discount_type in ('percent', 'amount')),
  add column if not exists discount_value integer not null default 0 check (discount_value >= 0),
  add column if not exists discount_amount integer not null default 0 check (discount_amount >= 0),
  add column if not exists tax_enabled boolean not null default false,
  add column if not exists tax_amount integer not null default 0 check (tax_amount >= 0);

update public.transactions
set subtotal_amount = total_amount
where subtotal_amount = 0 and total_amount > 0;

create or replace function public.create_pos_transaction(
  p_cash_received integer,
  p_items jsonb,
  p_payment_method text default 'cash',
  p_order_type text default 'takeaway',
  p_customer_name text default null,
  p_table_number text default null,
  p_discount_type text default null,
  p_discount_value integer default 0,
  p_tax_enabled boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cashier_id uuid := auth.uid();
  v_tx_id uuid;
  v_tx_number text;
  v_wib_date text;
  v_next_seq integer;
  v_subtotal_total integer := 0;
  v_discount_amount integer := 0;
  v_after_discount integer := 0;
  v_tax_amount integer := 0;
  v_total integer := 0;
  v_cash_final integer := 0;
  v_change integer := 0;
  v_item jsonb;
  v_product record;
  v_req_qty integer;
  v_temp text;
  v_sugar text;
  v_subtotal integer;
  v_needed_by_product jsonb := '{}'::jsonb;
  v_prod_key text;
  v_prev_qty integer;
  v_clean_customer text := nullif(trim(coalesce(p_customer_name, '')), '');
  v_clean_table text := nullif(trim(coalesce(p_table_number, '')), '');
  v_clean_discount_type text := nullif(trim(coalesce(p_discount_type, '')), '');
  v_safe_discount_val integer := greatest(0, coalesce(p_discount_value, 0));
begin
  if v_cashier_id is null then
    raise exception 'Pengguna belum login.';
  end if;

  if not exists (select 1 from public.profiles where id = v_cashier_id) then
    raise exception 'Profil pengguna tidak ditemukan.';
  end if;

  if p_payment_method not in ('cash', 'qris', 'transfer') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if p_order_type not in ('dine_in', 'takeaway') then
    raise exception 'Tipe pesanan tidak valid.';
  end if;

  if p_order_type <> 'dine_in' then
    v_clean_table := null;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang tidak boleh kosong.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_prod_key := v_item->>'product_id';
    v_req_qty := (v_item->>'quantity')::integer;

    if v_prod_key is null or v_req_qty is null or v_req_qty <= 0 then
      raise exception 'Item keranjang tidak valid.';
    end if;

    v_prev_qty := coalesce((v_needed_by_product->>v_prod_key)::integer, 0);
    v_needed_by_product := jsonb_set(
      v_needed_by_product,
      array[v_prod_key],
      to_jsonb(v_prev_qty + v_req_qty)
    );
  end loop;

  for v_product in
    select p.id, p.name, p.category, p.price, p.stock, p.is_active
    from public.products p
    where p.id in (
      select (key)::uuid from jsonb_each_text(v_needed_by_product)
    )
    order by p.id
    for update
  loop
    if not v_product.is_active then
      raise exception 'Produk "%" sudah dinonaktifkan.', v_product.name;
    end if;

    v_req_qty := (v_needed_by_product->>(v_product.id::text))::integer;
    if v_product.stock < v_req_qty then
      raise exception 'Stok "%" tidak mencukupi (tersisa %).', v_product.name, v_product.stock;
    end if;
  end loop;

  if (
    select count(*)
    from public.products p
    where p.id in (select (key)::uuid from jsonb_each_text(v_needed_by_product))
  ) <> (
    select count(*) from jsonb_each_text(v_needed_by_product)
  ) then
    raise exception 'Ada produk yang tidak ditemukan di database.';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select p.id, p.name, p.category, p.price
    into v_product
    from public.products p
    where p.id = (v_item->>'product_id')::uuid;

    v_req_qty := (v_item->>'quantity')::integer;
    v_subtotal_total := v_subtotal_total + (v_product.price * v_req_qty);
  end loop;

  if v_safe_discount_val > 0 and v_clean_discount_type in ('percent', 'amount') then
    if v_clean_discount_type = 'percent' then
      v_discount_amount := round(v_subtotal_total * least(v_safe_discount_val, 100) / 100.0)::integer;
    else
      v_discount_amount := least(v_safe_discount_val, v_subtotal_total);
    end if;
  else
    v_clean_discount_type := null;
    v_safe_discount_val := 0;
    v_discount_amount := 0;
  end if;

  v_after_discount := greatest(0, v_subtotal_total - v_discount_amount);

  if coalesce(p_tax_enabled, false) then
    v_tax_amount := round(v_after_discount * 0.10)::integer;
  else
    v_tax_amount := 0;
  end if;

  v_total := v_after_discount + v_tax_amount;

  if v_total <= 0 then
    raise exception 'Total transaksi harus lebih dari Rp 0.';
  end if;

  if p_payment_method = 'cash' then
    if p_cash_received is null or p_cash_received < v_total then
      raise exception 'Uang kurang Rp %.', (v_total - coalesce(p_cash_received, 0));
    end if;
    v_cash_final := p_cash_received;
    v_change := p_cash_received - v_total;
  else
    v_cash_final := v_total;
    v_change := 0;
  end if;

  v_wib_date := to_char(now() at time zone 'Asia/Jakarta', 'YYYYMMDD');
  perform pg_advisory_xact_lock(hashtext('trx_' || v_wib_date));

  select count(*) + 1
  into v_next_seq
  from public.transactions
  where to_char(created_at at time zone 'Asia/Jakarta', 'YYYYMMDD') = v_wib_date;

  v_tx_number := 'TRX-' || v_wib_date || '-' || lpad(v_next_seq::text, 3, '0');

  insert into public.transactions (
    transaction_number, cashier_id, payment_method, order_type,
    customer_name, table_number, subtotal_amount, discount_type,
    discount_value, discount_amount, tax_enabled, tax_amount,
    total_amount, cash_received, change_amount
  )
  values (
    v_tx_number, v_cashier_id, p_payment_method, p_order_type,
    v_clean_customer, v_clean_table, v_subtotal_total, v_clean_discount_type,
    v_safe_discount_val, v_discount_amount, coalesce(p_tax_enabled, false), v_tax_amount,
    v_total, v_cash_final, v_change
  )
  returning id into v_tx_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select p.id, p.name, p.category, p.price
    into v_product
    from public.products p
    where p.id = (v_item->>'product_id')::uuid;

    v_req_qty := (v_item->>'quantity')::integer;
    v_subtotal := v_product.price * v_req_qty;

    if v_product.category = 'coffee' then
      v_temp := nullif(v_item->>'temperature', '');
      v_sugar := nullif(v_item->>'sugar_level', '');
      if v_temp not in ('hot', 'cold') or v_sugar not in ('normal', 'less', 'no') then
        raise exception 'Opsi suhu dan gula wajib dipilih untuk "%".', v_product.name;
      end if;
    else
      v_temp := null;
      v_sugar := null;
    end if;

    insert into public.transaction_items (
      transaction_id, product_id, product_name, unit_price,
      quantity, temperature, sugar_level, subtotal
    )
    values (
      v_tx_id, v_product.id, v_product.name, v_product.price,
      v_req_qty, v_temp, v_sugar, v_subtotal
    );
  end loop;

  update public.products p
  set stock = p.stock - (v_needed_by_product->>(p.id::text))::integer,
      updated_at = now()
  where p.id in (select (key)::uuid from jsonb_each_text(v_needed_by_product));

  return jsonb_build_object(
    'transaction_id', v_tx_id,
    'transaction_number', v_tx_number,
    'payment_method', p_payment_method,
    'order_type', p_order_type,
    'customer_name', v_clean_customer,
    'table_number', v_clean_table,
    'subtotal_amount', v_subtotal_total,
    'discount_amount', v_discount_amount,
    'tax_enabled', coalesce(p_tax_enabled, false),
    'tax_amount', v_tax_amount,
    'total_amount', v_total,
    'cash_received', v_cash_final,
    'change_amount', v_change
  );
end;
$$;

revoke all on function public.create_pos_transaction(integer, jsonb, text, text, text, text, text, integer, boolean) from public;
grant execute on function public.create_pos_transaction(integer, jsonb, text, text, text, text, text, integer, boolean) to authenticated;
