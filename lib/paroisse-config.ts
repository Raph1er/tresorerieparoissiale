import type { Paroisse } from "@/types/paroisse";

export function getParoisseReportHeaderLines(paroisse: Paroisse): string[] {
  return [
    paroisse.region,
    paroisse.sousRegion,
    paroisse.nom,
    paroisse.bp,
  ].map((line) => line.trim()).filter(Boolean);
}