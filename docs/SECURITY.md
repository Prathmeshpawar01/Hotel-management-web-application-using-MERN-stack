# Security Review

Security review of the whole application. Each control below is enforced on the **server**; the React app only mirrors some checks for a better user experience.

## Controls in place

| Area | Control | Where |
|---|---|---|
| Passwords | bcrypt hash (12 rounds); never returned (`select: false` plus a `toJSON` filter); 8 to 72 characters with a letter and a number | `models/User.js`, `validators/auth.validators.js` |
| Login sessions | JWT in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production); 7-day expiry; role re-read from MongoDB on every request; deactivated users and old sessions after a password change are rejected | `utils/token.js`, `middleware/authenticate.js` |
| Account enumeration | Same message and similar timing for "wrong password" and "unknown email" | `controllers/auth.controller.js` |
| CSRF | Double-submit token: every POST, PUT, PATCH, DELETE needs `X-CSRF-Token` equal to the `csrfToken` cookie (constant-time comparison) | `middleware/csrf.js` |
| Roles | Registration always creates customers; `role` in a request is stripped; admins only via `npm run create-admin`; every admin route uses `authenticate` + `authorize('admin')` | routes, `scripts/createAdmin.js` |
| Private records | Customers get **404** (not 403) for other people's bookings, orders, and catering requests | booking, order, catering controllers |
| Input validation | Zod schema on every request body and query; unknown fields removed; length limits everywhere; Express 5's simple query parser (no nested objects) | `validators/`, `middleware/validate.js` |
| NoSQL and regex injection | Validated types block `{ "$ne": null }` payloads; search text is regex-escaped and limited to 60 characters; malformed ids give 400 | `utils/query.js`, error handler |
| Prices | Every booking, order, and payment amount is calculated on the server from database prices; browser-sent prices are ignored | pricing, booking, order, payment services |
| Double booking | Unique index on `{ room, date }` night-locks; transactions on replica sets | `services/booking.service.js` |
| Revenue | Only `Payment` records with status `paid`; amount taken from the record; unique index allows one paid payment per record; "Online" cannot be recorded by staff | `services/payment.service.js` |
| Uploads | Admin only; 2 MB; JPG, PNG, WebP checked by file signature (magic bytes), not file name; random file names; no directory listing | `middleware/upload.js`, `controllers/upload.controller.js` |
| AI | Key only in `backend/.env`; single read-only tool; candidates chosen by the server; AI output filtered to real ids; no personal data sent; user and review text treated as data; friendly 503 on provider errors | `services/ai/` |
| Rate limits | API 500 per 15 min; login and registration 10 failed attempts per 15 min; AI 20 per 10 min (all per IP); real client IP behind proxies via `TRUST_PROXY` | `middleware/rateLimit.js`, `app.js` |
| HTTP headers | Helmet (no `X-Powered-By`, `nosniff`, frame protection, etc.) with a Content Security Policy listing exactly what the website may load; CORS limited to `CLIENT_URL` with credentials; `Cache-Control: no-store` on all API responses | `app.js` |
| Errors | One error handler; generic message for unexpected errors; stack traces only in development | `middleware/errorHandler.js` |
| Abuse | At most 3 reviews waiting for approval per customer; request bodies limited to 100 KB | review controller, `app.js` |
| Secrets | No real `.env` committed (`.gitignore`); environment checked at startup | `.gitignore`, `config/env.js` |
| XSS | React escapes all text; no `dangerouslySetInnerHTML`; chat replies rendered as plain text (tested) | frontend |

## Issues found and fixed during the review

| Finding | Risk | Fix |
|---|---|---|
| No `trust proxy` setting | Behind a hosting proxy, every visitor shares one IP, so one person could lock everyone out of login | `TRUST_PROXY` setting (use 1 in production) |
| API responses could be cached | Personal data could be stored by a shared cache or shown via the Back button after logout | `Cache-Control: no-store` on `/api` |
| Unlimited reviews | One account could flood the moderation queue | Max 3 pending reviews per customer (429 `TOO_MANY_PENDING`) |
| AI fact sheet cached for a minute | The assistant could quote an old price right after an admin change | Cache cleared after any successful change to hotel, rooms, menu, or services |
| Unused uploaded files kept forever | Disk space grows over time | `npm run uploads:clean` (lists; `-- --delete` removes) |
| Unhandled promise rejections were silent | Hard to debug crashes | Logged in `server.js` |
| Website and API on different addresses in production | Cross-site cookies would need weaker settings | The backend can serve the built website (`SERVE_FRONTEND=true`), keeping one address |

## Remaining risks and recommendations (accepted for an academic project)

- **No email verification or password reset.** Adding them needs an email service (for example, a transactional email provider).
- **Rate limits are per IP and stored in memory.** They reset when the server restarts and are not shared between multiple server instances. A Redis store would fix both.
- **No per-account login lockout.** Combined with the per-IP limit this is reasonable; production systems often add progressive delays per account.
- **Registration reveals whether an email is already registered** (409). This is a common trade-off for a clear user experience.
- **Customers can post a general review without a completed stay.** Reviews are moderated before they appear.
- **Pending bookings do not expire automatically.** Staff confirm or cancel them from the dashboard.
- **Double-submit CSRF** relies on the cookie not being writable by other sites. Hosting the frontend and API on the same site (recommended in the deployment guide) keeps this true.
- **Dependency vulnerabilities** change over time. Run `npm audit` in `backend` and `frontend` before submission and deployment.
