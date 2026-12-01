import mongoose from "mongoose";
import instantBookingModel from "../models/instantBooking.model.js";
import eventBookingModel from "../models/eventBooking.js";
import profileModel from "../models/profile.model.js";
import providerReviewModel from "../models/providerReview.js";

// Return the authenticated customer's reviews, newest first.
export const getMyReviews = async (req, res) => {
    try {
        const reviews = await providerReviewModel
            .find({ reviewer: req.user._id })
            .sort({ createdAt: -1 })
            .lean();

        return res.json({ success: true, reviews });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Failed to load your reviews" });
    }
};

// Create one review for the customer's own completed booking.
export const createReview = async (req, res) => {
    try {
        const { bookingId, bookingType, rating, comment = "" } = req.body;
        const numericRating = Number(rating);

        if (!mongoose.Types.ObjectId.isValid(bookingId)) {
            return res.status(400).json({ success: false, message: "Invalid booking id" });
        }
        if (!["instant", "event"].includes(bookingType)) {
            return res.status(400).json({ success: false, message: "Invalid booking type" });
        }
        if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
            return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
        }
        if (typeof comment !== "string" || comment.length > 1000) {
            return res.status(400).json({ success: false, message: "Review comment cannot exceed 1000 characters" });
        }

        const booking = bookingType === "instant"
            ? await instantBookingModel.findById(bookingId)
            : await eventBookingModel.findById(bookingId);

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }
        if (booking.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: "You can only review your own bookings" });
        }

        const completed = bookingType === "instant"
            ? booking.status === "completed"
            : booking.bookingStatus === "completed";
        if (!completed) {
            return res.status(400).json({ success: false, message: "You can review a professional after the booking is completed" });
        }

        const providerProfile = bookingType === "instant"
            ? await profileModel.findById(booking.provider)
            : await profileModel.findOne({ user: booking.provider });
        if (!providerProfile) {
            return res.status(404).json({ success: false, message: "Professional profile not found" });
        }

        const review = await providerReviewModel.create({
            reviewer: req.user._id,
            provider: providerProfile._id,
            bookingId: booking._id,
            bookingType,
            rating: numericRating,
            comment: comment.trim(),
        });

        return res.status(201).json({ success: true, review });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "You have already reviewed this booking" });
        }
        console.error(error);
        return res.status(500).json({ success: false, message: "Failed to submit your review" });
    }
};
