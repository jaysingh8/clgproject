import axios from "axios";
import { API_URL } from "../../../config/api.js";

const chatApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

export async function startConversation(participantId) {
  const response = await chatApi.post("/api/chat/conversations", { participantId });
  return response.data;
}

export async function getConversations() {
  const response = await chatApi.get("/api/chat/conversations");
  return response.data;
}

export async function getMessages(conversationId, params = {}) {
  const response = await chatApi.get(`/api/chat/conversations/${conversationId}/messages`, { params });
  return response.data;
}

export async function sendMessage(conversationId, text) {
  const response = await chatApi.post(`/api/chat/conversations/${conversationId}/messages`, { text });
  return response.data;
}
