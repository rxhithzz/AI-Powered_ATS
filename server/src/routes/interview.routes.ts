import { Router } from "express";
import { Role } from "@prisma/client";
import { cancelInterviewController } from "../controllers/interview.controller";
import { requireAuth, requireRole } from "../middleware/auth.middleware";

const router = Router();

// PATCH /interviews/:id/cancel (Requires RECRUITER who owns the job)
router.patch(
  "/:id/cancel",
  requireAuth,
  requireRole(Role.RECRUITER),
  cancelInterviewController
);

export default router;
