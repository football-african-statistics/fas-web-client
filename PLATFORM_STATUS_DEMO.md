# FAS Platform — Client Demo Status

**Prepared for the client presentation.** This document summarizes what is implemented in the FAS web client and, crucially, **which features are wired to the real backend (GraphQL federated gateway)** versus which are still UI/demo. Everything below was verified directly against the codebase.

---

## Architecture at a glance

- **Frontend:** React 19 + Vite, Tailwind CSS 4, TanStack Query (data fetching), Redux Toolkit (client state), react-hook-form + zod (forms), i18next (i18n, English/French).
- **Backend link:** a single **federated GraphQL gateway** (`VITE_API_URL`, currently `http://localhost:3010/graphql`) plus a **WebSocket endpoint** for live subscriptions (`VITE_WS_URL`).
- **Auth:** AWS Cognito. The `idToken` is attached as `Authorization: Bearer` on protected operations.
- **Real-time:** `graphql-ws` subscriptions (used by the OCR ingestion progress tracker).

---

## Legend

- 🟢 **Live** — connected to the real backend via GraphQL; create/read/update/delete against real data.
- 🟡 **Partial** — real backend for the core path; some sub-parts pending or backend-dependent.
- ⚪ **Demo** — functional UI running on in-memory mock data (not yet wired to the backend).

---

## 1. Data ingestion & OCR (flagship feature) — 🟢 Live

The document ingestion pipeline is fully connected: upload → OCR/LLM processing → live progress → human review → approval that persists real entities.

**What to show:**
- **Upload** multiple document images/PDFs (multi-page). Files are sent to the backend, which runs OCR + an LLM to extract structured data.
- **Live progress tracker** over WebSocket — the reviewer sees the document move through the pipeline in real time (Uploaded → Processing → Extracted → LLM → Ready for Review).
- **Human-in-the-loop review** with a tailored editor per document type:
  - **PLAYER_CV:** profile, career history, international caps, achievements, **player attributes** (technical scores + fitness/psyche/quality flags), and **profile photo selection**.
  - **SQUAD_LIST:** one-team and two-team (home/away) rosters, with shirt number, role, position, goalkeeper flag.
  - **MATCH_SHEET:** match info, both lineups, and events (goals, yellow/red cards, substitutions).
- **Reference resolution:** during review the admin links extracted names to real database entities (teams, referees, stadiums, federations) — searching existing records or creating new ones. Required references are enforced before approval.
- **Approval persistence:** on approve, the backend creates/links the real entities (player + club, squad players, match + lineups + events). For matches, the backend auto-derives the competition/season/stage/fixture hierarchy.

**GraphQL used:** `ingestionUpload`, `ingestionProcess`, `ingestionReview`, `ingestionDocument(s)`, `ingestionDocumentDelete`, subscription `ingestionDocumentProgress`, plus entity search/create (`teams`, `players`, `referees`, `stadiums`, `federations`, `teamCreate`, `playerCreate`).

> This is the strongest end-to-end story to demo: a real OCR document becomes real, queryable platform data through a guided review.

---

## 2. Football data management (admin) — 🟢 Live

Full CRUD against the backend for the core football entities. These power the hidden platform-admin control panel and feed the public directories. **All lists load and are safe to demo.**

| Domain | Operations | Status |
|---|---|---|
| **Teams** | list, detail, create, update, delete + featured teams | 🟢 Live |
| **Players** | list, detail, create, update, delete | 🟢 Live** |
| **Coaches** (+ tactical attributes, histories, attribute scores) | full CRUD | 🟢 Live** |
| **Referees** | list, detail, create, update, delete | 🟢 Live |
| **Geography** — countries, continents, confederations | list + CRUD | 🟢 Live |
| **Governance** — federations, associations | list + CRUD | 🟢 Live** |
| **Locations** — cities, stadiums | list + CRUD | 🟢 Live |

**What to show:** create a team (resolving its federation), add players, manage referees, browse the geography/governance hierarchy — then reference these from the ingestion review flow.

> **\*\*Two display fields are temporarily hidden pending a backend data cleanup** (not a functional gap):
> - **Players / Coaches** — the *date of birth* column is hidden. Some existing records store it as a date-only string (`"2000-01-01"`), which the backend's non-nullable `DateTime` scalar can't serialize; requesting the field would break the whole list, so the frontend omits it for now. All other data (name, nationality, position, team, etc.) shows normally. Coaches also hide *contract until* for the same reason.
> - **Federations** — the *country code* column is hidden. The seeded records have `countryCode = null` while the schema marks it non-nullable, so the frontend omits it for now.
>
> The frontend already sends new dates as full ISO-8601, so newly created records are clean. Once the backend runs the data migration (dates → full ISO-8601, and fills/relaxes `countryCode`), these columns are re-enabled by simply restoring the fields in the query — no other change needed.

---

## 3. Membership, plans & checkout — 🟡 Partial (real backend, live payment gateway)

The subscription flow is wired to the real membership service and the **Payit** payment gateway.

**What to show:**
- **Plans page** — 11 subscription plans loaded from the backend (Clubs, Betting, Media, Agents, Scouts, Academies, Referees, Coaches, two Individual Player packages, Fans), grouped by tier with annual/monthly pricing.
- **Checkout** — a full billing form (contact + address + payment method), choice of **annual or monthly**, and **card or crypto** payment.
- **Real payment** — the checkout calls the backend, which initiates payment with **Payit**; the card flow validated end-to-end (expiry formatting, address, etc.).
- **Automatic account + role** — on payment confirmation, the backend creates the user account and assigns the plan's role automatically (event-driven).

**GraphQL used:** `subscriptionPlans`, `subscriptionCategories`, `subscriptionCheckout`, `paymentStatus`, `subscriptionProfileUser`.

**Known pending item (minor, coordinated with backend):** the payment-gateway **return URL** after Payit needs to be aligned to the frontend's result route (backend currently returns to `/payment/result`; the frontend result/polling page is `/checkout/success`). This is a one-line alignment, being coordinated with the backend team. Payment initiation and status polling already work.

---

## 4. Authentication — 🟢 Live

- Sign in / sign up / password reset via Cognito, with MFA support (setup + verification) in the API layer.
- Role-based access: protected dashboards per role (Player, Coach, Referee, Club, Academy, Agent) and a hidden platform-admin panel.
- Tokens managed centrally; the `idToken` carries the role claim used by the backend for authorization.

---

## 5. Public site & directories — 🟢 Live where backed by real entities

- Public directories (referees, agents) and comparison/stats views read from the live entity APIs where available.
- Match center, competition pages, and country/league/club pages are in place as the presentation layer.

---

## 6. Still on demo/mock data — ⚪ Demo

These modules have complete, working UIs but currently run on in-memory data (Redux). They are ready to be wired to the backend as those services come online. Honest to flag so expectations are set:

- Messaging / contact requests, offers, favorites/following.
- News (admin + public), media manager & moderation queue.
- Player/Coach/Club/Academy/Agent **dashboard panels** (self-service views run on mock data).
- Call-ups (national squad), staff, agents admin, plans admin (the marketing/plan-admin CRUD; the live purchasable plans come from the membership service in §3).
- Real-time notifications feed, on-demand stats recalculation.

---

## Suggested demo script (10–12 min)

1. **OCR ingestion (headline):** upload a real match sheet / player CV → watch the live progress → review the extracted data → resolve teams/referee → approve → show the created entities. *(§1)*
2. **Admin data management:** show teams, players, coaches, referees and federations lists + CRUD, and how ingestion feeds into them. *(§2)*
3. **Membership:** browse plans (real data), start a checkout, show the billing flow and Payit hand-off. *(§3)*
4. **Auth & roles:** sign in, show role-gated dashboards. *(§4)*
5. Briefly note the demo modules (§6) as the roadmap for backend integration.

> **Note:** the date-of-birth and country-code columns are temporarily hidden in a few lists (see §2) pending a backend data cleanup — everything else displays normally.

---

## Environment for the demo

- Backend gateway running at `http://localhost:3010/graphql`; WebSocket at `ws://localhost:3006/graphql`.
- Frontend dev server (Vite). Ensure the running origin is whitelisted in the gateway/S3 CORS (the dev port varies, e.g. 3000/3004/3007).
- A valid Cognito user with `SUPER_ADMIN` role for the admin/ingestion flows.
- A Payit **sandbox test card** (approval card) for the happy-path checkout demo; a future expiry date (year 2026+).

---

*Verified against the codebase on the `feature/membership-integration` branch. "Live" items were confirmed by the presence of real GraphQL API layers (`graphqlRequest`) wired through TanStack Query; "Demo" items were confirmed to still read from the mock Redux store.*
