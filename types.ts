// Fichier: types.ts (Adapté à ta base de données)

// Représente la structure de la table 'donnees_capteurs_reels'
export interface HourlyData {
  created_at: string; // On utilise created_at comme timestamp
  nom_capteur: string;

  // Données Météo
  temperature_air: number;
  wind_speed: number;
  relative_humidity: number;
  ghi_open_field: number; // Irradiance en champ libre

  // Données Agrivoltaïques
  ghi_agrivoltaic: number; // Irradiance sous les panneaux
  power_output_mw: number; // Production d'énergie
  
  // Données journalières
  dli_open: number;
  dli_agri: number;
}

// Représente les données pour les cartes KPI (indicateurs clés)
export interface KpiData {
    hourlyProduction: number;
    dailyProduction: number;
    humidity: number;
    windSpeed: number;
    hourlyIrradiance: number;
    temperature: number;
}