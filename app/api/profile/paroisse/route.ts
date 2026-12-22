import { NextRequest, NextResponse } from 'next/server';
import { validerAuthentification } from '@/middleware/auth.middleware';
import { supabaseServer } from '@/lib/supabase';
import type { Paroisse } from '@/types/paroisse';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const contexte = await validerAuthentification(request);
  if (contexte instanceof NextResponse) return contexte;

  const { data: utilisateur, error: erreurUtilisateur } = await supabaseServer
    .from('utilisateurs')
    .select('paroisse_id')
    .eq('id', contexte.userId)
    .maybeSingle();

  if (erreurUtilisateur) {
    console.error('Erreur de lecture de la paroisse utilisateur:', erreurUtilisateur);
    return NextResponse.json({ erreur: 'Impossible de charger la paroisse associée' }, { status: 500 });
  }

  if (!utilisateur?.paroisse_id) {
    return NextResponse.json({ erreur: 'Aucune paroisse n’est associée à ce compte' }, { status: 409 });
  }

  const { data, error } = await supabaseServer
    .from('paroisses')
    .select('id, nom, region, sous_region, bp, charge_paroissial')
    .eq('id', utilisateur.paroisse_id)
    .maybeSingle();

  if (error) {
    console.error('Erreur de lecture de la paroisse:', error);
    return NextResponse.json({ erreur: 'Impossible de charger la paroisse associée' }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ erreur: 'La paroisse associée est introuvable' }, { status: 409 });
  }

  const paroisse: Paroisse = {
    id: data.id,
    nom: data.nom,
    region: data.region,
    sousRegion: data.sous_region,
    bp: data.bp,
    chargeParoissial: data.charge_paroissial,
  };

  return NextResponse.json({ paroisse }, { headers: { 'Cache-Control': 'no-store' } });
}
