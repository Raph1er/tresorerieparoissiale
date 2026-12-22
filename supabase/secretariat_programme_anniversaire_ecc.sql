BEGIN;

INSERT INTO public.types_templates (cle, nom, description, version, actif, modifie_le)
VALUES (
  'PROGRAMME_ANNIVERSAIRE_ECC',
  'Anniversaire de l’ECC',
  'Programme hebdomadaire standard avec un culte anniversaire de l’ECC le 29 septembre à 22 h, selon le format du culte du dimanche à 10 h.',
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
SELECT anniversaire.id, section_standard.cle, section_standard.libelle,
  section_standard.ordre, section_standard.jour_decalage, section_standard.heure
FROM public.types_templates AS anniversaire
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
WHERE anniversaire.cle = 'PROGRAMME_ANNIVERSAIRE_ECC'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section_anniversaire.id,
  champ_standard.cle,
  champ_standard.libelle,
  champ_standard.type_donnee,
  champ_standard.ordre,
  champ_standard.obligatoire,
  champ_standard.calcule,
  champ_standard.calcul,
  champ_standard.modifiable_par
FROM public.types_templates AS anniversaire
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_anniversaire
  ON section_anniversaire.type_template_id = anniversaire.id
JOIN public.sections_templates AS section_standard
  ON section_standard.type_template_id = standard.id
 AND section_standard.cle = section_anniversaire.cle
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_standard.id
WHERE anniversaire.cle = 'PROGRAMME_ANNIVERSAIRE_ECC'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

INSERT INTO public.sections_templates (
  type_template_id, cle, libelle, ordre, jour_decalage, heure
)
SELECT id, 'culte_anniversaire_ecc_2200',
  'Culte anniversaire de l’ECC', 6, NULL, '22:00'
FROM public.types_templates
WHERE cle = 'PROGRAMME_ANNIVERSAIRE_ECC'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  ordre = EXCLUDED.ordre,
  jour_decalage = EXCLUDED.jour_decalage,
  heure = EXCLUDED.heure;

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section_anniversaire.id,
  CASE
    WHEN champ_standard.cle = 'Date_Dimanche_Matin' THEN 'Date_Culte'
    ELSE champ_standard.cle
  END,
  CASE
    WHEN champ_standard.cle = 'Date_Dimanche_Matin' THEN 'Date du culte'
    ELSE champ_standard.libelle
  END,
  champ_standard.type_donnee,
  champ_standard.ordre,
  champ_standard.obligatoire,
  champ_standard.calcule,
  CASE
    WHEN champ_standard.cle = 'Date_Dimanche_Matin' THEN 'DATE_CALENDRIER'
    ELSE champ_standard.calcul
  END,
  champ_standard.modifiable_par
FROM public.types_templates AS anniversaire
JOIN public.types_templates AS standard
  ON standard.cle = 'PROGRAMME_SEMAINE_STANDARD'
JOIN public.sections_templates AS section_anniversaire
  ON section_anniversaire.type_template_id = anniversaire.id
 AND section_anniversaire.cle = 'culte_anniversaire_ecc_2200'
JOIN public.sections_templates AS section_dimanche
  ON section_dimanche.type_template_id = standard.id
 AND section_dimanche.cle = 'dimanche_matin'
JOIN public.champs_templates AS champ_standard
  ON champ_standard.section_id = section_dimanche.id
WHERE anniversaire.cle = 'PROGRAMME_ANNIVERSAIRE_ECC'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

INSERT INTO public.regles_calendrier_templates (
  type_template_id, section_id, cle, type_regle,
  mois_debut, jour_debut, mois_fin, jour_fin, recurrence
)
SELECT anniversaire.id, section_anniversaire.id, 'CULTE_UNIQUE_29_SEPTEMBRE',
  'DATE_ANNUELLE', 9, 29, 9, 29, 'ANNUELLE'
FROM public.types_templates AS anniversaire
JOIN public.sections_templates AS section_anniversaire
  ON section_anniversaire.type_template_id = anniversaire.id
 AND section_anniversaire.cle = 'culte_anniversaire_ecc_2200'
WHERE anniversaire.cle = 'PROGRAMME_ANNIVERSAIRE_ECC'
ON CONFLICT (type_template_id, cle) DO UPDATE SET
  section_id = EXCLUDED.section_id,
  type_regle = EXCLUDED.type_regle,
  mois_debut = EXCLUDED.mois_debut,
  jour_debut = EXCLUDED.jour_debut,
  mois_fin = EXCLUDED.mois_fin,
  jour_fin = EXCLUDED.jour_fin,
  recurrence = EXCLUDED.recurrence;

COMMIT;
