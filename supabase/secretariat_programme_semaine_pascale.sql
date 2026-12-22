INSERT INTO public.types_templates (cle, nom, description, version, actif, modifie_le)
VALUES (
  'PROGRAMME_SEMAINE_PAQUES',
  'Semaine pascale',
  'Programme hebdomadaire standard avec cinq cultes quotidiens du lundi au samedi précédant Pâques et un culte spécial le jeudi à 22 h avec deux textes bibliques.',
  2,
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
SELECT pascal.id, standard_section.cle, standard_section.libelle,
  standard_section.ordre, standard_section.jour_decalage, standard_section.heure
FROM public.types_templates AS pascal
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS standard_section
  ON standard_section.type_template_id = standard.id
WHERE pascal.cle = 'PROGRAMME_SEMAINE_PAQUES'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.sections_templates (
  type_template_id, cle, libelle, ordre, jour_decalage, heure
)
SELECT pascal.id,
  'culte_pascal_' || jour.cle || '_' || replace(creneau.heure, ':', ''),
  jour.libelle || ' - Culte de ' || left(creneau.heure, 2) || 'h',
  20 + jour.decalage * 5 + creneau.ordre,
  jour.decalage,
  creneau.heure
FROM public.types_templates AS pascal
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
WHERE pascal.cle = 'PROGRAMME_SEMAINE_PAQUES'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.sections_templates (
  type_template_id, cle, libelle, ordre, jour_decalage, heure
)
SELECT id, 'culte_pascal_jeudi_2200', 'Jeudi - Culte de 22h', 41, 3, '22:00'
FROM public.types_templates
WHERE cle = 'PROGRAMME_SEMAINE_PAQUES'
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
FROM public.types_templates AS pascal
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_cible
  ON section_cible.type_template_id = pascal.id
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = section_cible.cle
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE pascal.cle = 'PROGRAMME_SEMAINE_PAQUES'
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
SELECT section_pascal.id,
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
FROM public.types_templates AS pascal
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_pascal
  ON section_pascal.type_template_id = pascal.id
 AND section_pascal.cle = 'culte_pascal_jeudi_2200'
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = 'mercredi'
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
 AND champ_standard.cle <> 'Texte_Biblique'
WHERE pascal.cle = 'PROGRAMME_SEMAINE_PAQUES'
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
SELECT section_pascal.id, lecture.cle, lecture.libelle, 'TEXTE',
  lecture.ordre, TRUE, FALSE, NULL, 'ADMIN'
FROM public.types_templates AS pascal
JOIN public.sections_templates AS section_pascal
  ON section_pascal.type_template_id = pascal.id
 AND section_pascal.cle = 'culte_pascal_jeudi_2200'
CROSS JOIN (
  VALUES
    ('Texte_Biblique_1', 'Premier texte biblique', 4),
    ('Texte_Biblique_2', 'Deuxième texte biblique', 5)
) AS lecture(cle, libelle, ordre)
WHERE pascal.cle = 'PROGRAMME_SEMAINE_PAQUES'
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
SELECT section_pascal.id,
  CASE WHEN champ_standard.cle = 'Date_Mercredi' THEN 'Date_Culte' ELSE champ_standard.cle END,
  CASE WHEN champ_standard.cle = 'Date_Mercredi' THEN 'Date du culte' ELSE champ_standard.libelle END,
  champ_standard.type_donnee,
  champ_standard.ordre,
  champ_standard.obligatoire,
  champ_standard.calcule,
  CASE WHEN champ_standard.cle = 'Date_Mercredi' THEN 'DATE_CALENDRIER' ELSE champ_standard.calcul END,
  champ_standard.modifiable_par
FROM public.types_templates AS pascal
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_pascal
  ON section_pascal.type_template_id = pascal.id
 AND section_pascal.cle LIKE 'culte_pascal_%'
 AND section_pascal.cle <> 'culte_pascal_jeudi_2200'
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = 'mercredi'
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE pascal.cle = 'PROGRAMME_SEMAINE_PAQUES'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

WITH definition_culte AS (
  SELECT
    type_template.id AS type_template_id,
    section_template.cle,
    section_template.libelle,
    section_template.ordre,
    section_template.jour_decalage,
    section_template.heure,
    jsonb_agg(
      jsonb_build_object(
        'cle', champ.cle,
        'valueKey', section_template.cle || '.' || champ.cle,
        'libelle', champ.libelle,
        'typeDonnee', champ.type_donnee,
        'ordre', champ.ordre,
        'obligatoire', champ.obligatoire,
        'calcule', champ.calcule,
        'calcul', champ.calcul,
        'modifiablePar', champ.modifiable_par
      )
      ORDER BY champ.ordre
    ) AS champs,
    section_template.cle || '.' || date_champ.cle AS cle_valeur_date
  FROM public.types_templates AS type_template
  JOIN public.sections_templates AS section_template
    ON section_template.type_template_id = type_template.id
   AND section_template.cle = 'culte_pascal_jeudi_2200'
  JOIN public.champs_templates AS champ
    ON champ.section_id = section_template.id
  JOIN public.champs_templates AS date_champ
    ON date_champ.section_id = section_template.id
   AND date_champ.calcul = 'DATE_CALENDRIER'
  WHERE type_template.cle = 'PROGRAMME_SEMAINE_PAQUES'
  GROUP BY
    type_template.id,
    section_template.id,
    section_template.cle,
    section_template.libelle,
    section_template.ordre,
    section_template.jour_decalage,
    section_template.heure,
    date_champ.cle
),
fiches_a_completer AS (
  SELECT
    programme.id,
    definition_culte.cle_valeur_date,
    jsonb_build_object(
      'cle', definition_culte.cle,
      'libelle', definition_culte.libelle,
      'ordre', definition_culte.ordre,
      'jourDecalage', definition_culte.jour_decalage,
      'heure', definition_culte.heure,
      'dateReunion', (programme.date_debut + definition_culte.jour_decalage)::TEXT,
      'champs', definition_culte.champs
    ) AS section,
    (
      SELECT
        upper(left(jours.nom, 1)) || substr(jours.nom, 2)
        || ' ' || extract(day FROM programme.date_debut + definition_culte.jour_decalage)::INTEGER
        || ' ' || mois.nom
        || ' à ' || left(definition_culte.heure, 2) || 'h'
      FROM (
        VALUES
          (0, 'dimanche'), (1, 'lundi'), (2, 'mardi'), (3, 'mercredi'),
          (4, 'jeudi'), (5, 'vendredi'), (6, 'samedi')
      ) AS jours(numero, nom)
      JOIN (
        VALUES
          (1, 'janvier'), (2, 'février'), (3, 'mars'), (4, 'avril'),
          (5, 'mai'), (6, 'juin'), (7, 'juillet'), (8, 'août'),
          (9, 'septembre'), (10, 'octobre'), (11, 'novembre'), (12, 'décembre')
      ) AS mois(numero, nom)
        ON mois.numero = extract(month FROM programme.date_debut + definition_culte.jour_decalage)::INTEGER
      WHERE jours.numero = extract(dow FROM programme.date_debut + definition_culte.jour_decalage)::INTEGER
    ) AS valeur_date
  FROM public.programmes_semaine AS programme
  JOIN definition_culte
    ON definition_culte.type_template_id = programme.type_template_id
  WHERE NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(programme.structure -> 'sections') AS section_existante(section_json)
    WHERE section_existante.section_json ->> 'cle' = definition_culte.cle
  )
)
UPDATE public.programmes_semaine AS programme
SET structure = jsonb_set(
      jsonb_set(
        programme.structure,
        '{version}',
        to_jsonb(2),
        TRUE
      ),
      '{sections}',
      (
        SELECT jsonb_agg(
          section_json
          ORDER BY
            COALESCE((section_json ->> 'jourDecalage')::INTEGER, -1),
            COALESCE(section_json ->> 'heure', '')
        )
        FROM jsonb_array_elements(
          COALESCE(programme.structure -> 'sections', '[]'::JSONB)
            || jsonb_build_array(fiche.section)
        ) AS sections_maj(section_json)
      ),
      TRUE
    ),
    valeurs = COALESCE(programme.valeurs, '{}'::JSONB)
      || jsonb_build_object(fiche.cle_valeur_date, fiche.valeur_date),
    version_template = 2,
    modifie_le = NOW()
FROM fiches_a_completer AS fiche
WHERE programme.id = fiche.id;
