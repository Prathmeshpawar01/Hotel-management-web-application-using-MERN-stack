# Requirements Checklist

Every requirement from the project brief, where it is implemented, and how it is tested.
Status: **Built** = implemented; verify locally with the tests and manual plan in [TESTING.md](TESTING.md).

## 1. Technology stack

| Requirement | Implementation |
|---|---|
| React + Vite, React Router, Tailwind, Axios, Context API | `frontend/` (Vite 7, React 19, React Router 7, Tailwind 4, Axios; Auth, Cart, and Hotel contexts) |
| Responsive design | Tailwind breakpoints on every page; mobile menu; admin sidebar becomes a scrolling row |
| Node.js, Express, REST, JWT, bcrypt, validation, central errors | `backend/` (Express 5, jsonwebtoken, bcryptjs, Zod, `errorHandler.js`) |
| MongoDB + Mongoose | 13 models in `backend/src/models` |
| AI provider API | Anthropic Claude via `@anthropic-ai/sdk` (`services/ai/`) |

## 2. User roles

| Requirement | Implementation | Tests |
|---|---|---|
| Customer and Admin roles | `User.role` | auth |
| Backend role authorization | `authorize('admin')` on every admin route | auth, catalog, admin, booking, order |
| No self-assigned admin | Role removed from registration input; always `customer` | auth: "ignores a role field" |
| Secure initial admin | `npm run create-admin` from `.env` values (12+ character password) | manual A6 |

## 3. Registration and login

| Requirement | Implementation | Tests |
|---|---|---|
| Name, email, phone, password, confirm | `Register.jsx`, `registerSchema` | auth |
| Validation, duplicate email | Client and server validation; unique index + 409 | auth |
| Hashing, JWT, logout | bcrypt; httpOnly cookie; `/auth/logout` | auth |
| Protected and role routes | `ProtectedRoute`, `AdminRoute`, server middleware | routes (frontend), auth |
| Profile and update | My Account: details, profile form, password change | auth: profile |
| No secrets in responses; cookies; CSRF; CORS | `select: false` + `toJSON`; cookie flags; double-submit CSRF; CORS with credentials | auth: CSRF, security |

## 4. Professional website

| Requirement | Implementation |
|---|---|
| Navbar with exactly six sections | `navItems.js` (tested in `Navbar.test.jsx`) |
| Login, register, logout; admin link only for admins | `Navbar.jsx` |
| Home: hero, buttons, featured rooms, popular food, facilities, offers, reviews, contact, footer | `Home.jsx`, `Footer.jsx` |
| About: description, photos, address, policies, restaurant, facilities | `About.jsx` |
| Hotel details editable in MongoDB | `HotelInformation` + Admin > Hotel info |

## 5. Food menu and ordering

| Requirement | Implementation | Tests |
|---|---|---|
| Veg, Non-Veg, Beverages, Desserts, Party Kitchen | Seeded categories; admin-editable | catalog |
| Item fields incl. dietary and allergens | `FoodItem` model; card and detail page | catalog |
| Filter, search, detail, cart, quantities, remove | `Menu.jsx`, `FoodItemDetail.jsx`, `CartContext`, `Cart.jsx` | catalog, CartContext |
| Subtotal, charges, total on the server | `buildQuote` | order |
| Customer details, placement, confirmation, history, tracking | `Checkout.jsx`, `MyOrders.jsx`, `OrderDetail.jsx` | order |
| Pay at Hotel / Cash on Delivery; no fake online payment | Only these methods; staff cannot record "Online" | order, admin |
| Party catering fields and status | `CateringRequest` form and pages | order: catering |
| Admin manages items, prices, categories, availability, orders, catering | Admin Menu, Orders, Catering | catalog, order |

## 6. Rooms and booking

| Requirement | Implementation | Tests |
|---|---|---|
| Room fields incl. multiple photos | `Room` model, gallery | catalog |
| Search by dates, guests, type, budget | `RoomSearchBar`, `/availability` | booking, RoomSearchBar |
| Detail page with booking form | `RoomDetail.jsx`, `BookingPanel.jsx` | |
| No past dates; check-out after check-in; guest limit | `utils/dates.js`, booking service | booking |
| Overlap check; Available / Not available; recheck on booking | Night-locks; `searchAvailability`; `createBooking` | booking |
| Concurrency-safe reservation | Unique `{room, date}` index + transactions | booking: 8 simultaneous requests |
| Nights and price on the server; saved; confirmation; history | Booking service; `BookingDetail.jsx`; `MyBookings.jsx` | booking |
| Cancellation by policy; statuses | Free window from hotel settings; request after; Pending, Confirmed, Cancelled, Completed | booking |

## 7. Services and facilities

| Requirement | Implementation |
|---|---|
| Wi-Fi, parking, restaurant, room service, housekeeping, laundry, banquet hall, party catering | Seeded `Service` records with detail pages |
| Only configured services advertised; admin add, edit, activate, deactivate | Public API returns active only; Admin > Services |

## 8. Customer dashboard

Profile, update, bookings, details, status, cancellation, food orders, details, status, catering requests, reviews, and AI assistant access: **My Account** and its sub-pages. Customers can only reach their own records (404 for others; tested in booking and order tests).

## 9. Admin dashboard

| Requirement | Implementation | Tests |
|---|---|---|
| Customers, rooms, bookings, pending bookings, orders, pending orders, verified revenue | Admin Overview (`/admin/stats`) | admin |
| Room CRUD, images, facilities, prices, capacity, availability rules | Admin Rooms (upload or URL) | catalog, admin |
| Bookings: list, detail, confirm, cancel | Admin Bookings | booking |
| Customers | Admin Customers (activate or deactivate) | admin |
| Categories, items, prices, availability | Admin Menu | catalog |
| Orders and status | Admin Food orders (kitchen queue) | order |
| Catering, hotel info, services, reviews | Admin Catering, Hotel info, Services, Reviews | order, catalog |
| AI review summaries | Admin Reviews panel | ai |
| Pagination and filters; confirm before delete | Server pagination; filter bars; confirmation dialogs | |
| Revenue excludes unpaid, cancelled, unverified | Only `paid` payments counted | admin |

## 10. AI features

| Requirement | Implementation | Tests |
|---|---|---|
| Chatbot answering from MongoDB data | `hotelContext.js`, `chatbot.service.js`, `ChatWidget.jsx` | ai |
| No invented availability; live check via backend | Read-only `check_room_availability` tool | ai |
| Unknown information stated clearly | System rules; manual I3 | manual |
| Cannot modify bookings, refund, or confirm payment | No such tools exist | ai: only one tool |
| Room recommendations with verified availability | `recommendRooms` | ai |
| Food recommendations: existing, available, diet, allergens | `recommendFood` | ai |
| Review summaries for admins | `reviewSummary.service.js` | ai |
| Key on backend; input limits; rate limits; failures; minimal personal data; fallback; documentation | `aiClient.js`, validators, `aiLimiter`, README | ai, security |

## 11 to 13. Database, API, integration

| Requirement | Where |
|---|---|
| All models with references, timestamps, validation, indexes, statuses; price snapshots | [DATABASE.md](DATABASE.md) |
| Modular routes, controllers, models, middleware, services, config, validation, utilities | `backend/src/` |
| REST APIs for every area, status codes, validation, auth, roles, CORS, rate limits | [API.md](API.md) |
| Shared Axios with env URL and CSRF; loading, error, empty states; notifications | `frontend/src/api/axiosClient.js`, `AsyncContent`, react-hot-toast |
| No hard-coded demo data; seed data clearly marked | All pages use the real API; seed records have `isSeed: true` and can be reset separately |

## 14 to 18. Structure, testing, setup, packaging, workflow

| Requirement | Where |
|---|---|
| Project structure, `.env.example` files, `.gitignore` | Root, `backend/`, `frontend/` |
| Automated and manual tests; Postman | [TESTING.md](TESTING.md), `docs/postman/` |
| Windows setup instructions; Postman; troubleshooting; GitHub; deployment | `README.md` |
| Final ZIP | `hotel-experience-portal.zip` (no `node_modules`, no real `.env`) |
