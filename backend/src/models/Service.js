import mongoose from 'mongoose';
import { SERVICE_ICONS } from '../constants.js';

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    icon: { type: String, enum: SERVICE_ICONS, default: 'other' },
    shortDescription: { type: String, required: true, trim: true, maxlength: 160 },
    details: { type: String, required: true, trim: true, maxlength: 2000 },
    image: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    isSeed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Service', serviceSchema);
