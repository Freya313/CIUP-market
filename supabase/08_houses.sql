-- Stage 8: the rest of the CIUP houses, from https://www.ciup.fr/en/buildings-list/
-- Run once in the LOGIN project (edwtrkbjholbsyfzzjxx). Houses that already exist are left alone,
-- so nobody who has signed up is affected.
begin;

-- the official spelling
update public.houses set name = 'Maison de Tunisie' where name = 'Maison de la Tunisie';

insert into public.houses (name)
select v.name from (values
  ('Maison d''Égypte'),
  ('Fondation Avicenne'),
  ('Maison des étudiants chinois'),
  ('Fondation Abreu de Grancher'),
  ('Maison de l''Argentine'),
  ('Maison Internationale AgroParisTech'),
  ('Maison des Etudiants Arméniens'),
  ('Maison des Elèves Ingénieurs Arts et Métiers'),
  ('Maison des Etudiants de l''Asie du Sud-Est'),
  ('Maison du Cambodge'),
  ('Maison des Etudiants Canadiens'),
  ('Maison de la Corée'),
  ('Fondation danoise'),
  ('Résidence Julie-Victoire Daubié'),
  ('Collège Franco-Britannique'),
  ('Maison des Etudiants de la Francophonie'),
  ('Fondation Haraucourt'),
  ('Résidence Robert Garric'),
  ('Résidence André Honnorat'),
  ('Maison de l''Île-de-France'),
  ('Maison des Industries Agricoles et Alimentaires'),
  ('Maison du Liban'),
  ('Résidence Lila'),
  ('Fondation Victor Lyon'),
  ('Fondation de Monaco'),
  ('Maison des Afriques - Lucien Paye'),
  ('Maison du Portugal - André de Gouveia'),
  ('Maison des Provinces de France'),
  ('Maison des Etudiants Suédois'),
  ('Pavillon Habib Bourguiba'),
  ('Maison de l''Ukraine')
) as v(name)
where not exists (select 1 from public.houses h where lower(h.name) = lower(v.name));

commit;
