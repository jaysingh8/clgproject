import { Router } from "express";
import {
    cancelEditingProject,
    createEditingProject,
    getEditingProjects,
    updateEditingProjectStatus,
} from "../controllers/editingProject.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/authorize.middleware.js";

const router = Router();

router.use(authenticateUser);
// GET /api/editing-projects/mine — list editing requests created by a customer.
router.get("/mine", authorizeRoles("user"), getEditingProjects);
// GET /api/editing-projects/provider — list editing requests assigned to a professional.
router.get("/provider", authorizeRoles("getter"), getEditingProjects);
// POST /api/editing-projects — create a customer editing request.
router.post("/", authorizeRoles("user"), createEditingProject);
// PATCH /api/editing-projects/:id/provider-status — update a professional's project status.
router.patch("/:id/provider-status", authorizeRoles("getter"), updateEditingProjectStatus);
// PATCH /api/editing-projects/:id/cancel — cancel a customer's editing request.
router.patch("/:id/cancel", authorizeRoles("user"), cancelEditingProject);

export default router;
