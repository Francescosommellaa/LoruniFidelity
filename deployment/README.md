# Cloudflare — private TEST

Built from the existing responsive prototype; the test deployment has no public member enrollment, no live rewards or messages, no Apple/Google Wallet issuance and no production customer data.

- Build: `node deployment/build-preview.mjs` from repository root (the prototype files belong in `prototype/`).
- Verify: `node deployment/worker-test.mjs` (simulated D1 with actual RSA signature verification).
- Database: initialize a dedicated EU-jurisdiction D1 test database with `schema.sql` and one synthetic `demo_state` row, seeded with an empty state or imaginary members/rewards.
- Worker: deploy `deployment/dist/worker.mjs` as an ES module; bind D1 as `DB`. Set `ACCESS_ISSUER`, `ACCESS_AUD`, and `FOUNDER_EMAIL` in Cloudflare, not in Git. Attach the custom hostname `fidelity.loruni.it`; disable workers.dev and preview URLs.
- Access: protect the entire hostname with a founder-only passkey policy before attaching it; Worker independently verifies signed Access JWTs, audience, issuer, expiration, and founder identity. Do not copy secret keys, real email addresses or database identifiers into this public repo.
- State: optimistic concurrency and bounded/sanitized JSON. This single-row demo schema is not suitable for real member data. Do not deploy as a public enrollment API. Production requires data-model and privacy review, audited access, separate public issuance and member routes, Wallet credentials, retention and deletion procedures, and LoruniApps integration.

Deployment is test-only. Main remains untouched.
