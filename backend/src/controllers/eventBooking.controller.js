import eventModel from "../models/eventBooking.js";
import profileModel from "../models/profile.model.js";
import userModel from "../models/user.model.js";
import mongoose from "mongoose";
import { getProviderReviewSummaries } from "../services/review.services.js";
import { hasOverlappingEventBooking } from "../services/eventBooking.services.js";
import {
    COMBINED_EVENT_BOOKING_CATEGORY_VALUES,
    EVENT_BOOKING_CATEGORY_VALUES,
    EVENT_TYPE_VALUES,
} from "../constants/serviceCategories.js";
import { isValidDateKey } from "../services/dateKey.services.js";

export const expirePendingEventBookings = async () => {
    try {
        const now = new Date();
        return await eventModel.updateMany(
            {
                bookingStatus: "pending",
                eventDate: { $lte: now },
            },
            { $set: { bookingStatus: "expired" } }
        );
    } catch (error) {
        console.error(error);
        throw error;
    }
};

export const eventBooking = async (req, res) => {
    try {
        await expirePendingEventBookings();

        const completedProviders = await userModel
            .find({ role: "getter" })
            .distinct("_id");
        const serviceProvider = await profileModel
            .find({
                profession: { $in: EVENT_BOOKING_CATEGORY_VALUES },
                user: { $in: completedProviders },
            })
            .populate({
                path: "user",
                select: "_id fullname email role profileImage",
            });

        const reviewSummaries = await getProviderReviewSummaries(serviceProvider.map((profile) => profile._id));
        const filterProfile = serviceProvider
            .filter((p) => p.user)
            .map((p) => ({
                profileId: p._id,
                userId: p.user._id,
                name: p.user.fullname,
                email: p.user.email,
                profession: p.profession,
                profileImage: p.profileImage,
                portfolioImages: p.portfolioImages || [],
                city: p.city,
                experience: p.experience,
                price: p.pricePerHour,
                isAvailable: p.isAvailable,
                status: p.status,
                ratingAverage: reviewSummaries.get(p._id.toString())?.ratingAverage ?? null,
                ratingCount: reviewSummaries.get(p._id.toString())?.ratingCount ?? 0,
                bio: p.bio,
            }));

        return res.status(200).json({
            success: true,
            message: "All profiles fetched successfully",
            serviceProvider: filterProfile,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

export const createBooking = async (req, res) => {
    try {
        const userId = req.user?._id;
        const {
            provider,
            bookingType,
            eventType,
            eventDate,
            eventTime = "",
            durationHours = 1,
            venue,
            area = "",
            city,
            requirements = "",
        } = req.body;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        if (!provider || !bookingType || !eventType || !eventDate || !venue || !city) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(provider)) {
            return res.status(400).json({
                success: false,
                message: "Invalid provider id",
            });
        }

        const providerUser = await userModel.findById(provider);
        if (!providerUser) {
            return res.status(404).json({
                success: false,
                message: "Provider not found",
            });
        }
        if (providerUser.role !== "getter") {
            return res.status(409).json({
                success: false,
                message: "This professional profile is not complete",
            });
        }

        if (![...EVENT_BOOKING_CATEGORY_VALUES, "both"].includes(bookingType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking type",
            });
        }

        if (!EVENT_TYPE_VALUES.includes(eventType)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event type",
            });
        }

        if (typeof eventTime !== "string" || (eventTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime))) {
            return res.status(400).json({
                success: false,
                message: "Invalid event time",
            });
        }

        const parsedDuration = Number(durationHours);
        if (!Number.isInteger(parsedDuration) || parsedDuration < 1 || parsedDuration > 24) {
            return res.status(400).json({
                success: false,
                message: "Event duration must be between 1 and 24 hours",
            });
        }

        if (typeof requirements !== "string" || requirements.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Additional requirements cannot exceed 2000 characters",
            });
        }

        if (!isValidDateKey(eventDate)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event date",
            });
        }

        const parsedDate = new Date(eventTime ? `${eventDate}T${eventTime}:00` : `${eventDate}T00:00:00`);
        if (isNaN(parsedDate.getTime()) || parsedDate < new Date()) {
            return res.status(400).json({
                success: false,
                message: "Invalid or past event date",
            });
        }

        const providerProfile = await profileModel.findOne({ user: providerUser._id });
        const requiredProfessions = bookingType === "both" ? COMBINED_EVENT_BOOKING_CATEGORY_VALUES : [bookingType];
        if (!providerProfile || !requiredProfessions.every((profession) => providerProfile.profession.includes(profession))) {
            return res.status(400).json({
                success: false,
                message: "This professional does not offer the selected service",
            });
        }

        if ((providerProfile.unavailableDates || []).includes(eventDate)) {
            return res.status(409).json({
                success: false,
                message: "This professional is unavailable on the selected date",
            });
        }

        if (!providerProfile.isAvailable || providerProfile.status !== "active") {
            return res.status(409).json({
                success: false,
                message: "This professional is no longer accepting event requests",
            });
        }

        const requestedEnd = new Date(parsedDate.getTime() + parsedDuration * 60 * 60 * 1000);
        const priorDay = new Date(parsedDate.getTime() - 24 * 60 * 60 * 1000);
        const existingBookings = await eventModel
            .find({
                provider: providerUser._id,
                bookingStatus: { $in: ["pending", "accepted"] },
                eventDate: { $gte: priorDay, $lt: requestedEnd },
            })
            .select("eventDate eventTime durationHours")
            .lean();
        if (hasOverlappingEventBooking(existingBookings, parsedDate, parsedDuration)) {
            return res.status(409).json({
                success: false,
                message: "This professional already has a booking during that time",
            });
        }

        const newBooking = await eventModel.create({
            user: userId,
            provider: providerUser._id,
            bookingType,
            eventType,
            eventDate: parsedDate,
            eventTime,
            durationHours: parsedDuration,
            venue,
            area,
            city,
            requirements,
        });

        return res.status(201).json({
            success: true,
            message: "Booking request sent successfully",
            booking: newBooking,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Server error",
        });
    }
};

export const completeEventBooking = async (req, res) => {
    try {
        const booking = await eventModel.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.provider.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        if (booking.bookingStatus !== "accepted") {
            return res.status(400).json({ success: false, message: "Only accepted bookings can be marked complete" });
        }

        const endsAt = new Date(booking.eventDate);
        if (booking.eventTime) {
            const [hours, minutes] = booking.eventTime.split(":").map(Number);
            endsAt.setHours(hours, minutes, 0, 0);
        }
        endsAt.setHours(endsAt.getHours() + (booking.durationHours || 1));
        if (endsAt > new Date()) {
            return res.status(400).json({ success: false, message: "This event has not finished yet" });
        }

        booking.bookingStatus = "completed";
        await booking.save();

        const populatedBooking = await eventModel
            .findById(booking._id)
            .populate("user", "fullname email profileImage")
            .populate("provider", "fullname email profileImage");

        return res.json({ success: true, message: "Booking marked complete", booking: populatedBooking });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const myBooking = async (req, res) => {
    try {
        await expirePendingEventBookings();

        const booking = await eventModel
            .find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .populate({
                path: "provider",
                select: "fullname email profileImage",
            })
            .populate("user", "fullname email profileImage");

        return res.json({ success: true, bookings: booking, booking });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const providerBookings = async (req, res) => {
    try {
        await expirePendingEventBookings();

        const bookings = await eventModel
            .find({ provider: req.user._id })
            .sort({ createdAt: -1 })
            .populate("user", "fullname email profileImage")
            .populate({
                path: "provider",
                select: "fullname email profileImage",
            });

        return res.json({ success: true, bookings });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const acceptBooking = async (req, res) => {
    try {
        await expirePendingEventBookings();

        const booking = await eventModel.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.provider.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        if (booking.bookingStatus !== "pending") {
            return res.status(400).json({ success: false, message: "Booking is no longer pending" });
        }

        booking.bookingStatus = "accepted";
        await booking.save();

        const populatedBooking = await eventModel
            .findById(booking._id)
            .populate("user", "fullname email profileImage")
            .populate({
                path: "provider",
                select: "fullname email profileImage",
            });

        return res.json({ success: true, message: "Booking accepted", booking: populatedBooking });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const declineBooking = async (req, res) => {
    try {
        await expirePendingEventBookings();

        const booking = await eventModel.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.provider.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        if (booking.bookingStatus !== "pending") {
            return res.status(400).json({ success: false, message: "Booking is no longer pending" });
        }

        booking.bookingStatus = "declined";
        await booking.save();

        const populatedBooking = await eventModel
            .findById(booking._id)
            .populate("user", "fullname email profileImage")
            .populate({
                path: "provider",
                select: "fullname email profileImage",
            });

        return res.json({ success: true, message: "Booking declined", booking: populatedBooking });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};
