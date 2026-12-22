import { NextRequest, NextResponse } from 'next/server';
import { validerAuthentification, validerRole } from '@/middleware/auth.middleware';
import { supabaseServer } from '@/lib/supabase';
import { validerParoisse } from '@/modules/paroisses/paroisse.validation';

const COLONNES_PAROISSE = 'id, nom, region, sous_region, bp, charge_paroissial, cree_le, modifie_le';

function formaterParoisse(row: Record<string, unknown>) {
  return {
    id: row.id,
    nom: row.nom,
    region: row.region,
    sousRegion: row.sous_region,
    bp: row.bp,
    chargeParoissial: row.charge_paroissial,
    creeLe: row.cree_le,
    modifieLe: row.modifie_le,
  };
}

async function verifierAdmin(request: NextRequest): Promise<NextResponse | null> {
  const contexte = await validerAuthentification(request);
  if (contexte instanceof NextResponse) return contexte;
  return validerRole(contexte, ['ADMIN']);
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const erreurAuth = await verifierAdmin(request);
  if (erreurAuth) return erreurAuth;

  const { data, error } = await supabaseServer
    .from('paroisses')
    .select(COLONNES_PAROISSE)
    .order('nom', { ascending: true });

  if (error) {
    console.error('Erreur GET /api/admin/paroisses:', error);
    return NextResponse.json({ erreur: 'Impossible de charger les paroisses' }, { status: 500 });
  }

  return NextResponse.json({ paroisses: (data ?? []).map(formaterParoisse) }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const erreurAuth = await verifierAdmin(request);
  if (erreurAuth) return erreurAuth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erreur: 'Corps JSON invalide' }, { status: 400 });
  }

  const validation = validerParoisse(body);
  if (!validation.success) {
    return NextResponse.json({ erreur: validation.error }, { status: 400 });
  }

  const { data, error } = await supabaseServer
    .from('paroisses')
    .insert({
      nom: validation.data.nom,
      region: validation.data.region,
      sous_region: validation.data.sousRegion,
      bp: validation.data.bp,
      charge_paroissial: validation.data.chargeParoissial,
    })
    .select(COLONNES_PAROISSE)
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ erreur: 'Une paroisse porte déjà ce nom' }, { status: 409 });
    }
    console.error('Erreur POST /api/admin/paroisses:', error);
    return NextResponse.json({ erreur: 'La création de la paroisse a échoué' }, { status: 500 });
  }

  return NextResponse.json({ paroisse: formaterParoisse(data) }, { status: 201 });
}
