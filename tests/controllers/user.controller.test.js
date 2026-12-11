const mongoose = require("mongoose");
const os = require("node:os");
const express = require("express");
const jwt = require("jsonwebtoken");

process.env.JWT_ACCESS_TOKEN = process.env.JWT_ACCESS_TOKEN || "test_access_secret";

const User = require("../../models/User");
const userRoutes = require("../../routes/user.route");
const errorHandler = require("../../middleware/errorHandler");

const TEST_DB_URI =
  process.env.MONGO_TEST_URI || "mongodb://127.0.0.1:27017/ecommerce_test";

const PASSWORD = "Test@12345";
const FAKE_ID = "000000000000000000000000";

let server;
let baseUrl;
let admin;
let customer;
let adminToken;
let customerToken;

const makeToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_ACCESS_TOKEN, {
    expiresIn: "1h",
  });

const api = async (method, path, { token, body } = {}) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}/api/users${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

let counter = 0;
const createUser = (overrides = {}) => {
  counter += 1;
  return User.create({
    username: `user${counter}`,
    email: `user${counter}@example.com`,
    password: PASSWORD,
    isVerified: true,
    ...overrides,
  });
};

beforeAll(async () => {
  await mongoose.connect(TEST_DB_URI, { runtimeAdapters: { os } });
  await User.init();

  const app = express();
  app.use(express.json());
  app.use("/api/users", userRoutes);
  app.use(errorHandler);

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(async () => {
  await User.deleteMany({});
  admin = await createUser({ username: "admin1", email: "admin1@example.com", role: "admin" });
  customer = await createUser({ username: "customer1", email: "customer1@example.com" });
  adminToken = makeToken(admin);
  customerToken = makeToken(customer);
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.connection.close();
  await new Promise((resolve) => server.close(resolve));
});

jest.spyOn(console, "error").mockImplementation(() => {});

describe("protection for all admin user routes", () => {
  const routes = [
    ["GET", "/all"],
    ["GET", `/${FAKE_ID}`],
    ["POST", "/add"],
    ["PATCH", `/${FAKE_ID}`],
    ["DELETE", `/${FAKE_ID}`],
  ];

  test.each(routes)("%s %s without token returns 401", async (method, path) => {
    const res = await api(method, path);
    expect(res.status).toBe(401);
  });

  test.each(routes)("%s %s with customer token returns 403", async (method, path) => {
    const res = await api(method, path, { token: customerToken });
    expect(res.status).toBe(403);
  });

  test("invalid token returns 401", async () => {
    const res = await api("GET", "/all", { token: "not.a.real.token" });
    expect(res.status).toBe(401);
  });

  test("unverified admin returns 403", async () => {
    const unverified = await createUser({ role: "admin", isVerified: false });
    const res = await api("GET", "/all", { token: makeToken(unverified) });
    expect(res.status).toBe(403);
  });
});

describe("GET /users/all", () => {
  test("admin gets all users", async () => {
    const res = await api("GET", "/all", { token: adminToken });
    expect(res.status).toBe(200);
    expect(res.data.results).toBe(2);
    expect(res.data.users).toHaveLength(2);
  });

  test("no password or refreshTokens in the response", async () => {
    const res = await api("GET", "/all", { token: adminToken });
    res.data.users.forEach((user) => {
      expect(user.password).toBeUndefined();
      expect(user.refreshTokens).toBeUndefined();
    });
  });
});

describe("GET /users/:id", () => {
  test("admin gets one user", async () => {
    const res = await api("GET", `/${customer._id}`, { token: adminToken });
    expect(res.status).toBe(200);
    expect(res.data.user.email).toBe("customer1@example.com");
    expect(res.data.user.password).toBeUndefined();
  });

  test("invalid id returns 400", async () => {
    const res = await api("GET", "/123", { token: adminToken });
    expect(res.status).toBe(400);
  });

  test("valid id that does not exist returns 404", async () => {
    const res = await api("GET", `/${FAKE_ID}`, { token: adminToken });
    expect(res.status).toBe(404);
  });
});

describe("POST /users/add", () => {
  const newUser = () => ({
    username: "newuser1",
    email: "newuser1@example.com",
    password: PASSWORD,
  });

  test("admin creates a user (201) without password in response", async () => {
    const res = await api("POST", "/add", { token: adminToken, body: newUser() });
    expect(res.status).toBe(201);
    expect(res.data.user.password).toBeUndefined();
    expect(res.data.user.isVerified).toBe(true);
    expect(res.data.user.role).toBe("customer");
  });

  test("password is stored hashed", async () => {
    await api("POST", "/add", { token: adminToken, body: newUser() });
    const saved = await User.findOne({ email: "newuser1@example.com" }).select("+password");
    expect(saved.password).not.toBe(PASSWORD);
    expect(saved.password.startsWith("$2")).toBe(true);
  });

  test("admin can create another admin", async () => {
    const res = await api("POST", "/add", {
      token: adminToken,
      body: { ...newUser(), role: "admin" },
    });
    expect(res.status).toBe(201);
    expect(res.data.user.role).toBe("admin");
  });

  test("same email again returns 409 and no duplicate is created", async () => {
    await api("POST", "/add", { token: adminToken, body: newUser() });
    const res = await api("POST", "/add", {
      token: adminToken,
      body: { ...newUser(), username: "otheruser" },
    });
    expect(res.status).toBe(409);
    expect(await User.countDocuments({ email: "newuser1@example.com" })).toBe(1);
  });

  test("same username with different email returns 409", async () => {
    await api("POST", "/add", { token: adminToken, body: newUser() });
    const res = await api("POST", "/add", {
      token: adminToken,
      body: { ...newUser(), email: "other@example.com" },
    });
    expect(res.status).toBe(409);
  });

  test("same email in capital letters returns 409", async () => {
    await api("POST", "/add", { token: adminToken, body: newUser() });
    const res = await api("POST", "/add", {
      token: adminToken,
      body: { ...newUser(), username: "otheruser", email: "NewUser1@Example.com" },
    });
    expect(res.status).toBe(409);
  });

  test.each([
    ["missing username", { username: undefined }],
    ["missing email", { email: undefined }],
    ["missing password", { password: undefined }],
    ["weak password", { password: "abc" }],
    ["invalid email", { email: "test@" }],
    ["username with space", { username: "Ahmed Test" }],
    ["role that does not exist", { role: "boss" }],
  ])("%s returns 400", async (name, change) => {
    const res = await api("POST", "/add", {
      token: adminToken,
      body: { ...newUser(), ...change },
    });
    expect(res.status).toBe(400);
    expect(res.data.message).toBe("Validation failed.");
    expect(await User.countDocuments({ username: "newuser1" })).toBe(0);
  });
});

describe("PATCH /users/:id", () => {
  test("admin changes a user's role", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { role: "seller" },
    });
    expect(res.status).toBe(200);
    const saved = await User.findById(customer._id);
    expect(saved.role).toBe("seller");
  });

  test("admin changes username and email", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { username: "renamed1", email: "Renamed1@Example.com" },
    });
    expect(res.status).toBe(200);
    const saved = await User.findById(customer._id);
    expect(saved.username).toBe("renamed1");
    expect(saved.email).toBe("renamed1@example.com");
  });

  test("changing only the email works even if an old user has no username", async () => {
    await User.collection.insertOne({ email: "old@example.com", role: "customer" });
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { email: "brandnew1@example.com" },
    });
    expect(res.status).toBe(200);
    const saved = await User.findById(customer._id);
    expect(saved.email).toBe("brandnew1@example.com");
  });

  test("admin can unverify a user", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { isVerified: false },
    });
    expect(res.status).toBe(200);
    const saved = await User.findById(customer._id);
    expect(saved.isVerified).toBe(false);
  });

  test("password in body is ignored", async () => {
    const before = await User.findById(customer._id).select("+password");
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { password: "Hack@1234", phone: "01011111111" },
    });
    expect(res.status).toBe(200);
    const after = await User.findById(customer._id).select("+password");
    expect(after.password).toBe(before.password);
  });

  test("empty body returns 400", async () => {
    const res = await api("PATCH", `/${customer._id}`, { token: adminToken, body: {} });
    expect(res.status).toBe(400);
  });

  test("only unknown fields returns 400", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { password: "Hack@1234" },
    });
    expect(res.status).toBe(400);
  });

  test("response has no password", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { phone: "01012345678" },
    });
    expect(res.status).toBe(200);
    expect(res.data.user.password).toBeUndefined();
  });

  test.each([
    ["role that does not exist", { role: "boss" }],
    ["username with space", { username: "Ahmed Test" }],
    ["invalid email", { email: "test@" }],
  ])("%s returns 400 and nothing changes", async (name, change) => {
    const res = await api("PATCH", `/${customer._id}`, { token: adminToken, body: change });
    expect(res.status).toBe(400);
    const saved = await User.findById(customer._id);
    expect(saved.role).toBe("customer");
    expect(saved.username).toBe("customer1");
    expect(saved.email).toBe("customer1@example.com");
  });

  test("email of another user returns 409", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { email: "admin1@example.com" },
    });
    expect(res.status).toBe(409);
  });

  test("username of another user returns 409", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { username: "admin1" },
    });
    expect(res.status).toBe(409);
  });

  test("keeping the same own email is allowed", async () => {
    const res = await api("PATCH", `/${customer._id}`, {
      token: adminToken,
      body: { email: "customer1@example.com" },
    });
    expect(res.status).toBe(200);
  });

  test("admin cannot change own role", async () => {
    const res = await api("PATCH", `/${admin._id}`, {
      token: adminToken,
      body: { role: "customer" },
    });
    expect(res.status).toBe(400);
    const saved = await User.findById(admin._id);
    expect(saved.role).toBe("admin");
  });

  test("invalid id returns 400", async () => {
    const res = await api("PATCH", "/123", { token: adminToken, body: { role: "seller" } });
    expect(res.status).toBe(400);
  });

  test("valid id that does not exist returns 404", async () => {
    const res = await api("PATCH", `/${FAKE_ID}`, {
      token: adminToken,
      body: { role: "seller" },
    });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /users/:id", () => {
  test("admin deletes a user", async () => {
    const res = await api("DELETE", `/${customer._id}`, { token: adminToken });
    expect(res.status).toBe(200);
    expect(await User.findById(customer._id)).toBeNull();
  });

  test("deleting the same user twice returns 404", async () => {
    await api("DELETE", `/${customer._id}`, { token: adminToken });
    const res = await api("DELETE", `/${customer._id}`, { token: adminToken });
    expect(res.status).toBe(404);
  });

  test("admin cannot delete own account", async () => {
    const res = await api("DELETE", `/${admin._id}`, { token: adminToken });
    expect(res.status).toBe(400);
    expect(await User.findById(admin._id)).not.toBeNull();
  });

  test("invalid id returns 400", async () => {
    const res = await api("DELETE", "/123", { token: adminToken });
    expect(res.status).toBe(400);
  });

  test("valid id that does not exist returns 404", async () => {
    const res = await api("DELETE", `/${FAKE_ID}`, { token: adminToken });
    expect(res.status).toBe(404);
  });

  test("customer cannot delete and the user stays", async () => {
    const res = await api("DELETE", `/${admin._id}`, { token: customerToken });
    expect(res.status).toBe(403);
    expect(await User.findById(admin._id)).not.toBeNull();
  });
});
