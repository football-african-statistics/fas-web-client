import { describe, it, expect } from "vitest";
import { ADMIN_NAV, groupBySlug, sectionPath } from "./adminNav";

describe("admin navigation grouping", () => {
  it("places agents and national squads under football entities, not content moderation", () => {
    const football = groupBySlug("football");
    const content = groupBySlug("content");
    const footballSlugs = football.children.map((c) => c.slug);
    const contentSlugs = content.children.map((c) => c.slug);
    expect(footballSlugs).toEqual(expect.arrayContaining(["agents", "call-ups"]));
    expect(contentSlugs).not.toContain("agents");
    expect(contentSlugs).not.toContain("call-ups");
    expect(sectionPath("football", "agents")).toBe("/internal/control/football/agents");
  });

  it("labels the content group as News & Media instead of Content Moderation", () => {
    expect(groupBySlug("content").labelKey).toBe("sections.contentAdmin");
    expect(ADMIN_NAV.find((g) => g.slug === "content").children.map((c) => c.slug)).toEqual(["news", "fascast"]);
  });
});
