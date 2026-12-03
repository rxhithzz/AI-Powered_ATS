import request from "supertest";
import app from "../app";
import { createTestJob, createTestUser } from "./helpers";

describe("Jobs endpoints", () => {
  it("POST /jobs allows a recruiter to create a job (201)", async () => {
    const recruiter = await createTestUser("RECRUITER");

    const res = await request(app)
      .post("/jobs")
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({
        title: "Full Stack Engineer",
        description: "Work on Next.js frontend and Express backend.",
        location: "Remote",
        skills: ["TypeScript", "Next.js", "PostgreSQL"],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.job).toMatchObject({
      title: "Full Stack Engineer",
      location: "Remote",
      recruiterId: recruiter.id,
    });
    expect(res.body.job.skills).toHaveLength(3);
  });

  it("GET /jobs is public and returns 200 without a token", async () => {
    const recruiter = await createTestUser("RECRUITER");
    await createTestJob(recruiter.token, { title: "Public Listing Job" });

    const res = await request(app).get("/jobs");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.jobs)).toBe(true);
    expect(res.body.jobs.some((j: any) => j.title === "Public Listing Job")).toBe(true);
  });

  it("GET /jobs/:id returns the job details", async () => {
    const recruiter = await createTestUser("RECRUITER");
    const created = await createTestJob(recruiter.token, { title: "Platform Engineer" });

    const res = await request(app).get(`/jobs/${created.id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.job.id).toBe(created.id);
    expect(res.body.job.title).toBe("Platform Engineer");
  });
});
