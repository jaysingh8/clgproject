import axios from "axios";
import { API_URL } from "../../../config/api.js";

const authApiInstance = axios.create({
    baseURL: API_URL,
  withCredentials: true,
});

// now accepts FormData directly instead of a plain object with base64 image
export async function profile(formData) {
    const response = await authApiInstance.post("/api/profile", formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
}

export async function portfolio(formData) {
    const response = await authApiInstance.post("/api/portfolio", formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
}

export async function updateProfileServices(profession) {
    const response = await authApiInstance.patch("/api/profile/categories", { profession })
    return response.data
}

export async function updateProviderLocation(location) {
    const response = await authApiInstance.patch("/api/profile/location", location)
    return response.data
}

export async function updateProviderDateAvailability(date, available) {
    const response = await authApiInstance.patch("/api/profile/date-availability", { date, available })
    return response.data
}

export async function getSavedProviders() {
    const response = await authApiInstance.get("/api/saved-providers")
    return response.data
}

export async function saveProvider(profileId) {
    const response = await authApiInstance.post(`/api/saved-providers/${profileId}`)
    return response.data
}

export async function removeSavedProvider(profileId) {
    const response = await authApiInstance.delete(`/api/saved-providers/${profileId}`)
    return response.data
}

export async function getProfile() {
    const response = await authApiInstance.get("/api/getProfile")
    return response.data
}

// now supports pagination
export async function getAllProfile(page = 1, limit = 20, filters = {}) {
     const params = { page, limit }
     Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            params[key] = Array.isArray(value) ? value.join(",") : value
        }
     })
     const response = await authApiInstance.get("/api/", { params })
     return response.data
}

export async function profileDetails(profileId){
    const response = await authApiInstance.get(`/api/profile/${profileId}`)
    return response.data
}

export async function isActive({ latitude, longitude } = {}){
    const response = await authApiInstance.patch("/api/isActive", { latitude, longitude })
    return response.data
}

export default authApiInstance