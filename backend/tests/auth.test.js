const test = require('node:test');
const assert = require('node:assert/strict');
const { authenticateToken, getJwtSecret } = require('../middleware/auth');

test('getJwtSecret returns configured env secret', () => {
  const prev = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test_secret_123';
  assert.equal(getJwtSecret(), 'test_secret_123');
  if (prev === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = prev;
});

test('authenticateToken rejects missing bearer token with 401', () => {
  let statusCode = null;
  let body = null;
  const req = { headers: {} };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  authenticateToken(req, res, () => {
    assert.fail('next() should not be called without token');
  });
  assert.equal(statusCode, 401);
  assert.deepEqual(body, { message: 'Unauthorized' });
});
