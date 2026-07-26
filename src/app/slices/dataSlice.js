import { createSlice, nanoid } from "@reduxjs/toolkit";

/**
 * Shared platform data created across roles (no backend yet).
 *
 *   Admin  → countries → leagues → clubs
 *   Club / Coach → players (belonging to a club)
 *   Player → reads the club/league/country it belongs to
 *   Referee → appointments
 *   Agent  → clients (links to players)
 *
 * Persisted to localStorage by the app store (see store.js). Tests/stories use
 * makeStore with preloadedState and therefore never touch localStorage.
 */

export const STORAGE_KEY = "fas.data";

/** Seed so the cross-role demo works out of the box and links resolve. */
export const SEED = {
  countries: [
    { id: "eg", name: "Egypt", code: "EG", confederation: "CAF" },
    { id: "sn", name: "Senegal", code: "SN", confederation: "CAF" },
  ],
  leagues: [
    { id: "epl", name: "Egyptian Premier League", countryId: "eg", division: 1 },
    { id: "l1sn", name: "Ligue 1 Sénégal", countryId: "sn", division: 1 },
  ],
  clubs: [
    { id: "ahly", name: "Al Ahly SC", leagueId: "epl", crest: "🦅", ownerEmail: "club@fas.africa", coachEmail: "coach@fas.africa" },
    { id: "zam", name: "Zamalek SC", leagueId: "epl", crest: "⚪", ownerEmail: null, coachEmail: null },
  ],
  players: [
    { id: "mane", name: "Sadio Mané", clubId: "ahly", position: "FW", number: 10, accountEmail: "player@fas.africa" },
    { id: "sherif", name: "Mohamed Sherif", clubId: "ahly", position: "FW", number: 9, accountEmail: null },
  ],
  appointments: [
    { id: "ap1", refereeEmail: "referee@fas.africa", match: "Al Ahly vs Zamalek", date: "2026-06-20", role: "Center" },
  ],
  clients: [
    { id: "cl1", agentEmail: "agent@fas.africa", playerId: "mane" },
  ],

  // ── Contenido mock (sin backend aún) — ingesta, perfiles, media, planes… ──
  /** Partidos ingresados manualmente o importados (FAS-013/014/015). */
  matches: [
    { id: "m1", league: "Egyptian Premier League", date: "2026-05-18", home: "Al Ahly SC", away: "Zamalek SC", homeGoals: 2, awayGoals: 1, scorers: "Sherif 23', 67'; Shikabala 55'", source: "manual", editor: "editor@fas.africa" },
  ],
  /** Historial de trabajos de importación (Excel/OCR) — FAS-016. */
  ingestJobs: [],
  /** Entrenadores y árbitros (type: "coach" | "referee") — FAS-012. */
  staff: [
    { id: "st1", type: "coach", name: "Marcel Koller", nationality: "Switzerland", org: "Al Ahly SC", countryId: "eg", games: 88 },
    { id: "st2", type: "referee", name: "Bamlak Tessema", nationality: "Ethiopia", org: "CAF Elite Panel", countryId: "eg", games: 210 },
  ],
  /** Assets multimedia con moderación (status: pending|approved|rejected) — FAS-017/018. */
  mediaAssets: [
    { id: "md1", kind: "video", title: "Al Ahly 2-1 Zamalek — Highlights", entity: "Al Ahly SC", url: "", status: "pending", uploadedBy: "editor@fas.africa", reason: "" },
    { id: "md2", kind: "image", title: "Sadio Mané celebration", entity: "Sadio Mané", url: "", status: "approved", uploadedBy: "editor@fas.africa", reason: "" },
  ],
  /** Planes de membresía configurables — FAS-021. */
  plans: [
    { id: "pl1", name: "Clubs", price: 500, duration: "Annual", features: "Standings, teams, players, all contacts", active: true },
    { id: "pl2", name: "Fans", price: 15, duration: "Annual", features: "Standings, teams", active: true },
  ],
  /** Convocatorias de selección nacional — FAS-045. */
  callUps: [
    { id: "cu1", country: "Senegal", competition: "AFCON 2025", coach: "Pape Thiaw", players: "S. Mané, K. Koulibaly, É. Mendy, I. Sarr", publishedAt: "2026-06-01" },
  ],
  /** Agentes FIFA licenciados — FAS-034. */
  agents: [
    { id: "ag1", name: "Fadoul Hassan", license: "FIFA-2024-00123", company: "Elite Africa Sports", contact: "fadoul@example.com", nationality: "Egypt", countryId: "eg", players: "M. Salah, M. Sherif" },
  ],
  /** Artículos de noticias (status: draft|published) — FAS-043. */
  newsArticles: [
    { id: "na1", title: "Morocco confirms all six stadiums ready for AFCON 2025", category: "AFCON", country: "Morocco", status: "published", body: "The Royal Moroccan Football Federation confirmed today that all six host stadiums have passed CAF inspection ahead of the tournament.", createdAt: "2026-07-15" },
    { id: "na2", title: "Osimhen set for AFCON return after Galatasaray loan", category: "Transfers", country: "Nigeria", status: "published", body: "The striker is expected to feature for Nigeria after completing his loan spell.", createdAt: "2026-07-15" },
    { id: "na3", title: "Achraf Hakimi named CAF African Player of the Year 2024", category: "Awards", country: "Morocco", status: "published", body: "The PSG full-back caps a stellar year with the continent's top individual honour.", createdAt: "2026-07-14" },
    { id: "na4", title: "Cameroon name 26-man squad for AFCON 2025 — Onana included", category: "National Teams", country: "Cameroon", status: "published", body: "The Indomitable Lions' provisional list features the Manchester United goalkeeper.", createdAt: "2026-07-14" },
    { id: "na5", title: "CAF Champions League: Coton Sport stun Raja Casablanca in QF first leg", category: "CAF CL", country: "", status: "published", body: "A late winner gives the Cameroonian side the advantage heading into the second leg.", createdAt: "2026-07-13" },
    { id: "na6", title: "Senegal top WC Qualifiers Group C with perfect record", category: "National Teams", country: "Senegal", status: "published", body: "The Teranga Lions maintain their unbeaten run at the top of the group.", createdAt: "2026-07-12" },
    { id: "na7", title: "Winter transfer window opens: 12 African deals on day one", category: "Transfers", country: "", status: "draft", body: "A busy opening day saw twelve confirmed moves involving African players across Europe's top leagues.", createdAt: "2026-07-16" },
  ],

  // ── Datos por usuario (scoped por email) — mensajería, ofertas, favoritos ──
  /** Hilos de conversación entre usuarios (mensajería / contacto). */
  threads: [
    {
      id: "th1", participants: ["agent@fas.africa", "player@fas.africa"], subject: "Representation",
      messages: [
        { from: "agent@fas.africa", text: "Hi Sadio, I'd like to represent you.", at: "2026-07-10T10:00:00.000Z" },
        { from: "player@fas.africa", text: "Thanks — let's talk this week.", at: "2026-07-10T12:00:00.000Z" },
      ],
    },
  ],
  /** Entidades seguidas por cada usuario (club/player/league). */
  favorites: [
    { id: "fv1", userEmail: "player@fas.africa", kind: "club", refId: "ahly", label: "Al Ahly SC" },
  ],
  /** Ofertas entre usuarios (contrato, préstamo, representación…). */
  offers: [
    { id: "of1", from: "club@fas.africa", to: "player@fas.africa", subject: "Contract offer", type: "contract", amount: "€120k/yr", note: "2-year deal", status: "pending", at: "2026-07-12T09:00:00.000Z" },
  ],
  /** Solicitudes de registro con documentos (FAS-047). */
  applications: [
    { id: "app1", email: "newref@example.com", role: "referee", docs: ["FIFA badge.pdf", "ID.jpg"], status: "pending", at: "2026-07-14" },
  ],
};

const loadData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    // Migración: rellena con SEED las claves que falten en datos persistidos antiguos.
    return parsed ? { ...structuredClone(SEED), ...parsed } : structuredClone(SEED);
  } catch {
    return structuredClone(SEED);
  }
};

const dataSlice = createSlice({
  name: "data",
  initialState: loadData,
  reducers: {
    addCountry: {
      reducer: (state, { payload }) => { state.countries.push(payload); },
      prepare: ({ name, code, confederation }) => ({
        payload: { id: nanoid(6), name, code: (code || "").toUpperCase(), confederation: confederation || "CAF" },
      }),
    },
    removeCountry: (state, { payload: id }) => {
      state.countries = state.countries.filter((c) => c.id !== id);
      const leagueIds = state.leagues.filter((l) => l.countryId === id).map((l) => l.id);
      state.leagues = state.leagues.filter((l) => l.countryId !== id);
      const clubIds = state.clubs.filter((c) => leagueIds.includes(c.leagueId)).map((c) => c.id);
      state.clubs = state.clubs.filter((c) => !leagueIds.includes(c.leagueId));
      state.players = state.players.filter((p) => !clubIds.includes(p.clubId));
    },

    addLeague: {
      reducer: (state, { payload }) => { state.leagues.push(payload); },
      prepare: ({ name, countryId, division }) => ({
        payload: { id: nanoid(6), name, countryId, division: Number(division) || 1 },
      }),
    },
    removeLeague: (state, { payload: id }) => {
      state.leagues = state.leagues.filter((l) => l.id !== id);
      const clubIds = state.clubs.filter((c) => c.leagueId === id).map((c) => c.id);
      state.clubs = state.clubs.filter((c) => c.leagueId !== id);
      state.players = state.players.filter((p) => !clubIds.includes(p.clubId));
    },

    addClub: {
      reducer: (state, { payload }) => { state.clubs.push(payload); },
      prepare: ({ name, leagueId, crest, ownerEmail, coachEmail }) => ({
        payload: { id: nanoid(6), name, leagueId, crest: crest || "🛡", ownerEmail: ownerEmail || null, coachEmail: coachEmail || null },
      }),
    },
    removeClub: (state, { payload: id }) => {
      state.clubs = state.clubs.filter((c) => c.id !== id);
      state.players = state.players.filter((p) => p.clubId !== id);
    },

    addPlayer: {
      reducer: (state, { payload }) => { state.players.push(payload); },
      prepare: ({ name, clubId, position, number, accountEmail }) => ({
        payload: { id: nanoid(6), name, clubId, position: position || "—", number: Number(number) || null, accountEmail: accountEmail || null },
      }),
    },
    removePlayer: (state, { payload: id }) => {
      state.players = state.players.filter((p) => p.id !== id);
      state.clients = state.clients.filter((c) => c.playerId !== id);
    },

    addAppointment: {
      reducer: (state, { payload }) => { state.appointments.push(payload); },
      prepare: ({ refereeEmail, match, date, role }) => ({
        payload: { id: nanoid(6), refereeEmail, match, date, role: role || "Center" },
      }),
    },
    removeAppointment: (state, { payload: id }) => {
      state.appointments = state.appointments.filter((a) => a.id !== id);
    },

    addClient: {
      reducer: (state, { payload }) => {
        if (!state.clients.some((c) => c.agentEmail === payload.agentEmail && c.playerId === payload.playerId)) {
          state.clients.push(payload);
        }
      },
      prepare: ({ agentEmail, playerId }) => ({ payload: { id: nanoid(6), agentEmail, playerId } }),
    },
    removeClient: (state, { payload: id }) => {
      state.clients = state.clients.filter((c) => c.id !== id);
    },

    // ── Partidos (ingesta manual / import) ─────────────────────────────────
    addMatch: {
      reducer: (state, { payload }) => { state.matches.unshift(payload); },
      prepare: ({ league, date, home, away, homeGoals, awayGoals, scorers, source, editor }) => ({
        payload: {
          id: nanoid(6), league, date, home, away,
          homeGoals: Number(homeGoals) || 0, awayGoals: Number(awayGoals) || 0,
          scorers: scorers || "", source: source || "manual", editor: editor || "editor@fas.africa",
        },
      }),
    },
    /** Alta masiva desde una importación ya revisada (payload: array de partidos). */
    addMatches: (state, { payload }) => {
      (payload || []).forEach((m) => state.matches.unshift({
        id: nanoid(6), source: "import", editor: "editor@fas.africa",
        homeGoals: Number(m.homeGoals) || 0, awayGoals: Number(m.awayGoals) || 0,
        scorers: "", ...m,
      }));
    },
    removeMatch: (state, { payload: id }) => { state.matches = state.matches.filter((m) => m.id !== id); },

    // ── Historial de trabajos de importación ───────────────────────────────
    addIngestJob: {
      reducer: (state, { payload }) => { state.ingestJobs.unshift(payload); },
      prepare: ({ kind, fileName, rows, status, editor }) => ({
        payload: {
          id: nanoid(6), kind, fileName: fileName || "—", rows: Number(rows) || 0,
          status: status || "imported", editor: editor || "editor@fas.africa",
          createdAt: new Date().toISOString(),
        },
      }),
    },
    removeIngestJob: (state, { payload: id }) => { state.ingestJobs = state.ingestJobs.filter((j) => j.id !== id); },

    // ── Entrenadores y árbitros ────────────────────────────────────────────
    addStaff: {
      reducer: (state, { payload }) => { state.staff.push(payload); },
      prepare: ({ type, name, nationality, org, countryId, games }) => ({
        payload: {
          id: nanoid(6), type: type || "coach", name, nationality: nationality || "—",
          org: org || "—", countryId: countryId || null, games: Number(games) || 0,
        },
      }),
    },
    updateStaff: (state, { payload: { id, changes } }) => {
      const i = state.staff.findIndex((x) => x.id === id);
      if (i >= 0) state.staff[i] = { ...state.staff[i], ...changes };
    },
    removeStaff: (state, { payload: id }) => { state.staff = state.staff.filter((x) => x.id !== id); },

    // ── Multimedia + moderación ────────────────────────────────────────────
    addMediaAsset: {
      reducer: (state, { payload }) => { state.mediaAssets.unshift(payload); },
      prepare: ({ kind, title, entity, url, uploadedBy }) => ({
        payload: {
          id: nanoid(6), kind: kind || "image", title, entity: entity || "—",
          url: url || "", status: "pending", uploadedBy: uploadedBy || "editor@fas.africa", reason: "",
        },
      }),
    },
    setMediaStatus: (state, { payload: { id, status, reason } }) => {
      const a = state.mediaAssets.find((m) => m.id === id);
      if (a) { a.status = status; a.reason = reason || ""; }
    },
    removeMediaAsset: (state, { payload: id }) => { state.mediaAssets = state.mediaAssets.filter((m) => m.id !== id); },

    // ── Planes de membresía ────────────────────────────────────────────────
    addPlan: {
      reducer: (state, { payload }) => { state.plans.push(payload); },
      prepare: ({ name, price, duration, features, active }) => ({
        payload: {
          id: nanoid(6), name, price: Number(price) || 0, duration: duration || "Annual",
          features: features || "", active: active === false ? false : true,
        },
      }),
    },
    updatePlan: (state, { payload: { id, changes } }) => {
      const i = state.plans.findIndex((x) => x.id === id);
      if (i >= 0) state.plans[i] = { ...state.plans[i], ...changes };
    },
    removePlan: (state, { payload: id }) => { state.plans = state.plans.filter((x) => x.id !== id); },

    // ── Convocatorias de selección nacional ────────────────────────────────
    addCallUp: {
      reducer: (state, { payload }) => { state.callUps.unshift(payload); },
      prepare: ({ country, competition, coach, players }) => ({
        payload: {
          id: nanoid(6), country, competition: competition || "Friendly", coach: coach || "—",
          players: players || "", publishedAt: new Date().toISOString().slice(0, 10),
        },
      }),
    },
    updateCallUp: (state, { payload: { id, changes } }) => {
      const i = state.callUps.findIndex((x) => x.id === id);
      if (i >= 0) state.callUps[i] = { ...state.callUps[i], ...changes };
    },
    removeCallUp: (state, { payload: id }) => { state.callUps = state.callUps.filter((x) => x.id !== id); },

    // ── Agentes FIFA ───────────────────────────────────────────────────────
    addAgent: {
      reducer: (state, { payload }) => { state.agents.push(payload); },
      prepare: ({ name, license, company, contact, nationality, countryId, players }) => ({
        payload: {
          id: nanoid(6), name, license: license || "—", company: company || "—",
          contact: contact || "", nationality: nationality || "—", countryId: countryId || null, players: players || "",
        },
      }),
    },
    updateAgent: (state, { payload: { id, changes } }) => {
      const i = state.agents.findIndex((x) => x.id === id);
      if (i >= 0) state.agents[i] = { ...state.agents[i], ...changes };
    },
    removeAgent: (state, { payload: id }) => { state.agents = state.agents.filter((x) => x.id !== id); },

    // ── Noticias ───────────────────────────────────────────────────────────
    addNews: {
      reducer: (state, { payload }) => { state.newsArticles.unshift(payload); },
      prepare: ({ title, category, country, status, body }) => ({
        payload: {
          id: nanoid(6), title, category: category || "General", country: country || "",
          status: status || "draft", body: body || "", createdAt: new Date().toISOString().slice(0, 10),
        },
      }),
    },
    updateNews: (state, { payload: { id, changes } }) => {
      const i = state.newsArticles.findIndex((x) => x.id === id);
      if (i >= 0) state.newsArticles[i] = { ...state.newsArticles[i], ...changes };
    },
    removeNews: (state, { payload: id }) => { state.newsArticles = state.newsArticles.filter((x) => x.id !== id); },

    // ── Mensajería ─────────────────────────────────────────────────────────
    startThread: {
      reducer: (state, { payload }) => { state.threads.unshift(payload); },
      prepare: ({ participants, subject, from, text }) => ({
        payload: {
          id: nanoid(6), participants, subject: subject || "New conversation",
          messages: [{ from, text, at: new Date().toISOString() }],
        },
      }),
    },
    sendMessage: (state, { payload: { threadId, from, text } }) => {
      const th = state.threads.find((t) => t.id === threadId);
      if (th) th.messages.push({ from, text, at: new Date().toISOString() });
    },

    // ── Favoritos ──────────────────────────────────────────────────────────
    addFavorite: {
      reducer: (state, { payload }) => {
        if (!state.favorites.some((f) => f.userEmail === payload.userEmail && f.kind === payload.kind && f.refId === payload.refId)) {
          state.favorites.push(payload);
        }
      },
      prepare: ({ userEmail, kind, refId, label }) => ({ payload: { id: nanoid(6), userEmail, kind, refId, label } }),
    },
    removeFavorite: (state, { payload: id }) => { state.favorites = state.favorites.filter((f) => f.id !== id); },

    // ── Ofertas ────────────────────────────────────────────────────────────
    createOffer: {
      reducer: (state, { payload }) => { state.offers.unshift(payload); },
      prepare: ({ from, to, subject, type, amount, note }) => ({
        payload: {
          id: nanoid(6), from, to, subject: subject || "Offer", type: type || "contract",
          amount: amount || "", note: note || "", status: "pending", at: new Date().toISOString(),
        },
      }),
    },
    setOfferStatus: (state, { payload: { id, status } }) => {
      const o = state.offers.find((x) => x.id === id);
      if (o) o.status = status;
    },
    removeOffer: (state, { payload: id }) => { state.offers = state.offers.filter((o) => o.id !== id); },

    // ── Solicitudes de registro ────────────────────────────────────────────
    addApplication: {
      reducer: (state, { payload }) => { state.applications.unshift(payload); },
      prepare: ({ email, role, docs }) => ({
        payload: { id: nanoid(6), email, role, docs: docs || [], status: "pending", at: new Date().toISOString().slice(0, 10) },
      }),
    },
    setApplicationStatus: (state, { payload: { id, status } }) => {
      const a = state.applications.find((x) => x.id === id);
      if (a) a.status = status;
    },
  },
});

export const {
  addCountry, removeCountry,
  addLeague, removeLeague,
  addClub, removeClub,
  addPlayer, removePlayer,
  addAppointment, removeAppointment,
  addClient, removeClient,
  addMatch, addMatches, removeMatch,
  addIngestJob, removeIngestJob,
  addStaff, updateStaff, removeStaff,
  addMediaAsset, setMediaStatus, removeMediaAsset,
  addPlan, updatePlan, removePlan,
  addCallUp, updateCallUp, removeCallUp,
  addAgent, updateAgent, removeAgent,
  addNews, updateNews, removeNews,
  startThread, sendMessage,
  addFavorite, removeFavorite,
  createOffer, setOfferStatus, removeOffer,
  addApplication, setApplicationStatus,
} = dataSlice.actions;

// ── Selectors ──────────────────────────────────────────────────────────────
export const selectCountries = (s) => s.data.countries;
export const selectLeagues = (s) => s.data.leagues;
export const selectClubs = (s) => s.data.clubs;
export const selectPlayers = (s) => s.data.players;
export const selectAppointments = (s) => s.data.appointments;
export const selectClients = (s) => s.data.clients;
export const selectMatches = (s) => s.data.matches;
export const selectIngestJobs = (s) => s.data.ingestJobs;
export const selectStaff = (s) => s.data.staff;
export const selectCoaches = (s) => s.data.staff.filter((x) => x.type === "coach");
export const selectReferees = (s) => s.data.staff.filter((x) => x.type === "referee");
export const selectMediaAssets = (s) => s.data.mediaAssets;
export const selectPendingMedia = (s) => s.data.mediaAssets.filter((m) => m.status === "pending");
export const selectPlans = (s) => s.data.plans;
export const selectCallUps = (s) => s.data.callUps;
export const selectAgents = (s) => s.data.agents;
export const selectNews = (s) => s.data.newsArticles;
export const selectPublishedNews = (s) => s.data.newsArticles.filter((n) => n.status === "published");
export const selectThreads = (s) => s.data.threads;
export const threadsForUser = (s, email) => s.data.threads.filter((t) => t.participants.includes(email));
export const selectFavorites = (s) => s.data.favorites;
export const favoritesForUser = (s, email) => s.data.favorites.filter((f) => f.userEmail === email);
export const selectOffers = (s) => s.data.offers;
export const offersForUser = (s, email) => s.data.offers.filter((o) => o.from === email || o.to === email);
export const selectApplications = (s) => s.data.applications;

export const countryById = (s, id) => s.data.countries.find((c) => c.id === id) || null;
export const leagueById = (s, id) => s.data.leagues.find((l) => l.id === id) || null;
export const clubById = (s, id) => s.data.clubs.find((c) => c.id === id) || null;
export const playerById = (s, id) => s.data.players.find((p) => p.id === id) || null;

export const leaguesByCountry = (s, countryId) => s.data.leagues.filter((l) => l.countryId === countryId);
export const clubsByLeague = (s, leagueId) => s.data.clubs.filter((c) => c.leagueId === leagueId);
export const playersByClub = (s, clubId) => s.data.players.filter((p) => p.clubId === clubId);

export const clubByOwner = (s, email) => s.data.clubs.find((c) => c.ownerEmail === email) || null;
export const clubByCoach = (s, email) => s.data.clubs.find((c) => c.coachEmail === email) || null;
export const playerByAccount = (s, email) => s.data.players.find((p) => p.accountEmail === email) || null;
export const appointmentsByReferee = (s, email) => s.data.appointments.filter((a) => a.refereeEmail === email);
export const clientsByAgent = (s, email) => s.data.clients.filter((c) => c.agentEmail === email);

/** Resolve a player's full chain: { player, club, league, country }. */
export const careerForPlayer = (s, player) => {
  if (!player) return null;
  const club = clubById(s, player.clubId);
  const league = club ? leagueById(s, club.leagueId) : null;
  const country = league ? countryById(s, league.countryId) : null;
  return { player, club, league, country };
};

export default dataSlice.reducer;
