import request from "supertest";
import app from "../app";
import { createTestJob, createTestUser } from "./helpers";

function futureIso(hoursFromNow: number): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

describe("Interview scheduling endpoints", () => {
  it("POST /applications/:id/interviews allows job-owning recruiter to schedule (201)", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);
    const applicationId = applyRes.body.application.id;

    const scheduledAt = futureIso(24);
    const res = await request(app)
      .post(`/applications/${applicationId}/interviews`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        scheduledAt,
        durationMinutes: 45,
        location: "https://meet.example.com/room-1",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.interview).toMatchObject({
      applicationId,
      durationMinutes: 45,
      location: "https://meet.example.com/room-1",
      status: "SCHEDULED",
    });
  });

  it("POST /applications/:id/interviews returns 400 for a past date", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);
    const applicationId = applyRes.body.application.id;

    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = await request(app)
      .post(`/applications/${applicationId}/interviews`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        scheduledAt: pastIso,
        durationMinutes: 30,
        location: "Zoom",
      });

    expect(res.status).toBe(400);
  });

  it("POST /applications/:id/interviews returns 409 for an overlapping SCHEDULED interview", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate1 = await createTestUser("CANDIDATE", "cand1");
    const candidate2 = await createTestUser("CANDIDATE", "cand2");
    const job = await createTestJob(recruiter.token);

    const app1 = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate1.token}`);
    const app2 = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate2.token}`);

    const baseTime = futureIso(48);
    const firstRes = await request(app)
      .post(`/applications/${app1.body.application.id}/interviews`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        scheduledAt: baseTime,
        durationMinutes: 60,
        location: "Room A",
      });
    expect(firstRes.status).toBe(201);

    // Overlap: 30 minutes after baseTime
    const overlapTime = new Date(new Date(baseTime).getTime() + 30 * 60 * 1000).toISOString();
    const secondRes = await request(app)
      .post(`/applications/${app2.body.application.id}/interviews`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        scheduledAt: overlapTime,
        durationMinutes: 30,
        location: "Room B",
      });

    expect(secondRes.status).toBe(409);
  });

  it("POST /applications/:id/interviews returns 403 when a candidate tries to schedule", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    const res = await request(app)
      .post(`/applications/${applyRes.body.application.id}/interviews`)
      .set("Authorization", `Bearer ${candidate.token}`)
      .send({
        scheduledAt: futureIso(72),
        durationMinutes: 30,
        location: "Google Meet",
      });

    expect(res.status).toBe(403);
  });

  it("GET /applications/:id/interviews allows candidate to view their own interview", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const otherCandidate = await createTestUser("CANDIDATE", "other");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);
    const applicationId = applyRes.body.application.id;

    await request(app)
      .post(`/applications/${applicationId}/interviews`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        scheduledAt: futureIso(96),
        durationMinutes: 45,
        location: "https://meet.example.com/cand",
      });

    const candidateView = await request(app)
      .get(`/applications/${applicationId}/interviews`)
      .set("Authorization", `Bearer ${candidate.token}`);

    expect(candidateView.status).toBe(200);
    expect(candidateView.body.interviews).toHaveLength(1);
    expect(candidateView.body.interviews[0].location).toBe("https://meet.example.com/cand");

    const otherView = await request(app)
      .get(`/applications/${applicationId}/interviews`)
      .set("Authorization", `Bearer ${otherCandidate.token}`);

    expect(otherView.status).toBe(403);
  });

  it("PATCH /interviews/:id/cancel sets status to CANCELLED for owner recruiter", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token);

    const applyRes = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    const scheduleRes = await request(app)
      .post(`/applications/${applyRes.body.application.id}/interviews`)
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        scheduledAt: futureIso(120),
        durationMinutes: 30,
        location: "Office 4B",
      });

    const interviewId = scheduleRes.body.interview.id;

    const cancelRes = await request(app)
      .patch(`/interviews/${interviewId}/cancel`)
      .set("Authorization", `Bearer ${recruiter.token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);
    expect(cancelRes.body.interview.status).toBe("CANCELLED");
  });
});
