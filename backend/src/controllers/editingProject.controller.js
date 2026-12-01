import mongoose from "mongoose";
import EditingProject from "../models/editingProject.model.js";
import profileModel from "../models/profile.model.js";
import userModel from "../models/user.model.js";
import { getOrCreateConversation } from "../services/chat.services.js";
import {
    canClientCancelEditingProject,
    canProviderSetEditingProjectStatus,
} from "../services/editingProject.services.js";
import { EDITING_PROJECT_CATEGORY_VALUES } from "../constants/serviceCategories.js";

export const createEditingProject = async (req, res) => {
    try {
        const { provider, title, brief, deadline, budget } = req.body;
        if (!mongoose.Types.ObjectId.isValid(provider)) {
            return res.status(400).json({ success: false, message: "Select a valid editor" });
        }
        const projectTitle = typeof title === "string" ? title.trim() : "";
        const projectBrief = typeof brief === "string" ? brief.trim() : "";
        if (projectTitle.length < 3 || projectTitle.length > 120 || projectBrief.length < 10 || projectBrief.length > 3000) {
            return res.status(400).json({ success: false, message: "Add a project title and a brief of 10 to 3000 characters" });
        }

        let parsedDeadline = null;
        if (deadline) {
            parsedDeadline = new Date(`${deadline}T00:00:00`);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (Number.isNaN(parsedDeadline.getTime()) || parsedDeadline < today) {
                return res.status(400).json({ success: false, message: "Choose a future delivery date" });
            }
        }

        let parsedBudget = null;
        if (budget !== undefined && budget !== "" && budget !== null) {
            if (!["number", "string"].includes(typeof budget)) {
                return res.status(400).json({ success: false, message: "Budget must be a valid amount" });
            }
            parsedBudget = Number(budget);
            if (!Number.isFinite(parsedBudget) || parsedBudget < 0 || parsedBudget > 10000000) {
                return res.status(400).json({ success: false, message: "Budget must be between ₹0 and ₹10,000,000" });
            }
        }

        const editor = await userModel.findOne({ _id: provider, role: "getter" }).select("_id");
        const editorProfile = editor
            ? await profileModel.findOne({ user: provider }).select("profession")
            : null;
        if (!editorProfile?.profession.some((profession) => EDITING_PROJECT_CATEGORY_VALUES.includes(profession))) {
            return res.status(404).json({ success: false, message: "Editor profile not found" });
        }
        if (provider.toString() === req.user._id.toString()) {
            return res.status(400).json({ success: false, message: "You cannot request work from yourself" });
        }

        const conversation = await getOrCreateConversation(req.user._id, provider);
        const project = await EditingProject.create({
            client: req.user._id,
            provider,
            conversation: conversation._id,
            title: projectTitle,
            brief: projectBrief,
            deadline: parsedDeadline,
            budget: parsedBudget,
        });
        const result = await EditingProject.findById(project._id)
            .populate("client", "fullname")
            .populate("provider", "fullname");

        return res.status(201).json({
            success: true,
            project: result,
            conversationId: conversation._id,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not create editing project request" });
    }
};

export const getEditingProjects = async (req, res) => {
    try {
        const isClient = req.user.role === "user";
        const projects = await EditingProject.find(isClient ? { client: req.user._id } : { provider: req.user._id })
            .sort({ createdAt: -1 })
            .populate(isClient ? "provider" : "client", "fullname")
            .lean();
        const providers = isClient
            ? projects.map((project) => project.provider?._id).filter(Boolean)
            : [];
        const profiles = await profileModel.find({ user: { $in: providers } }).select("user profileImage").lean();
        const images = new Map(profiles.map((profile) => [profile.user.toString(), profile.profileImage]));

        return res.json({
            success: true,
            projects: projects.map((project) => ({
                ...project,
                providerImage: isClient ? images.get(project.provider?._id.toString()) || "" : "",
            })),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not load editing projects" });
    }
};

export const updateEditingProjectStatus = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid editing project" });
        }
        const { status } = req.body;
        if (!["accepted", "declined", "completed"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid project status" });
        }
        const expectedStatus = status === "completed" ? "accepted" : "pending";
        const project = await EditingProject.findOneAndUpdate(
            { _id: req.params.id, provider: req.user._id, status: expectedStatus },
            { $set: { status } },
            { new: true, runValidators: true }
        );
        if (!project) {
            const existingProject = await EditingProject.findById(req.params.id).select("provider status");
            if (!existingProject) {
                return res.status(404).json({ success: false, message: "Editing project not found" });
            }
            if (existingProject.provider.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: "You cannot update this project" });
            }
            if (!canProviderSetEditingProjectStatus(existingProject.status, status)) {
                return res.status(409).json({ success: false, message: "This project can no longer be updated to that status" });
            }
            return res.status(409).json({ success: false, message: "This project changed before your update could be saved. Refresh and try again." });
        }
        return res.json({ success: true, project });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not update editing project" });
    }
};

export const cancelEditingProject = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid editing project" });
        }
        const project = await EditingProject.findOneAndUpdate(
            { _id: req.params.id, client: req.user._id, status: { $in: ["pending", "accepted"] } },
            { $set: { status: "cancelled" } },
            { new: true, runValidators: true }
        );
        if (!project) {
            const existingProject = await EditingProject.findById(req.params.id).select("client status");
            if (!existingProject) {
                return res.status(404).json({ success: false, message: "Editing project not found" });
            }
            if (existingProject.client.toString() !== req.user._id.toString()) {
                return res.status(403).json({ success: false, message: "You cannot cancel this project" });
            }
            if (!canClientCancelEditingProject(existingProject.status)) {
                return res.status(409).json({ success: false, message: "This project can no longer be cancelled" });
            }
            return res.status(409).json({ success: false, message: "This project changed before cancellation could be saved. Refresh and try again." });
        }
        return res.json({ success: true, project });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not cancel editing project" });
    }
};
