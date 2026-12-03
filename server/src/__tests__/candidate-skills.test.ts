import request from "supertest";
import app from "../app";
import { createTestUser } from "./helpers";

describe("Candidate skills endpoints", () => {
  it("POST /candidate/skills then GET /candidate/skills returns the skill", async () => {
    const candidate = await createTestUser("CANDIDATE");

    const postRes = await request(app)
      .post("/candidate/skills")
      .set("Authorization", `Bearer ${candidate.token}`)
      .send({ skills: ["Docker"] });

    expect(postRes.status).toBe(200);
    expect(postRes.body.success).toBe(true);

    const getRes = await request(app)
      .get("/candidate/skills")
      .set("Authorization", `Bearer ${candidate.token}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.skills).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          skill: "Docker",
          source: "MANUAL",
        }),
      ])
    );
  });

  it("DELETE /candidate/skills/:id removes a manual skill (200)", async () => {
    const candidate = await createTestUser("CANDIDATE");

    const postRes = await request(app)
      .post("/candidate/skills")
      .set("Authorization", `Bearer ${candidate.token}`)
      .send({ skills: ["Kubernetes"] });

    const createdSkill = postRes.body.skills.find((s: any) => s.skill === "Kubernetes");
    expect(createdSkill).toBeDefined();

    const delRes = await request(app)
      .delete(`/candidate/skills/${createdSkill.id}`)
      .set("Authorization", `Bearer ${candidate.token}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    const getRes = await request(app)
      .get("/candidate/skills")
      .set("Authorization", `Bearer ${candidate.token}`);

    expect(getRes.body.skills.some((s: any) => s.id === createdSkill.id)).toBe(false);
  });

  it("DELETE /candidate/skills/:id returns 404 when deleting another candidate's skill", async () => {
    const owner = await createTestUser("CANDIDATE", "owner");
    const other = await createTestUser("CANDIDATE", "other");

    const postRes = await request(app)
      .post("/candidate/skills")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ skills: ["GraphQL"] });

    const ownerSkill = postRes.body.skills.find((s: any) => s.skill === "GraphQL");
    expect(ownerSkill).toBeDefined();

    const delRes = await request(app)
      .delete(`/candidate/skills/${ownerSkill.id}`)
      .set("Authorization", `Bearer ${other.token}`);

    expect(delRes.status).toBe(404);
  });
});
