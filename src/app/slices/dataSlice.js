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
};

const loadData = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : structuredClone(SEED);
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
  },
});

export const {
  addCountry, removeCountry,
  addLeague, removeLeague,
  addClub, removeClub,
  addPlayer, removePlayer,
  addAppointment, removeAppointment,
  addClient, removeClient,
} = dataSlice.actions;

// ── Selectors ──────────────────────────────────────────────────────────────
export const selectCountries = (s) => s.data.countries;
export const selectLeagues = (s) => s.data.leagues;
export const selectClubs = (s) => s.data.clubs;
export const selectPlayers = (s) => s.data.players;
export const selectAppointments = (s) => s.data.appointments;
export const selectClients = (s) => s.data.clients;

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
