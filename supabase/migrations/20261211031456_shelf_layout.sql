-- 本棚の色・段数・仕切りと、本を置いた段・区画を保存する（#24）
--
-- 仕切りの追加・削除や段数の変更をすると、ほかの本の区画の番号もまとめて変わる。
-- 棚の形と本の場所は save_shelf_layout でまとめて 1 回で保存する（途中で失敗したら全部元に戻る）。
-- 保存は「差分」ではなく「完成形」を受け取るので、同じ保存をやり直しても結果は変わらない。
-- 同時に保存が走ったときに古い状態で上書きしないよう、棚に版番号（layout_version）を持たせる。

-- ---------- 仕切りの形のチェック ----------

-- dividers は段ごとの仕切りの位置（棚の幅に対する %）の配列。例：段数 3 なら [[30, 60], [], [50]]
-- - 段の数（配列の長さ）は row_count と同じ
-- - 1 段に 4 本まで。位置は 0 より大きく 100 より小さく、左から順に並ぶ
create function public.shelf_dividers_valid(dividers jsonb, row_count smallint)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  shelf_row jsonb;
  divider_pos jsonb;
  previous numeric;
begin
  if dividers is null or jsonb_typeof(dividers) <> 'array'
    or jsonb_array_length(dividers) <> row_count then
    return false;
  end if;

  for shelf_row in select value from jsonb_array_elements(dividers) loop
    if jsonb_typeof(shelf_row) <> 'array' or jsonb_array_length(shelf_row) > 4 then
      return false;
    end if;
    previous := 0;
    for divider_pos in select value from jsonb_array_elements(shelf_row) loop
      if jsonb_typeof(divider_pos) <> 'number'
        or divider_pos::numeric <= previous
        or divider_pos::numeric >= 100 then
        return false;
      end if;
      previous := divider_pos::numeric;
    end loop;
  end loop;

  return true;
end;
$$;

-- ---------- shelves：色・段数・仕切り・版番号 ----------

alter table public.shelves
  add column color text not null default 'slate'
    constraint shelves_color_check
    check (color in ('slate', 'rose', 'amber', 'emerald', 'sky', 'violet')),
  add column row_count smallint not null default 1
    constraint shelves_row_count_check check (row_count between 1 and 6),
  add column dividers jsonb not null default '[[]]'::jsonb,
  add column layout_version integer not null default 0;

alter table public.shelves
  add constraint shelves_dividers_check
  check (public.shelf_dividers_valid(dividers, row_count));

comment on column public.shelves.color is '棚の色（slate / rose / amber / emerald / sky / violet）';
comment on column public.shelves.row_count is '段数（1〜6）';
comment on column public.shelves.dividers is '段ごとの仕切りの位置（棚の幅に対する %）。例：[[30, 60], [], [50]]。配列の長さは row_count と同じ';
comment on column public.shelves.layout_version is '段数・仕切り・本の区画を保存するたびに 1 増える版番号。同時に保存したときの上書きを防ぐ';

-- ---------- collection_items：本を置いた段・区画 ----------

alter table public.collection_items
  add column shelf_row smallint,
  add column shelf_compartment smallint;

alter table public.collection_items
  -- 段と区画は両方入っているか、両方空か
  add constraint collection_items_shelf_cell_pair_check
    check ((shelf_row is null) = (shelf_compartment is null)),
  -- 棚に置いていない本は段・区画を持たない
  add constraint collection_items_shelf_cell_needs_shelf_check
    check (shelf_id is not null or shelf_row is null),
  -- 6 段・1 段に仕切り 4 本（区画 5 つ）まで
  add constraint collection_items_shelf_cell_range_check
    check (shelf_row between 0 and 5 and shelf_compartment between 0 and 4);

comment on column public.collection_items.shelf_row is '棚の何段目に置いたか（0 から）。null なら画面が自動で並べる';
comment on column public.collection_items.shelf_compartment is '段の左から何番目の区画に置いたか（0 から）。shelf_row と両方入っているか、両方空';

-- 棚の削除（on delete set null）や未配置への変更で shelf_id が null になったら、
-- 並び順に加えて段・区画も消す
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
  end if;
  return new;
end;
$$;

-- ---------- 棚の形と本の場所をまとめて保存する ----------

-- p_locations は [{"item_id": "...", "shelf_row": 0, "shelf_compartment": 1}, ...]
-- - その棚に置いてある本のうち、p_locations にない本は段・区画を空にする（画面が自動で並べる）
-- - p_locations にあっても、その棚に置いていない本は無視する
-- 戻り値は保存後の版番号。
-- エラーコード：MB404 棚が見つからない / MB409 版番号が食い違う / MB422 値がおかしい
create function public.save_shelf_layout(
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

  if p_row_count is null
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

-- ログインしたユーザーだけが呼べる（中では RLS がかかる）
revoke execute on function public.save_shelf_layout(uuid, integer, smallint, jsonb, jsonb)
  from public, anon;
grant execute on function public.save_shelf_layout(uuid, integer, smallint, jsonb, jsonb)
  to authenticated;
