import Conversation from "../models/conversation.model.js";

export const getOrCreateConversation = async (clientId, providerId) => {
    try {
        return await Conversation.findOneAndUpdate(
            { client: clientId, provider: providerId },
            { $setOnInsert: { client: clientId, provider: providerId } },
            { new: true, upsert: true, runValidators: true }
        );
    } catch (error) {
        if (error.code !== 11000) throw error;
        return Conversation.findOne({ client: clientId, provider: providerId });
    }
};
