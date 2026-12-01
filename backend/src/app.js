import express, { urlencoded } from "express";
import authRouter from "./routes/auth.route.js"
import cookieParser from "cookie-parser";
import passport from 'passport'
import { Strategy as GoogleStrategy} from 'passport-google-oauth20'
import cors from "cors"
import { config } from "./config/config.js";
import getterRouter from './routes/getter.routes.js'
import instantBookingRouter from './routes/instantBooking.route.js'

import eventRoute from './routes/eventBooking.routes.js'
import reviewRouter from './routes/review.routes.js'
import chatRouter from './routes/chat.routes.js'
import editingProjectRouter from './routes/editingProject.routes.js'
import { createTrustedOriginMiddleware } from "./middleware/trustedOrigin.middleware.js";

const app = express()

app.use(cors({
    origin: config.FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "DELETE","PATCH"],
  credentials: true

}))
// CORS does not block HTML form submissions; validate the origin on every state-changing request.
app.use(createTrustedOriginMiddleware(config.FRONTEND_URL))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())


/*
Google auth
*/

app.use(passport.initialize())

if (config.GOOGLE_AUTH_API && config.GOOGLE_AUTH_SECRET) {
  passport.use(new GoogleStrategy({
    clientID: config.GOOGLE_AUTH_API,
    clientSecret: config.GOOGLE_AUTH_SECRET,
    callbackURL: `${config.BACKEND_URL}/api/auth/google/callback`
  }, (accessToken, refreshToken, profile, done) => {
    return done(null, profile)
  }))
}


/*
Api
*/
app.use("/api/auth",authRouter)
app.use("/api/events",eventRoute)
app.use("/api/reviews", reviewRouter)
app.use("/api/chat", chatRouter)
app.use("/api/editing-projects", editingProjectRouter)
app.use("/api",getterRouter)
app.use("/api/booking", instantBookingRouter)

export default app;
