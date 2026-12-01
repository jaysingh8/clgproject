import mongoose from "mongoose";

const providerReviewSchema = new mongoose.Schema(
    {
        reviewer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Profile",
            required: true,
        },
        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true,
        },
        bookingType: {
            type: String,
            enum: ["instant", "event"],
            required: true,
        },
        rating: {
            type: Number,
            min: 1,
            max: 5,
            required: true,
            validate: Number.isInteger,
        },
        comment: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: "",
        },
    },
    { timestamps: true }
);

providerReviewSchema.index({ reviewer: 1, bookingType: 1, bookingId: 1 }, { unique: true });
providerReviewSchema.index({ provider: 1, createdAt: -1 });

export default mongoose.model("ProviderReview", providerReviewSchema);
