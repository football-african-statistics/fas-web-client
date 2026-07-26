/**
 * Filas de partidos de ejemplo que "extrae" la ingesta mock (Excel/OCR). Cuando
 * el backend de ingesta exista, estas filas vendrán del parser real / del worker
 * de OCR. La forma coincide con la que consume `addMatches` en dataSlice.
 */
export const SAMPLE_MATCH_ROWS = [
  { league: "Egyptian Premier League", date: "2026-05-20", home: "Pyramids FC", away: "Ismaily SC", homeGoals: 3, awayGoals: 0, scorers: "Fashion 12', 44'; Zizo 78'" },
  { league: "Egyptian Premier League", date: "2026-05-20", home: "Al Masry", away: "ENPPI", homeGoals: 1, awayGoals: 1, scorers: "Hassan 33'; Kahraba 61'" },
  { league: "Ligue 1 Sénégal", date: "2026-05-21", home: "Casa Sports", away: "Génération Foot", homeGoals: 2, awayGoals: 2, scorers: "Diatta 8'; Ndiaye 55'; Sané 70', 88'" },
  { league: "Ligue 1 Sénégal", date: "2026-05-21", home: "Jaraaf", away: "Teungueth FC", homeGoals: 0, awayGoals: 1, scorers: "Camara 74'" },
];
