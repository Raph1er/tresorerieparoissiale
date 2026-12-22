import type { ParoisseInput } from '@/types/paroisse';

export type ParoisseValidation =
  | { success: true; data: ParoisseInput }
  | { success: false; error: string };

export function validerParoisse(payload: unknown): ParoisseValidation {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { success: false, error: 'Données invalides' };
  }

  const data = payload as Record<string, unknown>;
  const allowedFields = new Set(['nom', 'region', 'sousRegion', 'bp', 'chargeParoissial']);
  if (Object.keys(data).some((key) => !allowedFields.has(key))) {
    return { success: false, error: 'Champs de paroisse invalides' };
  }

  const nom = typeof data.nom === 'string' ? data.nom.trim() : '';
  if (nom.length < 2 || nom.length > 160) {
    return { success: false, error: 'Le nom doit contenir entre 2 et 160 caractères' };
  }

  const lireChamp = (key: string, label: string): { success: true; value: string } | { success: false; error: string } => {
    const value = data[key];
    if (value === undefined) return { success: true, value: '' };
    if (typeof value !== 'string' || value.trim().length > 160) {
      return { success: false, error: `${label} doit contenir au maximum 160 caractères` };
    }
    return { success: true, value: value.trim() };
  };

  const region = lireChamp('region', 'La région');
  const sousRegion = lireChamp('sousRegion', 'La sous-région');
  const bp = lireChamp('bp', 'La boîte postale');
  const chargeParoissial = lireChamp('chargeParoissial', 'Le chargé paroissial');
  const champs = [region, sousRegion, bp, chargeParoissial];
  const erreurChamp = champs.find((champ) => !champ.success);
  if (erreurChamp && !erreurChamp.success) {
    return erreurChamp;
  }

  return {
    success: true,
    data: {
      nom,
      region: region.success ? region.value : '',
      sousRegion: sousRegion.success ? sousRegion.value : '',
      bp: bp.success ? bp.value : '',
      chargeParoissial: chargeParoissial.success ? chargeParoissial.value : '',
    },
  };
}
