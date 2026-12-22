export interface Paroisse {
  id: number;
  nom: string;
  region: string;
  sousRegion: string;
  bp: string;
  chargeParoissial: string;
  creeLe?: string;
  modifieLe?: string;
}

export interface ParoisseInput {
  nom: string;
  region: string;
  sousRegion: string;
  bp: string;
  chargeParoissial: string;
}
