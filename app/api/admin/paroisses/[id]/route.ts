import { NextRequest, NextResponse } from 'next/server';
import { validerAuthentification, validerRole } from '@/middleware/auth.middleware';
import { supabaseServer } from '@/lib/supabase';
import { validerParoisse } from '@/modules/paroisses/paroisse.validation';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const contexteAuth = await validerAuthentification(request);
  if (contexteAuth instanceof NextResponse) return contexteAuth;

  const erreurRole = validerRole(contexteAuth, ['ADMIN']);
  if (erreurRole) return erreurRole;

  const { id: idParam } = await context.params;
  const id = Number(idParam);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ erreur: 'Identifiant paroisse invalide' }, { status: 400 });
  }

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
    .update({
      nom: validation.data.nom,
      region: validation.data.region,
      sous_region: validation.data.sousRegion,
      bp: validation.data.bp,
      charge_paroissial: validation.data.chargeParoissial,
      modifie_le: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id, nom, region, sous_region, bp, charge_paroissial, cree_le, modifie_le')
    .maybeSingle();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ erreur: 'Une paroisse porte déjà ce nom' }, { status: 409 });
    }
    console.error('Erreur PATCH /api/admin/paroisses/[id]:', error);
    return NextResponse.json({ erreur: 'La modification de la paroisse a échoué' }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ erreur: 'Paroisse introuvable' }, { status: 404 });
  }

  return NextResponse.json({
    paroisse: {
      id: data.id,
      nom: data.nom,
      region: data.region,
      sousRegion: data.sous_region,
      bp: data.bp,
      chargeParoissial: data.charge_paroissial,
      creeLe: data.cree_le,
      modifieLe: data.modifie_le,
    },
  });
}
