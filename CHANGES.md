# Changes

## 1. Server-side price calculation & fail-closed admin content
- `lib/db.js`: added `getContentStrict()` which throws on missing/unreachable database instead of falling back to `seed()`. Added safe defaults when a stored content document is partial (arrays/objects missing).
- `app/api/orders/route.js`: order pricing now reads the catalogue through `getContentStrict()`; if the catalogue cannot be read or has an invalid/negative price, the order is rejected (503 / invalid line dropped) instead of pricing from starter content. Prices/totals are always computed server-side as finite non-negative numbers.
- `app/api/content/route.js`: admin `GET` now fails closed (503) when the database is unconfigured or the content read fails, so the admin UI can no longer load starter `seed()` content and save it over real data. Admin `PUT` requires a configured database, checks write acknowledgement, and returns a generic 503 on failure.
- `tests/orders.test.js`: order creation integration tests against a separate test database (`<MONGODB_DB>_test`, refuses live DB name), verifying server-side pricing/total, fail-closed behaviour, and that a reachable DB with no content document still uses seed content for admin setup and ordering.
- `package.json`: added `npm test` (`node --test tests/*.test.js`).

## 2. Strict input validation for orders and enquiries
- `lib/http.js`: added `readJsonBody()` — enforces `Content-Type: application/json` (415), checks `Content-Length` and streams with a 32 KB byte cap before parsing (413), rejects empty/malformed/non-object JSON (400).
- `lib/orders.js`: strict validation for `type`, `name` (required, max 80, no control chars), `phone` (required, 7–15 digits, allowed separators/+, max 20), optional `email` (format, max 120), `date` (optional valid `YYYY-MM-DD`), `message` (max 1000, multiline chars allowed), and `address` (required for orders, max 400). Invalid lines now return 400 instead of being silently dropped; unknown items return 400; duplicate item IDs are merged and quantities capped at 99; non-integer/zero/negative/non-numeric quantities and >50 raw lines are rejected.
- `app/api/orders/route.js`: uses `readJsonBody()` before parsing, handles `HttpError`/`OrderError` responses with clear form-safe messages.
- `tests/orders.test.js`: added valid/invalid order and enquiry tests, duplicate merge/cap test, and line rejection tests.
- `tests/http.test.js`: tests valid JSON/charset, wrong/missing Content-Type, malformed/non-object bodies, and oversized bodies (header + stream).
