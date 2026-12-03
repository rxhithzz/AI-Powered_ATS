import request from "supertest";
import app from "../app";
import { createTestUser } from "./helpers";

describe("Role-based access control", () => {
  it("returns 403 when a candidate calls POST /jobs", async () => {
    const candidate = await createTestUser("CANDIDATE");

    const res = await request(app)
      .post("/jobs")
      .set("Authorization", `Bearer ${candidate.token}`)
      .send({
        title: "Unauthorized Job",
        description: "Candidates should not be allowed to post jobs.",
        location: "Remote",
        skills: ["TypeScript"],
      });

    expect(res.status).toBe(403);
  });

  it("returns 403 when a recruiter calls POST /candidate/skills", async () => {
    const recruiter = await createTestUser("RECRUITER");

    const res = await request(app)
      .post("/candidate/skills")
      .set("Authorization", `Bearer ${recruiter.token}`)
      .send({ skills: ["TypeScript"] });

    expect(res.status).toBe(403);
  });

  it("returns 401 for unauthenticated requests to protected routes", async () => {
    const responses = await Promise.all([
      request(app).post("/jobs").send({
        title: "No Auth Job",
        description: "Requires recruiter auth.",
        location: "Remote",
        skills: ["Node.js"],
      }),
      request(app).get("/recruiter/jobs"),
      request(app).post("/candidate/skills").send({ skills: ["React"] }),
      request(app).get("/candidate/applications"),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });
});
