# EiC Metaverse 2.0

EiC Metaverse 2.0 is a web-first campus talent quest system for Johnson & Johnson China campus recruiting. It turns employer brand exploration into a guided journey: students discover healthcare career paths, complete realistic missions, generate a Career Passport, join recruiting events, and leave compliant talent signals for the campus recruiting team.

## Final Submission Assets

- Product deck: `deliverables/eic-metaverse-2-health-future-quest.pptx`
- Deck preview: `deliverables/ppt-contact-sheet.png`
- 300-character proposal: `docs/core-description.md`
- Launch-readiness review: `docs/launch-readiness-review.md`
- Security and privacy notes: `docs/security-privacy.md`

## Product Thesis

Students do not need another static recruiting site. They need confidence:

- What does Johnson & Johnson actually do?
- Which early-career path fits my background?
- How can I prepare before application season?
- How do I connect with recruiters and real employees safely?

EiC Metaverse 2.0 answers those questions through **Health Future Quest**, a mobile-first interactive journey connecting brand, skill growth, events, and candidate pipeline conversion.

## Key Modules

- **Career Passport**: progressive student profile, mission history, badges, recommended paths, and next actions.
- **Health Future Quest**: MedTech, Innovative Medicine, Supply Chain, and Campus Growth missions.
- **Skill Matching**: lightweight role-fit engine that maps interests to J&J campus roles.
- **Live Conversion**: office hours, event registration, employee stories, and recruiter follow-up triggers.
- **Campus Growth Network**: school codes, club challenge links, ambassador referral codes, and event QR tracking.
- **Talent Signal Console**: compliant engagement tags for recruiters, avoiding black-box hiring scores.

## Run Locally

```bash
npm test
npm run dev
```

Open:

```text
http://127.0.0.1:4173
```

## API Overview

- `GET /api/config`
- `GET /api/missions`
- `GET /api/events`
- `GET /api/leaderboard`
- `GET /api/pipeline`
- `POST /api/register`
- `POST /api/passport/match`
- `POST /api/missions/complete`
- `POST /api/events/register`
- `POST /api/referrals/claim`

## Design Principles

- Mobile-first, H5-ready, and compatible with existing recruiting platform constraints.
- WebGL/XR-ready as enhancement, never as the core dependency.
- Brand-safe: no fabricated official logo assets, no medical claims, no opaque candidate scoring.
- Consent-based progressive profiling.
- Recruiter-friendly metrics tied to campus conversion.

## Privacy and Admin Mode

The recruiter pipeline is redacted by default. To view full candidate rows in a local demo, start the server with an admin token and send it as `Authorization: Bearer <token>` or `X-Admin-Token: <token>`.

```bash
ADMIN_TOKEN=local-demo-token npm run dev
```

This is not production authentication. A real deployment needs SSO, role-based access control, audit logs, retention policies, and J&J-approved privacy notices.

## Repository Structure

```text
.
├── data/                  # seed content and demo datasets
├── deliverables/          # PPTX and rendered deck preview
├── docs/                  # product, security, architecture, and readiness docs
├── public/                # mobile-first H5 frontend
├── server/                # dependency-free Node HTTP API
└── test/                  # Node test runner coverage
```

## Production Caveat

This is a high-fidelity proposal prototype. It is not production-ready until privacy notices, SSO/RBAC, ATS/CRM integration, audit logs, retention workflows, and approved mission content are completed.
