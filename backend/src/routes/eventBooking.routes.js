import { Router } from 'express';
import { acceptBooking, completeEventBooking, createBooking, declineBooking, eventBooking, myBooking, providerBookings } from '../controllers/eventBooking.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/authorize.middleware.js';

const router = Router();

// GET /api/events/eventBooking — list event booking options.
router.get('/eventBooking', eventBooking);

// POST /api/events/create-booking — create an event booking request as a customer.
router.post('/create-booking', authenticateUser, authorizeRoles('user'), createBooking);

// GET /api/events/my-booking — list the signed-in customer's event bookings.
router.get('/my-booking', authenticateUser, authorizeRoles('user'), myBooking);
// GET /api/events/provider-bookings — list event booking requests for a professional.
router.get('/provider-bookings', authenticateUser, authorizeRoles('getter'), providerBookings);
// PATCH /api/events/accept/:id — accept an event booking as a professional.
router.patch('/accept/:id', authenticateUser, authorizeRoles('getter'), acceptBooking);
// PATCH /api/events/decline/:id — decline an event booking as a professional.
router.patch('/decline/:id', authenticateUser, authorizeRoles('getter'), declineBooking);
// PATCH /api/events/complete/:id — mark an event booking as complete.
router.patch('/complete/:id', authenticateUser, authorizeRoles('getter'), completeEventBooking);



export default router;