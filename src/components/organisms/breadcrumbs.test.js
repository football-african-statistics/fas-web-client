import { describe, it, expect } from "vitest";
import i18n from "../../i18n/config";
import { crumbsFor } from "./breadcrumbs";

const t = i18n.getFixedT("es");
const trail = (path, search = "", pageLabel = null) => crumbsFor(path, search, { t, lang: "es", pageLabel });
const labels = (path, search, pageLabel) => trail(path, search, pageLabel).map((c) => c.label);

describe("breadcrumbs", () => {
  it("has none on the home page", () => {
    expect(trail("/")).toEqual([]);
  });

  it("names a menu page with its section", () => {
    expect(labels("/club")).toEqual(["Inicio", "Equipos", "Clubes"]);
    expect(labels("/national-teams", "?gender=women")).toEqual(["Inicio", "Equipos", "Selecciones femeninas"]);
  });

  it("follows country, league and club down to a player, with links on every level but the last", () => {
    const c = trail("/country/egypt/club/al-ahly/player/mohamed-el-shenawy", "", "Mohamed El Shenawy");
    expect(c.map((x) => x.label)).toEqual(["Inicio", "Jugadores", "Egipto", "Egyptian Premier League", "Al Ahly", "Mohamed El Shenawy"]);
    expect(c.map((x) => x.to)).toEqual(["/", undefined, "/country/egypt", "/country/egypt/league/eg-d1", "/country/egypt/club/al-ahly", undefined]);
  });

  it("uses the slug until the page gives the real name", () => {
    expect(labels("/country/egypt/club/al-ahly/player/mohamed-el-shenawy").at(-1)).toBe("Mohamed El Shenawy");
    expect(labels("/country/egypt/club/al-ahly/match/123").at(-1)).toBe("Partido");
  });

  it("names clubs, leagues, national teams, coaches, FIFA referees and competitions from the client data", () => {
    expect(labels("/country/egypt/club/al-ahly")).toEqual(["Inicio", "Equipos", "Egipto", "Egyptian Premier League", "Al Ahly"]);
    expect(labels("/country/egypt/league/eg-d1/scorers")).toEqual(["Inicio", "Competiciones", "Egipto", "Egyptian Premier League", "Goleadores"]);
    expect(labels("/national-teams/MA", "?gender=women")).toEqual(["Inicio", "Equipos", "Selecciones femeninas", "Marruecos · Selección femenina"]);
    expect(labels("/coaches/eg/al-ahly").slice(0, 4)).toEqual(["Inicio", "Jugadores", "Entrenadores", "Al Ahly"]);
    expect(labels("/referees/fifa/ng/abdullahi-abubakar")).toEqual(["Inicio", "Jugadores", "Árbitros", "Nigeria", "Abubakar Abdullahi"]);
    expect(labels("/international/afcon")).toEqual(["Inicio", "Competiciones", "Competiciones internacionales de selecciones", "AFCON"]);
    expect(trail("/international/caf-cl")[2]).toEqual({ label: "Competiciones internacionales de clubes", to: "/international?kind=club" });
    expect(labels("/international", "?kind=club")).toEqual(["Inicio", "Competiciones", "Competiciones internacionales de clubes"]);
  });

  it("names the new Players menu options", () => {
    expect(labels("/international-players")).toEqual(["Inicio", "Jugadores", "Jugadores internacionales"]);
    expect(labels("/national-coaches")).toEqual(["Inicio", "Jugadores", "Seleccionadores"]);
    expect(labels("/referees", "?type=fifa")).toEqual(["Inicio", "Jugadores", "Árbitros FIFA"]);
    expect(labels("/referees", "?type=national")).toEqual(["Inicio", "Jugadores", "Árbitros no FIFA"]);
  });

  it("covers the user panel, the access pages and unknown pages", () => {
    expect(labels("/dashboard/messages")).toEqual(["Inicio", "Mi panel", "Mensajes"]);
    expect(labels("/dashboard/player")).toEqual(["Inicio", "Mi panel", "Jugador"]);
    expect(labels("/login")).toEqual(["Inicio", "Iniciar sesión"]);
    expect(labels("/no-existe")).toEqual(["Inicio", "Página no encontrada"]);
    expect(labels("/coach-history/3")).toEqual(["Inicio", "Jugadores", "Entrenadores", "Historial del entrenador"]);
  });

  it("covers pages outside the sections", () => {
    expect(labels("/favorites")).toEqual(["Inicio", "Favoritos"]);
    expect(labels("/news/42")).toEqual(["Inicio", "Noticias", "Detalle"]);
    expect(labels("/transfers")).toEqual(["Inicio", "Traspasos"]);
    expect(labels("/fas-tv")).toEqual(["Inicio", "FAS TV"]);
    expect(labels("/fascast")).toEqual(["Inicio", "FASCAST"]);
  });
});
