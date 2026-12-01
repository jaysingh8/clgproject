import http from 'http'
import app from "./src/app.js"

import  { config } from "./src/config/config.js"
import connectDB from "./src/config/db.js"
import { expirePendingBookings } from "./src/controllers/instantBooking.controller.js"

const server = http.createServer(app);

const startServer = async () => {
    await connectDB()

    setInterval(() => {
        expirePendingBookings().catch((error) => {
            console.error("Booking expiry check failed:", error);
        });
    }, 60_000);

    server.listen(config.PORT, () => {
        console.log(`server is running at port : ${config.PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Failed to start server:", error)
    process.exitCode = 1
})

