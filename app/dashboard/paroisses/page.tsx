"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Check, Pencil, Plus, Save, X } from "lucide-react";
import { ApiError, fetchWithAuth } from "@/lib/api-client";
import { getAuthUser } from "@/lib/client-auth";
import type { Paroisse, ParoisseInput } from "@/types/paroisse";

const FORMULAIRE_VIDE: ParoisseInput = {
  nom: "",
  region: "",
  sousRegion: "",
  bp: "",
  chargeParoissial: "",
};

export default function ParoissesPage() {
  const isAdmin = getAuthUser()?.role === "ADMIN";
  const [paroisses, setParoisses] = useState<Paroisse[]>([]);
  const [form, setForm] = useState<ParoisseInput>(FORMULAIRE_VIDE);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function chargerParoisses() {
    setLoading(true);
    try {
      const response = await fetchWithAuth<{ paroisses: Paroisse[] }>("/api/admin/paroisses");
      setParoisses(response.paroisses);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les paroisses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isAdmin) void chargerParoisses();
  }, [isAdmin]);

  function commencerModification(paroisse: Paroisse) {
    setEditingId(paroisse.id);
    setForm({
      nom: paroisse.nom,
      region: paroisse.region,
      sousRegion: paroisse.sousRegion,
      bp: paroisse.bp,
      chargeParoissial: paroisse.chargeParoissial,
    });
    setError(null);
    setSuccess(null);
  }

  function annuler() {
    setEditingId(null);
    setForm(FORMULAIRE_VIDE);
  }

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const url = editingId ? `/api/admin/paroisses/${editingId}` : "/api/admin/paroisses";
      await fetchWithAuth(url, {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(form),
      });
      setSuccess(editingId ? "La paroisse a été mise à jour." : "La paroisse a été créée.");
      annuler();
      await chargerParoisses();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "L’enregistrement a échoué.");
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return <p role="alert" className="p-6 text-sm text-error">Cette page est réservée aux administrateurs.</p>;
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-white p-6 shadow-md dark:border-darkborder dark:bg-darkgray lg:p-8">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-lightprimary text-primary">
            <Building2 size={23} />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-bodytext">Espace administrateur</p>
            <h1 className="mt-2 text-3xl font-bold text-dark dark:text-white">Paroisses</h1>
            <p className="mt-2 text-sm text-bodytext">Coordonnées institutionnelles utilisées dans les documents téléchargés.</p>
          </div>
        </div>
        <Link href="/dashboard/administration" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-link dark:border-darkborder dark:text-white">
          <ArrowLeft size={16} /> Gestion des accès
        </Link>
      </header>

      {error ? <div role="alert" className="rounded-xl border border-lighterror bg-lighterror p-4 text-sm text-error">{error}</div> : null}
      {success ? <div role="status" className="flex items-center gap-2 rounded-xl border border-lightsuccess bg-lightsuccess/60 p-4 text-sm text-success"><Check size={16} />{success}</div> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <article className="overflow-hidden rounded-xl border border-border bg-white dark:border-darkborder dark:bg-darkgray">
          <div className="border-b border-border p-5 dark:border-darkborder">
            <h2 className="font-semibold text-dark dark:text-white">Paroisses enregistrées</h2>
          </div>
          {loading ? <p className="p-6 text-sm text-bodytext">Chargement…</p> : paroisses.length === 0 ? <p className="p-6 text-sm text-bodytext">Aucune paroisse enregistrée.</p> : (
            <ul className="divide-y divide-border dark:divide-darkborder">
              {paroisses.map((paroisse) => (
                <li key={paroisse.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-dark dark:text-white">{paroisse.nom}</h3>
                    <p className="mt-1 text-sm text-bodytext">{[paroisse.region, paroisse.sousRegion, paroisse.bp].filter(Boolean).join(" · ") || "Coordonnées non renseignées"}</p>
                    {paroisse.chargeParoissial ? <p className="mt-1 text-sm text-bodytext">Chargé paroissial : {paroisse.chargeParoissial}</p> : null}
                  </div>
                  <button type="button" onClick={() => commencerModification(paroisse)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-link dark:border-darkborder dark:text-white">
                    <Pencil size={15} /> Modifier
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>

        <form onSubmit={enregistrer} className="h-fit space-y-4 rounded-xl border border-border bg-white p-5 dark:border-darkborder dark:bg-darkgray">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-dark dark:text-white">{editingId ? "Modifier la paroisse" : "Créer une paroisse"}</h2>
            {editingId ? <button type="button" aria-label="Annuler la modification" title="Annuler" onClick={annuler} className="rounded-md p-2 text-bodytext hover:bg-lightgray"><X size={17} /></button> : null}
          </div>
          <label className="block space-y-1 text-sm font-medium text-dark dark:text-white">
            Nom de la paroisse
            <input required minLength={2} maxLength={160} value={form.nom} onChange={(event) => setForm((current) => ({ ...current, nom: event.target.value }))} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 dark:border-darkborder" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-dark dark:text-white">
            Région
            <input maxLength={160} value={form.region} onChange={(event) => setForm((current) => ({ ...current, region: event.target.value }))} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 dark:border-darkborder" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-dark dark:text-white">
            Sous-région
            <input maxLength={160} value={form.sousRegion} onChange={(event) => setForm((current) => ({ ...current, sousRegion: event.target.value }))} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 dark:border-darkborder" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-dark dark:text-white">
            Boîte postale
            <input maxLength={160} value={form.bp} onChange={(event) => setForm((current) => ({ ...current, bp: event.target.value }))} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 dark:border-darkborder" />
          </label>
          <label className="block space-y-1 text-sm font-medium text-dark dark:text-white">
            Chargé paroissial
            <input maxLength={160} value={form.chargeParoissial} onChange={(event) => setForm((current) => ({ ...current, chargeParoissial: event.target.value }))} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 dark:border-darkborder" />
          </label>
          <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
            {editingId ? <Save size={16} /> : <Plus size={16} />}
            {saving ? "Enregistrement…" : editingId ? "Enregistrer les modifications" : "Créer la paroisse"}
          </button>
        </form>
      </div>
    </section>
  );
}
