const assert = require("node:assert/strict");
const test = require("node:test");

process.env.MASTER_ADMIN_EMAIL = "master-seed-test@example.test";
process.env.MASTER_ADMIN_PASSWORD = "temporary-test-password";
process.env.JWT_SECRET = "test-jwt-secret";

const { login } = require("../controllers/auth.controller");

test("master admin login uses environment credentials", async () => {
  let response;
  const res = {
    status() {
      return this;
    },
    json(body) {
      response = body;
    },
  };

  await login(
    {
      body: {
        email: process.env.MASTER_ADMIN_EMAIL,
        password: process.env.MASTER_ADMIN_PASSWORD,
      },
    },
    res,
  );

  assert.equal(response.message, "Login successful");
  assert.equal(response.admin.email, process.env.MASTER_ADMIN_EMAIL);
  assert.equal(response.admin.is_master, true);
});
