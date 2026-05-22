-- Link route stage_ids from stage names
update routes r
set stage_ids = sub.ids
from (
  select
    r2.id as route_id,
    coalesce(
      array_agg(s.id order by ord.idx) filter (where s.id is not null),
      ARRAY[]::uuid[]
    ) as ids
  from routes r2
  cross join lateral unnest(r2.stage_names) with ordinality as ord(name, idx)
  left join stages s on s.name = ord.name
  group by r2.id
) sub
where r.id = sub.route_id;
