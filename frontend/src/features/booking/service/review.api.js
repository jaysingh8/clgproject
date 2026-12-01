import axios from "axios";
import { API_URL } from "../../../config/api.js";

const reviewApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

export async function getMyReviews() {
  const response = await reviewApi.get("/api/reviews/mine");
  return response.data;
}

export async function createReview(payload) {
  const response = await reviewApi.post("/api/reviews", payload);
  return response.data;
}
