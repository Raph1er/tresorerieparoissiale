BEGIN;

INSERT INTO public.types_templates (cle, nom, description, version, actif, modifie_le)
VALUES (
  'PROGRAMME_SEMAINE_PENTECOTE',
  'Semaine sainte de Pentecôte',
  'Programme hebdomadaire standard avec cinq cultes quotidiens du lundi au samedi précédant le dimanche de Pentecôte.',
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
SELECT pentecote.id, standard_section.cle, standard_section.libelle,
  standard_section.ordre, standard_section.jour_decalage, standard_section.heure
FROM public.types_templates AS pentecote
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS standard_section
  ON standard_section.type_template_id = standard.id
WHERE pentecote.cle = 'PROGRAMME_SEMAINE_PENTECOTE'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.sections_templates (
  type_template_id, cle, libelle, ordre, jour_decalage, heure
)
SELECT pentecote.id,
  'culte_pentecote_' || jour.cle || '_' || replace(creneau.heure, ':', ''),
  jour.libelle || ' - Culte de ' || left(creneau.heure, 2) || 'h',
  20 + jour.decalage * 5 + creneau.ordre,
  jour.decalage,
  creneau.heure
FROM public.types_templates AS pentecote
CROSS JOIN (
  VALUES
    (0, 'lundi', 'Lundi'),
    (1, 'mardi', 'Mardi'),
    (2, 'mercredi', 'Mercredi'),
    (3, 'jeudi', 'Jeudi'),
    (4, 'vendredi', 'Vendredi'),
    (5, 'samedi', 'Samedi')
) AS jour(decalage, cle, libelle)
CROSS JOIN (
  VALUES
    (1, '00:00'),
    (2, '10:00'),
    (3, '13:00'),
    (4, '16:00'),
    (5, '18:00')
) AS creneau(ordre, heure)
WHERE pentecote.cle = 'PROGRAMME_SEMAINE_PENTECOTE'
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
FROM public.types_templates AS pentecote
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_cible
  ON section_cible.type_template_id = pentecote.id
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = section_cible.cle
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE pentecote.cle = 'PROGRAMME_SEMAINE_PENTECOTE'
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
SELECT section_pentecote.id,
  CASE
    WHEN champ_standard.cle = 'Date_Mercredi' THEN 'Date_Culte'
    ELSE champ_standard.cle
  END,
  CASE
    WHEN champ_standard.cle = 'Date_Mercredi' THEN 'Date du culte'
    ELSE champ_standard.libelle
  END,
  champ_standard.type_donnee,
  champ_standard.ordre,
  champ_standard.obligatoire,
  champ_standard.calcule,
  CASE
    WHEN champ_standard.cle = 'Date_Mercredi' THEN 'DATE_CALENDRIER'
    ELSE champ_standard.calcul
  END,
  champ_standard.modifiable_par
FROM public.types_templates AS pentecote
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_pentecote
  ON section_pentecote.type_template_id = pentecote.id
 AND section_pentecote.cle LIKE 'culte_pentecote_%'
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = 'mercredi'
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE pentecote.cle = 'PROGRAMME_SEMAINE_PENTECOTE'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

COMMIT;
