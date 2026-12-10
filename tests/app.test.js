const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../server');

test('Health endpoint should work', async () => {
    const response = await request(app).get('/health');

    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.status, 'healthy');
});