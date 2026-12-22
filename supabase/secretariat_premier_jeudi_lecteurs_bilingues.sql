BEGIN;

DELETE FROM public.champs_templates AS champ
USING public.types_templates AS template,
  public.sections_templates AS section
WHERE section.type_template_id = template.id
  AND champ.section_id = section.id
  AND template.cle = 'PROGRAMME_SEMAINE_PREMIER_JEUDI'
  AND section.cle = 'jeudi_00h'
  AND champ.cle = 'Lecteur';

INSERT INTO public.champs_templates (
  section_id, cle, libelle, type_donnee, ordre, obligatoire,
  calcule, calcul, modifiable_par
)
SELECT section.id, lecteur.cle, lecteur.libelle, 'TEXTE',
  lecteur.ordre, FALSE, FALSE, NULL, 'SECRETAIRE'
FROM public.types_templates AS template
JOIN public.sections_templates AS section
  ON section.type_template_id = template.id
 AND section.cle = 'jeudi_00h'
CROSS JOIN (
  VALUES
    ('Lecteur_Langue_locale', 'Lecteur - langue locale', 5),
    ('Lecteur_Langue_francaise', 'Lecteur - langue française', 6)
) AS lecteur(cle, libelle, ordre)
WHERE template.cle = 'PROGRAMME_SEMAINE_PREMIER_JEUDI'
ON CONFLICT (section_id, cle) DO UPDATE SET
  libelle = EXCLUDED.libelle,
  type_donnee = EXCLUDED.type_donnee,
  ordre = EXCLUDED.ordre,
  obligatoire = EXCLUDED.obligatoire,
  calcule = EXCLUDED.calcule,
  calcul = EXCLUDED.calcul,
  modifiable_par = EXCLUDED.modifiable_par;

COMMIT;
