# Database Design

MongoDB with Mongoose. Every model has `createdAt` and `updatedAt` timestamps. Status fields only accept the values listed in `backend/src/constants.js`.

## Relationships

```
User 1 ──── * RoomBooking * ──── 1 Room
  │              │
  │              └── 1 ──── * RoomNightLock * ──── 1 Room
  │
  ├── 1 ──── * FoodOrder ── items[] (snapshot + ref) ──── * FoodItem * ──── 1 FoodCategory
  ├── 1 ──── * CateringRequest ── selectedItems[] ──── * FoodItem
  ├── 1 ──── * Review ──── 0..1 RoomBooking
  └── 1 ──── * Payment ──── 1 of (RoomBooking | FoodOrder | CateringRequest)

HotelInformation   single document (key: "main")
Service            independent list
ReviewSummary      * ──── 1 User (the admin who generated it)
```

In words: a user has many bookings, orders, catering requests, reviews, and payments. A booking belongs to one user and one room, and owns one night-lock per night. Each food item belongs to one category. Orders keep their own copy of item names and prices.

## Models

| Model | Purpose | Key fields | Indexes and rules |
|---|---|---|---|
| **User** | Customers and admins | name, email, phone, password (bcrypt, hidden), role, isActive, passwordChangedAt, isSeed | unique `email` |
| **HotelInformation** | Editable hotel details and pricing settings | name, tagline, description, photos, address, contact, check-in/out, policies, restaurant, offers, charges (tax %, delivery charge), cancellationFreeHours | unique `key` (one document) |
| **Room** | One bookable room | roomNumber, name, type, description, pricePerNight, bedType, maxOccupancy, facilities, images, isActive, isFeatured | unique `roomNumber`; `{isActive, type, pricePerNight}` |
| **RoomNightLock** | Prevents double booking | room, date (midnight UTC), booking | **unique `{room, date}`**; `{booking}` |
| **RoomBooking** | A stay | bookingCode, user, room, roomSnapshot, checkIn, checkOut, nights, guests, pricing, status, paymentMethod, paymentStatus, cancellation | unique `bookingCode`; `{user, createdAt}`, `{status, checkIn}`, `{room, checkIn}` |
| **FoodCategory** | Menu sections | name, slug, description, sortOrder, isActive | unique `name`, unique `slug` |
| **FoodItem** | A dish or drink | name, description, image, price, category, isVeg, isAvailable, isPopular, dietaryTags, allergens | `{category, isAvailable}`, `{isPopular}` |
| **FoodOrder** | A food order | orderCode, user, items[] (snapshot), pricing, serviceType, contact, status, statusHistory, paymentMethod, paymentStatus | unique `orderCode`; `{user, createdAt}`, `{status, createdAt}` |
| **CateringRequest** | Party Kitchen enquiry | requestCode, user, eventDate, eventType, guestCount, foodPreference, selectedItems, estimatedBudget, specialRequests, status, adminNotes, quotedAmount | unique `requestCode`; `{user, createdAt}`, `{status, eventDate}` |
| **Service** | Hotel facility | name, slug, icon, shortDescription, details, image, isActive, sortOrder | unique `slug` |
| **Review** | Guest review | user, booking?, rating, comment, isApproved | unique `booking` (only when set); `{isApproved, createdAt}` |
| **ReviewSummary** | Saved AI summary | generatedBy, reviewCount, averageRating, positives, complaints, mentionedFacilities, improvements, source, aiModel | |
| **Payment** | Money actually received | user, refType, refId, amount, method, status, recordedBy, providerRef | `{status, createdAt}`, `{refType, refId}` |

## Status values

| Field | Values |
|---|---|
| RoomBooking.status | Pending, Confirmed, Cancelled, Completed |
| FoodOrder.status | Placed, Preparing, Ready, Delivered, Cancelled |
| CateringRequest.status | Submitted, Under Review, Quoted, Confirmed, Rejected, Cancelled |
| paymentStatus (bookings, orders) | Unpaid, Paid, Refunded |
| Payment.status | pending, paid, refunded, failed |

## Design decisions

- **Price snapshots:** bookings and orders copy the name and price at the time of purchase. If an admin changes a price later, old receipts stay correct. This is intentional, not duplicate data.
- **Availability comes from night-locks, not a room status field.** `Room.isActive` only means "offered at all".
- **Revenue counts only `Payment` records with status `paid`.**
- **Seed data** is marked `isSeed: true` and can be removed or restored with `npm run seed:reset` without touching real records.
- **Deleting safely:** rooms with bookings and categories with items cannot be deleted; deactivate them instead.
