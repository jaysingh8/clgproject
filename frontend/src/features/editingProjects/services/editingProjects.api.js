import axios from "axios";
import { API_URL } from "../../../config/api.js";

const editingProjectsApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

export async function createEditingProject(payload) {
  const response = await editingProjectsApi.post("/api/editing-projects", payload);
  return response.data;
}

export async function getEditingProjects(isProvider) {
  const response = await editingProjectsApi.get(`/api/editing-projects/${isProvider ? "provider" : "mine"}`);
  return response.data;
}

export async function updateEditingProjectStatus(projectId, status) {
  const response = await editingProjectsApi.patch(`/api/editing-projects/${projectId}/provider-status`, { status });
  return response.data;
}

export async function cancelEditingProject(projectId) {
  const response = await editingProjectsApi.patch(`/api/editing-projects/${projectId}/cancel`);
  return response.data;
}
