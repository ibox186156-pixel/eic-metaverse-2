# Architecture

## Runtime Shape

EiC Metaverse 2.0 is intentionally small and dependency-free for proposal review:

- `server/index.js`: Node HTTP server, static frontend serving, JSON APIs, consent guardrails, redacted pipeline mode.
- `public/`: mobile-first H5 interface for Career Passport, missions, matching, events, growth codes, and recruiter console.
- `data/seed.json`: reusable product content and demo datasets.
- `test/`: Node test runner coverage for seed quality, consent, validation, redaction, and attribution guardrails.
- `docs/`: product, security, launch-readiness, and submission documentation.
- `deliverables/`: final PPTX and rendered PPT contact sheet.

## Core Flow

```mermaid
flowchart LR
  A[Campus QR / Social Link] --> B[Guest Exploration]
  B --> C[Consent-first Career Passport]
  C --> D[Health Future Quest Mission]
  D --> E[Talent Signal Tags]
  E --> F[Role-fit Matching]
  F --> G[Event Registration]
  G --> H[Recruiter Follow-up]
  H --> I[Application / Campus Advocacy]
```

## API Boundary

The current API is prototype-grade. It demonstrates contracts and guardrails, not production infrastructure.

- Public APIs return seed data and redacted pipeline rows by default.
- Mutating APIs validate consent, identity path, graduation year, referral code, and role-fit interest.
- Full recruiter pipeline access requires `ADMIN_TOKEN` in local demo mode.

## Production Migration

Before production, replace the local runtime state with:

- J&J / 51job login integration
- SSO and role-based access control
- ATS / CRM integration
- encrypted database storage
- audit logging
- approved privacy notice and retention workflow
- analytics warehouse for school, club, event, and ambassador attribution
