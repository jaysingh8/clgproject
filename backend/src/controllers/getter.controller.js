import profileModel from "../models/profile.model.js";
import userModel from "../models/user.model.js";
import eventModel from "../models/eventBooking.js";
import mongoose from "mongoose";
import { uploadFile } from "../services/storage.services.js";
import { SERVICE_CATEGORY_VALUES } from "../constants/serviceCategories.js";
import { getProviderReviewSummaries } from "../services/review.services.js";
import { isValidDateKey } from "../services/dateKey.services.js";

const DISTANCE_RADII_KM = [5, 10, 25, 50];
const parseList = (value) => (Array.isArray(value) ? value : String(value || "").split(","))
    .map((item) => item.trim())
    .filter(Boolean);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const parseBooleanQuery = (value, label) => {
    if (value === undefined) return null;
    if (value === "true" || value === true) return true;
    if (value === "false" || value === false) return false;
    throw new Error(`${label} must be true or false`);
};
const parseNumberQuery = (value, label, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) => {
    if (value === undefined || value === "") return null;
    const number = Number(value);
    if (!Number.isFinite(number) || number < min || number > max) {
        throw new Error(`${label} must be between ${min} and ${max}`);
    }
    return number;
};

export const profile = async (req, res) => {
    try {
        const user = req.user;
        const userDoc = await userModel.findById(user._id);

        if (!userDoc) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (userDoc.role !== "getter") {
            return res.status(403).json({ success: false, message: "Users cannot create a provider profile" });
        }

        if (await profileModel.exists({ user: userDoc._id })) {
            return res.status(409).json({ success: false, message: "A provider profile already exists" });
        }

        const {
            profession, bio, experience, city, state, contact,
            address, serviceArea, equipments, pricePerHour
        } = req.body;

        const parsedProfession = typeof profession === "string" ? JSON.parse(profession) : profession;
        const parsedEquipments = typeof equipments === "string" ? JSON.parse(equipments) : equipments;
        const profileFiles = req.files || {};
        const profileImage = profileFiles.profileImage?.[0];
        const portfolioFiles = profileFiles.portfolioImages || [];

        let profileImageUrl = "";
        if (profileImage) {
            const result = await uploadFile({
                buffer: profileImage.buffer,
                fileName: profileImage.originalname,
            });
            profileImageUrl = result.url;
        }

        const portfolioImages = await Promise.all(portfolioFiles.map(async (file) => {
            const result = await uploadFile({
                buffer: file.buffer,
                fileName: file.originalname,
            });
            return { url: result.url, fileId: result.fileId };
        }));

        const newProfile = await profileModel.create({
            user: userDoc._id,
            profession: parsedProfession,
            bio,
            experience: Number(experience),
            city,
            state,
            address,
            serviceArea,
            equipments: parsedEquipments || [],
            profileImage: profileImageUrl,
            portfolioImages,
            pricePerHour: pricePerHour === undefined || pricePerHour === "" ? 0 : Number(pricePerHour),
            completedProfile: true
        });

        userDoc.contact = contact.trim();
        userDoc.profileCompleted = true;
        await userDoc.save();

        return res.status(201).json({
            success: true,
            message: "Professional profile completed successfully",
            data: newProfile,
            user: {
                id: userDoc._id,
                email: userDoc.email,
                contact: userDoc.contact,
                fullname: userDoc.fullname,
                role: userDoc.role,
                profileCompleted: userDoc.profileCompleted,
            },
        });

    } catch (error) {
        if (error.message?.startsWith("ImageKit is not configured")) {
            return res.status(503).json({ success: false, message: error.message });
        }
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const updateProfileServices = async (req, res) => {
    try {
        const { profession } = req.body;
        const parsedProfession = typeof profession === "string" ? JSON.parse(profession) : profession;

        const updatedProfile = await profileModel.findOneAndUpdate(
            { user: req.user._id },
            { $set: { profession: parsedProfession } },
            { new: true, runValidators: true }
        );

        if (!updatedProfile) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Services updated",
            data: updatedProfile,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const updateProviderLocation = async (req, res) => {
    try {
        const updatedProfile = await profileModel.findOneAndUpdate(
            { user: req.user._id },
            {
                $set: {
                    city: req.body.city.trim(),
                    state: (req.body.state || "").trim(),
                    serviceArea: (req.body.serviceArea || "").trim(),
                },
            },
            { new: true, runValidators: true }
        );

        if (!updatedProfile) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Service area updated",
            data: updatedProfile,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const updateProviderDateAvailability = async (req, res) => {
    try {
        const { date, available } = req.body;
        if (!isValidDateKey(date) || date < new Date().toISOString().slice(0, 10)) {
            return res.status(400).json({ success: false, message: "Choose a valid date from today onward" });
        }
        if (typeof available !== "boolean") {
            return res.status(400).json({ success: false, message: "Availability must be true or false" });
        }

        const update = available
            ? { $pull: { unavailableDates: date } }
            : { $addToSet: { unavailableDates: date } };
        const profileData = await profileModel.findOneAndUpdate(
            { user: req.user._id },
            update,
            { new: true, runValidators: true }
        ).select("unavailableDates");

        if (!profileData) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        return res.status(200).json({
            success: true,
            message: available ? "Date marked available" : "Date marked unavailable",
            unavailableDates: profileData.unavailableDates,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not update date availability" });
    }
};

const getSavedProviderIds = (user) => (user.savedProviders || []).map((profileId) => profileId.toString());

export const getSavedProviders = async (req, res) => {
    try {
        const user = await userModel.findById(req.user._id).select("savedProviders").lean();
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const profiles = await profileModel
            .find({ _id: { $in: user.savedProviders || [] } })
            .select("-location -address")
            .populate("user", "fullname email profileImage role profileCompleted")
            .lean();
        const profilesById = new Map(profiles.map((profile) => [profile._id.toString(), profile]));
        const orderedProfiles = (user.savedProviders || [])
            .map((profileId) => profilesById.get(profileId.toString()))
            .filter((profile) => profile?.user?.role === "getter");
        const reviewSummaries = await getProviderReviewSummaries(orderedProfiles.map((profile) => profile._id));
        const savedProfiles = orderedProfiles.map((profile) => ({
            ...profile,
            ratingAverage: reviewSummaries.get(profile._id.toString())?.ratingAverage ?? null,
            ratingCount: reviewSummaries.get(profile._id.toString())?.ratingCount ?? 0,
        }));

        return res.status(200).json({
            success: true,
            providers: savedProfiles,
            savedProviders: getSavedProviderIds(user),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not load saved providers" });
    }
};

export const saveProvider = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid profile id" });
        }
        const profileData = await profileModel
            .findById(req.params.id)
            .populate("user", "role profileCompleted")
            .select("_id user");
        if (!profileData || profileData.user?.role !== "getter") {
            return res.status(404).json({ success: false, message: "Professional profile not found" });
        }

        const user = await userModel.findByIdAndUpdate(
            req.user._id,
            { $addToSet: { savedProviders: profileData._id } },
            { new: true, runValidators: true }
        ).select("savedProviders");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Provider saved",
            savedProviders: getSavedProviderIds(user),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not save provider" });
    }
};

export const removeSavedProvider = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid profile id" });
        }
        const user = await userModel.findByIdAndUpdate(
            req.user._id,
            { $pull: { savedProviders: req.params.id } },
            { new: true, runValidators: true }
        ).select("savedProviders");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Provider removed from saved list",
            savedProviders: getSavedProviderIds(user),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not remove provider" });
    }
};

export const portfolio = async (req, res) => {
    try {
        const user = req.user;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: "No files uploaded" });
        }

        const uploadedImages = await Promise.all(
            req.files.map(async (file) => {
                const result = await uploadFile({
                    buffer: file.buffer,
                    fileName: file.originalname,
                });
                return { url: result.url, fileId: result.fileId };
            })
        );

        const updatedProfile = await profileModel.findOneAndUpdate(
            { user: user._id },
            { $push: { portfolioImages: { $each: uploadedImages } } },
            { new: true }
        );

        if (!updatedProfile) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Portfolio images uploaded successfully",
            data: updatedProfile
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const getProfile = async (req, res) => {
    try {
        const user = req.user;
        const profileData = await profileModel.findOne({ user: user._id });

        if (!profileData) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            userDetail: {
                id: user._id,
                email: user.email,
                fullname: user.fullname,
                contact: user.contact,
                profession: profileData.profession,
                bio: profileData.bio,
                experience: profileData.experience,
                city: profileData.city,
                state: profileData.state,
                serviceArea: profileData.serviceArea,
                address: profileData.address,
                equipments: profileData.equipments,
                profileImage: profileData.profileImage,
                portfolioImages: profileData.portfolioImages,
                pricePerHour: profileData.pricePerHour,
                unavailableDates: profileData.unavailableDates || [],
                status: profileData.status,
                isAvailable: profileData.isAvailable,
                location: profileData.location || { type: "Point", coordinates: [0, 0] },
                lastLocationUpdate: profileData.lastLocationUpdate,
                createdAt: profileData.createdAt
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

// now paginated: /?page=1&limit=20
export const getAllProfile = async (req, res) => {
    try {
        const page = Math.max(Math.floor(Number(req.query.page) || 1), 1);
        const limit = Math.min(Math.max(Math.floor(Number(req.query.limit) || 20), 1), 50);
        const skip = (page - 1) * limit;
        const query = {};
        const userFilter = {};
        const professions = [...new Set([
            ...parseList(req.query.profession),
            ...parseList(req.query.categories),
        ])];
        const requiredProfessions = parseList(req.query.professionAll);
        const search = String(req.query.search || "").trim();
        const city = String(req.query.city || "").trim();
        const area = String(req.query.area || "").trim();
        const sortBy = req.query.sort || "recent";

        if (professions.some((item) => !SERVICE_CATEGORY_VALUES.includes(item)) ||
            requiredProfessions.some((item) => !SERVICE_CATEGORY_VALUES.includes(item))) {
            return res.status(400).json({ success: false, message: "Invalid service filter" });
        }
        if (!["recent", "price_asc", "price_desc", "experience", "rating"].includes(sortBy)) {
            return res.status(400).json({ success: false, message: "Invalid sort option" });
        }

        let minPrice;
        let maxPrice;
        let minExperience;
        let ratingMin;
        let availableNow;
        let acceptingBookings;
        try {
            minPrice = parseNumberQuery(req.query.minPrice, "Minimum price");
            maxPrice = parseNumberQuery(req.query.maxPrice, "Maximum price");
            minExperience = parseNumberQuery(req.query.minExperience, "Minimum experience");
            ratingMin = parseNumberQuery(req.query.ratingMin, "Minimum rating", { min: 1, max: 5 });
            availableNow = parseBooleanQuery(req.query.availableNow, "Available now");
            acceptingBookings = parseBooleanQuery(req.query.acceptingBookings, "Accepting bookings");
        } catch (error) {
            return res.status(400).json({ success: false, message: error.message });
        }

        userFilter.$in = await userModel.find({ role: "getter" }).distinct("_id");

        if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
            return res.status(400).json({ success: false, message: "Minimum price cannot exceed maximum price" });
        }
        if (professions.length) query.profession = { $in: professions };
        if (requiredProfessions.length) query.profession = { $all: requiredProfessions };
        if (minPrice !== null || maxPrice !== null) {
            query.pricePerHour = {};
            if (minPrice !== null) query.pricePerHour.$gte = minPrice;
            if (maxPrice !== null) query.pricePerHour.$lte = maxPrice;
        }
        query.experience = { $gte: minExperience ?? 0, $lte: 100 };
        if (city) query.city = new RegExp(escapeRegex(city), "i");
        if (area) query.serviceArea = new RegExp(escapeRegex(area), "i");

        if (search) {
            if (search.length > 100) {
                return res.status(400).json({ success: false, message: "Search text is too long" });
            }
            const searchPattern = escapeRegex(search);
            const matchingUsers = await userModel
                .find({ role: "getter", fullname: new RegExp(searchPattern, "i") })
                .select("_id")
                .lean();
            query.$or = [
                { city: new RegExp(searchPattern, "i") },
                { state: new RegExp(searchPattern, "i") },
                { serviceArea: new RegExp(searchPattern, "i") },
                { profession: new RegExp(searchPattern, "i") },
                { user: { $in: matchingUsers.map((user) => user._id) } },
            ];
        }

        if (availableNow || acceptingBookings) {
            query.isAvailable = true;
            query.status = "active";
        }

        if (req.query.availableOn) {
            const dateKey = String(req.query.availableOn);
            if (!isValidDateKey(dateKey)) {
                return res.status(400).json({ success: false, message: "Invalid availability date" });
            }
            const date = new Date(`${dateKey}T00:00:00Z`);
            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);
            const bookings = await eventModel
                .find({
                    eventDate: { $gte: date, $lt: nextDate },
                    bookingStatus: { $in: ["pending", "accepted"] },
                })
                .select("provider")
                .lean();
            userFilter.$nin = bookings.map((booking) => booking.provider);
            query.unavailableDates = { $nin: [dateKey] };
            query.isAvailable = true;
            query.status = "active";
        }

        if (Object.keys(userFilter).length) query.user = userFilter;

        const hasLatitude = req.query.latitude !== undefined && req.query.latitude !== "";
        const hasLongitude = req.query.longitude !== undefined && req.query.longitude !== "";
        if (hasLatitude !== hasLongitude) {
            return res.status(400).json({ success: false, message: "Both coordinates are required for nearby search" });
        }
        if (hasLatitude) {
            const latitude = Number(req.query.latitude);
            const longitude = Number(req.query.longitude);
            const radius = Number(req.query.radius || 10);
            if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
                !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
                return res.status(400).json({ success: false, message: "Invalid location coordinates" });
            }
            if (!DISTANCE_RADII_KM.includes(radius)) {
                return res.status(400).json({ success: false, message: "Distance radius must be 5, 10, 25, or 50 km" });
            }
            query.location = {
                $geoWithin: {
                    $centerSphere: [[longitude, latitude], radius / 6378.1],
                },
            };
            query["location.coordinates"] = { $ne: [0, 0] };
        }

        const sortMap = {
            recent: { createdAt: -1 },
            price_asc: { pricePerHour: 1, createdAt: -1 },
            price_desc: { pricePerHour: -1, createdAt: -1 },
            experience: { experience: -1, createdAt: -1 },
        };
        let total;
        let profiles;
        let reviewSummaries = new Map();

        if (ratingMin !== null || sortBy === "rating") {
            let matchingIds = await profileModel.find(query).distinct("_id");
            reviewSummaries = await getProviderReviewSummaries(matchingIds);

            if (ratingMin !== null) {
                matchingIds = matchingIds.filter((id) => (reviewSummaries.get(id.toString())?.ratingAverage || 0) >= ratingMin);
            }
            if (sortBy === "rating") {
                matchingIds.sort((left, right) => {
                    const leftRating = reviewSummaries.get(left.toString())?.ratingAverage ?? -1;
                    const rightRating = reviewSummaries.get(right.toString())?.ratingAverage ?? -1;
                    return rightRating - leftRating || right.toString().localeCompare(left.toString());
                });
            }

            total = matchingIds.length;
            if (sortBy === "rating") {
                const pageIds = matchingIds.slice(skip, skip + limit);
                const pageProfiles = await profileModel
                    .find({ _id: { $in: pageIds } })
                    .select("-portfolioImages -location -address")
                    .populate("user", "fullname email profileImage");
                const profilesById = new Map(pageProfiles.map((profile) => [profile._id.toString(), profile]));
                profiles = pageIds.map((id) => profilesById.get(id.toString())).filter(Boolean);
            } else {
                query._id = { $in: matchingIds };
                profiles = await profileModel
                    .find(query)
                    .select("-portfolioImages -location -address")
                    .populate("user", "fullname email profileImage")
                    .sort(sortMap[sortBy])
                    .skip(skip)
                    .limit(limit);
            }
        } else {
            [profiles, total] = await Promise.all([
                profileModel
                    .find(query)
                    .select("-portfolioImages -location -address")
                    .populate("user", "fullname email profileImage")
                    .sort(sortMap[sortBy])
                    .skip(skip)
                    .limit(limit),
                profileModel.countDocuments(query),
            ]);
        }

        if (!reviewSummaries.size) {
            reviewSummaries = await getProviderReviewSummaries(profiles.map((profile) => profile._id));
        }
        const profilesWithRatings = profiles.map((profile) => ({
            ...profile.toObject(),
            ratingAverage: reviewSummaries.get(profile._id.toString())?.ratingAverage ?? null,
            ratingCount: reviewSummaries.get(profile._id.toString())?.ratingCount ?? 0,
        }));

        return res.status(200).json({
            success: true,
            message: "All profiles fetched successfully",
            profile: profilesWithRatings,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const profileDetail = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "Invalid profile id" });
        }

        const profileData = await profileModel
            .findOne({ _id: id, experience: { $gte: 0, $lte: 100 } })
            .select("-location -address")
            .populate("user", "fullname email profileImage role profileCompleted");

        if (!profileData || profileData.user?.role !== "getter") {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        const reviewSummary = (await getProviderReviewSummaries([profileData._id])).get(profileData._id.toString());
        const profileWithRating = {
            ...profileData.toObject(),
            ratingAverage: reviewSummary?.ratingAverage ?? null,
            ratingCount: reviewSummary?.ratingCount ?? 0,
        };

        return res.status(200).json({
            success: true,
            message: "Profile found",
            profile: profileWithRating
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

export const isActive = async (req, res) => {
    try {
        const { latitude, longitude } = req.body;

        const profileData = await profileModel.findOne({ user: req.user._id });

        if (!profileData) {
            return res.status(404).json({ success: false, message: "Profile not found" });
        }

        if (profileData.status === "busy") {
            return res.status(400).json({
                success: false,
                message: "Cannot change status while busy"
            });
        }

        const newStatus = profileData.status === "active" ? "offline" : "active";
        if (newStatus === "active") {
            const validLatitude = typeof latitude === "number" && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90;
            const validLongitude = typeof longitude === "number" && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
            if (!validLatitude || !validLongitude || (latitude === 0 && longitude === 0)) {
                return res.status(400).json({
                    success: false,
                    message: "A valid location is required before going online"
                });
            }
        }

        profileData.status = newStatus;
        profileData.isAvailable = newStatus === "active";

        if (newStatus === "active") {
            profileData.location = {
                type: "Point",
                coordinates: [longitude, latitude]
            };
            profileData.lastLocationUpdate = Date.now();
        }

        await profileData.save();

        return res.status(200).json({
            success: true,
            status: profileData.status,
            message: `Status changed to ${profileData.status}`
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};