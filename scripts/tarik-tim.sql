-- Profil publik pengurus untuk halaman Tim (baca-saja). HANYA kolom publik.
select coalesce(json_agg(x order by x->>'nama'), '[]') from (
  select json_build_object(
    'nama', m.name,
    'jabatan', m.position,
    'divisi', coalesce(d.name, m.division),
    'tentangJabatan', p.description,
    'tentangDivisi', d.description,
    'lembaga', l.singkatan,
    'lembagaNama', l.nama,
    'lembagaLogo', l.logo_ikon_url,
    'pendidikan', m.pendidikan_terakhir,
    'sejak', extract(year from m.tanggal_mulai_kerja)::int,
    'rangkap', (select coalesce(json_agg(json_build_object('jabatan', j.jabatan, 'lembaga', lj.singkatan, 'logo', lj.logo_ikon_url) order by lj.urutan), '[]')
                  from org_member_jabatan j join lembaga lj on lj.id = j.lembaga_id where j.member_id = m.id)
  ) x
  from org_members m
  left join lembaga l on l.id = m.lembaga_id
  left join org_positions p on p.id = m.position_id
  left join org_divisions d on d.id = m.division_id
) s;
