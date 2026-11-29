import HotelInformation from '../models/HotelInformation.js';
import { roundMoney } from '../utils/query.js';

const DEFAULT_SETTINGS = {
  charges: { roomTaxPercent: 12, foodTaxPercent: 5, roomDeliveryCharge: 30 },
  cancellationFreeHours: 24,
  checkInTime: '12:00 PM',
};

/** Pricing and policy settings from the hotel document, with safe defaults if it is not set up yet. */
export async function getHotelSettings() {
  const hotel = await HotelInformation.findOne({ key: 'main' }).select('charges cancellationFreeHours checkInTime').lean();
  return {
    charges: { ...DEFAULT_SETTINGS.charges, ...hotel?.charges },
    cancellationFreeHours: hotel?.cancellationFreeHours ?? DEFAULT_SETTINGS.cancellationFreeHours,
    checkInTime: hotel?.checkInTime || DEFAULT_SETTINGS.checkInTime,
  };
}

/** Room price for a stay. Always calculated on the server from database prices. */
export function calculateStayPrice(pricePerNight, nights, taxPercent) {
  const subtotal = roundMoney(pricePerNight * nights);
  const tax = roundMoney((subtotal * taxPercent) / 100);
  return { pricePerNight, nights, subtotal, taxPercent, tax, total: roundMoney(subtotal + tax) };
}
