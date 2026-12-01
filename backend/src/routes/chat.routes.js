import { Router } from "express";
import {
    getConversationMessages,
    getConversations,
    sendMessage,
    startConversation,
} from "../controllers/chat.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/authorize.middleware.js";

const router = Router();

router.use(authenticateUser, authorizeRoles("user", "getter"));
// GET /api/chat/conversations — list conversations for the signed-in user.
router.get("/conversations", getConversations);
// POST /api/chat/conversations — start a conversation with an eligible participant.
router.post("/conversations", startConversation);
// GET /api/chat/conversations/:id/messages — load messages in a conversation.
router.get("/conversations/:id/messages", getConversationMessages);
// POST /api/chat/conversations/:id/messages — send a message in a conversation.
router.post("/conversations/:id/messages", sendMessage);

export default router;
