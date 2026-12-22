process.env.DB_HOST = "127.0.0.1";
process.env.DB_USER = "test";
process.env.DB_PASSWORD = "test";
process.env.DB_NAME = "test";
process.env.JWT_SECRET = "test-secret";

import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

test("health endpoint is reachable", async () => {
  const response = await request(createApp()).get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
});

test("unknown API routes return a not-found response", async () => {
  const response = await request(createApp()).get("/api/does-not-exist");
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
});

test("protected routes reject missing authentication", async () => {
  const response = await request(createApp()).get("/api/projects");
  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});
