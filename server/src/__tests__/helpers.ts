import request from "supertest";
import app from "../app";

export interface TestUser {
  id: string;
  email: string;
  role: "CANDIDATE" | "RECRUITER";
  token: string;
}

export async function createTestUser(
  role: "CANDIDATE" | "RECRUITER",
  emailPrefix = role.toLowerCase()
): Promise<TestUser> {
  const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const email = `${emailPrefix}_${unique}@test.com`;
  const password = "password123";

  const res = await request(app).post("/auth/register").send({
    email,
    password,
    role,
  });

  if (res.status !== 201) {
    throw new Error(`Failed to create test user (${res.status}): ${JSON.stringify(res.body)}`);
  }

  return {
    id: res.body.user.id,
    email: res.body.user.email,
    role: res.body.user.role,
    token: res.body.token,
  };
}

export async function createTestJob(
  recruiterToken: string,
  overrides: Partial<{
    title: string;
    description: string;
    location: string;
    skills: Array<string | { skill: string; required: boolean }>;
  }> = {}
) {
  const res = await request(app)
    .post("/jobs")
    .set("Authorization", `Bearer ${recruiterToken}`)
    .send({
      title: overrides.title || "Senior Backend Engineer",
      description:
        overrides.description ||
        "Build scalable Express and PostgreSQL APIs for our ATS platform.",
      location: overrides.location || "Remote",
      skills: overrides.skills || ["TypeScript", "Node.js", "PostgreSQL"],
    });

  if (res.status !== 201) {
    throw new Error(`Failed to create test job (${res.status}): ${JSON.stringify(res.body)}`);
  }

  return res.body.job;
}
