import { Router } from "express";
import { getMe, googleCallback, login, logout, register, updateCustomerProfile } from "../controllers/auth.controller.js";
import { customerProfileValidator, loginValidator, registerValidator } from "../validators/auth.validator.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/authorize.middleware.js";
import passport from "passport";
import { config } from "../config/config.js";
import { createGoogleOAuthState, isValidGoogleOAuthState } from "../middleware/googleOAuthState.js";

const router = Router();
const googleOAuthStateCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth/google/callback",
    maxAge: 5 * 60 * 1000,
};

// POST /api/auth/register — create a customer or professional account.
router.post("/register", registerValidator, register)
// POST /api/auth/login — authenticate with email and password.
router.post("/login", loginValidator, login)
// POST /api/auth/logout — clear the current authentication cookie.
router.post("/logout", logout)
// GET /api/auth/getMe — return the authenticated account.
router.get("/getMe", authenticateUser, getMe)
// PATCH /api/auth/profile — update a customer's account details.
router.patch("/profile", authenticateUser, authorizeRoles("user"), customerProfileValidator, updateCustomerProfile)


if (config.GOOGLE_AUTH_API && config.GOOGLE_AUTH_SECRET) {
    // GET /api/auth/google — begin Google OAuth with a random, cookie-bound state value.
    router.get("/google", (req, res, next) => {
        const role = req.query.role === "getter" ? "getter" : "user";
        const state = createGoogleOAuthState();
        res.cookie("googleRegistrationRole", role, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth/google/callback",
            maxAge: 5 * 60 * 1000,
        });
        res.cookie("googleOAuthState", state, googleOAuthStateCookieOptions);
        passport.authenticate("google", { scope: ["profile", "email"], state })(req, res, next);
    })
    // GET /api/auth/google/callback — accept only the browser that started this OAuth flow.
    router.get("/google/callback", (req, res, next) => {
        const expectedState = req.cookies?.googleOAuthState;
        const providedState = req.query.state;
        res.clearCookie("googleOAuthState", googleOAuthStateCookieOptions);

        if (!isValidGoogleOAuthState(providedState, expectedState)) {
            return res.status(403).json({ success: false, message: "Google sign-in state is invalid" });
        }

        return passport.authenticate("google", {
            session: false,
            failureRedirect: `${config.FRONTEND_URL}/login`,
        })(req, res, next);
    }, googleCallback)
} else {
    const googleAuthUnavailable = (_req, res) => res.status(503).json({
        success: false,
        message: "Google sign-in is not configured"
    })
    // GET /api/auth/google — report that Google sign-in is not configured.
    router.get("/google", googleAuthUnavailable)
    // GET /api/auth/google/callback — report that Google sign-in is not configured.
    router.get("/google/callback", googleAuthUnavailable)
}

export default router
