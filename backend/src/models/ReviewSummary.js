import mongoose from 'mongoose';

/** An AI-generated (or fallback) summary of customer reviews, saved so it is not regenerated on every visit. */
const summarySchema = new mongoose.Schema(
  {
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reviewCount: { type: Number, required: true },
    averageRating: { type: Number, required: true },
    positives: [String],
    complaints: [String],
    mentionedFacilities: [String],
    improvements: [String],
    source: { type: String, enum: ['ai', 'fallback'], required: true },
    aiModel: String, // which AI model produced it (empty for fallback summaries)
  },
  { timestamps: true }
);

export default mongoose.model('ReviewSummary', summarySchema);
