-- 版番号の保護をすり抜ける経路をふさぐ（#24 のレビューの指摘）

-- 1. 本を別の棚へ移したら、前の棚の段・区画を消す。
--    本の更新と同じ処理の中で消えるので、アプリ側で移動かどうかを先に調べなくてよい。
--    アプリから段・区画を入れるのは save_shelf_layout だけになり、必ず版番号の照合を通る
create or replace function public.clear_shelf_position()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.shelf_id is null then
    new.shelf_position = null;
    new.shelf_row = null;
    new.shelf_compartment = null;
  elsif tg_op = 'UPDATE' and new.shelf_id is distinct from old.shelf_id then
    new.shelf_row = null;
    new.shelf_compartment = null;
  end if;
  return new;
end;
$$;

-- 2. p_expected_version に null を渡すと照合が飛ばされていたので、MB422 で拒否する。
--    変えたのは値のチェックの条件を 1 つ足しただけで、ほかは前のマイグレーションと同じ
create or replace function public.save_shelf_layout(
  p_shelf_id uuid,
  p_expected_version integer,
  p_row_count smallint,
  p_dividers jsonb,
  p_locations jsonb
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_shelf record;
  new_version integer;
begin
  -- 自分の棚だけが対象（RLS）。同じ棚への保存が重なったら、先の保存が終わるまで待つ
  select s.row_count, s.dividers, s.layout_version
    into current_shelf
    from public.shelves s
    where s.id = p_shelf_id
    for update;
  if not found then
    raise exception using errcode = 'MB404', message = 'shelf not found';
  end if;

  if p_expected_version is null
    or p_row_count is null
    or p_row_count not between 1 and 6
    or not public.shelf_dividers_valid(p_dividers, p_row_count) then
    raise exception using errcode = 'MB422', message = 'invalid shelf layout';
  end if;

  if p_locations is null or jsonb_typeof(p_locations) <> 'array' then
    raise exception using errcode = 'MB422', message = 'invalid locations';
  end if;

  -- ない段・区画を指していないか、同じ本が 2 回出てこないか
  if exists (
    select 1
    from jsonb_to_recordset(p_locations)
      as l(item_id uuid, shelf_row smallint, shelf_compartment smallint)
    where l.item_id is null
      or l.shelf_row is null
      or l.shelf_compartment is null
      or l.shelf_row < 0
      or l.shelf_row >= p_row_count
      or l.shelf_compartment < 0
      or l.shelf_compartment > jsonb_array_length(p_dividers -> l.shelf_row::int)
  ) or (
    select count(*) <> count(distinct l.item_id)
    from jsonb_to_recordset(p_locations) as l(item_id uuid)
  ) then
    raise exception using errcode = 'MB422', message = 'invalid locations';
  end if;

  if current_shelf.layout_version <> p_expected_version then
    -- 保存は済んでいたのに返事が届かず、同じ内容をやり直した場合は成功として扱う
    if current_shelf.row_count = p_row_count
      and current_shelf.dividers = p_dividers
      and not exists (
        select 1
        from public.collection_items c
        left join jsonb_to_recordset(p_locations)
          as l(item_id uuid, shelf_row smallint, shelf_compartment smallint)
          on l.item_id = c.id
        where c.shelf_id = p_shelf_id
          and (c.shelf_row, c.shelf_compartment)
            is distinct from (l.shelf_row, l.shelf_compartment)
      ) then
      return current_shelf.layout_version;
    end if;
    raise exception using errcode = 'MB409', message = 'shelf layout version conflict';
  end if;

  update public.shelves
    set row_count = p_row_count,
        dividers = p_dividers,
        layout_version = layout_version + 1
    where id = p_shelf_id
    returning layout_version into new_version;

  -- 値が変わる本だけを 1 回で更新する
  update public.collection_items c
    set shelf_row = l.shelf_row,
        shelf_compartment = l.shelf_compartment
    from jsonb_to_recordset(p_locations)
      as l(item_id uuid, shelf_row smallint, shelf_compartment smallint)
    where c.id = l.item_id
      and c.shelf_id = p_shelf_id
      and (c.shelf_row, c.shelf_compartment)
        is distinct from (l.shelf_row, l.shelf_compartment);

  update public.collection_items c
    set shelf_row = null,
        shelf_compartment = null
    where c.shelf_id = p_shelf_id
      and c.shelf_row is not null
      and not exists (
        select 1
        from jsonb_to_recordset(p_locations) as l(item_id uuid)
        where l.item_id = c.id
      );

  return new_version;
end;
$$;
