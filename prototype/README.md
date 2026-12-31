# LoruniFidelity — Prototype 0.1

This standalone, mobile-first prototype explores the public member experience and the private Founder web app. **Synthetic data only. Do not deploy it as a production service or enter real customer information.**

## Run locally

From the repository root:

```sh
python3 -m http.server 8080 -d prototype
```

Open `http://localhost:8080`. Select **Gestionale → Apri demo gestionale** to switch modes. The demo uses browser-local storage; it has no backend, real authentication, Wallet issuance, delivery of notifications, reservations or integration with LoruniApps. Invite QR URLs require a reachable HTTPS host to work between phones and local data does not synchronize between them.

## Implemented demo flows

- Member enrollment with synthetic name, optional communication preference and individual demo identifier.
- Welcome gift and personal card QR; explicit explanations for Apple and Google Wallet issuance (no fake install).
- Easy Share: invite link, encoded QR and browser share/copy capability. Invite identity and one-time referral reward are simulated within the same local dataset.
- Founder mobile views: overview, members and visits, reward assignment/redemption, campaign drafts/approval and event announcements.
- Premium reward model: gifts, experiences and priority access; no monetary discounts.

## Verification

```sh
node prototype/logic-test.cjs
```

The dependency-free smoke test invokes actual demo handlers through a small DOM adapter. It checks QR construction, membership, referral, visit conversion, reward issuance, redemption, campaign approval and events. It does not validate real browsers or device behavior. A browser smoke test is provided in `prototype/test.mjs` (requires Playwright and its Chromium installation). Run `node prototype/test.mjs` from an environment with these installed; optional `CHROMIUM_PATH` points to a compatible executable. The visual/browser check could not run in the current environment because the browser binaries are unavailable.

## Next technical checkpoint — not yet deployed

- Cloudflare Workers + Static Assets and D1 free tier; evaluate EU D1 jurisdiction at creation and monitor limits. No personal data in Git; production data handling requires separate privacy and security validation.
- Public enrollment and invitation paths separated from Founder-only administration. Protect all private page **and API** access with Cloudflare Access passkeys, restricted to an explicitly authorized founder identity; verify tokens/server authorization, deny bypass via alternate hostnames, and keep a controlled enrollment/recovery procedure. This demo's mode switch is not authentication.
- Establish a verified Wallet issuer/signing workflow independently for Apple and Google; no secret values in source or client assets.
- Integrate with LoruniApps through an authenticated, versioned exchange rather than direct database coupling; preserve venue offline operation and existing economic authority. Real fiscal/payment, refunds and booking dependencies must be verified before enabling automatic rewards or availability campaigns.

No production deployment, subdomain, database, Wallet credential, or LoruniApps code change is made by this prototype.
