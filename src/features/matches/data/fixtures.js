/**
 * Partidos de ejemplo (resultados + próximos) para el Match Center. Contenido
 * público mock; cuando exista el backend vendrá del read model de partidos.
 */
export const MATCHES = [
  { id: "mt1", status: "result", league: "MTN Elite One", date: "2026-05-18", home: "Canon Yaoundé", away: "Coton Sport", homeCrest: "⚽", awayCrest: "🔵", homeGoals: 2, awayGoals: 1, venue: "Stade Ahmadou Ahidjo", scorers: ["Bahoken 23' (CAN)", "Bahoken 61' (CAN)", "Eto 78' (COT)"] },
  { id: "mt2", status: "result", league: "Egyptian Premier League", date: "2026-05-18", home: "Al Ahly SC", away: "Zamalek SC", homeCrest: "🦅", awayCrest: "⚪", homeGoals: 2, awayGoals: 1, venue: "Cairo International Stadium", scorers: ["Sherif 23' (AHL)", "Sherif 67' (AHL)", "Shikabala 55' (ZAM)"] },
  { id: "mt3", status: "result", league: "Ligue 1 Sénégal", date: "2026-05-17", home: "Casa Sports", away: "Génération Foot", homeCrest: "🟡", awayCrest: "🔵", homeGoals: 2, awayGoals: 2, venue: "Stade Aline Sitoé Diatta", scorers: ["Diatta 8'", "Ndiaye 55'", "Sané 70'", "Sané 88'"] },
  { id: "mt4", status: "result", league: "Botola Pro", date: "2026-05-16", home: "Wydad AC", away: "Raja CA", homeCrest: "🔴", awayCrest: "🟢", homeGoals: 1, awayGoals: 0, venue: "Stade Mohammed V", scorers: ["El Amloud 44' (WAC)"] },

  { id: "mt5", status: "fixture", league: "MTN Elite One", date: "2026-05-25", time: "18:00", home: "Eding Sport", away: "Fovu de Baham", homeCrest: "🟢", awayCrest: "🔴", venue: "Stade Omnisport de Bafoussam" },
  { id: "mt6", status: "fixture", league: "Egyptian Premier League", date: "2026-05-26", time: "20:00", home: "Pyramids FC", away: "Ismaily SC", homeCrest: "🔺", awayCrest: "🟡", venue: "30 June Stadium" },
  { id: "mt7", status: "fixture", league: "CAF Champions League", date: "2026-05-28", time: "21:00", home: "TP Mazembe", away: "Espérance", homeCrest: "⚫", awayCrest: "🔴", venue: "Stade TP Mazembe" },
];

export const findMatch = (id) => MATCHES.find((m) => m.id === id) || null;
