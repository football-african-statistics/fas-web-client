import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";
import FascastAdmin from "./FascastAdmin";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

const ADMIN = {
  auth: {
    user: {
      id: "u-admin",
      name: "Admin",
      email: "admin@fas.africa",
      role: "platform_admin",
    },
    status: "idle",
    error: null,
  },
};

const podcast = {
  id: "p1",
  title: "FASCAST",
  slug: "fascast",
  description: null,
  language: "ES",
  status: "PUBLISHED",
  coverUrl: null,
  publishedAt: "2026-12-01T10:00:00.000Z",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

const episode = {
  id: "e1",
  podcastId: "p1",
  number: 1,
  title: "Episode one",
  description: "A first episode",
  format: "NEWS_ROUNDUP",
  category: "GENERAL",
  language: "ES",
  recordedOn: "2026-12-01",
  season: "2026-27",
  durationSeconds: 1800,
  status: "DRAFT",
  audioUrl: null,
  videoUrl: null,
  coverUrl: null,
  relatedEntityType: null,
  relatedEntityId: null,
  publishedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

beforeEach(() => {
  graphqlRequest.mockReset();
  mockGraphqlByOperation(graphqlRequest, {
    FascastAdminPodcasts: { fascastAdminPodcasts: list([podcast]) },
    FascastAdminEpisodes: { fascastAdminEpisodes: list([episode]) },
  });
});

describe("FascastAdmin", () => {
  it("lists episodes and opens the create form", async () => {
    render(<FascastAdmin />, { preloadedState: ADMIN });
    expect(await screen.findByText("Episode one")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Create episode/i }));
    expect(screen.getByText("Format")).toBeInTheDocument();
    expect(screen.getByText("Category")).toBeInTheDocument();
    expect(screen.getByText(/Audio \(MP3\/M4A\)/)).toBeInTheDocument();
    expect(screen.getByText(/Video \(MP4\)/)).toBeInTheDocument();
  });

  it("creates a podcast and an episode", async () => {
    const calls = [];
    mockGraphqlByOperation(graphqlRequest, {
      FascastAdminPodcasts: { fascastAdminPodcasts: list([podcast]) },
      FascastAdminEpisodes: { fascastAdminEpisodes: list([episode]) },
      FascastPodcastCreate: (vars) => {
        calls.push(vars);
        return { fascastPodcastCreate: { ...podcast, ...vars.input } };
      },
      FascastEpisodeCreate: (vars) => {
        calls.push(vars);
        return { fascastEpisodeCreate: { ...episode, ...vars.input } };
      },
    });
    render(<FascastAdmin />, { preloadedState: ADMIN });

    fireEvent.click(screen.getByRole("button", { name: "Podcasts" }));
    fireEvent.change(screen.getByLabelText("Podcast title"), {
      target: { value: "FASCAST Women" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create podcast/i }));

    fireEvent.click(screen.getByRole("button", { name: "Episodes" }));
    fireEvent.click(
      await screen.findByRole("button", { name: /Create episode/i }),
    );
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "New episode" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Create episode$/i }));

    expect(calls.length).toBeGreaterThan(0);
    expect(calls[0].input.title).toBe("FASCAST Women");
  });
});
