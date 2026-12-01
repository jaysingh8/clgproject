import dotenv from "dotenv";

dotenv.config()

if(!process.env.MONGO_URI){
    throw new Error("Mongo_URI is not define")
}
if(!process.env.JWT_SECRET){
    throw new Error("JWT_SECRET is not define")
}

const PORT = Number(process.env.PORT || 3000)

export const config = {
    PORT,
    MONGO_URI : process.env.MONGO_URI,
    JWT_SECRET : process.env.JWT_SECRET,
    GOOGLE_AUTH_API : process.env.GOOGLE_AUTH_API,
    GOOGLE_AUTH_SECRET : process.env.GOOGLE_AUTH_SECRET,
    FRONTEND_URL : (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, ""),
    BACKEND_URL : (process.env.BACKEND_URL || `http://localhost:${PORT}`).replace(/\/+$/, ""),
    IMAGEKIT_PRIVITE_KEY : process.env.IMAGEKIT_PRIVITE_KEY
}
