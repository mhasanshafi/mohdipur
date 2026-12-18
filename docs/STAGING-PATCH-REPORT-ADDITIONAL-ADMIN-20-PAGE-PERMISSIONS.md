# OnlineBazar Staging — Five Department Controls + Additional Admin 20-Page Permissions

## Changes

1. Removed Refresh and Logout controls from exactly these five department pages: Sales, Marketing, HR & Admin, Staff, and Transport. The Dashboard return link and language switch remain.
2. Added 20 independent page permission keys to the Additional Admin permission registry and Super Admin permission editor.
3. Added 20 permission-filtered page links to the Additional Admin dashboard. Links open in new tabs and retain the existing session handoff behavior.
4. Added a shared page access guard to all 20 pages. Additional Admins can open a page only when that page permission is saved; Super Admin retains access to all pages.
5. Corrected Worker authorization to use the saved `admin_access.permissions_json` rather than treating every Additional Admin as having every permission.
6. Updated `/api/auth/me` and the Super Admin Additional Admin list API to return saved permissions, so the dashboard, page guard, and server use the same access list.
7. Each page permission includes only the supporting API permissions needed by that page. Super Admin-only Additional Admin account controls remain Super Admin-only.

## Validation

- Worker syntax: PASS.
- Shared department UI and page guard syntax: PASS.
- Dashboard inline JavaScript syntax: PASS.
- Existing department/admin policy checks: PASS.
- All 20 page URL/API connection checks: PASS.
- Previous three UI fixes regression checks: PASS.
- New-tab session handoff checks: PASS.
- 20 independent permission registration / page guard / dashboard filter checks: PASS.
- Five department Refresh/Logout conditional removal check: PASS.

## Deployment boundary

This archive is a Staging candidate. The included PowerShell script deploys the Staging Worker `royal-cloud-1518` and Staging Pages project `onlinebazar-staging` only, in that order. It does not run a D1 migration and does not deploy Production. Worker deployment is required for the saved per-Additional-Admin permissions to be enforced by the API.

## Follow-up fixes — Super Admin Control tabs

- Converted the two Super Admin Control links (Admin Management and Employee Role & Account Management) to separate-tab links.
- The same-origin tab handoff copies the staging session token into the new tab's session storage before navigation; no token is placed in the URL.
- Added query-based restoration so the new tab opens the requested control panel after `/api/auth/me` verifies the session.
- Fixed group navigation to resolve the group's default child panel before invoking its data loader. This ensures the Additional Admin list and Employee account list load when their group is opened.
- Moved Staff Access Requests / Team Assignment content into the Employee Role & Account Management panel so it is visible with the employee controls.
- Replaced the old all-permissions-disabled create UI with 20 independently selectable page permissions. The edit list also displays only those 20 page permissions.
- Fixed Worker Additional Admin creation to store only the selected page permissions instead of granting every permission by default.
- Added a regression test for these behaviors.

## Local validation status

The following checks passed on this candidate: Worker syntax, Admin Dashboard inline JavaScript syntax, all 20 page permission registrations and guards, saved-permission handling, new-tab/session handoff, Super Admin Control tab routing, 20 page URL/API connection checks, and the existing department UI regression checks.

These are local static/syntax checks only. Browser acceptance testing against the deployed Staging Worker and Pages is still required. No D1 migration, Staging deployment, or Production deployment has been run by this work.

## Final verification corrections — 2026-12-17

1. Repaired malformed `<bodydata-page-permission=...>` tags on all 20 guarded pages to valid `<body data-page-permission=...>` attributes. The malformed tags prevented the shared browser guard from reading the page permission.
2. Registered 20 distinct `pages.*` permission keys in the Worker permission allowlist.
3. Updated the Additional Admin Access Request dialog to offer exactly those 20 page-level choices (instead of the unrelated 24 generic API/module permissions).
4. Added explicit permission dependencies so each approved page grant authorizes only its mapped supporting Worker API permission(s); Worker authorization still reads the saved `admin_access.permissions_json` on every protected request.
5. Added approved-page navigation to the Additional Admin dashboard. It displays only pages whose page-level permission is present and transfers the staging session to the new tab without putting the token in the URL.
6. Added `scripts/verify_additional_admin_20_page_access.mjs` for regression checks.

### Verification performed on this archive

- Worker JavaScript syntax: PASS (`node --check`).
- Admin Dashboard inline JavaScript syntax: PASS.
- All 20 page files have a valid body permission attribute and load the shared guard: PASS.
- 20 page permission keys registered in Worker and request/navigation UI: PASS.
- 20 page URL/API connection check: PASS.
- `0023_admin_access_requests.sql` executed successfully in local SQLite schema test: PASS.
- `wrangler.toml` parsed and points to `royal-cloud-1518` / `onlinebazar-staging-db` with `APP_ENV=staging`: PASS.

These are local static/schema checks. A live Staging deployment and browser acceptance test have not yet been performed. Apply `migrations/staging/0023_admin_access_requests.sql` to the Staging D1 database before deploying/using the Access Request endpoints. Do not apply this migration to Production.
