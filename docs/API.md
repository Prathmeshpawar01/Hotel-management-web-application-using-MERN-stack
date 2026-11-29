# API Reference

Base URL (development): `http://localhost:5000/api`
Through the Vite dev server, the frontend calls the same API at `/api`.

> Covers every endpoint in the application, including AI.

## Conventions

**Success response**

```json
{ "success": true, "message": "Optional text", "data": { } }
```

List endpoints return `data: { items, total, page, pages }` and accept `page` and `limit` (max 100).

**Error response**

```json
{ "success": false, "message": "Readable message", "code": "MACHINE_CODE", "errors": [{ "field": "email", "message": "..." }] }
```

`errors` appears only for validation problems.

**Authentication:** log in to receive an httpOnly `token` cookie. Browsers and Postman send it automatically.

**CSRF:** every `POST`, `PUT`, `PATCH`, and `DELETE` needs an `X-CSRF-Token` header equal to the `csrfToken` cookie. Get it from `GET /auth/csrf`.

**Access levels:** Public (anyone), Customer (logged-in customer), User (any logged-in user), Admin.

## Status codes used

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Invalid input (see `errors`) or malformed id |
| 401 | Not logged in, or session expired |
| 403 | Logged in but not allowed, or CSRF check failed (`code: CSRF_INVALID`) |
| 404 | Not found |
| 409 | Conflict (duplicate email or room number, record still in use, room already booked, booking changed meanwhile) |
| 413 | Request body too large |
| 429 | Too many requests |
| 503 | AI assistant unavailable: `AI_NOT_CONFIGURED`, `AI_BUSY`, or `AI_UNAVAILABLE` |
| 500 | Unexpected server error (details are logged, never sent) |

## Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | Server status |

## Authentication and profile

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/auth/csrf` | Public | Sets the `csrfToken` cookie and returns `{ csrfToken }` |
| POST | `/auth/register` | Public | `name, email, phone, password, confirmPassword`. Always creates a customer. Rate-limited. |
| POST | `/auth/login` | Public | `email, password`. Rate-limited. |
| POST | `/auth/logout` | Public | Clears the login cookie |
| GET | `/auth/me` | User | Current user |
| PATCH | `/users/me` | User | `name?, phone?` (email and role cannot be changed) |
| PATCH | `/users/me/password` | User | `currentPassword, newPassword, confirmPassword`. Logs out other devices. |
| GET | `/admin/health` | Admin | Confirms admin access |
| GET | `/admin/stats` | Admin | Dashboard counts and verified revenue (`revenue { total, last30Days, byType, payments }`) |
| GET | `/users` | Admin | Query: `role=customer/admin/all` (default customer), `active=true/false`, `search`, `includeSeed=true`, `page`, `limit` |
| GET | `/users/:id` | Admin | Profile and activity counts |
| PATCH | `/users/:id/status` | Admin | `isActive`. Customers only; you cannot deactivate yourself. Deactivated users' sessions stop at once. |

## Hotel information

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/hotel` | Public | 404 with `HOTEL_NOT_SET_UP` until seeded |
| PUT | `/hotel` | Admin | Any of: `name, tagline, description, heroImage, photos[], address{}, phone, email, checkInTime, checkOutTime, policies[], restaurant{}, offers[], charges{roomTaxPercent, foodTaxPercent, roomDeliveryCharge}, cancellationFreeHours`. Nested objects must be sent complete. |

## Rooms

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/rooms` | Public | Query: `type` (Standard, Deluxe, Suite, Family), `guests`, `maxPrice`, `featured=true`, `page`, `limit`. Admins may add `includeInactive=true`. |
| GET | `/rooms/:id` | Public | Inactive rooms return 404 (except for admins) |
| POST | `/rooms` | Admin | `roomNumber, name, type, description, pricePerNight, bedType, maxOccupancy, facilities[], images[], isActive?, isFeatured?` |
| PATCH | `/rooms/:id` | Admin | Any room field |
| DELETE | `/rooms/:id` | Admin | 409 `ROOM_HAS_BOOKINGS` if the room has any bookings (deactivate instead) |

## Food categories

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/food-categories` | Public | Active categories, sorted. Admins may add `includeInactive=true`. |
| POST | `/food-categories` | Admin | `name, description?, sortOrder?, isActive?` (slug is generated) |
| PATCH | `/food-categories/:id` | Admin | Any category field |
| DELETE | `/food-categories/:id` | Admin | 409 `CATEGORY_NOT_EMPTY` if items still use it |

## Food items

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/food-items` | Public | Query: `category` (slug), `veg=true/false`, `popular=true`, `available=true`, `search` (max 60 chars), `page`, `limit`. Items in inactive categories are hidden. `category` is populated as `{ _id, name, slug }`. |
| GET | `/food-items/:id` | Public | |
| POST | `/food-items` | Admin | `name, description, image?, price, category (id), isVeg, isAvailable?, isPopular?, dietaryTags[], allergens[]` |
| PATCH | `/food-items/:id` | Admin | Any item field |
| DELETE | `/food-items/:id` | Admin | Past orders keep their own copy of name and price |

## Services

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/services` | Public | Active services only. Admins may add `includeInactive=true`. |
| GET | `/services/:slug` | Public | |
| POST | `/services` | Admin | `name, icon (wifi, parking, restaurant, room-service, housekeeping, laundry, banquet, catering, other), shortDescription, details, image?, isActive?, sortOrder?` |
| PATCH | `/services/:id` | Admin | Any service field |
| DELETE | `/services/:id` | Admin | |

## Reviews

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/reviews` | Public | Approved reviews with `averageRating`. Shows only first name and last initial. |
| POST | `/reviews` | Customer | `rating (1-5), comment (10-1000 chars), booking?`. Saved as pending. A booking must belong to you and be Completed, and can be reviewed once. |
| GET | `/reviews/mine` | Customer | Your reviews, including ones waiting for approval |
| GET | `/reviews/admin` | Admin | Query: `status=pending/approved/all`, `page`, `limit` |
| PATCH | `/reviews/:id` | Admin | `isApproved: true/false` |
| DELETE | `/reviews/:id` | Admin | |

## Availability

Stay dates use the format `YYYY-MM-DD`. Rules (checked on every request): check-in is not in the past (hotel time), check-out is after check-in, at most 30 nights, and check-in at most 365 days ahead. Prices include the room tax rate from hotel settings.

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/availability` | Public | Query: `checkIn, checkOut` (required), `guests, type, maxPrice`. Returns `{ checkIn, checkOut, nights, availableCount, items }`; each room has `available` (true/false) and `pricing { pricePerNight, nights, subtotal, taxPercent, tax, total }`. |
| GET | `/rooms/:id/availability` | Public | Query: `checkIn, checkOut, guests?`. Returns `{ available, reason (null, BOOKED, TOO_MANY_GUESTS), message, nights, pricing }`. |

## Bookings

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/bookings` | Customer | `room (id), checkIn, checkOut, guests, specialRequests?`. Any price sent by the browser is ignored. Creates a **Pending** booking. 409 `ROOM_UNAVAILABLE` if any night is taken. |
| GET | `/bookings/mine` | User | Query: `view=upcoming/past/cancelled/all`, `page`, `limit`. Own bookings only. |
| GET | `/bookings/:id` | Owner or Admin | Other customers get 404. |
| POST | `/bookings/:id/cancel` | Owner (customer) | `reason?`. Before the free-cancellation deadline: cancelled immediately (`outcome: CANCELLED`). After it but before check-in: a request is recorded for staff (`outcome: REQUESTED`). |
| GET | `/bookings` | Admin | Query: `status`, `view=upcoming/past/cancellation-requests/all`, `search` (code, guest name, or email), `page`, `limit`. |
| PATCH | `/bookings/:id/status` | Admin | `status`: Pending to Confirmed or Cancelled; Confirmed to Completed (on or after check-in) or Cancelled. Cancelled and Completed are final. |

Every booking response includes a `policy` object: `checkInAt, freeCancellationUntil, freeCancellationHours, canCancelNow, canRequestCancellation, cancellationRequested`.

### How double booking is prevented

Each booked night is stored as a `RoomNightLock` document with a **unique index on `{ room, date }`**. Creating a booking inserts one lock per night. If another booking already holds any of those nights, MongoDB rejects the insert, so only one of several simultaneous requests can succeed. With a replica set (MongoDB Atlas), the locks and the booking are saved in one transaction. On a standalone MongoDB, the locks are claimed first and removed again if anything fails. Cancelling deletes the locks, which frees the nights.

## Food orders

The browser sends only dish ids and quantities. Every price comes from the database at the moment of quoting or ordering. Repeated lines for the same dish are combined. Maximum 20 of one dish and 30 different dishes per order.

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/orders/quote` | Public (login optional) | `items [{ foodItem, quantity }], serviceType?`. Returns `{ lines, problems, pricing { subtotal, taxPercent, tax, deliveryCharge, total }, roomDelivery { eligible, roomNumber?, reason? } }`. Problem codes: `NOT_FOUND`, `UNAVAILABLE`, `CATERING_ONLY` (Party Kitchen dishes), `TOO_MANY`. |
| POST | `/orders` | Customer | `items, serviceType (Room Delivery, Dine-in, Takeaway), paymentMethod (Pay at Hotel, Cash on Delivery), contactName?, contactPhone?, notes?`. 400 `CART_PROBLEMS` if any dish cannot be ordered. Room delivery needs a Confirmed stay that includes today; the room number is taken from that booking. Cash on delivery is for room delivery only. |
| GET | `/orders/mine` | User | Query: `view=active/past/all`. Own orders only. |
| GET | `/orders/:id` | Owner or Admin | Other customers get 404. |
| POST | `/orders/:id/cancel` | Owner (customer) | Only while the status is Placed. |
| GET | `/orders` | Admin | Query: `status`, `view=active` (oldest first, like a kitchen queue), `search` (code, name, email). |
| PATCH | `/orders/:id/status` | Admin | `status`: Placed to Preparing or Cancelled; Preparing to Ready or Cancelled; Ready to Delivered. Each change is added to `statusHistory`. |

## Catering (Party Kitchen)

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/catering` | Customer | `eventDate (YYYY-MM-DD, at least 3 days ahead), eventType, guestCount (10-1000), foodPreference (Veg, Non-Veg, Mixed), selectedItems [ids]?, estimatedBudget?, specialRequests?, contactPhone?`. Selected dishes must be available, and must all be vegetarian for a Veg event. |
| GET | `/catering/mine` | User | Own requests. |
| GET | `/catering/:id` | Owner or Admin | Other customers get 404. |
| POST | `/catering/:id/cancel` | Owner (customer) | While Submitted, Under Review, or Quoted. |
| GET | `/catering` | Admin | Query: `status`, `search`. Sorted by event date. |
| PATCH | `/catering/:id` | Admin | Any of `status, quotedAmount, adminNotes`. Quoted and Confirmed need a quoted amount. Allowed: Submitted to Under Review, Quoted, Rejected, Cancelled; Under Review to Quoted, Rejected, Cancelled; Quoted to Quoted (revised), Confirmed, Rejected, Cancelled; Confirmed to Cancelled. |

## Payments and revenue

Revenue is the sum of `Payment` records with status `paid`. Unpaid, cancelled, and refunded amounts are never counted. Staff record a payment after money is received at the hotel; the amount is always taken from the record (booking or order total, or the catering quote), never typed by staff. A unique database index allows at most one paid payment per booking, order, or catering request.

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/payments` | Admin | `refType (RoomBooking, FoodOrder, CateringRequest), refId, method (Cash, Card at Hotel, UPI at Hotel), notes?`. Bookings must be Confirmed or Completed; orders must not be Cancelled; catering must be Confirmed with a quote. 409 `ALREADY_PAID` if already paid. `Online` is reserved for a verified payment provider. |
| POST | `/payments/:id/refund` | Admin | `notes?`. Marks the payment refunded and removes it from revenue. |
| GET | `/payments` | Admin | Query: `status`, `refType`, `page`, `limit`. Includes `revenue`. |

## Image upload

| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/uploads` | Admin | `multipart/form-data` with one field `image` (JPG, PNG, or WebP, up to 2 MB). The file's real type is checked from its first bytes. Saved under a random name. Returns `{ url: "/uploads/<random>.<ext>" }`, which can be used in room, dish, service, and hotel image fields. Files are served at `/uploads/...`. |

## AI features

All AI requests go through the backend. The provider key (`ANTHROPIC_API_KEY`) stays in `backend/.env` and is never sent to the browser. AI endpoints are limited to 20 requests per 10 minutes per IP address.

| Method | Path | Access | Body / notes |
|---|---|---|---|
| GET | `/ai/status` | Public | `{ configured, model }` |
| POST | `/ai/chat` | Public | `messages [{ role: user/assistant, content }]`, at most 20, ending with a user message of at most 1000 characters. Only the last 10 are used. Returns `{ reply, checkedAvailability }`. 503 `AI_NOT_CONFIGURED` without a key. |
| POST | `/ai/recommend/rooms` | Public | `checkIn, checkOut, guests?, budget? (per night), type?, facilities[]?, notes?`. Returns `{ source: ai/rules, summary, checkIn, checkOut, nights, items [{ room, reason }] }`. Works without a key (rules). |
| POST | `/ai/recommend/food` | Public | `preference (Veg, Non-Veg, Any), budget? (total), category? (slug), avoidAllergens[]?, partySize?, notes?`. Returns `{ source, summary, items [{ dish, reason }], estimatedTotal, note }`. Works without a key (rules). |
| POST | `/ai/reviews/summary` | Admin | `scope (all, approved)`. Saves and returns a summary: `positives, complaints, mentionedFacilities, improvements, source (ai/fallback), reviewCount, averageRating`. 400 `NO_REVIEWS` if there are none. |
| GET | `/ai/reviews/summary/latest` | Admin | The most recent saved summary, or `null`. |

### Safety design

- **Facts come from MongoDB.** The chatbot receives a fact sheet built from hotel information, active rooms, active services, and the current menu, refreshed every minute. It is told to answer only from these facts and to say when it does not know.
- **Availability is never guessed.** The chatbot has one tool, `check_room_availability`, which runs the same server code as the Rooms page. The tool is read-only: the AI cannot create, change, or cancel bookings, confirm payments, or issue refunds.
- **Recommendations are limited to real records.** The server chooses the candidates (available rooms; available, orderable dishes that respect diet and allergy choices). The AI only ranks them. Any id the AI returns that was not a candidate is discarded, and all names, prices, and allergens come from the database.
- **Minimal data to the provider.** No customer names, emails, phone numbers, or bookings are sent. Review summaries send only star ratings and comment text.
- **Prompt injection.** User text and review text are sent as data inside tags, and the instructions tell the model to ignore commands inside them. Even if a model obeyed such text, it has no tools that can change anything.
- **Failures are graceful.** Provider errors, timeouts, and usage limits become a friendly 503 for the chatbot. Recommendations and review summaries fall back to built-in rules.
