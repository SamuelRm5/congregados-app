export type PrayerType = 'THANKSGIVING' | 'REQUEST';

export interface Prayer {
  id: number;
  type: PrayerType;
  body: string;
  formattedBody: string | null;
  name: string | null;
  excluded: boolean;
  createdAt: string;
}

export interface PrayersResponse {
  data: Prayer[];
  total: number;
  page: number;
  limit: number;
}

// Respuesta de la IA cuando el texto no se entiende
export const INCOHERENT_MARK = 'SIN COHERENCIA';
