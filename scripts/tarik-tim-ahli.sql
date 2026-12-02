select json_build_object(
 'ahli', (select coalesce(json_agg(json_build_object('nama', x.name, 'jenis', x.type, 'urut', x.display_order, 'institusi', x.institution, 'negara', x.country, 'provinsi', x.province, 'foto', x.photo_url,
     'panitia', (select coalesce(json_agg(json_build_object('akronim', e.acronym, 'tahun', e.year::text, 'jenis', c.type, 'jabatan', c.jabatan_institusi)), '[]') from event_committee_members c join events e on e.id=c.event_id and e.deleted_at is null where c.expert_member_id = x.id)
   ) order by x.type, x.display_order), '[]') from iysa_expert_members x),
 'juri', (select coalesce(json_agg(json_build_object('nama', j.name, 'institusi', j.institution, 'negara', j.country, 'provinsi', j.province, 'pendidikan', j.education, 'keahlian', j.expertise_categories, 'foto', j.photo_url, 'akronim', e.acronym, 'tahun', e.year::text)), '[]')
     from judges j left join events e on e.id=j.event_id and e.deleted_at is null where j.deleted_at is null)
);
