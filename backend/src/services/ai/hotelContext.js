import FoodCategory from '../../models/FoodCategory.js';
import FoodItem from '../../models/FoodItem.js';
import HotelInformation from '../../models/HotelInformation.js';
import Room from '../../models/Room.js';
import Service from '../../models/Service.js';
import { PARTY_CATEGORY_SLUG } from '../../constants.js';

const CACHE_MS = 60 * 1000;
let cache = { text: null, at: 0 };

/** Clears the cached facts (tests, and after admins change data). */
export function clearHotelContextCache() {
  cache = { text: null, at: 0 };
}

const rupees = (n) => `Rs ${Number(n).toLocaleString('en-IN')}`;

/**
 * Builds a compact, plain-text fact sheet from MongoDB for the chatbot.
 * It contains ONLY public hotel information: no customer data of any kind.
 * Room availability is NOT included; the assistant must check it live with a tool.
 * Cached for one minute to avoid querying the database on every message.
 */
export async function buildHotelContext() {
  if (cache.text && Date.now() - cache.at < CACHE_MS) return cache.text;

  const [hotel, rooms, services, categories] = await Promise.all([
    HotelInformation.findOne({ key: 'main' }).lean(),
    Room.find({ isActive: true }).sort({ pricePerNight: 1 }).limit(50).lean(),
    Service.find({ isActive: true }).sort({ sortOrder: 1 }).limit(30).lean(),
    FoodCategory.find({ isActive: true }).sort({ sortOrder: 1 }).lean(),
  ]);
  const items = await FoodItem.find({ category: { $in: categories.map((c) => c._id) } }).sort({ name: 1 }).limit(200).lean();

  const lines = [];
  if (hotel) {
    const a = hotel.address || {};
    lines.push(
      `Hotel: ${hotel.name}. ${hotel.description || ''}`,
      `Address: ${[a.line1, a.line2, a.city, a.state, a.pincode, a.country].filter(Boolean).join(', ')}`,
      `Phone: ${hotel.phone || 'not listed'}. Email: ${hotel.email || 'not listed'}.`,
      `Check-in from ${hotel.checkInTime}. Check-out by ${hotel.checkOutTime}.`,
      `Free cancellation until ${hotel.cancellationFreeHours ?? 24} hours before check-in time. After that, guests can send a cancellation request that staff review.`,
      `Taxes: rooms ${hotel.charges?.roomTaxPercent ?? 12}%, food ${hotel.charges?.foodTaxPercent ?? 5}%. Room delivery charge: ${rupees(hotel.charges?.roomDeliveryCharge ?? 0)}.`,
      '',
      'Policies:',
      ...(hotel.policies || []).map((p) => `- ${p.title}: ${p.text}`),
      '',
      `Restaurant: ${hotel.restaurant?.name || 'Hotel restaurant'}. Cuisine: ${hotel.restaurant?.cuisine || ''}. Hours: ${hotel.restaurant?.hours || 'not listed'}. ${hotel.restaurant?.description || ''}`,
      '',
      'Current offers (applied by staff at the hotel, not online):',
      ...((hotel.offers || []).length ? hotel.offers.map((o) => `- ${o.title}: ${o.description}`) : ['- None']),
    );
  } else {
    lines.push('Hotel details have not been set up yet.');
  }

  lines.push('', 'Room types (prices per room per night, before tax). Availability for dates must be checked with the tool:');
  for (const r of rooms) {
    lines.push(`- ${r.name} (${r.type}, room ${r.roomNumber}): ${rupees(r.pricePerNight)}, up to ${r.maxOccupancy} guests, ${r.bedType}. Facilities: ${(r.facilities || []).join(', ') || 'none listed'}.`);
  }
  if (rooms.length === 0) lines.push('- No rooms are currently offered.');

  lines.push('', 'Services and facilities:');
  for (const s of services) lines.push(`- ${s.name}: ${s.shortDescription} ${s.details}`);
  if (services.length === 0) lines.push('- None listed.');

  lines.push('', 'Menu (V = vegetarian, NV = non-vegetarian):');
  for (const c of categories) {
    lines.push(`${c.name}${c.slug === PARTY_CATEGORY_SLUG ? ' (event catering only: request through the catering form, not the cart)' : ''}:`);
    for (const i of items.filter((x) => String(x.category) === String(c._id))) {
      const allergens = i.allergens?.length ? ` Allergens: ${i.allergens.join(', ')}.` : ' No allergens listed.';
      lines.push(`- ${i.name} [${i.isVeg ? 'V' : 'NV'}] ${rupees(i.price)}${i.isAvailable ? '' : ' (NOT available today)'}: ${i.description}.${allergens}`);
    }
  }

  lines.push(
    '',
    'How things work on this website:',
    '- Booking a room: open Rooms / Booking, enter dates and guests, open a room, press Check availability, then Book now (login required). New bookings are Pending until staff confirm them. Payment is at the hotel.',
    '- Cancelling: My Account > My bookings > open the booking > Cancel booking (or Request cancellation after the free period).',
    '- Ordering food: Menu / Food Order > Add to cart > Cart > Checkout. Choose dine-in, takeaway, or room delivery (room delivery only for guests with a confirmed stay that includes today). Pay at the hotel or cash on room delivery.',
    '- Order tracking: My Account > My food orders. Orders can be cancelled online until the kitchen starts preparing.',
    '- Party catering: Menu > Party Kitchen > Request catering (at least 3 days notice, 10 or more guests). Staff reply with a quote.',
  );

  cache = { text: lines.join('\n'), at: Date.now() };
  return cache.text;
}
