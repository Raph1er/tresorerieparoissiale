BEGIN;

INSERT INTO public.types_templates (cle, nom, description, version, actif, modifie_le)
VALUES (
  'PROGRAMME_PREMIER_VENDREDI_JUILLET',
  'Premier vendredi de juillet',
  'Programme hebdomadaire standard avec deux textes bibliques au culte du premier vendredi de juillet à 19 h.',
  1,
  TRUE,
  NOW()
)
ON CONFLICT (cle) DO UPDATE SET
  nom = EXCLUDED.nom,
  description = EXCLUDED.description,
  version = EXCLUDED.version,
  actif = EXCLUDED.actif,
  modifie_le = NOW();

INSERT INTO public.sections_templates (
  type_template_id, cle, libelle, ordre, jour_decalage, heure
)
SELECT juillet.id, section_standard.cle, section_standard.libelle,
  section_standard.ordre, section_standard.jour_decalage, section_standard.heure
FROM public.types_templates AS juillet
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
WHERE juillet.cle = 'PROGRAMME_PREMIER_VENDREDI_JUILLET'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section_juillet.id,
  champ_standard.cle,
  champ_standard.libelle,
  champ_standard.type_donnee,
  champ_standard.ordre,
  champ_standard.obligatoire,
  champ_standard.calcule,
  champ_standard.calcul,
  champ_standard.modifiable_par
FROM public.types_templates AS juillet
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_juillet
  ON section_juillet.type_template_id = juillet.id
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = section_juillet.cle
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE juillet.cle = 'PROGRAMME_PREMIER_VENDREDI_JUILLET'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

DELETE FROM public.champs_templates AS champ
USING public.types_templates AS juillet,
  public.sections_templates AS vendredi
WHERE juillet.cle = 'PROGRAMME_PREMIER_VENDREDI_JUILLET'
  AND vendredi.type_template_id = juillet.id
  AND vendredi.cle = 'vendredi'
  AND champ.section_id = vendredi.id
  AND champ.cle = 'Texte_Biblique';

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT vendredi.id, lecture.cle, lecture.libelle, 'TEXTE',
  lecture.ordre, TRUE, FALSE, NULL, 'ADMIN'
FROM public.types_templates AS juillet
JOIN public.sections_templates AS vendredi
  ON vendredi.type_template_id = juillet.id
 AND vendredi.cle = 'vendredi'
CROSS JOIN (
  VALUES
    ('Texte_Biblique_1', 'Premier texte biblique', 4),
    ('Texte_Biblique_2', 'Deuxième texte biblique', 5)
) AS lecture(cle, libelle, ordre)
WHERE juillet.cle = 'PROGRAMME_PREMIER_VENDREDI_JUILLET'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

COMMIT;
