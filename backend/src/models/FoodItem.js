import mongoose from 'mongoose';

const foodItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    image: { type: String, trim: true },
    price: { type: Number, required: true, min: 1 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodCategory', required: true },
    isVeg: { type: Boolean, required: true },
    isAvailable: { type: Boolean, default: true },
    isPopular: { type: Boolean, default: false },
    dietaryTags: [{ type: String, trim: true, maxlength: 40 }],
    allergens: [{ type: String, trim: true, maxlength: 40 }],
    isSeed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

foodItemSchema.index({ category: 1, isAvailable: 1 });
foodItemSchema.index({ isPopular: 1 });

export default mongoose.model('FoodItem', foodItemSchema);
