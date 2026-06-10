# Security and Privacy Notes

## Privacy Position

Career Passport data is personal information. In production, the product must use J&J-approved privacy notices, explicit consent records, data minimization, retention limits, deletion workflows, and vendor processing agreements.

## Data Collected in the Prototype

- Name
- School
- Major
- Graduation year
- Identity path
- Consent flag
- Mission completions
- Badges
- Event intent
- Referral code
- Talent Signal Tags

## Guardrails

- Talent Signal Tags must never be used as automated hiring decisions.
- The recruiter console should prioritize outreach, not rank candidates for selection.
- Offeree experiences should not reveal offer status publicly.
- Public demos should use redacted candidate names.
- Full pipeline access should require role-based access control and audit logging.

## Prototype Controls Added

- Consent is required before passport creation.
- Pipeline is redacted unless `ADMIN_TOKEN` is configured and supplied.
- Referral codes are constrained to safe attribution tokens.
- API-driven frontend content is escaped before rendering.
- Security headers are set for local serving.

## Production Controls Still Required

- SSO / RBAC
- Audit logs
- Data retention and deletion jobs
- Encryption at rest
- Legal-approved privacy and UGC terms
- Incident response owner
- ATS / CRM access review
