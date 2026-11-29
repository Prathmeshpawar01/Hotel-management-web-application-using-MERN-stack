import { z } from 'zod';
import { ROOM_TYPES, SERVICE_ICONS } from '../constants.js';
import { booleanString, imageUrl, notEmpty, objectId, optionalImage, paginationQuery, shortText, tagList } from './common.js';

// ---------- Rooms ----------
const roomFields = {
  roomNumber: shortText(10, 'Room number'),
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  type: z.enum(ROOM_TYPES, { errorMap: () => ({ message: `Type must be one of: ${ROOM_TYPES.join(', ')}` }) }),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),
  pricePerNight: z.coerce.number().positive('Price must be above zero').max(1000000),
  bedType: shortText(50, 'Bed type'),
  maxOccupancy: z.coerce.number().int().min(1, 'At least 1 guest').max(10, 'At most 10 guests'),
  facilities: tagList(30, 50).default([]),
  images: z.array(imageUrl).max(10, 'No more than 10 images').default([]),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
};

export const roomCreateSchema = z.object(roomFields);
export const roomUpdateSchema = notEmpty(z.object(roomFields).partial());

export const roomQuerySchema = z.object({
  type: z.enum(ROOM_TYPES).optional(),
  guests: z.coerce.number().int().min(1).max(20).optional(),
  maxPrice: z.coerce.number().positive().optional(),
  featured: booleanString,
  includeInactive: booleanString,
  ...paginationQuery,
});

// ---------- Food categories ----------
const categoryFields = {
  name: z.string().trim().min(2).max(40),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
};

export const categoryCreateSchema = z.object(categoryFields);
export const categoryUpdateSchema = notEmpty(z.object(categoryFields).partial());
export const categoryQuerySchema = z.object({ includeInactive: booleanString });

// ---------- Food items ----------
const foodItemFields = {
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(500),
  image: optionalImage,
  price: z.coerce.number().positive('Price must be above zero').max(100000),
  category: objectId,
  isVeg: z.boolean({ required_error: 'Choose veg or non-veg' }),
  isAvailable: z.boolean().default(true),
  isPopular: z.boolean().default(false),
  dietaryTags: tagList(10, 40).default([]),
  allergens: tagList(15, 40).default([]),
};

export const foodItemCreateSchema = z.object(foodItemFields);
export const foodItemUpdateSchema = notEmpty(z.object(foodItemFields).partial());

export const foodItemQuerySchema = z.object({
  category: z.string().trim().toLowerCase().max(60).optional(),
  veg: booleanString,
  popular: booleanString,
  available: booleanString,
  search: z.string().trim().max(60).optional(),
  includeInactive: booleanString,
  ...paginationQuery,
});

// ---------- Services ----------
const serviceFields = {
  name: z.string().trim().min(2).max(60),
  icon: z.enum(SERVICE_ICONS).default('other'),
  shortDescription: z.string().trim().min(5).max(160),
  details: z.string().trim().min(10).max(2000),
  image: optionalImage,
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
};

export const serviceCreateSchema = z.object(serviceFields);
export const serviceUpdateSchema = notEmpty(z.object(serviceFields).partial());
export const serviceQuerySchema = z.object({ includeInactive: booleanString });

// ---------- Hotel information ----------
const titledText = z.object({
  title: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(600),
});

export const hotelUpdateSchema = notEmpty(
  z
    .object({
      name: z.string().trim().min(2).max(80),
      tagline: z.string().trim().max(160),
      description: z.string().trim().max(2000),
      heroImage: optionalImage,
      photos: z.array(z.object({ url: imageUrl, caption: z.string().trim().max(100).default('') })).max(12),
      address: z.object({
        line1: z.string().trim().min(1).max(120),
        line2: z.string().trim().max(120).optional(),
        city: z.string().trim().min(1).max(60),
        state: z.string().trim().min(1).max(60),
        pincode: z.string().trim().regex(/^\d{6}$/, 'PIN code must be 6 digits'),
        country: z.string().trim().min(1).max(60).default('India'),
      }),
      phone: z.string().trim().min(6).max(20),
      email: z.string().trim().toLowerCase().email('Enter a valid email address'),
      checkInTime: z.string().trim().min(1).max(20),
      checkOutTime: z.string().trim().min(1).max(20),
      policies: z.array(titledText).max(20),
      restaurant: z.object({
        name: z.string().trim().min(1).max(80),
        cuisine: z.string().trim().max(200),
        hours: z.string().trim().max(100),
        description: z.string().trim().max(1000),
      }),
      offers: z.array(z.object({ title: z.string().trim().min(1).max(80), description: z.string().trim().min(1).max(300) })).max(10),
      charges: z.object({
        roomTaxPercent: z.coerce.number().min(0).max(28),
        foodTaxPercent: z.coerce.number().min(0).max(28),
        roomDeliveryCharge: z.coerce.number().min(0).max(1000),
      }),
      cancellationFreeHours: z.coerce.number().int().min(0).max(168),
    })
    .partial()
);

// ---------- Reviews ----------
export const reviewCreateSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
  comment: z.string().trim().min(10, 'Please write at least 10 characters').max(1000),
  booking: objectId.optional(),
});

export const reviewModerateSchema = z.object({ isApproved: z.boolean({ required_error: 'isApproved is required' }) });

export const reviewQuerySchema = z.object({ ...paginationQuery });

export const reviewAdminQuerySchema = z.object({
  status: z.enum(['pending', 'approved', 'all']).default('all'),
  ...paginationQuery,
});
