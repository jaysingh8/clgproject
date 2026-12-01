import Router from 'express'
import { profileValidator, providerLocationValidator, providerServicesValidator } from '../validators/getter.validator.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/authorize.middleware.js';
import { getAllProfile, getProfile, getSavedProviders, isActive, portfolio, profile, profileDetail, removeSavedProvider, saveProvider, updateProfileServices, updateProviderDateAvailability, updateProviderLocation } from '../controllers/getter.controller.js';
import multer from 'multer'

const router = Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (_req, file, callback) => {
        if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype)) {
            return callback(new Error("Only JPG, PNG, WEBP, and GIF images are supported"));
        }
        callback(null, true);
    },
})

const handleUploadError = (middleware) => (req, res, next) => {
    middleware(req, res, (error) => {
        if (!error) return next();
        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Each image must be 10 MB or smaller"
            : error.code === "LIMIT_UNEXPECTED_FILE"
                ? "Too many or unexpected image uploads"
                : error.message;
        return res.status(400).json({ success: false, message });
    });
};

const uploadProfileFiles = handleUploadError(upload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "portfolioImages", maxCount: 6 },
]));
const uploadPortfolioFiles = handleUploadError(upload.array("images", 6));

// POST /api/profile — create a professional profile and upload its images.
router.post(
    "/profile",
    authenticateUser,
    authorizeRoles("getter"),
    uploadProfileFiles,
    profileValidator,
    profile
)

// POST /api/portfolio — upload portfolio images for a professional profile.
router.post("/portfolio", authenticateUser, authorizeRoles("getter"), uploadPortfolioFiles, portfolio)
// PATCH /api/profile/categories — update the professional's offered services.
router.patch("/profile/categories", authenticateUser, authorizeRoles("getter"), providerServicesValidator, updateProfileServices)
// PATCH /api/profile/location — update the professional's service area.
router.patch("/profile/location", authenticateUser, authorizeRoles("getter"), providerLocationValidator, updateProviderLocation)
// PATCH /api/profile/date-availability — update a professional's availability for a date.
router.patch("/profile/date-availability", authenticateUser, authorizeRoles("getter"), updateProviderDateAvailability)

// GET /api/getProfile — return the signed-in professional's profile.
router.get("/getProfile", authenticateUser, authorizeRoles("getter"), getProfile)
// GET /api/saved-providers — list saved professionals for the signed-in customer.
router.get("/saved-providers", authenticateUser, authorizeRoles("user"), getSavedProviders)
// POST /api/saved-providers/:id — save a professional to the customer's list.
router.post("/saved-providers/:id", authenticateUser, authorizeRoles("user"), saveProvider)
// DELETE /api/saved-providers/:id — remove a professional from the customer's saved list.
router.delete("/saved-providers/:id", authenticateUser, authorizeRoles("user"), removeSavedProvider)

// GET /api/ — browse public professional profiles.
router.get("/", getAllProfile)
// GET /api/profile/:id — view a public professional profile.
router.get("/profile/:id", profileDetail)

// PATCH /api/isActive — change the professional's instant-booking availability.
router.patch("/isActive", authenticateUser, authorizeRoles("getter"), isActive)

export default router