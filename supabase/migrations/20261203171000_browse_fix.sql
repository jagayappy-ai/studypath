-- browse_universities: join the table row for each card of the page.

create or replace function public.browse_universities(f jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_size integer := least(greatest(coalesce((f ->> 'pageSize')::integer, 12), 1), 100);
  v_sort text := coalesce(f ->> 'sort', 'rank');
  v_match text[] := public.sp_text_array(f -> 'matchFields');
  v_term text := public.sp_normalize(coalesce(f ->> 'matchQuery', ''));
  v_by_match boolean;
  v_total integer;
  v_pages integer;
  v_page integer;
  v_items jsonb;
begin
  -- Search results: closest programme match first, unless a sort is chosen.
  v_by_match := cardinality(v_match) > 0 and f ->> 'sort' is null;
  select count(*) into v_total from public.filter_universities(f);
  v_pages := greatest(1, ceil(v_total / v_size::numeric)::integer);
  v_page := least(greatest(coalesce((f ->> 'page')::integer, 1), 1), v_pages);

  with list as (select * from public.filter_universities(f)),
  rel as (
    select p.university_id,
      max((case
          when p.fields[1] = v_match[1] then 4
          when v_match[1] = any (p.fields) then 3
          when p.fields[1] = any (v_match) then 2
          when p.fields && v_match then 1
          else 0 end
        + case when length(v_term) >= 4 and p.search_text like '%' || v_term || '%' then 2 else 0 end)
        * 1000 + coalesce((
          select ps.contract_score from public.passing_scores ps
          where ps.program_id = p.id order by ps.year desc limit 1), 0)) as score
    from public.programs p
    where v_by_match and p.university_id in (select id from list)
      and (p.fields && v_match or (length(v_term) >= 4 and p.search_text like '%' || v_term || '%'))
    group by p.university_id
  ),
  page as (
    select l.id, row_number() over (order by
        case when v_by_match then coalesce(rel.score, 0) end desc nulls last,
        case when v_sort = 'name' then l.name end,
        case when v_sort = 'tuition-asc' then l.tuition_min_usd end asc nulls last,
        case when v_sort = 'tuition-desc' then l.tuition_max_usd end desc nulls last,
        case when v_sort = 'acceptance-desc' then l.acceptance_rate end desc nulls last,
        case when v_sort = 'acceptance-asc' then l.acceptance_rate end asc nulls last,
        case when v_sort = 'score-desc' then l.score_max end desc nulls last,
        case when v_sort = 'score-asc' then l.score_min end asc nulls last,
        l.rank asc nulls last, l.score_max desc nulls last, l.notability desc, l.name) as ord
    from list l left join rel on rel.university_id = l.id
  )
  select coalesce(jsonb_agg(public.university_card(u) order by p.ord), '[]'::jsonb)
  into v_items
  from page p join public.universities u on u.id = p.id
  where p.ord > (v_page - 1) * v_size and p.ord <= v_page * v_size;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page,
    'pageSize', v_size, 'pageCount', v_pages);
end;
$$;
