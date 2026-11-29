import CateringRequest from '../models/CateringRequest.js';
import FoodItem from '../models/FoodItem.js';
import ApiError from '../utils/ApiError.js';
import { generateCode } from '../utils/codes.js';
import { addDays, hotelToday, MAX_DAYS_AHEAD, parseDateOnly } from '../utils/dates.js';
import { CATERING_MIN_NOTICE_DAYS } from '../constants.js';

const OPEN_STATUSES = ['Submitted', 'Under Review', 'Quoted'];

/** Which status changes staff may make. Rejected and Cancelled are final. */
const ADMIN_TRANSITIONS = {
  Submitted: ['Under Review', 'Quoted', 'Rejected', 'Cancelled'],
  'Under Review': ['Quoted', 'Rejected', 'Cancelled'],
  Quoted: ['Quoted', 'Confirmed', 'Rejected', 'Cancelled'], // Quoted -> Quoted = revised quote
  Confirmed: ['Cancelled'],
  Rejected: [],
  Cancelled: [],
};

const fieldError = (field, message, code = 'VALIDATION_ERROR') => new ApiError(400, message, code, [{ field, message }]);

export async function createCateringRequest(user, body) {
  const eventDate = parseDateOnly(body.eventDate);
  if (!eventDate) throw fieldError('eventDate', 'Enter a valid event date.');

  const today = hotelToday();
  if (eventDate < addDays(today, CATERING_MIN_NOTICE_DAYS)) {
    throw fieldError('eventDate', `Catering needs at least ${CATERING_MIN_NOTICE_DAYS} days of notice.`);
  }
  if (eventDate > addDays(today, MAX_DAYS_AHEAD)) {
    throw fieldError('eventDate', `Catering can be requested up to ${MAX_DAYS_AHEAD} days ahead.`);
  }

  // Selected dishes must exist, be offered, and match the food preference.
  const uniqueIds = [...new Set(body.selectedItems)];
  const dishes = await FoodItem.find({ _id: { $in: uniqueIds }, isAvailable: true }).populate('category', 'isActive');
  const usable = dishes.filter((d) => d.category?.isActive);
  if (usable.length !== uniqueIds.length) {
    throw fieldError('selectedItems', 'Some selected dishes are no longer available. Please review your selection.');
  }
  if (body.foodPreference === 'Veg' && usable.some((d) => !d.isVeg)) {
    throw fieldError('selectedItems', 'You chose a vegetarian event, but some selected dishes are non-vegetarian.');
  }

  return CateringRequest.create({
    requestCode: generateCode('CT'),
    user: user._id,
    eventDate,
    eventType: body.eventType,
    guestCount: body.guestCount,
    foodPreference: body.foodPreference,
    selectedItems: usable.map((d) => ({ foodItem: d._id, name: d.name, unitPrice: d.price })),
    estimatedBudget: body.estimatedBudget,
    specialRequests: body.specialRequests,
    contactPhone: body.contactPhone || user.phone,
    status: 'Submitted',
  });
}

export async function cancelCateringByCustomer(user, id) {
  const request = await CateringRequest.findOne({ _id: id, user: user._id });
  if (!request) throw new ApiError(404, 'Catering request not found.', 'CATERING_NOT_FOUND');
  if (!OPEN_STATUSES.includes(request.status)) {
    throw new ApiError(400, 'This request can no longer be cancelled online. Please contact the hotel.', 'CANNOT_CANCEL');
  }
  const updated = await CateringRequest.findOneAndUpdate(
    { _id: id, status: { $in: OPEN_STATUSES } },
    { $set: { status: 'Cancelled' } },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This request was updated a moment ago. Refresh and try again.', 'CATERING_CHANGED');
  return updated;
}

/** Staff update: change status, set a quote, and/or add notes. */
export async function updateCateringByAdmin(id, { status, quotedAmount, adminNotes }) {
  const request = await CateringRequest.findById(id);
  if (!request) throw new ApiError(404, 'Catering request not found.', 'CATERING_NOT_FOUND');

  const set = {};
  if (adminNotes !== undefined) set.adminNotes = adminNotes;
  if (quotedAmount !== undefined) set.quotedAmount = quotedAmount;

  if (status) {
    if (!ADMIN_TRANSITIONS[request.status].includes(status)) {
      throw new ApiError(400, `A ${request.status} request cannot be changed to ${status}.`, 'INVALID_TRANSITION');
    }
    if (['Quoted', 'Confirmed'].includes(status) && (quotedAmount ?? request.quotedAmount) === undefined) {
      throw fieldError('quotedAmount', 'Enter the quoted amount before sending a quote or confirming.');
    }
    set.status = status;
  }

  const updated = await CateringRequest.findOneAndUpdate(
    { _id: id, status: request.status }, // only if nobody changed it meanwhile
    { $set: set },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'This request was updated a moment ago. Refresh and try again.', 'CATERING_CHANGED');
  return updated;
}
