import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import EditingProject from "../models/editingProject.model.js";
import eventModel from "../models/eventBooking.js";
import instantBookingModel from "../models/instantBooking.model.js";
import profileModel from "../models/profile.model.js";
import userModel from "../models/user.model.js";
import { getOrCreateConversation } from "../services/chat.services.js";

const isParticipant = (conversation, userId) =>
    conversation.client.toString() === userId.toString() ||
    conversation.provider.toString() === userId.toString();

export const startConversation = async (req, res) => {
    try {
        const { participantId } = req.body;
        if (!mongoose.Types.ObjectId.isValid(participantId)) {
            return res.status(400).json({ success: false, message: "Invalid participant" });
        }

        let clientId;
        let providerId;
        if (req.user.role === "user") {
            clientId = req.user._id;
            providerId = participantId;

            const provider = await userModel.findOne({
                _id: providerId,
                role: "getter",
            }).select("_id");
            const profile = provider ? await profileModel.findOne({ user: providerId }).select("_id") : null;
            if (!profile) {
                return res.status(404).json({ success: false, message: "Professional not found" });
            }
        } else if (req.user.role === "getter") {
            providerId = req.user._id;
            clientId = participantId;
            const profile = await profileModel.findOne({ user: providerId }).select("_id");
            if (!profile) {
                return res.status(403).json({ success: false, message: "Complete your professional profile first" });
            }

            const client = await userModel.findOne({ _id: clientId, role: "user" }).select("_id");
            if (!client) {
                return res.status(404).json({ success: false, message: "Client not found" });
            }

            const [eventRequest, editingRequest, instantRequest] = await Promise.all([
                eventModel.exists({ user: clientId, provider: providerId }),
                EditingProject.exists({ client: clientId, provider: providerId }),
                instantBookingModel.exists({ user: clientId, provider: profile._id }),
            ]);
            if (!eventRequest && !editingRequest && !instantRequest) {
                return res.status(403).json({
                    success: false,
                    message: "You can message clients who have contacted or booked you",
                });
            }
        } else {
            return res.status(403).json({ success: false, message: "Messaging is not available for this account" });
        }

        if (clientId.toString() === providerId.toString()) {
            return res.status(400).json({ success: false, message: "You cannot message yourself" });
        }

        const conversation = await getOrCreateConversation(clientId, providerId);
        const populatedConversation = await Conversation.findById(conversation._id)
            .populate("client", "fullname profileImage")
            .populate("provider", "fullname profileImage");
        return res.status(200).json({ success: true, conversation: populatedConversation });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not start conversation" });
    }
};

export const getConversations = async (req, res) => {
    try {
        const query = req.user.role === "user"
            ? { client: req.user._id }
            : { provider: req.user._id };
        const conversations = await Conversation.find(query)
            .sort({ lastMessageAt: -1, updatedAt: -1 })
            .limit(100)
            .populate("client", "fullname profileImage")
            .populate("provider", "fullname profileImage")
            .lean();

        const providerIds = conversations.map((conversation) => conversation.provider._id);
        const profiles = await profileModel.find({ user: { $in: providerIds } }).select("user profileImage").lean();
        const imagesByUser = new Map(profiles.map((profile) => [profile.user.toString(), profile.profileImage]));

        const response = conversations.map((conversation) => ({
            ...conversation,
            unreadCount: req.user.role === "user" ? conversation.clientUnreadCount : conversation.providerUnreadCount,
            participant: req.user.role === "user" ? {
                ...conversation.provider,
                profileImage: imagesByUser.get(conversation.provider._id.toString()) || "",
                role: "getter",
            } : {
                ...conversation.client,
                role: "user",
            },
        }));

        return res.json({ success: true, conversations: response });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not load conversations" });
    }
};

export const getConversationMessages = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid conversation" });
        }
        const conversation = await Conversation.findById(req.params.id);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Conversation not found" });
        }
        if (!isParticipant(conversation, req.user._id)) {
            return res.status(403).json({ success: false, message: "You do not have access to this conversation" });
        }

        const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
        const filter = { conversation: conversation._id };
        if (req.query.before) {
            const before = new Date(req.query.before);
            if (Number.isNaN(before.getTime())) {
                return res.status(400).json({ success: false, message: "Invalid message cursor" });
            }
            filter.createdAt = { $lt: before };
        }

        const page = await Message.find(filter)
            .sort({ createdAt: -1 })
            .limit(limit + 1)
            .populate("sender", "fullname");
        const hasMore = page.length > limit;
        const messages = page.slice(0, limit).reverse();

        const unreadField = conversation.client.toString() === req.user._id.toString()
            ? "clientUnreadCount"
            : "providerUnreadCount";
        await Promise.all([
            Message.updateMany(
                { conversation: conversation._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
                { $addToSet: { readBy: req.user._id } }
            ),
            Conversation.updateOne({ _id: conversation._id }, { $set: { [unreadField]: 0 } }),
        ]);

        return res.json({ success: true, messages, hasMore });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not load messages" });
    }
};

export const sendMessage = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid conversation" });
        }
        const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
        if (!text || text.length > 2000) {
            return res.status(400).json({ success: false, message: "Message must be between 1 and 2000 characters" });
        }

        const conversation = await Conversation.findById(req.params.id);
        if (!conversation) {
            return res.status(404).json({ success: false, message: "Conversation not found" });
        }
        if (!isParticipant(conversation, req.user._id)) {
            return res.status(403).json({ success: false, message: "You do not have access to this conversation" });
        }

        const message = await Message.create({
            conversation: conversation._id,
            sender: req.user._id,
            text,
            readBy: [req.user._id],
        });
        const isClient = conversation.client.toString() === req.user._id.toString();
        await Conversation.updateOne(
            { _id: conversation._id },
            {
                $set: {
                    lastMessageText: text.slice(0, 160),
                    lastMessageAt: message.createdAt,
                },
                $inc: { [isClient ? "providerUnreadCount" : "clientUnreadCount"]: 1 },
            }
        );

        const populatedMessage = await Message.findById(message._id).populate("sender", "fullname");
        return res.status(201).json({ success: true, message: populatedMessage });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Could not send message" });
    }
};
