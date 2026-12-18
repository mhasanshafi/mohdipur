# OnlineBazar Staging — Three Admin UI Fixes

- Department heading now displays only the selected language: Bengali `প্রশাসনিক বিভাগ` or English `Administration`.
- Heading is constrained to one line with safe ellipsis instead of vertical character wrapping.
- All 13 Department links and all 7 Management Workspace links open in a new tab (`target="_blank"`). The opener is intentionally preserved so child tabs can inherit the dashboard sessionStorage token used by existing page auth code.
- Visible Logout controls are hidden on the 20 department/workspace pages. Existing auth/session code is preserved; the main dashboard logout remains unchanged.
- No Worker, D1, or Production files/configuration were changed.

Pages with a visible Logout control hidden: `buyer-management.html, rider-management.html, vendor-management.html, all-product-management.html, all-orders-management.html, all-earnings.html, bank-transactions.html, cod-history.html, product-approval.html, rider-approval.html, riders-earnings.html, rider-assign.html, daily-delivery-report.html, payment-history.html`.
