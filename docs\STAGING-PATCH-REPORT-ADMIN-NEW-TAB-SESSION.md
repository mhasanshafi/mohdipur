# Staging patch report — Admin session in new tabs

## Change
The 20 Super Admin Department and Management Workspace links now use the same controlled new-tab session handoff already used for employee dashboard links. On click, the dashboard opens a same-origin blank tab, copies the current `onlinebazar_staging_token` into that tab's `sessionStorage`, detaches the opener, and then navigates to the selected page. The token is not included in the URL and is not sent to another origin.

## Preserved
- All 20 links continue to open in new tabs.
- The main dashboard remains open and its logout control remains available.
- The previously fixed single-language Department heading and hidden subpage logout controls remain unchanged.
- No Worker code, D1 schema, or Production configuration is changed or deployed.

## Validation
- Existing department/admin policy check: PASS.
- 20-page URL/API connection check: PASS.
- Three prior admin UI fixes regression check: PASS.
- New-tab session handoff regression check: PASS.
- Worker candidate syntax check: PASS (syntax only; no Worker deployment).
