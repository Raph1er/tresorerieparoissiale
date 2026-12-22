BEGIN;

INSERT INTO public.types_templates (cle, nom, description, version, actif, modifie_le)
VALUES (
  'PROGRAMME_SEMAINE_ASCENSION',
  'Semaine de l’Ascension',
  'Programme hebdomadaire standard avec un culte spécial le jeudi de l’Ascension à 10 h et deux textes bibliques.',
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
SELECT ascension.id, standard_section.cle, standard_section.libelle,
  standard_section.ordre, standard_section.jour_decalage, standard_section.heure
FROM public.types_templates AS ascension
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS standard_section
  ON standard_section.type_template_id = standard.id
WHERE ascension.cle = 'PROGRAMME_SEMAINE_ASCENSION'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.sections_templates (
  type_template_id, cle, libelle, ordre, jour_decalage, heure
)
SELECT id, 'culte_ascension_jeudi_1000', 'Jeudi de l’Ascension - Culte de 10h', 6, 3, '10:00'
FROM public.types_templates
WHERE cle = 'PROGRAMME_SEMAINE_ASCENSION'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section_cible.id,
  champ_standard.cle,
  champ_standard.libelle,
  champ_standard.type_donnee,
  champ_standard.ordre,
  champ_standard.obligatoire,
  champ_standard.calcule,
  champ_standard.calcul,
  champ_standard.modifiable_par
FROM public.types_templates AS ascension
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_cible
  ON section_cible.type_template_id = ascension.id
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = section_cible.cle
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE ascension.cle = 'PROGRAMME_SEMAINE_ASCENSION'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section_ascension.id,
  CASE WHEN champ_standard.cle = 'Date_Mercredi' THEN 'Date_Culte' ELSE champ_standard.cle END,
  CASE WHEN champ_standard.cle = 'Date_Mercredi' THEN 'Date du culte' ELSE champ_standard.libelle END,
  champ_standard.type_donnee,
  CASE WHEN champ_standard.ordre > 3 THEN champ_standard.ordre + 1 ELSE champ_standard.ordre END,
  champ_standard.obligatoire,
  champ_standard.calcule,
  CASE WHEN champ_standard.cle = 'Date_Mercredi' THEN 'DATE_CALENDRIER' ELSE champ_standard.calcul END,
  champ_standard.modifiable_par
FROM public.types_templates AS ascension
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_ascension
  ON section_ascension.type_template_id = ascension.id
 AND section_ascension.cle = 'culte_ascension_jeudi_1000'
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = 'mercredi'
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
 AND champ_standard.cle <> 'Texte_Biblique'
WHERE ascension.cle = 'PROGRAMME_SEMAINE_ASCENSION'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section_ascension.id, lecture.cle, lecture.libelle, 'TEXTE',
  lecture.ordre, TRUE, FALSE, NULL, 'ADMIN'
FROM public.types_templates AS ascension
JOIN public.sections_templates AS section_ascension
  ON section_ascension.type_template_id = ascension.id
 AND section_ascension.cle = 'culte_ascension_jeudi_1000'
CROSS JOIN (
  VALUES
    ('Texte_Biblique_1', 'Premier texte biblique', 4),
    ('Texte_Biblique_2', 'Deuxième texte biblique', 5)
) AS lecture(cle, libelle, ordre)
WHERE ascension.cle = 'PROGRAMME_SEMAINE_ASCENSION'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

COMMIT;
