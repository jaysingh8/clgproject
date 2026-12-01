import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/authorize.middleware.js";
import { acceptBooking, createBooking, declineBooking, getNearBy, goAvailable, markBookingCompleted, myBooking, providerBookings } from "../controllers/instantBooking.controller.js";

const router = Router();

// POST /api/booking/nearby — find available professionals near the customer's coordinates.
router.post("/nearby", authenticateUser, authorizeRoles("user"), getNearBy)

// POST /api/booking/create — create an instant booking request.
router.post("/create", authenticateUser, authorizeRoles("user"), createBooking)

// GET /api/booking/my-bookings — list the signed-in customer's instant bookings.
router.get("/my-bookings", authenticateUser, authorizeRoles("user"), myBooking)

// GET /api/booking/provider-bookings — list instant requests for a professional.
router.get("/provider-bookings", authenticateUser, authorizeRoles("getter"), providerBookings);

// PUT /api/booking/accept/:id — accept an instant booking request.
router.put("/accept/:id",authenticateUser,authorizeRoles("getter"), acceptBooking);

// PUT /api/booking/decline/:id — decline an instant booking request.
router.put("/decline/:id", authenticateUser, authorizeRoles("getter"), declineBooking);

// PATCH /api/booking/complete/:id — mark an instant booking as complete.
router.patch("/complete/:id", authenticateUser, authorizeRoles("getter"), markBookingCompleted);

// PATCH /api/booking/go-available — make the professional available for instant bookings.
router.patch("/go-available", authenticateUser, authorizeRoles("getter"), goAvailable);
export default router;