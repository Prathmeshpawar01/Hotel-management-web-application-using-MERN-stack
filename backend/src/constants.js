// Fixed lists of allowed values, shared by models and validators so they never disagree.

export const ROOM_TYPES = ['Standard', 'Deluxe', 'Suite', 'Family'];

// Pending and Confirmed bookings hold the room's nights. Cancelled releases them.
export const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Cancelled', 'Completed'];
export const BOOKING_PAYMENT_METHODS = ['Pay at Hotel'];

export const ORDER_STATUSES = ['Placed', 'Preparing', 'Ready', 'Delivered', 'Cancelled'];
export const ORDER_SERVICE_TYPES = ['Room Delivery', 'Dine-in', 'Takeaway'];
export const ORDER_PAYMENT_METHODS = ['Pay at Hotel', 'Cash on Delivery'];

export const PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Refunded'];

export const CATERING_STATUSES = ['Submitted', 'Under Review', 'Quoted', 'Confirmed', 'Rejected', 'Cancelled'];
export const CATERING_EVENT_TYPES = ['Birthday', 'Wedding', 'Anniversary', 'Corporate', 'Religious function', 'Other'];
export const FOOD_PREFERENCES = ['Veg', 'Non-Veg', 'Mixed'];

export const SERVICE_ICONS = ['wifi', 'parking', 'restaurant', 'room-service', 'housekeeping', 'laundry', 'banquet', 'catering', 'other'];

export const PAYMENT_REF_TYPES = ['RoomBooking', 'FoodOrder', 'CateringRequest'];
export const PAYMENT_RECORD_METHODS = ['Cash', 'Card at Hotel', 'UPI at Hotel', 'Online'];
export const PAYMENT_RECORD_STATUSES = ['pending', 'paid', 'refunded', 'failed'];

// Party Kitchen dishes (platters, snack boxes) are ordered through a catering request, not the regular cart.
export const PARTY_CATEGORY_SLUG = 'party-kitchen';
export const MAX_QUANTITY_PER_DISH = 20;
export const CATERING_MIN_NOTICE_DAYS = 3;
