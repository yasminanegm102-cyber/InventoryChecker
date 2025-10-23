// Basic backend tests for registration and login endpoints using Jest and supertest
const request = require('supertest');
const express = require('express');
const { app, db } = require('../index'); // Assumes your Express app and db are exported from index.js

describe('Auth API', () => {
  it('should reject registration with invalid username', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ username: 'a', password: 'Password1!', email: 'test@example.com' });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Username/);
  });

  it('should reject registration with weak password', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ username: 'validuser', password: 'weak', email: 'test@example.com' });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/Password/);
  });

  it('should reject registration with invalid email', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ username: 'validuser', password: 'Password1!', email: 'bademail' });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/email/i);
  });

  // You can add more tests for successful registration, login, etc.
});

afterAll(done => {
  db.end(done);
});
