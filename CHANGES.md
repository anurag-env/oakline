# Changes

## 1. Server-side price calculation & fail-closed admin content
- `lib/db.js`: added `getContentStrict()` which throws on missing/unreachable database instead of falling back to `seed()`. Added safe defaults when a stored content document is partial (arrays/objects missing).
- `app/api/orders/route.js`: order pricing now reads the catalogue through `getContentStrict()`; if the catalogue cannot be read or has an invalid/negative price, the order is rejected (503 / invalid line dropped) instead of pricing from starter content. Prices/totals are always computed server-side as finite non-negative numbers.
- `app/api/content/route.js`: admin `GET` now fails closed (503) when the database is unconfigured or the content read fails, so the admin UI can no longer load starter `seed()` content and save it over real data. Admin `PUT` requires a configured database, checks write acknowledgement, and returns a generic 503 on failure.
- `tests/orders.test.js`: order creation integration tests against a separate test database (`<MONGODB_DB>_test`, refuses live DB name), verifying server-side pricing/total, fail-closed behaviour, and that a reachable DB with no content document still uses seed content for admin setup and ordering.
- `package.json`: added `npm test` (`node --test tests/*.test.js`).
