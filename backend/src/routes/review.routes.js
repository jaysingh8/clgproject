import { Router } from "express";
import { createReview, getMyReviews } from "../controllers/review.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/authorize.middleware.js";

const router = Router();

// GET /api/reviews/mine — list the signed-in customer's submitted reviews.
router.get("/mine", authenticateUser, authorizeRoles("user"), getMyReviews);
// POST /api/reviews — submit a review for an eligible professional.
router.post("/", authenticateUser, authorizeRoles("user"), createReview);

export default router;
