import { describe, it, expect } from "vitest";
import { render, screen, within, userEvent } from "../../../test/test-utils";
import { sameTeam, videoForMatch, clubVideos, competitionVideos, VIDEOS } from "./youtubeVideos";
import FasTvPage from "../../fastv/pages/FasTvPage";
import MATCHES from "../../country/data/matches.json";

describe("real YouTube videos", () => {
  it("recognises the same team despite suffixes and longer names", () => {
    expect(sameTeam("Stellenbosch FC", "Stellenbosch")).toBe(true);
    expect(sameTeam("Golden Arrows", "Lamontville Golden Arrows")).toBe(true);
    expect(sameTeam("Kaizer Chiefs Reserves", "Kaizer Chiefs")).toBe(true);
    expect(sameTeam("Orlando Pirates", "Kaizer Chiefs")).toBe(false);
  });

  it("finds the official highlights of a played match, and nothing for another one", () => {
    const za = MATCHES.ZA.matches ?? MATCHES.ZA;
    const arrows = za.find((m) => m.home.team === "Golden Arrows" && m.away.team === "Kaizer Chiefs");
    const v = videoForMatch(arrows);
    expect(v.channel).toBe("kaizer-chiefs");
    expect(v.title).toMatch(/Match Highlights \| Golden Arrows vs\.? Kaizer Chiefs/);
    const other = za.find((m) => m.home.team === "Kaizer Chiefs" && m.away.team === "Mamelodi Sundowns");
    expect(videoForMatch(other)).toBeNull();
  });

  it("only takes highlights published within ten days of the match", () => {
    const fake = { date: "2020-01-01T15:00Z", home: { team: "Golden Arrows", score: 0 }, away: { team: "Kaizer Chiefs", score: 0 } };
    expect(videoForMatch(fake)).toBeNull();
  });

  it("gives each club its official channel and CAF TV videos to the competitions", () => {
    expect(clubVideos("ZA", "Kaizer Chiefs").every((v) => v.channel === "kaizer-chiefs")).toBe(true);
    expect(clubVideos("ZA", "Kaizer Chiefs").length).toBeGreaterThan(0);
    expect(clubVideos("ZA", "Orlando Pirates")).toEqual([]);
    expect(competitionVideos("afcon").every((v) => v.channel === "caf" && !/futsal/i.test(v.title))).toBe(true);
  });
});

describe("FasTvPage", () => {
  it("plays real videos and filters by channel", async () => {
    const user = userEvent.setup();
    render(<FasTvPage />);
    expect(document.querySelector(".yt-frame iframe").getAttribute("src")).toContain(`youtube-nocookie.com/embed/${VIDEOS[0].id}`);
    await user.click(screen.getByRole("tab", { name: "Kaizer Chiefs" }));
    const list = screen.getByText("Up next").closest(".card");
    const items = within(list).getAllByRole("button");
    expect(items.length).toBe(VIDEOS.filter((v) => v.channel === "kaizer-chiefs").length);
    await user.click(items[1]);
    expect(items[1]).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector(".yt-frame iframe").getAttribute("title")).toBe(items[1].querySelector(".fastv-title").textContent);
  });
});
