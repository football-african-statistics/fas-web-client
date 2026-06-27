// Players-abroad data per region, ported from the FAS mockup.
export const regions = {
  europe: {
    label: "🇪🇺 Europe",
    title: "African Players in Europe",
    sub: "1,920 players · Top 5 European Leagues + More",
    count: "1,920 Players",
    leagueTitle: "🏴 Premier League — Top Africans",
    leagueBadge: "98",
    players: [
      { av: "🇨🇲", name: "A-F. Zambo Anguissa", team: "SSC Napoli 🇮🇹 · CM", val: "€55M", flag: "🇨🇲" },
      { av: "🇸🇳", name: "Sadio Mané", team: "Al Nassr 🇸🇦 · FW", val: "€25M", flag: "🇸🇳" },
      { av: "🇳🇬", name: "Victor Osimhen", team: "Galatasaray 🇹🇷 · ST", val: "€110M", flag: "🇳🇬" },
      { av: "🇬🇭", name: "Mohammed Salisu", team: "Southampton 🏴 · CB", val: "€22M", flag: "🇬🇭" },
      { av: "🇨🇮", name: "Sébastien Haller", team: "Dortmund 🇩🇪 · ST", val: "€18M", flag: "🇨🇮" },
      { av: "🇲🇦", name: "Achraf Hakimi", team: "PSG 🇫🇷 · RB", val: "€80M", flag: "🇲🇦" },
    ],
    byCountry: [
      ["🇳🇬 Nigeria", "342 players"], ["🇬🇭 Ghana", "218 players"], ["🇨🇲 Cameroon", "198 players"],
      ["🇸🇳 Senegal", "184 players"], ["🇲🇦 Morocco", "172 players"], ["🇨🇮 Ivory Coast", "168 players"],
      ["🇪🇬 Egypt", "124 players"], ["Others (44 nations)", "514 players"],
    ],
  },
  asia: {
    label: "🌏 Asia",
    title: "African Players in Asia",
    sub: "380 players · Saudi Arabia, Qatar, UAE, China, South Korea, Japan & more",
    cards: [
      { title: "🇸🇦 Saudi Pro League", badge: "58", badgeV: "gold", players: [
        { av: "🇸🇳", name: "Sadio Mané", team: "Al Nassr · FW", val: "€25M" },
        { av: "🇬🇭", name: "Jordan Ayew", team: "Al Qadsiah · FW", val: "€8M" },
        { av: "🇳🇬", name: "Odion Ighalo", team: "Al Wehda · ST", val: "€4M" },
      ] },
      { title: "🇶🇦 Qatar Stars League", badge: "34", badgeV: "blue", players: [
        { av: "🇬🇳", name: "Naby Keïta", team: "Al Gharafa · CM", val: "€12M" },
        { av: "🇨🇲", name: "Jean Onana", team: "Al-Sadd · CM", val: "€9M" },
      ] },
      { title: "🇯🇵 J.League / 🇰🇷 K-League", badge: "42", badgeV: "dim", intro: "Growing number of African players in East Asian leagues", players: [
        { av: "🇬🇭", name: "Richmond Boakye", team: "FC Seoul · ST", val: "€3M" },
        { av: "🇰🇪", name: "Michael Olunga", team: "Al Duhail · ST", val: "€7M" },
      ] },
    ],
  },
  "north-america": {
    label: "🌎 North America",
    title: "African Players in North America",
    sub: "290 players · MLS (USA/Canada), Liga MX (Mexico)",
    cards: [
      { title: "🇺🇸 MLS — Top Africans", badge: "198", badgeV: "green", players: [
        { av: "🇨🇮", name: "Chinonso Offor", team: "New England Revolution · FW", val: "€5M" },
        { av: "🇸🇳", name: "Mamadou Diallo", team: "Nashville SC · ST", val: "€4M" },
        { av: "🇳🇬", name: "Ayo Akinola", team: "Toronto FC · ST", val: "€6M" },
        { av: "🇬🇭", name: "Gideon Mensah", team: "Seattle Sounders · LB", val: "€3M" },
      ] },
      { title: "🇲🇽 Liga MX", badge: "48", badgeV: "dim", players: [
        { av: "🇨🇩", name: "Junior Binyam", team: "Club América · MID", val: "€2M" },
        { av: "🇳🇬", name: "Henry Onyekuru", team: "Tigres UANL · FW", val: "€5M" },
      ] },
    ],
  },
  "south-america": {
    label: "🌎 South America",
    title: "African Players in South America",
    sub: "145 players · Brazil, Argentina, Colombia & more",
    cards: [
      { title: "🇧🇷 Brasileirão — Top Africans", badge: "86", badgeV: "green", footer: "+ 59 more players in South America", players: [
        { av: "🇸🇳", name: "Lamine Diack", team: "Flamengo · CM", val: "€8M" },
        { av: "🇨🇲", name: "Narcisse Nguele", team: "Santos · ST", val: "€3M" },
        { av: "🇳🇬", name: "Taiwo Awoniyi Jr.", team: "Boca Juniors · ST", val: "€5M" },
      ] },
    ],
  },
  australia: {
    label: "🦘 Australia",
    title: "African Players in Australia",
    sub: "62 players · A-League · NZ Football",
    cards: [
      { title: "🦘 A-League — African Players", badge: "62", badgeV: "blue", intro: "Growing hub for South Sudanese, Kenyan and West African talent", players: [
        { av: "🇸🇸", name: "Thomas Deng", team: "Melbourne Victory · CB", val: "€2M" },
        { av: "🇸🇸", name: "Nestory Irankunda", team: "Adelaide United · FW", val: "€3M" },
        { av: "🇿🇼", name: "Denver Mukamba", team: "Western United · AM", val: "€1M" },
      ] },
    ],
  },
  antarctica: {
    label: "🧊 Antarctica",
    empty: true,
  },
};

export const hubContinents = [
  { slug: "europe", icon: "🇪🇺", name: "Europe", sub: "1,920 players", active: true },
  { slug: "asia", icon: "🌏", name: "Asia", sub: "380 players" },
  { slug: "north-america", icon: "🌎", name: "North America", sub: "290 players" },
  { slug: "south-america", icon: "🌎", name: "South America", sub: "145 players" },
  { slug: "australia", icon: "🦘", name: "Australia", sub: "62 players" },
  { slug: "antarctica", icon: "🧊", name: "Antarctica", sub: "—" },
];
