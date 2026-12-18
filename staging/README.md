# OnlineBazar — Staging frontend map

This folder (`staging/`) is the **only Pages build output** for the Staging site. Cloudflare Pages is configured with build output directory `staging`. The active frontend files are listed below; do not substitute root-level files or the nested historical copies for these files.

## Canonical active pages

| Purpose | Canonical file | Notes |
|---|---|---|
| Buyer storefront | `index.html` | Public storefront and entry point |
| Shared login | `login.html` | Verifies login with the Staging Worker, then routes by verified role |
| Buyer dashboard | `buyer.html` | Buyer-only; uses localStorage staging session |
| Vendor dashboard | `vendor.html` | Vendor-only; supports its own vendor login panel and shared-login session |
| Admin dashboard | `admin-dashboard.html` | Admin-only; supports exactly Super Admin and Additional Admin; uses per-tab sessionStorage |
| Rider dashboard | `delivery.html` | Rider-only; uses localStorage staging session |

## Compatibility aliases and supporting pages

- `admin.html` redirects to `admin-dashboard.html`; it is not a second Admin dashboard.
- `rider-login.html` redirects to the shared `login.html`; it is not a separate login system.
- `_redirects` preserves the `/admin` alias.
- `forgot-password.html`, `reset-password.html`, `signup.html`, `policies.html`, and `admin-delivery-overview.html` are supporting pages, not replacements for the canonical dashboards.
- Shared assets live in `assets/`.

## Session and API boundaries

All active dashboard API calls must target the Staging Worker:
`https://royal-cloud-1518.mhasanshafi700.workers.dev`

- Buyer, Vendor and Rider sessions use `localStorage` keys `onlinebazar_staging_token` and `onlinebazar_staging_user`.
- Admin sessions use the same key names in `sessionStorage` so the Admin login remains scoped to its browser tab.
- The shared login verifies the issued token through `/api/auth/me` before routing.
- The Worker is configured separately in the repository's Staging Wrangler configuration. Do not copy a Production Worker URL or credentials into these pages.

## Historical and review copies

The nested directory named `admin, rider-management and OnlineBazar-Worker-Phase3.candidate/` contains older review copies. It is **not** the active dashboard source and must not be used as Pages output. Repository-root HTML files and ZIP/review artifacts are also outside the Staging Pages output directory. They are retained for review/backup; do not delete or promote them without a separate comparison.

## Staging deployment

- Pages project: `onlinebazar-staging`
- Pages output directory: `staging`
- Staging Pages preview: `https://final-audit-upload.onlinebazar-staging.pages.dev`
- Staging Worker: `https://royal-cloud-1518.mhasanshafi700.workers.dev`
- Staging D1: `onlinebazar-staging-db`

Use the Staging-only Pages workflow for frontend-only deployments when the Worker and schema are already compatible. Use the integrated Staging release workflow only when its D1/Worker release steps are required and explicitly approved. Neither workflow should target Production.

## Release verification still required

A source-level audit or successful page fetch is not proof of authenticated login. Before declaring the dashboards fully tested, verify each role using Staging test accounts:
1. Shared login routes Buyer, Vendor and Rider to the correct canonical dashboard.
2. Admin login and session restore work for both Super Admin and Additional Admin.
3. Each dashboard rejects the wrong role and handles expired sessions safely.
4. Buyer orders, Vendor products/orders, Admin workspaces and Rider history/earnings/COD panels load from the Staging Worker.
5. Re-fetch the live Pages URLs after deployment to confirm the deployed revision is the current branch revision.

Production Pages, Worker and D1 are out of scope and must remain untouched.
