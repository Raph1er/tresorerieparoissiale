import { NextRequest, NextResponse } from "next/server";
import { validerAuthentification } from "@/middleware/auth.middleware";
import { supabaseServer } from "@/lib/supabase";
import {
  calculerDatesProgrammeSemaine,
  type ProgrammeChamp,
  type ProgrammeSection,
  type ProgrammeSemaineDetail,
  type ProgrammeStructure,
} from "@/utils/programme-semaine";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function analyserId(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function obtenirValeurCalculee(
  section: ProgrammeSection,
  champ: ProgrammeChamp,
  dateDebut: string
): string | null {
  if (champ.calcul === "MOIS_ANNEE_SEMAINE") {
    return calculerDatesProgrammeSemaine(dateDebut).moisAnnee;
  }

  if (champ.calcul === "DATE_CALENDRIER" && section.dateReunion) {
    const date = new Date(`${section.dateReunion}T00:00:00.000Z`);
    const jour = new Intl.DateTimeFormat("fr-FR", {
      weekday: "long",
      timeZone: "UTC",
    }).format(date);
    const mois = new Intl.DateTimeFormat("fr-FR", {
      month: "long",
      timeZone: "UTC",
    }).format(date);
    const libelle = `${jour.charAt(0).toLocaleUpperCase("fr-FR")}${jour.slice(1)} ${date.getUTCDate()} ${mois}`;
    return `${libelle}${section.heure ? ` à ${section.heure.slice(0, 2)}h` : ""}`;
  }

  if (champ.calcul !== "DATE_SECTION") return null;

  const dates = calculerDatesProgrammeSemaine(dateDebut);
  const reunion = {
    mercredi: dates.mercredi,
    jeudi_00h: dates.jeudi,
    vendredi: dates.vendredi,
    dimanche_matin: dates.dimancheMatin,
    dimanche_soir: dates.dimancheSoir,
  }[section.cle];
  return reunion
    ? `${reunion.libelle}${section.heure ? ` à ${section.heure.slice(0, 2)}h` : ""}`
    : null;
}

export async function GET(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const contexte = await validerAuthentification(request);
  if (contexte instanceof NextResponse) return contexte;

  const roleProgramme = contexte.role === "ADMIN" ? "ADMIN" : "SECRETAIRE";

  const id = analyserId((await context.params).id);
  if (!id) return NextResponse.json({ erreur: "Identifiant de programme invalide." }, { status: 400 });

  const { data: programme, error } = await supabaseServer
    .from("programmes_semaine")
    .select("id, type_template_id, date_debut, date_fin, statut, modifie_le, structure, valeurs")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Erreur GET /api/secretariat/programmes/[id]:", error);
    return NextResponse.json({ erreur: "Impossible de charger le programme." }, { status: 500 });
  }
  if (!programme) return NextResponse.json({ erreur: "Programme introuvable." }, { status: 404 });
  const { data: template, error: erreurTemplate } = await supabaseServer
    .from("types_templates")
    .select("nom, cle")
    .eq("id", programme.type_template_id)
    .maybeSingle();
  if (erreurTemplate) {
    console.error("Erreur GET modèle /api/secretariat/programmes/[id]:", erreurTemplate);
    return NextResponse.json({ erreur: "Impossible de charger le modèle du programme." }, { status: 500 });
  }
  if (!template) {
    return NextResponse.json({ erreur: "Le modèle de ce programme est introuvable." }, { status: 409 });
  }

  let structureComplete = programme.structure as ProgrammeStructure;
  const valeursPartagees = { ...(programme.valeurs as Record<string, string>) };

  if (template.cle === "PROGRAMME_ANNIVERSAIRE_ECC") {
    const { data: sectionsTemplate, error: erreurSectionsTemplate } = await supabaseServer
      .from("sections_templates")
      .select("id, cle")
      .eq("type_template_id", programme.type_template_id);

    if (erreurSectionsTemplate) {
      console.error("Erreur GET sections du modèle anniversaire ECC:", erreurSectionsTemplate);
      return NextResponse.json({ erreur: "Impossible de compléter les sections standard du programme." }, { status: 500 });
    }

    const { data: champsTemplate, error: erreurChampsTemplate } = await supabaseServer
      .from("champs_templates")
      .select("section_id, cle, libelle, type_donnee, ordre, obligatoire, calcule, calcul, modifiable_par")
      .in("section_id", (sectionsTemplate ?? []).map((section) => section.id))
      .order("ordre");

    if (erreurChampsTemplate) {
      console.error("Erreur GET champs du modèle anniversaire ECC:", erreurChampsTemplate);
      return NextResponse.json({ erreur: "Impossible de compléter les champs standard du programme." }, { status: 500 });
    }

    let structureModifiee = false;
    structureComplete = {
      ...structureComplete,
      sections: structureComplete.sections.map((section) => {
        const definition = sectionsTemplate?.find((item) => item.cle === section.cle);
        if (!definition) return section;

        const clesExistantes = new Set(section.champs.map((champ) => champ.cle));
        const champsAjoutes = (champsTemplate ?? [])
          .filter((champ) => champ.section_id === definition.id && !clesExistantes.has(champ.cle))
          .map((champ) => ({
            cle: champ.cle,
            valueKey: `${section.cle}.${champ.cle}`,
            libelle: champ.libelle,
            typeDonnee: champ.type_donnee,
            ordre: champ.ordre,
            obligatoire: champ.obligatoire,
            calcule: champ.calcule,
            calcul: champ.calcul,
            modifiablePar: champ.modifiable_par,
          }));

        if (champsAjoutes.length === 0) return section;
        structureModifiee = true;
        return {
          ...section,
          champs: [...section.champs, ...champsAjoutes].sort((a, b) => a.ordre - b.ordre),
        };
      }),
    };

    for (const section of structureComplete.sections) {
      for (const champ of section.champs) {
        if (champ.calcule && !valeursPartagees[champ.valueKey]) {
          const valeur = obtenirValeurCalculee(section, champ, programme.date_debut);
          if (valeur) valeursPartagees[champ.valueKey] = valeur;
        }
      }
    }

    if (structureModifiee) {
      const { error: erreurReparation } = await supabaseServer
        .from("programmes_semaine")
        .update({ structure: structureComplete, valeurs: valeursPartagees })
        .eq("id", id);

      if (erreurReparation) {
        console.error("Erreur de réparation de la fiche anniversaire ECC:", erreurReparation);
        return NextResponse.json({ erreur: "Impossible de réparer les sections standard de cette fiche." }, { status: 500 });
      }
    }
  }

  let valeursSecretaire: Record<string, string> = {};
  if (roleProgramme === "SECRETAIRE") {
    const { data: saisieSecretaire, error: erreurSaisieSecretaire } = await supabaseServer
      .from("programmes_semaine_secretaires")
      .select("valeurs")
      .eq("programme_id", id)
      .eq("utilisateur_id", contexte.userId)
      .maybeSingle();

    if (erreurSaisieSecretaire) {
      console.error("Erreur GET saisie secrétaire /api/secretariat/programmes/[id]:", erreurSaisieSecretaire);
      return NextResponse.json(
        { erreur: "Impossible de charger vos officiants. Vérifiez que la mise à jour Supabase du secrétariat a été exécutée." },
        { status: 500 }
      );
    }

    valeursSecretaire = (saisieSecretaire?.valeurs ?? {}) as Record<string, string>;
  }

  const sectionsVisibles = structureComplete.sections
    .map((section) => ({
      ...section,
      champs: section.champs.filter(
        (champ) => champ.calcule
          || champ.modifiablePar === roleProgramme
          || (roleProgramme === "SECRETAIRE" && champ.modifiablePar === "ADMIN")
      ),
    }))
    .filter((section) => section.champs.length > 0);
  const clesVisibles = new Set(
    sectionsVisibles.flatMap((section) => section.champs.map((champ) => champ.valueKey))
  );
  const clesSecretaire = new Set(
    sectionsVisibles.flatMap((section) => section.champs
      .filter((champ) => champ.modifiablePar === roleProgramme && !champ.calcule)
      .map((champ) => champ.valueKey))
  );
  const valeursVisibles = Object.fromEntries(
    Object.entries(valeursPartagees)
      .filter(([cle]) => clesVisibles.has(cle) && !clesSecretaire.has(cle))
  );
  for (const [cle, valeur] of Object.entries(valeursSecretaire)) {
    if (clesSecretaire.has(cle)) valeursVisibles[cle] = valeur;
  }

  const detail: ProgrammeSemaineDetail = {
    id: programme.id,
    typeTemplateId: programme.type_template_id,
    nomTemplate: template.nom,
    cleTemplate: template.cle,
    dateDebut: programme.date_debut,
    dateFin: programme.date_fin,
    statut: programme.statut,
    modifieLe: programme.modifie_le,
    structure: { ...structureComplete, sections: sectionsVisibles },
    valeurs: valeursVisibles,
  };

  return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  const contexte = await validerAuthentification(request);
  if (contexte instanceof NextResponse) return contexte;

  const roleProgramme = contexte.role === "ADMIN" ? "ADMIN" : "SECRETAIRE";

  const id = analyserId((await context.params).id);
  if (!id) return NextResponse.json({ erreur: "Identifiant de programme invalide." }, { status: 400 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ erreur: "Corps JSON invalide." }, { status: 400 });
  }

  if (
    typeof payload !== "object"
    || payload === null
    || Array.isArray(payload)
    || Object.keys(payload).length === 0
    || Object.values(payload).some((value) => typeof value !== "string" || value.length > 500)
  ) {
    return NextResponse.json({ erreur: "Valeurs de champs invalides." }, { status: 400 });
  }

  const { error } = await supabaseServer.rpc("rpc_update_programme_semaine_values", {
    p_programme_id: id,
    p_role: roleProgramme,
    p_user_id: contexte.userId,
    p_fields: payload,
  });

  if (error?.message.includes("PROGRAM_NOT_FOUND")) {
    return NextResponse.json({ erreur: "Programme introuvable." }, { status: 404 });
  }
  if (error?.message.includes("INVALID_PROGRAM_FIELD") || error?.message.includes("INVALID_PROGRAM_FIELDS")) {
    return NextResponse.json(
      { erreur: "Un ou plusieurs champs ne peuvent pas être modifiés avec votre rôle." },
      { status: 403 }
    );
  }
  if (error) {
    console.error("Erreur PATCH /api/secretariat/programmes/[id]:", error);
    return NextResponse.json(
      { erreur: "La sauvegarde du programme a échoué. Vérifiez que le script Supabase de secrétariat a été exécuté." },
      { status: 500 }
    );
  }

  return NextResponse.json({ message: "Programme enregistré." });
}
