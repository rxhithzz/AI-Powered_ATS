import request from "supertest";
import app from "../app";
import { createTestJob, createTestUser } from "./helpers";

describe("Applications and ranking endpoints", () => {
  it("POST /jobs/:id/apply succeeds (201) and duplicate apply returns 409", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const candidate = await createTestUser("CANDIDATE");
    const job = await createTestJob(recruiter.token, {
      skills: ["TypeScript", "Node.js"],
    });

    const firstApply = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    expect(firstApply.status).toBe(201);
    expect(firstApply.body.success).toBe(true);
    expect(firstApply.body.application.jobId).toBe(job.id);
    expect(firstApply.body.application.candidateId).toBe(candidate.id);

    const duplicateApply = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${candidate.token}`);

    expect(duplicateApply.status).toBe(409);
  });

  it("candidate skills affect matchScore and owner lists applicants sorted by matchScore desc", async () => {
    const ownerRecruiter = await createTestUser("RECRUITER", "owner");
    const otherRecruiter = await createTestUser("RECRUITER", "other");
    const lowMatchCandidate = await createTestUser("CANDIDATE", "low");
    const highMatchCandidate = await createTestUser("CANDIDATE", "high");

    const job = await createTestJob(ownerRecruiter.token, {
      skills: [
        { skill: "TypeScript", required: true },
        { skill: "PostgreSQL", required: true },
        { skill: "Docker", required: false },
      ],
    });

    // High-match candidate adds all matching skills
    await request(app)
      .post("/candidate/skills")
      .set("Authorization", `Bearer ${highMatchCandidate.token}`)
      .send({ skills: ["TypeScript", "PostgreSQL", "Docker"] });

    // Low-match candidate adds only one optional skill
    await request(app)
      .post("/candidate/skills")
      .set("Authorization", `Bearer ${lowMatchCandidate.token}`)
      .send({ skills: ["Docker"] });

    const lowApply = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${lowMatchCandidate.token}`);
    const highApply = await request(app)
      .post(`/jobs/${job.id}/apply`)
      .set("Authorization", `Bearer ${highMatchCandidate.token}`);

    expect(lowApply.status).toBe(201);
    expect(highApply.status).toBe(201);
    expect(highApply.body.application.matchScore).toBeGreaterThan(
      lowApply.body.application.matchScore
    );
    expect(highApply.body.application.matchScore).toBe(100);

    // Owner recruiter can list applicants sorted by matchScore desc
    const listRes = await request(app)
      .get(`/jobs/${job.id}/applicants`)
      .set("Authorization", `Bearer ${ownerRecruiter.token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.applicants).toHaveLength(2);
    expect(listRes.body.applicants[0].candidateId).toBe(highMatchCandidate.id);
    expect(listRes.body.applicants[1].candidateId).toBe(lowMatchCandidate.id);
    expect(listRes.body.applicants[0].matchScore).toBeGreaterThanOrEqual(
      listRes.body.applicants[1].matchScore
    );

    // A different recruiter gets 403 on that list
    const forbiddenRes = await request(app)
      .get(`/jobs/${job.id}/applicants`)
      .set("Authorization", `Bearer ${otherRecruiter.token}`);

    expect(forbiddenRes.status).toBe(403);
  });
});
