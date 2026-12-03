-- Schema applied to existing Supabase project bscfydioobfchbfjhjki.
-- Non-destructive: keeps existing products, orders and staff. Configurable flavor selection per drink.
ALTER TABLE public.menu_products ADD COLUMN IF NOT EXISTS flavor_options text[] NOT NULL DEFAULT '{}'::text[];
UPDATE public.menu_products SET flavor_options=ARRAY['Laranja','Acerola','Maracujá','Abacaxi','Goiaba']::text[] WHERE id='f6ed1fc6-f277-4390-b3ea-69a132ec1a4d' AND coalesce(array_length(flavor_options,1),0)=0;
UPDATE public.menu_products SET flavor_options=ARRAY['Banana','Morango','Mamão','Abacate','Mista']::text[] WHERE id='34ac3417-c260-4a57-90a7-25fff3a67d03' AND coalesce(array_length(flavor_options,1),0)=0;
-- RPC validates against the restaurant's own configured flavors; writes per-line note to order_items.
CREATE OR REPLACE FUNCTION ementa_private.place_order(p_qr uuid, p_items jsonb, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l public.service_locations%rowtype; r public.restaurants%rowtype;
  v_order uuid; v_receipt uuid; v_item jsonb; v_prod public.menu_products%rowtype; v_qty int; v_total numeric(10,2):=0; v_count int; v_flavor text;
begin
 select * into l from public.service_locations where qr_token=p_qr for update;
 if not found then raise exception 'QR inválido'; end if;
 select * into r from public.restaurants where id=l.restaurant_id;
 if (r.status<>'active' and not (r.is_demo and r.status='trial')) then raise exception 'Estabelecimento não habilitado para pedido público'; end if;
 if l.status in ('awaiting_payment','unavailable','bill_requested') then raise exception 'Mesa indisponível'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Lista inválida'; end if;
 v_count=jsonb_array_length(p_items); if v_count<1 or v_count>20 then raise exception 'Quantidade inválida'; end if;
 if exists(select 1 from public.orders where location_id=l.id and created_at>now()-interval '5 seconds') then raise exception 'Aguarde alguns segundos'; end if;
 insert into public.orders(restaurant_id,location_id,status,customer_note) values(l.restaurant_id,l.id,'received',left(coalesce(p_note,''),500))
 returning id,receipt_token into v_order,v_receipt;
 for v_item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(v_item)<>'object' or coalesce(v_item->>'quantity','') !~ '^[0-9]{1,2}$' then raise exception 'Item inválido'; end if;
  v_qty=(v_item->>'quantity')::int;
  if v_qty<1 or v_qty>20 then raise exception 'Quantidade inválida'; end if;
  select * into v_prod from public.menu_products where id=(v_item->>'product_id')::uuid and restaurant_id=l.restaurant_id and available;
  if not found then raise exception 'Produto indisponível'; end if;
  v_flavor=btrim(coalesce(v_item->>'flavor',''));
  if coalesce(array_length(v_prod.flavor_options,1),0)>0 then
    if v_flavor='' or not (v_flavor=any(v_prod.flavor_options)) then raise exception 'Selecione um sabor válido para %', v_prod.name; end if;
  elsif v_flavor<>'' then
    raise exception 'Produto não possui opção de sabor';
  end if;
  v_total=v_total+v_prod.price*v_qty;
  insert into public.order_items(restaurant_id,order_id,product_id,product_name,quantity,unit_price,station,notes)
  values(l.restaurant_id,v_order,v_prod.id,v_prod.name,v_qty,v_prod.price,
   case when exists(select 1 from public.menu_categories c where c.id=v_prod.category_id and lower(c.name)='bebidas') then 'bar' else 'kitchen' end,
   case when v_flavor<>'' then 'Sabor: '||v_flavor else null end);
 end loop;
 if v_total>10000 then raise exception 'Limite excedido'; end if;
 update public.orders set total=v_total where id=v_order;
 update public.service_locations set status='occupied' where id=l.id;
 return jsonb_build_object('id',v_order,'receipt_token',v_receipt,'total',v_total,'status','received');
end $function$
;
