import request from "supertest";
import app from "../app";

describe("Auth endpoints", () => {
  it("POST /auth/register succeeds with 201 and returns user + token", async () => {
    const res = await request(app).post("/auth/register").send({
      email: "newuser@test.com",
      password: "password123",
      role: "CANDIDATE",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      email: "newuser@test.com",
      role: "CANDIDATE",
    });
  });

  it("POST /auth/register returns 409 for duplicate email", async () => {
    await request(app).post("/auth/register").send({
      email: "dup@test.com",
      password: "password123",
      role: "RECRUITER",
    });

    const res = await request(app).post("/auth/register").send({
      email: "dup@test.com",
      password: "password123",
      role: "RECRUITER",
    });

    expect(res.status).toBe(409);
  });

  it("POST /auth/login returns 401 for wrong password", async () => {
    await request(app).post("/auth/register").send({
      email: "logincheck@test.com",
      password: "correctpassword",
      role: "CANDIDATE",
    });

    const res = await request(app).post("/auth/login").send({
      email: "logincheck@test.com",
      password: "wrongpassword",
    });

    expect(res.status).toBe(401);
  });

  it("GET /auth/me returns 401 without a token and 200 with a valid token", async () => {
    const unauthRes = await request(app).get("/auth/me");
    expect(unauthRes.status).toBe(401);

    const registerRes = await request(app).post("/auth/register").send({
      email: "me@test.com",
      password: "password123",
      role: "CANDIDATE",
    });

    const authRes = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${registerRes.body.token}`);

    expect(authRes.status).toBe(200);
    expect(authRes.body.success).toBe(true);
    expect(authRes.body.user.email).toBe("me@test.com");
  });
});
