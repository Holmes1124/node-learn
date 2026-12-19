import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/db.js";
import { redis } from "../src/redis.js";

const app = createApp();
const stamp = Date.now();
const password = "Password1!";
const email = `t_${stamp}_register@test.com`;

describe("POST /auth/register", () => {
  beforeAll(async () => {
    // 连接数据库
    await prisma.$connect();
  });

  afterAll(async () => {
    // 删除测试用户
    await prisma.user.deleteMany({
      where: { email: { startsWith: `t_${stamp}_` } },
    });
    // 断开数据库连接
    await prisma.$disconnect();
    // 断开 Redis 连接
    await redis.quit();
  });

  it("creates a user and returns token", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email, password, name: "Tester" })
      .expect(201);

    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      email,
      name: "Tester",
      role: "USER",
    });
    expect(res.body.user.id).toBeTruthy();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it("rejects duplicate email", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email, password })
      .expect(409);

    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("rejects invalid body", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "not-an-email", password: "short" })
      .expect(400);

    expect(res.body.error.code).toBe("VALIDATION");
  });

  it("normalizes email to lowercase", async () => {
    const mixed = `T_${stamp}_Case@Test.com`;
    const res = await request(app)
      .post("/auth/register")
      .send({ email: mixed, password })
      .expect(201);

    expect(res.body.user.email).toBe(mixed.toLowerCase());
  });
});
