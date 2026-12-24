OnlineBazar Project-30 — Additional Admin Dashboard (NEW)

This is a newly authored standalone HTML dashboard file. It does not overwrite or modify any existing dashboard, history page, Worker source, database, or deployment.

Included:
- Official OnlineBazar logo embedded in the HTML.
- Bengali default UI with English language toggle.
- Additional Admin session validation via /api/auth/me.
- Permission-based Management / Page Name links; no pages are hardcoded as granted.
- Access Request submission.
- Staff Access Request review (approve selected permissions / reject).
- Manager and personnel assignment (load, add, remove).
- Staff, Rider, Buyer, Vendor History cards.
- Responsive desktop/tablet/mobile layout.

API base retained from the located Project-30 dashboard source:
https://royal-cloud-1518.mhasanshafi700.workers.dev

Important integration note:
The located Worker source confirms routes for Additional Admin access requests, staff access request review, and staff assignments. A matching /api/admin/staff-history route was not found in the accessible Worker source excerpts. The Staff History card reports the API error rather than fabricating records. That endpoint must be confirmed/implemented before claiming Staff History is fully live.

Validation performed:
- HTML parsed successfully.
- No duplicate element IDs.
- Required sections and controls present.
- Inline JavaScript passed `node --check`.

Not performed:
- No browser login/API end-to-end test.
- No Worker/D1 modification.
- No Cloudflare deployment.
- The complete Project-30 ZIP was not available as editable raw bytes, so this file has not been merged into the full project archive.
