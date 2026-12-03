import { Router } from "express";
import { Role } from "@prisma/client";
import { updateApplicationStatusController } from "../controllers/application.controller";
import {
  getApplicationInterviewsController,
  scheduleInterviewController,
} from "../controllers/interview.controller";
import { requireAuth, requireRole } from "../middleware/auth.middleware";
import { validateBody } from "../middleware/validate.middleware";
import { updateApplicationStatusSchema } from "../validations/application.validation";
import { scheduleInterviewSchema } from "../validations/interview.validation";

const router = Router();

// PATCH /applications/:id/status (Requires RECRUITER who owns the job)
router.patch(
  "/:id/status",
  requireAuth,
  requireRole(Role.RECRUITER),
  validateBody(updateApplicationStatusSchema),
  updateApplicationStatusController
);

// POST /applications/:id/interviews (Requires RECRUITER who owns the job)
router.post(
  "/:id/interviews",
  requireAuth,
  requireRole(Role.RECRUITER),
  validateBody(scheduleInterviewSchema),
  scheduleInterviewController
);

// GET /applications/:id/interviews (Visible to owner RECRUITER and applicant CANDIDATE)
router.get(
  "/:id/interviews",
  requireAuth,
  getApplicationInterviewsController
);

export default router;

