import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
    {
        client: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        provider: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        lastMessageText: {
            type: String,
            default: "",
            maxlength: 160,
        },
        lastMessageAt: {
            type: Date,
            default: Date.now,
        },
        clientUnreadCount: {
            type: Number,
            default: 0,
        },
        providerUnreadCount: {
            type: Number,
            default: 0,
        },
    },
    { timestamps: true }
);

conversationSchema.index({ client: 1, provider: 1 }, { unique: true });

export default mongoose.model("Conversation", conversationSchema);
