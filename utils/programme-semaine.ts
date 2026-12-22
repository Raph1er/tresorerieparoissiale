const FORMATTEUR_MOIS = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  timeZone: "UTC",
});

const FORMATTEUR_JOUR = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  timeZone: "UTC",
});

export interface DateReunionProgramme {
  date: string;
  libelle: string;
}

export interface DatesProgrammeSemaine {
  moisAnnee: string;
  mercredi: DateReunionProgramme;
  jeudi: DateReunionProgramme;
  vendredi: DateReunionProgramme;
  dimancheMatin: DateReunionProgramme;
  dimancheSoir: DateReunionProgramme;
}

export interface DatesProgrammeSemaineSpeciale {
  dateFin: string;
  moisAnnee: string;
  jours: DateReunionProgramme[];
}

export const CLE_TEMPLATE_SEMAINE_PAQUES = "PROGRAMME_SEMAINE_PAQUES";
export const CLE_TEMPLATE_SEMAINE_PENTECOTE = "PROGRAMME_SEMAINE_PENTECOTE";
export const CLE_TEMPLATE_SEMAINE_ASCENSION = "PROGRAMME_SEMAINE_ASCENSION";
export const CLE_TEMPLATE_PREMIER_VENDREDI_JUILLET = "PROGRAMME_PREMIER_VENDREDI_JUILLET";
export const CLE_TEMPLATE_ANNIVERSAIRE_ECC = "PROGRAMME_ANNIVERSAIRE_ECC";

export interface ProgrammeChamp {
  cle: string;
  valueKey: string;
  libelle: string;
  typeDonnee: string;
  ordre: number;
  obligatoire: boolean;
  calcule: boolean;
  calcul: string | null;
  modifiablePar: string;
}

export interface ProgrammeSection {
  cle: string;
  libelle: string;
  ordre: number;
  jourDecalage: number | null;
  heure: string | null;
  dateReunion?: string;
  champs: ProgrammeChamp[];
}

export interface ProgrammeStructure {
  cle: string;
  nom: string;
  version: number;
  sections: ProgrammeSection[];
}

export interface ProgrammeTemplateListe {
  id: number;
  cle: string;
  nom: string;
  description: string | null;
  version: number;
}

export interface ProgrammeSemaineListe {
  id: number;
  typeTemplateId: number;
  nomTemplate: string;
  cleTemplate: string;
  dateDebut: string;
  dateFin: string;
  statut: string;
  modifieLe: string;
}

export interface ProgrammeSemaineDetail extends ProgrammeSemaineListe {
  structure: ProgrammeStructure;
  valeurs: Record<string, string>;
}

function parserDateLocale(dateIso: string): Date {
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!correspondance) {
    throw new Error("La date de début doit être au format AAAA-MM-JJ.");
  }

  const annee = Number(correspondance[1]);
  const mois = Number(correspondance[2]);
  const jour = Number(correspondance[3]);
  const date = new Date(Date.UTC(annee, mois - 1, jour));

  if (
    date.getUTCFullYear() !== annee
    || date.getUTCMonth() !== mois - 1
    || date.getUTCDate() !== jour
  ) {
    throw new Error("La date de début n’est pas une date valide.");
  }

  if (date.getUTCDay() !== 1) {
    throw new Error("La date de début du programme doit être un lundi.");
  }

  return date;
}

function obtenirDateReunion(semaine: Date, decalageJours: number): DateReunionProgramme {
  const date = new Date(semaine);
  date.setUTCDate(date.getUTCDate() + decalageJours);

  const jour = FORMATTEUR_JOUR.format(date);
  const libelle = `${jour.charAt(0).toLocaleUpperCase("fr-FR")}${jour.slice(1)} ${date.getUTCDate()}`;

  return {
    date: date.toISOString().slice(0, 10),
    libelle,
  };
}

function obtenirMoisAnnee(semaine: Date): string {
  const moisDeLaSemaine: Date[] = [];

  for (let decalage = 0; decalage <= 6; decalage += 1) {
    const date = new Date(semaine);
    date.setUTCDate(date.getUTCDate() + decalage);
    const moisDejaAjoute = moisDeLaSemaine.some(
      (mois) => mois.getUTCMonth() === date.getUTCMonth()
        && mois.getUTCFullYear() === date.getUTCFullYear()
    );

    if (!moisDejaAjoute) {
      moisDeLaSemaine.push(date);
    }
  }

  const annees = new Set(moisDeLaSemaine.map((date) => date.getUTCFullYear()));
  const mois = moisDeLaSemaine.map((date) => FORMATTEUR_MOIS.format(date).toLocaleUpperCase("fr-FR"));

  if (annees.size === 1) {
    return `${mois.join("/")} ${moisDeLaSemaine[0].getUTCFullYear()}`;
  }

  return moisDeLaSemaine
    .map((date, index) => `${mois[index]} ${date.getUTCFullYear()}`)
    .join("/");
}

export function calculerDatesProgrammeSemaine(dateDebut: string): DatesProgrammeSemaine {
  const semaine = parserDateLocale(dateDebut);
  const dimanche = obtenirDateReunion(semaine, 6);

  return {
    moisAnnee: obtenirMoisAnnee(semaine),
    mercredi: obtenirDateReunion(semaine, 2),
    jeudi: obtenirDateReunion(semaine, 3),
    vendredi: obtenirDateReunion(semaine, 4),
    dimancheMatin: dimanche,
    dimancheSoir: dimanche,
  };
}

function obtenirDatePaques(annee: number): Date {
  const siecle = Math.floor(annee / 100);
  const anneeDansSiecle = annee % 100;
  const cycleLunaire = annee % 19;
  const correctionSolaire = Math.floor(siecle / 4);
  const resteSolaire = siecle % 4;
  const correctionLunaire = Math.floor((siecle + 8) / 25);
  const correctionCycle = Math.floor((siecle - correctionLunaire + 1) / 3);
  const epacte = (19 * cycleLunaire + siecle - correctionSolaire - correctionCycle + 15) % 30;
  const correctionSemaine = Math.floor(anneeDansSiecle / 4);
  const resteSemaine = anneeDansSiecle % 4;
  const ajustement = (32 + 2 * resteSolaire + 2 * correctionSemaine - epacte - resteSemaine) % 7;
  const correctionFinale = Math.floor((cycleLunaire + 11 * epacte + 22 * ajustement) / 451);
  const mois = Math.floor((epacte + ajustement - 7 * correctionFinale + 114) / 31);
  const jour = ((epacte + ajustement - 7 * correctionFinale + 114) % 31) + 1;

  return new Date(Date.UTC(annee, mois - 1, jour));
}

export function calculerDatesProgrammeSemainePascale(dateDebut: string): DatesProgrammeSemaineSpeciale {
  const lundiChoisi = parserDateLocale(dateDebut);
  const dimanchePaques = obtenirDatePaques(lundiChoisi.getUTCFullYear());
  return calculerDatesSemaineAvantDimanche(dateDebut, lundiChoisi, dimanchePaques, "Pâques");
}

export function calculerDatesProgrammeSemainePentecote(dateDebut: string): DatesProgrammeSemaineSpeciale {
  const lundiChoisi = parserDateLocale(dateDebut);
  const dimanchePentecote = obtenirDatePaques(lundiChoisi.getUTCFullYear());
  dimanchePentecote.setUTCDate(dimanchePentecote.getUTCDate() + 49);
  return calculerDatesSemaineAvantDimanche(dateDebut, lundiChoisi, dimanchePentecote, "la Pentecôte");
}

export function calculerDatesProgrammeSemaineAscension(dateDebut: string): DatesProgrammeSemaineSpeciale {
  const lundiChoisi = parserDateLocale(dateDebut);
  const jeudiAscension = obtenirDatePaques(lundiChoisi.getUTCFullYear());
  jeudiAscension.setUTCDate(jeudiAscension.getUTCDate() + 39);

  const lundiAttendu = new Date(jeudiAscension);
  lundiAttendu.setUTCDate(lundiAttendu.getUTCDate() - 3);
  const dateDebutAttendue = lundiAttendu.toISOString().slice(0, 10);
  if (dateDebut !== dateDebutAttendue) {
    throw new Error(
      `Pour le modèle Ascension, choisissez le lundi ${dateDebutAttendue}, qui précède le jeudi de l’Ascension.`
    );
  }

  const dimancheFin = new Date(jeudiAscension);
  dimancheFin.setUTCDate(dimancheFin.getUTCDate() + 3);
  return {
    dateFin: dimancheFin.toISOString().slice(0, 10),
    moisAnnee: obtenirMoisAnnee(lundiChoisi),
    jours: Array.from({ length: 6 }, (_, index) => obtenirDateReunion(lundiChoisi, index)),
  };
}

export function calculerDatesPremierVendrediJuillet(dateDebut: string): DatesProgrammeSemaineSpeciale {
  const lundiChoisi = parserDateLocale(dateDebut);
  const premierJuillet = new Date(Date.UTC(lundiChoisi.getUTCFullYear(), 6, 1));
  const decalageVersVendredi = (5 - premierJuillet.getUTCDay() + 7) % 7;
  const premierVendredi = new Date(premierJuillet);
  premierVendredi.setUTCDate(premierVendredi.getUTCDate() + decalageVersVendredi);

  const lundiAttendu = new Date(premierVendredi);
  lundiAttendu.setUTCDate(lundiAttendu.getUTCDate() - 4);
  const dateDebutAttendue = lundiAttendu.toISOString().slice(0, 10);
  if (dateDebut !== dateDebutAttendue) {
    throw new Error(
      `Pour ce modèle, choisissez le lundi ${dateDebutAttendue}, qui précède le premier vendredi de juillet.`
    );
  }

  const dimancheFin = new Date(lundiChoisi);
  dimancheFin.setUTCDate(dimancheFin.getUTCDate() + 6);
  return {
    dateFin: dimancheFin.toISOString().slice(0, 10),
    moisAnnee: obtenirMoisAnnee(lundiChoisi),
    jours: Array.from({ length: 6 }, (_, index) => obtenirDateReunion(lundiChoisi, index)),
  };
}

export function semaineContientPremierJeudi(dateDebut: string): boolean {
  const lundi = parserDateLocale(dateDebut);
  const jeudi = new Date(lundi);
  jeudi.setUTCDate(jeudi.getUTCDate() + 3);
  return jeudi.getUTCDate() <= 7;
}

export function calculerDatesProgrammeAnniversaireECC(
  dateDebut: string
): DatesProgrammeSemaineSpeciale {
  const lundi = parserDateLocale(dateDebut);
  const dateAnniversaire = new Date(Date.UTC(lundi.getUTCFullYear(), 8, 29));
  const decalage = Math.floor((dateAnniversaire.getTime() - lundi.getTime()) / 86_400_000);
  if (decalage < 0 || decalage > 6) {
    const lundiAttendu = new Date(dateAnniversaire);
    lundiAttendu.setUTCDate(lundiAttendu.getUTCDate() - ((lundiAttendu.getUTCDay() + 6) % 7));
    throw new Error(
      `Pour ce modèle, choisissez le lundi ${lundiAttendu.toISOString().slice(0, 10)} de la semaine contenant le 29 septembre.`
    );
  }

  const dimanche = new Date(lundi);
  dimanche.setUTCDate(dimanche.getUTCDate() + 6);
  return {
    dateFin: dimanche.toISOString().slice(0, 10),
    moisAnnee: obtenirMoisAnnee(lundi),
    jours: Array.from({ length: 7 }, (_, index) => obtenirDateReunion(lundi, index)),
  };
}

function calculerDatesSemaineAvantDimanche(
  dateDebut: string,
  lundiChoisi: Date,
  dimancheEvenement: Date,
  nomEvenement: string
): DatesProgrammeSemaineSpeciale {
  const lundiAttendu = new Date(dimancheEvenement);
  lundiAttendu.setUTCDate(lundiAttendu.getUTCDate() - 6);
  const dateDebutAttendue = lundiAttendu.toISOString().slice(0, 10);

  if (dateDebut !== dateDebutAttendue) {
    throw new Error(
      `Pour ce modèle, choisissez le lundi ${dateDebutAttendue}, qui précède le dimanche de ${nomEvenement}.`
    );
  }

  const jours = Array.from({ length: 6 }, (_, index) => obtenirDateReunion(lundiChoisi, index));
  return {
    dateFin: dimancheEvenement.toISOString().slice(0, 10),
    moisAnnee: obtenirMoisAnnee(lundiChoisi),
    jours,
  };
}

export function formaterLibelleSemaine(dateDebut: string, dateFin: string): string {
  const debut = parserDateISO(dateDebut);
  const fin = parserDateISO(dateFin);
  const memeMois = debut.getUTCMonth() === fin.getUTCMonth()
    && debut.getUTCFullYear() === fin.getUTCFullYear();
  const formatterMois = new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    timeZone: "UTC",
  });
  const moisDebut = formatterMois.format(debut);
  const moisFin = formatterMois.format(fin);
  const jourDebut = `Lundi ${String(debut.getUTCDate()).padStart(2, "0")}`;
  const debutFormate = memeMois
    ? jourDebut
    : `${jourDebut} ${moisDebut.charAt(0).toLocaleUpperCase("fr-FR")}${moisDebut.slice(1)}`;
  const jourFin = `Dimanche ${String(fin.getUTCDate()).padStart(2, "0")}`;
  const moisFinFormate = `${moisFin.charAt(0).toLocaleUpperCase("fr-FR")}${moisFin.slice(1)}`;

  return `Semaine du ${debutFormate} au ${jourFin} ${moisFinFormate} ${fin.getUTCFullYear()}`;
}

function parserDateISO(dateIso: string): Date {
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso);
  if (!correspondance) {
    throw new Error("La date de début doit être au format AAAA-MM-JJ.");
  }
  const date = new Date(Date.UTC(
    Number(correspondance[1]),
    Number(correspondance[2]) - 1,
    Number(correspondance[3])
  ));
  if (
    date.getUTCFullYear() !== Number(correspondance[1])
    || date.getUTCMonth() !== Number(correspondance[2]) - 1
    || date.getUTCDate() !== Number(correspondance[3])
  ) {
    throw new Error("La date de début n’est pas une date valide.");
  }
  return date;
}
