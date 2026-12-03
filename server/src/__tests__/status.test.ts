import request from "supertest";
import app from "../app";
import { prisma } from "../lib/prisma";
import { createTestJob, createTestUser } from "./helpers";

describe("Application status update endpoint", () => {
  it("PATCH /applications/:id/status updates status to SHORTLISTED (200) and writes ApplicationEvent", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    const applicationId = applyRes.body.application.id;

    const statusRes = await request(app)
      .patch(`/applications/${applicationId}/status`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({ status: "SHORTLISTED" });

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.success).toBe(true);
    expect(statusRes.body.application.status).toBe("SHORTLISTED");

    const events = await prisma.applicationEvent.findMany({
      where: { applicationId },
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      applicationId,
      fromStatus: "APPLIED",
      toStatus: "SHORTLISTED",
      actorId: recruiter.id,
    });
  });

  it("PATCH /applications/:id/status returns 400 for an invalid status", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    const res = await request(app)
      .patch(`/applications/${applyRes.body.application.id}/status`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({ status: "NOT_A_VALID_STATUS" });

    expect(res.status).toBe(400);
  });

  it("PATCH /applications/:id/status returns 403 for a different recruiter", async () => {
    const ownerRecruiter = await createTestUser("RECRUITER", "owner");
    const otherRecruiter = await createTestUser("RECRUITER", "other");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(ownerRecruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    const res = await request(app)
      .patch(`/applications/${applyRes.body.application.id}/status`)
      .set("Authorization", `Bearer ${otherRecruiter.token}`)
      .send({ status: "REVIEWING" });

    expect(res.status).toBe(403);
  });
});
