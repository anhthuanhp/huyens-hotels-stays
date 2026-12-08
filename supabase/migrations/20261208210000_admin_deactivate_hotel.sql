begin;

create or replace function public.admin_deactivate_hotel(p_hotel_id bigint)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_rooms_deactivated integer := 0;
begin
  if (select auth.uid()) is null
     or (select auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'admin' then
    raise exception using errcode = '42501', message = 'Only admins can deactivate hotels';
  end if;

  perform 1
  from public.hotels
  where id = p_hotel_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Hotel not found';
  end if;

  update public.rooms
  set status = 'inactive',
      is_featured = false
  where hotel_id = p_hotel_id
    and (status is distinct from 'inactive' or is_featured is true);

  get diagnostics v_rooms_deactivated = row_count;

  update public.hotels
  set status = 'inactive'
  where id = p_hotel_id;

  return v_rooms_deactivated;
end;
$$;

revoke all on function public.admin_deactivate_hotel(bigint) from public, anon, authenticated;
grant execute on function public.admin_deactivate_hotel(bigint) to authenticated;

commit;
