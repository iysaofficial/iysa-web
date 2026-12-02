-- Foto dokumentasi edisi & seri dari dasbor (baca-saja). API publik belum
-- mengirim kolom ini; potretnya dipakai situs sampai API diperbarui.
select json_build_object(
  'edisi', (select coalesce(json_object_agg(upper(acronym) || ' ' || year, documentation_photo_url), '{}')
              from events where deleted_at is null and documentation_photo_url is not null and acronym is not null),
  'seri', (select coalesce(json_object_agg(upper(acronym), documentation_photo_url), '{}')
              from event_series where deleted_at is null and documentation_photo_url is not null and acronym is not null)
);
