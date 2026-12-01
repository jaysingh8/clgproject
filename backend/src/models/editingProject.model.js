import mongoose from "mongoose";

const editingProjectSchema = new mongoose.Schema(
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
        conversation: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 120,
        },
        brief: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 3000,
        },
        deadline: {
            type: Date,
            default: null,
        },
        budget: {
            type: Number,
            min: 0,
            max: 10000000,
            default: null,
        },
        status: {
            type: String,
            enum: ["pending", "accepted", "declined", "completed", "cancelled"],
            default: "pending",
        },
    },
    { timestamps: true }
);

editingProjectSchema.index({ client: 1, createdAt: -1 });
editingProjectSchema.index({ provider: 1, createdAt: -1 });

export default mongoose.model("EditingProject", editingProjectSchema);
